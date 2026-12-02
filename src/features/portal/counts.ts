import type { Prisma } from "@/generated/prisma/client";

/** "Modul aktif": PUBLISHED, scoped to the teacher (admin sees everything). */
export const activeModuleWhere = (teacherId: string, isAdmin: boolean): Prisma.ModuleWhereInput => ({
  status: "PUBLISHED",
  ...(isAdmin ? {} : { createdById: teacherId }),
});

/** "Jumlah siswa": distinct students across the scoped classes' memberships. */
export const countStudents = (members: { userId: string }[]) =>
  new Set(members.map((m) => m.userId)).size;
