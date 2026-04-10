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

    return NextResponse.json({ ...assessment, questions });
  } catch (err) {
    console.error("Failed to get assessment", err);
    return NextResponse.json({ error: "Failed to get assessment" }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const assessmentId = parseInt(id, 10);
  if (isNaN(assessmentId)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

  try {
    await db.delete(assessmentsTable).where(eq(assessmentsTable.id, assessmentId));
    return new NextResponse(null, { status: 204 });
  } catch (err) {
    console.error("Failed to delete assessment", err);
    return NextResponse.json({ error: "Failed to delete assessment" }, { status: 500 });
  }
}
