import { Router } from "express";
import { eq, desc, count, sql } from "drizzle-orm";
import { db, assessmentsTable, questionsTable } from "@workspace/db";
import {
  CreateAssessmentBody,
  GetAssessmentParams,
  DeleteAssessmentParams,
  GenerateAssessmentQuestionsParams,
  ExportAssessmentParams,
  UpdateQuestionParams,
  UpdateQuestionBody,
  DeleteQuestionParams,
} from "@workspace/api-zod";
import { openai } from "@workspace/integrations-openai-ai-server";

const router = Router();

router.get("/assessments/stats", async (req, res) => {
  try {
    const [totals] = await db
      .select({
        totalAssessments: count(assessmentsTable.id),
        curriculumCount: sql<number>`count(case when ${assessmentsTable.mode} = 'curriculum' then 1 end)`.mapWith(Number),
        jdCount: sql<number>`count(case when ${assessmentsTable.mode} = 'jd' then 1 end)`.mapWith(Number),
      })
      .from(assessmentsTable);

    const [questionTotals] = await db
      .select({
        totalQuestions: count(questionsTable.id),
        acceptedQuestions: sql<number>`count(case when ${questionsTable.reviewStatus} = 'accepted' then 1 end)`.mapWith(Number),
        rejectedQuestions: sql<number>`count(case when ${questionsTable.reviewStatus} = 'rejected' then 1 end)`.mapWith(Number),
        pendingQuestions: sql<number>`count(case when ${questionsTable.reviewStatus} = 'pending' then 1 end)`.mapWith(Number),
      })
      .from(questionsTable);

    const recentAssessments = await db
      .select()
      .from(assessmentsTable)
      .orderBy(desc(assessmentsTable.createdAt))
      .limit(5);

    res.json({
      totalAssessments: totals.totalAssessments,
      curriculumCount: totals.curriculumCount,
      jdCount: totals.jdCount,
      totalQuestions: questionTotals.totalQuestions,
      acceptedQuestions: questionTotals.acceptedQuestions,
      rejectedQuestions: questionTotals.rejectedQuestions,
      pendingQuestions: questionTotals.pendingQuestions,
      recentAssessments,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to get stats");
    res.status(500).json({ error: "Failed to get stats" });
  }
});

router.get("/assessments", async (req, res) => {
  try {
    const assessments = await db
      .select()
      .from(assessmentsTable)
      .orderBy(desc(assessmentsTable.createdAt));
    res.json(assessments);
  } catch (err) {
    req.log.error({ err }, "Failed to list assessments");
    res.status(500).json({ error: "Failed to list assessments" });
  }
});

router.post("/assessments", async (req, res) => {
  const parsed = CreateAssessmentBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.message });
  }
  const { mode, title, inputText, difficulty, targetQuestionCount } = parsed.data;

  try {
    const [assessment] = await db
      .insert(assessmentsTable)
      .values({
        mode,
        title,
        inputText,
        difficulty: difficulty ?? "mixed",
        targetQuestionCount: targetQuestionCount ?? 15,
        status: "pending",
      })
      .returning();

    res.status(201).json(assessment);
  } catch (err) {
    req.log.error({ err }, "Failed to create assessment");
    res.status(500).json({ error: "Failed to create assessment" });
  }
});

router.get("/assessments/:id", async (req, res) => {
  const parsed = GetAssessmentParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) return res.status(400).json({ error: "Invalid id" });

  try {
    const [assessment] = await db
      .select()
      .from(assessmentsTable)
      .where(eq(assessmentsTable.id, parsed.data.id));

    if (!assessment) return res.status(404).json({ error: "Assessment not found" });

    const questions = await db
      .select()
      .from(questionsTable)
      .where(eq(questionsTable.assessmentId, parsed.data.id))
      .orderBy(questionsTable.sortOrder);

    res.json({ ...assessment, questions });
  } catch (err) {
    req.log.error({ err }, "Failed to get assessment");
    res.status(500).json({ error: "Failed to get assessment" });
  }
});

router.delete("/assessments/:id", async (req, res) => {
  const parsed = DeleteAssessmentParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) return res.status(400).json({ error: "Invalid id" });

  try {
    await db.delete(assessmentsTable).where(eq(assessmentsTable.id, parsed.data.id));
    res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "Failed to delete assessment");
    res.status(500).json({ error: "Failed to delete assessment" });
  }
});

