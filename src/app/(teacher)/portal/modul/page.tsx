import { requireRole } from "@/lib/auth-guards";
import { listTeacherModules } from "@/features/modules/queries";
import { EmptyState } from "@/components/ui/EmptyState";
import { ModuleListClient } from "@/components/teacher/ModuleListClient";
import { BookOpen, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { PageHeader } from "@/components/ui/PageHeader";

export default async function BankSoalPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q = "" } = await searchParams;
  const session = await requireRole("TEACHER", "ADMIN");
  const all = await listTeacherModules(session.user.id, session.user.role === "ADMIN");
  const term = q.trim().toLowerCase();
  const modules = term
    ? all.filter(
        (m) =>
          m.title.toLowerCase().includes(term) ||
          m.topic.toLowerCase().includes(term),
      )
    : all;

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-2.5">
            Modul
            <span className="rounded-pill bg-gold-500 px-2.5 py-[3px] font-sans text-[10px] font-extrabold tracking-[0.05em] text-ink-on-gold uppercase">
              {all.length} modul
            </span>
          </span>
        }
        actions={
          all.length > 0 ? (
            <Button href="/portal/modul/baru" size="sm" leftIcon={<Plus className="size-4" />}>
              Buat modul
            </Button>
          ) : undefined
        }
      />

      <form action="/portal/modul" role="search">
        <Input
          type="search"
          name="q"
          defaultValue={q}
          aria-label="Cari modul"
          placeholder="Cari judul modul atau topik..."
          leftIcon={<Search aria-hidden="true" />}
        />
      </form>

      {all.length === 0 ? (
        <EmptyState
          icon={<BookOpen />}
          title="Belum ada modul"
          description="Buat modul TTS pertama Anda menggunakan AI — cukup masukkan topik pelajaran."
          action={
            <Button href="/portal/modul/baru" leftIcon={<Plus className="size-4" />}>
              Buat modul
            </Button>
          }
        />
      ) : (
        <ModuleListClient modules={modules} />
      )}
    </div>
  );
}
