import { NextRequest, NextResponse } from "next/server";
import { db, assessmentsTable } from "@workspace/db";
import { desc } from "drizzle-orm";
import { z } from "zod";

export const runtime = "nodejs";

const CreateBody = z.object({
  mode: z.enum(["curriculum", "jd"]),
  title: z.string().min(1),
  inputText: z.string().optional().nullable(),
  difficulty: z.enum(["easy", "medium", "hard", "mixed"]).default("mixed"),
  targetQuestionCount: z.number().min(5).max(50).default(15),
});

export async function GET() {
  try {
    const assessments = await db
      .select()
      .from(assessmentsTable)
      .orderBy(desc(assessmentsTable.createdAt));
    return NextResponse.json(assessments);
  } catch (err) {
    console.error("Failed to list assessments", err);
    return NextResponse.json({ error: "Failed to list assessments" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = CreateBody.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.message }, { status: 400 });
  }
  const { mode, title, inputText, difficulty, targetQuestionCount } = parsed.data;

  try {
    const [assessment] = await db
      .insert(assessmentsTable)
      .values({
        mode,
        title,
        inputText: inputText ?? null,
        difficulty,
        targetQuestionCount,
        status: "pending",
      })
      .returning();
    return NextResponse.json(assessment, { status: 201 });
  } catch (err) {
    console.error("Failed to create assessment", err);
    return NextResponse.json({ error: "Failed to create assessment" }, { status: 500 });
  }
}
