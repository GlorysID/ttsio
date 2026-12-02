import { requireRole } from "@/lib/auth-guards";
import { PortalHeader } from "@/components/teacher/PortalHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { StudentsClient } from "@/components/teacher/StudentsClient";
import { firstParam } from "@/features/classes/utils";
import { getStudentsPageData } from "@/features/classes/queries";
import { GraduationCap } from "lucide-react";
import { Button } from "@/components/ui/Button";

export default async function SiswaKelasPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await requireRole("TEACHER", "ADMIN");
  const sp = await searchParams;
  const data = await getStudentsPageData(session.user.id, session.user.role === "ADMIN", {
    q: firstParam(sp.q),
    classId: firstParam(sp.kelas),
    page: Number(firstParam(sp.page)) || 1,
  });
  // Unknown class id (e.g. a hand-typed ?kelas=ALL) behaves as all classes.
  const activeClass = data.classes.some((c) => c.id === firstParam(sp.kelas)) ? firstParam(sp.kelas)! : "ALL";

  return (
    data.classes.length === 0 ? (
      <>
        <PortalHeader
          breadcrumb="Portal / Siswa & Kelas"
          title="Manajemen Siswa & Kelas"
        />
        <EmptyState
          icon={<GraduationCap />}
          title="Belum ada kelas"
          description="Kelas akan muncul di sini setelah Anda ditugaskan mengajar. Hubungi admin sekolah untuk pengaturan awal."
          action={
            <Button href="/portal" size="sm">
              Ke Overview
            </Button>
          }
        />
      </>
    ) : (
      <StudentsClient {...data} q={firstParam(sp.q) ?? ""} activeClass={activeClass} />
    )
  );
}