async function generateQuestionsWithAI(
  assessmentId: number,
  mode: string,
  title: string,
  inputText: string | null,
  difficulty: string,
  targetCount: number,
): Promise<void> {
  await db
    .update(assessmentsTable)
    .set({ status: "generating", updatedAt: new Date() })
    .where(eq(assessmentsTable.id, assessmentId));

  try {
    const systemPrompt = mode === "curriculum"
      ? `You are an expert assessment designer for educators and trainers. Generate high-quality assessment questions that validate learning outcomes. Follow Bloom's taxonomy. Ensure coverage across all relevant skills and concepts.`
      : `You are an expert assessment designer for recruiters and hiring managers. Generate role-aligned assessment questions that evaluate candidates fairly and effectively. Focus on practical, job-relevant skills for the given role.`;

    const difficultyInstruction = difficulty === "mixed"
      ? "Create a mix: roughly 30% easy, 40% medium, 30% hard."
      : `All questions should be ${difficulty} difficulty.`;

    const contextSection = inputText && inputText.trim().length > 0
      ? `${mode === "curriculum" ? "CURRICULUM MATERIAL:" : "JOB DESCRIPTION:"}\n${inputText}\n`
      : `${mode === "curriculum" ? "COURSE/TOPIC:" : "ROLE:"} ${title}\n(Generate questions based on the standard knowledge and skills expected for this ${mode === "curriculum" ? "course or topic" : "role"}.)\n`;

    const userPrompt = `
${contextSection}
Generate exactly ${targetCount} assessment questions for: "${title}"
${difficultyInstruction}

Include a mix of question types:
- MCQ (multiple choice with 4 options): for concept checks and knowledge testing
- SAQ (short answer questions): for analytical thinking and explanation
- Coding: for technical/programming skills (include only if relevant to the topic/role)
- Caselet: for scenario-based problem solving and applied thinking

First, identify and extract the key skills, concepts, or competencies relevant to "${title}". Then generate questions mapped to those skills.

Respond with ONLY valid JSON in this exact format:
{
  "extractedSkills": ["skill1", "skill2", ...],
  "skillCoverage": {"skill1": 40, "skill2": 30, ...},
  "questions": [
    {
      "questionText": "...",
      "questionType": "mcq|saq|coding|caselet",
      "difficulty": "easy|medium|hard",
      "skill": "skill name",
      "options": ["A. ...", "B. ...", "C. ...", "D. ..."] or null,
      "correctAnswer": "A. ..." or null,
      "explanation": "Brief explanation of the correct answer",
      "sortOrder": 1
    }
  ]
}

Rules:
- skillCoverage values must sum to 100
- MCQ must always have exactly 4 options and a correctAnswer
- SAQ and caselet have null options and null correctAnswer
- Coding questions may optionally have a sample solution in correctAnswer
- All questions must be specific and relevant to "${title}", not generic
- Avoid redundant or repetitive questions
- Ensure the sortOrder is sequential starting from 1
`;

    const response = await openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 8192,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    });

    const rawContent = response.choices[0]?.message?.content ?? "";

    const jsonMatch = rawContent.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("No JSON found in AI response");

    const parsed = JSON.parse(jsonMatch[0]) as {
      extractedSkills: string[];
      skillCoverage: Record<string, number>;
      questions: Array<{
        questionText: string;
        questionType: string;
        difficulty: string;
        skill: string;
        options: string[] | null;
        correctAnswer: string | null;
        explanation: string | null;
        sortOrder: number;
      }>;
    };

    await db.delete(questionsTable).where(eq(questionsTable.assessmentId, assessmentId));

    for (const q of parsed.questions) {
      await db.insert(questionsTable).values({
        assessmentId,
        questionText: q.questionText,
        questionType: q.questionType,
        difficulty: q.difficulty,
        skill: q.skill,
        options: q.options ?? null,
        correctAnswer: q.correctAnswer ?? null,
        explanation: q.explanation ?? null,
        reviewStatus: "pending",
        sortOrder: q.sortOrder ?? 0,
      });
    }

    await db
      .update(assessmentsTable)
      .set({
        status: "ready",
        extractedSkills: parsed.extractedSkills,
        skillCoverage: parsed.skillCoverage,
        updatedAt: new Date(),
      })
      .where(eq(assessmentsTable.id, assessmentId));
  } catch (err) {
    await db
      .update(assessmentsTable)
      .set({ status: "error", updatedAt: new Date() })
      .where(eq(assessmentsTable.id, assessmentId));
    throw err;
  }
}

