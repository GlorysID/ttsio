import { z } from "zod";

// ─── Save Draft ────────────────────────────────────────────────────────────────

export const WordInputSchema = z.object({
  /** Existing Word id; lets updateModule keep the row (and attempts that reference it). */
  id: z.string().optional(),
  answer: z.string().min(1).max(30),
  display: z.string().optional(),
  clue: z.string().min(1).max(300),
  direction: z.enum(["across", "down"]),
  row: z.number().int().min(0),
  col: z.number().int().min(0),
  number: z.number().int().min(1),
  source: z.enum(["AI", "MANUAL"]).default("AI"),
});

export const LayoutDataSchema = z.object({
  width: z.number().int().min(1).max(30),
  height: z.number().int().min(1).max(30),
  cells: z.array(
    z.object({
      row: z.number().int().min(0),
      col: z.number().int().min(0),
      letter: z.string().length(1),
    }),
  ),
  words: z.array(WordInputSchema).max(60),
});

export const SaveDraftModuleSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().optional(),
  subject: z.string().min(1),
  gradeLevel: z.string().min(1),
  topic: z.string().min(1),
  difficulty: z.enum(["EASY", "MEDIUM", "HARD"]).default("MEDIUM"),
  category: z.string().optional(),
  kkm: z.number().int().min(0).max(100).default(75),
  timeLimitSec: z.number().int().min(0).optional(),
  layout: LayoutDataSchema,
  words: z.array(WordInputSchema).max(60),
});

export type SaveDraftModuleInput = z.infer<typeof SaveDraftModuleSchema>;
export type WordInput = z.infer<typeof WordInputSchema>;
export type LayoutData = z.infer<typeof LayoutDataSchema>;

// ─── Update Module ─────────────────────────────────────────────────────────────

export const UpdateModuleSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().optional(),
  subject: z.string().min(1).optional(),
  gradeLevel: z.string().min(1).optional(),
  difficulty: z.enum(["EASY", "MEDIUM", "HARD"]).optional(),
  /** If provided, words are synced in place (update by id, create new, delete removed). */
  layout: LayoutDataSchema.optional(),
  words: z.array(WordInputSchema).max(60).optional(),
});

export type UpdateModuleInput = z.infer<typeof UpdateModuleSchema>;
