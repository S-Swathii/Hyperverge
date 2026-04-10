import { NextRequest, NextResponse } from "next/server";
import { db, assessmentsTable, questionsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { generateQuestionsWithAI } from "@/lib/generate-ai";

export const runtime = "nodejs";

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const assessmentId = parseInt(id, 10);
  if (isNaN(assessmentId)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

  try {
    const [assessment] = await db
      .select()
      .from(assessmentsTable)
      .where(eq(assessmentsTable.id, assessmentId));

    if (!assessment) return NextResponse.json({ error: "Assessment not found" }, { status: 404 });

    generateQuestionsWithAI(
      assessment.id,
      assessment.mode,
      assessment.title,
      assessment.inputText,
      assessment.difficulty,
      assessment.targetQuestionCount
    ).catch((err) => {
      console.error("Background generation failed", err);
    });

    const [updated] = await db
      .select()
      .from(assessmentsTable)
      .where(eq(assessmentsTable.id, assessmentId));

    const questions = await db
      .select()
      .from(questionsTable)
      .where(eq(questionsTable.assessmentId, assessmentId))
      .orderBy(questionsTable.sortOrder);

    return NextResponse.json({ ...updated, questions });
  } catch (err) {
    console.error("Failed to start generation", err);
    return NextResponse.json({ error: "Failed to start generation" }, { status: 500 });
  }
}
