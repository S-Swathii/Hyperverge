import { pgTable, serial, text, integer, jsonb, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const assessmentsTable = pgTable("assessments", {
  id: serial("id").primaryKey(),
  mode: text("mode").notNull(), // "curriculum" | "jd"
  title: text("title").notNull(),
  inputText: text("input_text").notNull(),
  difficulty: text("difficulty").notNull().default("mixed"), // easy|medium|hard|mixed
  targetQuestionCount: integer("target_question_count").notNull().default(15),
  status: text("status").notNull().default("pending"), // pending|generating|ready|error
  skillCoverage: jsonb("skill_coverage").$type<Record<string, number>>(),
  extractedSkills: jsonb("extracted_skills").$type<string[]>(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertAssessmentSchema = createInsertSchema(assessmentsTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertAssessment = z.infer<typeof insertAssessmentSchema>;
export type Assessment = typeof assessmentsTable.$inferSelect;
