import { z } from "zod";
import { GRADE_VALUES } from "@/lib/grades";

export const CreateTeacherSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter").max(80),
  email: z.string().trim().toLowerCase().pipe(z.email("Email tidak valid")),
});

export const CreateClassSchema = z.object({
  name: z.string().trim().min(1, "Nama kelas wajib diisi").max(40),
  gradeLevel: z.enum(GRADE_VALUES, "Tingkat kelas tidak valid"),
  teacherId: z.string().min(1, "Guru wajib dipilih"),
});
