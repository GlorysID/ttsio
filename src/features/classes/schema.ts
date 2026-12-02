import { z } from "zod";

/** NISN: 4–10 digits (the seed uses 4-digit demo values). */
export const NisnSchema = z
  .string()
  .trim()
  .regex(/^\d{4,10}$/, "NISN harus 4–10 digit angka");

export const AddStudentSchema = z.object({
  classId: z.string().min(1, "Kelas wajib dipilih"),
  name: z.string().trim().min(2, "Nama minimal 2 karakter").max(120),
  email: z.email("Email tidak valid").max(200),
  nisn: NisnSchema.optional(),
  gradeLevel: z.string().trim().min(1).max(20).optional(),
});

export type AddStudentInput = z.infer<typeof AddStudentSchema>;
