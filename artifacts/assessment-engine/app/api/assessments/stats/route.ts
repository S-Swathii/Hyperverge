import { NextResponse } from "next/server";
import { db, assessmentsTable, questionsTable } from "@workspace/db";
import { count, desc, sql } from "drizzle-orm";

export const runtime = "nodejs";

export async function GET() {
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

    return NextResponse.json({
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
    console.error("Failed to get stats", err);
    return NextResponse.json({ error: "Failed to get stats" }, { status: 500 });
  }
}
