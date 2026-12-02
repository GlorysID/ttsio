import "server-only";

import { prisma } from "@/lib/db";
import { compareGrades } from "@/lib/grades";

export async function getAdminManageData() {
  const [teachers, classes] = await Promise.all([
    prisma.user.findMany({
      where: { role: "TEACHER" },
      orderBy: { name: "asc" },
      select: { id: true, name: true, email: true, _count: { select: { classesTaught: true } } },
    }),
    prisma.class.findMany({
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        gradeLevel: true,
        joinCode: true,
        teacher: { select: { name: true } },
        _count: { select: { members: true } },
      },
    }),
  ]);
  return {
    teachers: teachers.map((t) => ({
      id: t.id,
      name: t.name,
      email: t.email,
      classCount: t._count.classesTaught,
    })),
    classes: [...classes]
      .sort((a, b) => compareGrades(a.gradeLevel, b.gradeLevel))
      .map((c) => ({
      id: c.id,
      name: c.name,
      gradeLevel: c.gradeLevel,
      joinCode: c.joinCode,
      teacherName: c.teacher.name,
      studentCount: c._count.members,
    })),
  };
}