router.post("/assessments/:id/generate", async (req, res) => {
  const parsed = GenerateAssessmentQuestionsParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) return res.status(400).json({ error: "Invalid id" });

  try {
    const [assessment] = await db
      .select()
      .from(assessmentsTable)
      .where(eq(assessmentsTable.id, parsed.data.id));

    if (!assessment) return res.status(404).json({ error: "Assessment not found" });

    generateQuestionsWithAI(
      assessment.id,
      assessment.mode,
      assessment.title,
      assessment.inputText,
      assessment.difficulty,
      assessment.targetQuestionCount,
    ).catch((err) => {
      req.log.error({ err }, "Background generation failed");
    });

    const [updated] = await db
      .select()
      .from(assessmentsTable)
      .where(eq(assessmentsTable.id, parsed.data.id));

    const questions = await db
      .select()
      .from(questionsTable)
      .where(eq(questionsTable.assessmentId, parsed.data.id))
      .orderBy(questionsTable.sortOrder);

    res.json({ ...updated, questions });
  } catch (err) {
    req.log.error({ err }, "Failed to start generation");
    res.status(500).json({ error: "Failed to start generation" });
  }
});

router.get("/assessments/:id/export", async (req, res) => {
  const parsed = ExportAssessmentParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) return res.status(400).json({ error: "Invalid id" });

  try {
    const [assessment] = await db
      .select()
      .from(assessmentsTable)
      .where(eq(assessmentsTable.id, parsed.data.id));

    if (!assessment) return res.status(404).json({ error: "Assessment not found" });

    const questions = await db
      .select()
      .from(questionsTable)
      .where(eq(questionsTable.assessmentId, parsed.data.id))
      .orderBy(questionsTable.sortOrder);

    const skillCoverage: Record<string, number> = (assessment.skillCoverage as Record<string, number>) ?? {};
    const difficultyDistribution: Record<string, number> = {};
    const typeDistribution: Record<string, number> = {};
    let totalAccepted = 0;
    let totalRejected = 0;
    let totalPending = 0;

    for (const q of questions) {
      difficultyDistribution[q.difficulty] = (difficultyDistribution[q.difficulty] ?? 0) + 1;
      typeDistribution[q.questionType] = (typeDistribution[q.questionType] ?? 0) + 1;
      if (q.reviewStatus === "accepted") totalAccepted++;
      else if (q.reviewStatus === "rejected") totalRejected++;
      else totalPending++;
    }

    res.json({
      assessment,
      questions,
      skillCoverage,
      difficultyDistribution,
      typeDistribution,
      totalAccepted,
      totalRejected,
      totalPending,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to export assessment");
    res.status(500).json({ error: "Failed to export assessment" });
  }
});

router.patch("/questions/:id", async (req, res) => {
  const parsedParams = UpdateQuestionParams.safeParse({ id: Number(req.params.id) });
  if (!parsedParams.success) return res.status(400).json({ error: "Invalid id" });

  const parsedBody = UpdateQuestionBody.safeParse(req.body);
  if (!parsedBody.success) return res.status(400).json({ error: parsedBody.error.message });

  try {
    const updateData: Record<string, unknown> = { updatedAt: new Date() };
    const body = parsedBody.data;

    if (body.questionText !== undefined) updateData.questionText = body.questionText;
    if (body.options !== undefined) updateData.options = body.options;
    if (body.correctAnswer !== undefined) updateData.correctAnswer = body.correctAnswer;
    if (body.explanation !== undefined) updateData.explanation = body.explanation;
    if (body.difficulty !== undefined) updateData.difficulty = body.difficulty;
    if (body.reviewStatus !== undefined) updateData.reviewStatus = body.reviewStatus;

    const [updated] = await db
      .update(questionsTable)
      .set(updateData)
      .where(eq(questionsTable.id, parsedParams.data.id))
      .returning();

    if (!updated) return res.status(404).json({ error: "Question not found" });

    res.json(updated);
  } catch (err) {
    req.log.error({ err }, "Failed to update question");
    res.status(500).json({ error: "Failed to update question" });
  }
});

router.delete("/questions/:id", async (req, res) => {
  const parsed = DeleteQuestionParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) return res.status(400).json({ error: "Invalid id" });

  try {
    await db.delete(questionsTable).where(eq(questionsTable.id, parsed.data.id));
    res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "Failed to delete question");
    res.status(500).json({ error: "Failed to delete question" });
  }
});

export default router;
