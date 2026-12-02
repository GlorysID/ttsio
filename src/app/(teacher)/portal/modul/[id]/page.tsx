import { notFound } from "next/navigation";

import { requireRole } from "@/lib/auth-guards";
import { getModuleForEdit, type ModuleForEdit } from "@/features/modules/queries";
import { prisma } from "@/lib/db";
import { ModuleEditClient } from "@/components/teacher/ModuleEditClient";

export default async function EditModulePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireRole("TEACHER", "ADMIN");
  const { id } = await params;

  let mod: ModuleForEdit | null = await getModuleForEdit(id, session.user.id);

  // Optional admin bypass — an admin may inspect any module.
  if (!mod && session.user.role === "ADMIN") {
    mod = await prisma.module.findUnique({
      where: { id },
      include: { words: { orderBy: { number: "asc" } } },
    });
  }

  if (!mod) notFound();

  return (
    <div>
      <ModuleEditClient
        module={{
          id: mod.id,
          title: mod.title,
          description: mod.description,
          subject: mod.subject,
          gradeLevel: mod.gradeLevel,
          topic: mod.topic,
          category: mod.category,
          difficulty: mod.difficulty,
          status: mod.status,
          kkm: mod.kkm,
          layoutJson: mod.layoutJson,
          words: mod.words.map((w) => ({
            id: w.id,
            answer: w.answer,
            display: w.display,
            clue: w.clue,
            direction: w.direction,
            row: w.row,
            col: w.col,
            number: w.number,
            source: w.source,
          })),
        }}
      />
    </div>
  );
}
