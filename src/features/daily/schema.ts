import { z } from "zod";

export const IsoDateSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD")
  .refine((v) => !Number.isNaN(Date.parse(`${v}T00:00:00+07:00`)), {
    message: "Tanggal tidak valid",
  });

export const ScheduleChallengeSchema = z.object({
  date: IsoDateSchema,
  moduleId: z.string().min(1, "Modul wajib dipilih"),
  rewardXp: z
    .number()
    .int("Reward XP harus bilangan bulat")
    .min(0, "Reward XP tidak boleh negatif")
    .max(5000, "Reward XP maksimal 5000")
    .default(150),
  title: z.string().trim().max(200).optional(),
});

export type ScheduleChallengeInput = z.infer<typeof ScheduleChallengeSchema>;

export const ToggleChallengeSchema = z.object({
  id: z.string().min(1),
  active: z.boolean(),
});

export type ToggleChallengeInput = z.infer<typeof ToggleChallengeSchema>;

export const CancelChallengeSchema = z.object({
  id: z.string().min(1),
});

export type CancelChallengeInput = z.infer<typeof CancelChallengeSchema>;
