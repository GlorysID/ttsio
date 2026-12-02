import { z } from "zod";

/** A single crossword entry: a compact answer plus its Indonesian clue. */
export const CrosswordWordSchema = z.object({
  answer: z.string().min(1),
  clue: z.string().min(1),
});

/** The full generated module shape returned by the AI (validated downstream). */
export const GeneratedModuleSchema = z.object({
  moduleTitle: z.string().min(1),
  description: z.string().min(1),
  words: z.array(CrosswordWordSchema).min(5).max(15),
});

/** Teacher input used to request a module. */
export const GenerateModuleInputSchema = z.object({
  topic: z.string().min(3).max(200),
  subject: z.string().min(1),
  grade: z.string().min(1),
  difficulty: z.enum(["EASY", "MEDIUM", "HARD"]),
  count: z.number().int().min(5).max(20).optional(),
});

export type CrosswordWord = z.infer<typeof CrosswordWordSchema>;
export type GeneratedModule = z.infer<typeof GeneratedModuleSchema>;
export type GenerateModuleInput = z.infer<typeof GenerateModuleInputSchema>;