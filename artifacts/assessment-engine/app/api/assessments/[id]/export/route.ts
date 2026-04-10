import { NextRequest, NextResponse } from "next/server";
import { db, assessmentsTable, questionsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

export const runtime = "nodejs";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const assessmentId = parseInt(id, 10);
  if (isNaN(assessmentId)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

  try {
    const [assessment] = await db
      .select()
      .from(assessmentsTable)
      .where(eq(assessmentsTable.id, assessmentId));

    if (!assessment) return NextResponse.json({ error: "Assessment not found" }, { status: 404 });

    const questions = await db
      .select()
      .from(questionsTable)
      .where(eq(questionsTable.assessmentId, assessmentId))
      .orderBy(questionsTable.sortOrder);

    const skillCoverage = (assessment.skillCoverage as Record<string, number>) ?? {};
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

    return NextResponse.json({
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
    console.error("Failed to export assessment", err);
    return NextResponse.json({ error: "Failed to export assessment" }, { status: 500 });
  }
}
