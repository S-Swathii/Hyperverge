import { NextRequest, NextResponse } from "next/server";
import { db, questionsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { z } from "zod";

export const runtime = "nodejs";

const UpdateBody = z.object({
  questionText: z.string().optional(),
  options: z.array(z.string()).optional(),
  correctAnswer: z.string().optional().nullable(),
  explanation: z.string().optional().nullable(),
  difficulty: z.enum(["easy", "medium", "hard"]).optional(),
  reviewStatus: z.enum(["pending", "accepted", "rejected"]).optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const questionId = parseInt(id, 10);
  if (isNaN(questionId)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

  const body = await req.json().catch(() => null);
  const parsed = UpdateBody.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.message }, { status: 400 });

  try {
    const updateData: Record<string, unknown> = { updatedAt: new Date() };
    const b = parsed.data;
    if (b.questionText !== undefined) updateData.questionText = b.questionText;
    if (b.options !== undefined) updateData.options = b.options;
    if (b.correctAnswer !== undefined) updateData.correctAnswer = b.correctAnswer;
    if (b.explanation !== undefined) updateData.explanation = b.explanation;
    if (b.difficulty !== undefined) updateData.difficulty = b.difficulty;
    if (b.reviewStatus !== undefined) updateData.reviewStatus = b.reviewStatus;

    const [updated] = await db
      .update(questionsTable)
      .set(updateData)
      .where(eq(questionsTable.id, questionId))
      .returning();

    if (!updated) return NextResponse.json({ error: "Question not found" }, { status: 404 });

    return NextResponse.json(updated);
  } catch (err) {
    console.error("Failed to update question", err);
    return NextResponse.json({ error: "Failed to update question" }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const questionId = parseInt(id, 10);
  if (isNaN(questionId)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

  try {
    await db.delete(questionsTable).where(eq(questionsTable.id, questionId));
    return new NextResponse(null, { status: 204 });
  } catch (err) {
    console.error("Failed to delete question", err);
    return NextResponse.json({ error: "Failed to delete question" }, { status: 500 });
  }
}
