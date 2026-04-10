import { db, assessmentsTable, questionsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { openai } from "@workspace/integrations-openai-ai-server";

export async function generateQuestionsWithAI(
  assessmentId: number,
  mode: string,
  title: string,
  inputText: string | null,
  difficulty: string,
  targetCount: number
): Promise<void> {
  await db
    .update(assessmentsTable)
    .set({ status: "generating", updatedAt: new Date() })
    .where(eq(assessmentsTable.id, assessmentId));

  try {
    const systemPrompt =
      mode === "curriculum"
        ? `You are an expert assessment designer for educators and trainers. Generate high-quality assessment questions that validate learning outcomes. Follow Bloom's taxonomy. Ensure coverage across all relevant skills and concepts.`
        : `You are an expert assessment designer for recruiters and hiring managers. Generate role-aligned assessment questions that evaluate candidates fairly and effectively. Focus on practical, job-relevant skills for the given role.`;

    const difficultyInstruction =
      difficulty === "mixed"
        ? "Create a mix: roughly 30% easy, 40% medium, 30% hard."
        : `All questions should be ${difficulty} difficulty.`;

    const contextSection =
      inputText && inputText.trim().length > 0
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
