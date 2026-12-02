"use client";

import * as React from "react";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { deleteModule, unpublishModule } from "@/features/modules/actions";
import { unwrap } from "@/lib/action-result";
import type { TeacherModuleListItem } from "@/features/modules/queries";

const CHIP =
  "rounded-pill border px-[18px] py-[7px] text-[13px] font-bold whitespace-nowrap transition";

function StatusPill({ status }: { status: string }) {
  const [cls, label] =
    status === "PUBLISHED"
      ? ["bg-teal-50 text-teal-500", "Level Aktif"]
      : status === "ARCHIVED"
        ? ["bg-field text-ink-secondary", "Arsip"]
        : ["bg-gold-50 text-gold-600", "Draft"];
  return (
    <span className={`rounded-pill px-2 py-[3px] text-[10px] font-extrabold ${cls}`}>
      {label}
    </span>
  );
}

function ModuleCard({
  m,
  onDeleted,
}: {
  m: TeacherModuleListItem;
  onDeleted: (id: string) => void;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [confirmDelete, setConfirmDelete] = React.useState(false);
  const [confirmUnpublish, setConfirmUnpublish] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  function handleDelete() {
    setError(null);
    if (!confirmDelete) {
      setConfirmDelete(true);
      window.setTimeout(() => setConfirmDelete(false), 3000);
      return;
    }
    startTransition(async () => {
      try {
        unwrap(await deleteModule(m.id));
        onDeleted(m.id);
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Gagal menghapus modul.");
      }
    });
  }

  function handleUnpublish() {
    setError(null);
    startTransition(async () => {
      try {
        unwrap(await unpublishModule(m.id));
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Gagal mengembalikan modul ke draf.");
      }
    });
  }

  return (
    <article className="rounded-xl border border-line bg-surface p-[22px] shadow-sm">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="mb-1 flex flex-wrap gap-2">
            <StatusPill status={m.status} />
            <span className="rounded-pill bg-gold-50 px-2 py-[3px] text-[10px] font-extrabold text-gold-600">
              {m.studentsDone} Siswa Selesai
            </span>
          </div>
          <h3 className="text-lg font-extrabold text-ink">{m.title}</h3>
          <p className="text-[13px] text-ink-secondary">
            {m.description || `${m.subject} · ${m.gradeLevel} · ${m.topic}`}
          </p>
          <p className="mt-0.5 text-[12px] text-ink-muted">
            {m.visibleTo === "Semua kelas" || m.visibleTo === "Belum ada kelas"
              ? m.visibleTo
              : `Kelas: ${m.visibleTo}`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {m.status === "PUBLISHED" && (
            <Button variant="outline" size="sm" disabled={pending} onClick={() => setConfirmUnpublish(true)}>
              Kembalikan ke draf
            </Button>
          )}
          <Button href={`/portal/modul/${m.id}`} size="sm">
            Edit Modul
          </Button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={pending}
            aria-label={
              confirmDelete
                ? "Konfirmasi hapus — klik lagi untuk hapus"
                : `Hapus ${m.title}`
            }
            className={`flex size-8 items-center justify-center rounded-md transition ${
              confirmDelete
                ? "bg-danger-50 text-danger-500"
                : "text-ink-muted hover:bg-danger-50 hover:text-danger-500"
            }`}
          >
            <Trash2 className="size-4" />
          </button>
        </div>
      </div>
      <div className="flex flex-wrap gap-x-6 gap-y-1 border-t border-line pt-3 text-[12.5px] text-ink">
        <span>
          <strong>{m.wordCount} Kata</strong> / TTS
        </span>
        <span>
          Penyelesaian:{" "}
          <strong>{m.completionRate === null ? "-" : `${m.completionRate}%`}</strong>
        </span>
        <span>
          Akurasi:{" "}
          <strong className="text-teal-500">
            {m.avgAccuracy === null ? "-" : `${m.avgAccuracy}%`}
          </strong>
        </span>
      </div>
      {error && (
        <p role="alert" className="mt-3 text-[12.5px] font-semibold text-danger-500">
          {error}
        </p>
      )}
      <ConfirmDialog
        open={confirmUnpublish}
        title="Kembalikan modul ke draf?"
        description="Siswa tidak akan melihat modul ini lagi sampai diterbitkan ulang. Percobaan dan XP yang sudah ada tetap tersimpan."
        confirmLabel="Ya, kembalikan"
        onCancel={() => setConfirmUnpublish(false)}
        onConfirm={() => {
          setConfirmUnpublish(false);
          handleUnpublish();
        }}
      />
    </article>
  );
}

export function ModuleListClient({
  modules: initialModules,
}: {
  modules: TeacherModuleListItem[];
}) {
  const [subject, setSubject] = React.useState("ALL");
  const [modules, setModules] = React.useState(initialModules);
  React.useEffect(() => setModules(initialModules), [initialModules]);

  const subjects = Array.from(new Set(modules.map((m) => m.subject))).sort();
  const filtered =
    subject === "ALL" ? modules : modules.filter((m) => m.subject === subject);
  const totalWords = modules.reduce((s, m) => s + m.wordCount, 0);
  const published = modules.filter((m) => m.status === "PUBLISHED").length;
  const chips: [string, string][] = [
    ["ALL", `Semua Modul (${modules.length})`],
    ...subjects.map(
      (s): [string, string] => [
        s,
        `${s} (${modules.filter((m) => m.subject === s).length})`,
      ],
    ),
  ];

  return (
    <div className="space-y-5">
      <div
        className="flex items-center gap-2 overflow-x-auto pb-1"
        role="group"
        aria-label="Filter mata pelajaran"
      >
        {chips.map(([key, label]) => (
          <button
            key={key}
            type="button"
            aria-pressed={subject === key}
            onClick={() => setSubject(key)}
            className={`${CHIP} ${
              subject === key
                ? "border-ink bg-ink text-white"
                : "border-line bg-surface text-ink-secondary hover:border-line-strong hover:text-ink"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <div className="space-y-4">
          {filtered.length === 0 ? (
            <div className="rounded-xl border border-line bg-surface px-6 py-10 text-center text-sm text-ink-secondary">
              Tidak ada modul yang cocok.
            </div>
          ) : (
            filtered.map((m) => (
              <ModuleCard
                key={m.id}
                m={m}
                onDeleted={(id) => setModules((p) => p.filter((x) => x.id !== id))}
              />
            ))
          )}
        </div>

        <aside className="space-y-5">
          <div className="rounded-xl border border-line bg-surface p-6 shadow-sm">
            <h2 className="mb-4 text-[17px] font-extrabold text-ink">
              Statistik Level
            </h2>
            <dl className="space-y-2 text-[13px]">
              <div className="flex justify-between">
                <dt>Total Modul Tersedia</dt>
                <dd className="font-bold">{modules.length} Modul</dd>
              </div>
              <div className="flex justify-between">
                <dt>Level Aktif</dt>
                <dd className="font-bold">
                  {published}/{modules.length}
                </dd>
              </div>
              {subjects.slice(0, 4).map((s) => {
                const list = modules.filter((m) => m.subject === s);
                return (
                  <div key={s} className="flex justify-between">
                    <dt>Modul {s}</dt>
                    <dd className="font-bold">
                      {list.filter((m) => m.status === "PUBLISHED").length}/
                      {list.length} Aktif
                    </dd>
                  </div>
                );
              })}
            </dl>
          </div>
          <div className="rounded-xl border border-line bg-surface p-6 shadow-sm">
            <h2 className="mb-4 text-[17px] font-extrabold text-ink">
              Kata Terdaftar
            </h2>
            <p className="text-[26px] font-black text-ink">{totalWords} Kata</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
