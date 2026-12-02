"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import {
  AlertTriangle,
  BookOpen,
  Check,
  Search,
  Sparkles,
  Target,
  Users,
  Flame,
  Plus,
} from "lucide-react";

import { Avatar } from "@/components/ui/Avatar";
import {
  AdminStat,
  PortalHeader,
} from "@/components/teacher/PortalHeader";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { CopyButton } from "@/components/teacher/CopyButton";
import { Select } from "@/components/ui/Select";
import { addStudentToClass, regenerateJoinCode } from "@/features/classes/actions";
import { unwrap } from "@/lib/action-result";
import type {
  ClassOption,
  StudentRow,
  StudentsPageData,
} from "@/features/classes/types";

/* ------------------------------------------------------------------ *
 * Helpers
 * ------------------------------------------------------------------ */

function accuracyTone(value: number): "teal" | "gold" | "danger" {
  if (value >= 85) return "teal";
  if (value >= 75) return "gold";
  return "danger";
}

function formatDate(iso: string | null): string {
  if (!iso) return "\u2014";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

/* ------------------------------------------------------------------ *
 * Detail modal
 * ------------------------------------------------------------------ */

function StudentDetailModal({
  student,
  className,
  onClose,
}: {
  student: StudentRow | null;
  className: (id: string) => string;
  onClose: () => void;
}) {
  if (!student) return null;
  const classes = student.classIds.map(className).join(", ") || "\u2014";

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={student.name}
      description={`${student.email} \u00b7 ${student.nisn ? `NISN ${student.nisn}` : "tanpa NISN"}`}
    >
      <div className="space-y-5">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-md border border-line bg-page p-3">
            <p className="text-[11px] font-extrabold tracking-[0.06em] text-ink-secondary uppercase">
              XP
            </p>
            <p className="font-display text-xl font-extrabold text-ink">
              {student.totalXp.toLocaleString("id-ID")}
            </p>
          </div>
          <div className="rounded-md border border-line bg-page p-3">
            <p className="text-[11px] font-extrabold tracking-[0.06em] text-ink-secondary uppercase">
              Streak
            </p>
            <p className="font-display text-xl font-extrabold text-ink">
              {student.streak} hari
            </p>
          </div>
          <div className="rounded-md border border-line bg-page p-3">
            <p className="text-[11px] font-extrabold tracking-[0.06em] text-ink-secondary uppercase">
              Akurasi
            </p>
            <p className="font-display text-xl font-extrabold text-ink">
              {student.accuracy}%
            </p>
          </div>
          <div className="rounded-md border border-line bg-page p-3">
            <p className="text-[11px] font-extrabold tracking-[0.06em] text-ink-secondary uppercase">
              Terakhir main
            </p>
            <p className="font-display text-xl font-extrabold text-ink">
              {student.lastAttemptDays === null
                ? "\u2014"
                : `${student.lastAttemptDays} hari`}
            </p>
          </div>
        </div>

        <div>
          <p className="mb-2 text-[11px] font-extrabold tracking-[0.06em] text-ink-secondary uppercase">
            Kelas
          </p>
          <p className="text-sm font-semibold text-ink">{classes}</p>
        </div>

        <div>
          <p className="mb-2 text-[11px] font-extrabold tracking-[0.06em] text-ink-secondary uppercase">
            Percobaan per Modul ({student.moduleDetails.length})
          </p>

          {student.moduleDetails.length === 0 ? (
            <div className="rounded-md border border-dashed border-line bg-page/60 px-4 py-6 text-center text-sm text-ink-secondary">
              Belum ada percobaan sama sekali.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-md border border-line">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-line bg-page/60">
                    <th className="px-3 py-2.5 text-left text-[11px] font-extrabold tracking-[0.06em] text-ink-secondary uppercase">
                      Modul
                    </th>
                    <th className="px-3 py-2.5 text-center text-[11px] font-extrabold tracking-[0.06em] text-ink-secondary uppercase">
                      Percobaan
                    </th>
                    <th className="px-3 py-2.5 text-center text-[11px] font-extrabold tracking-[0.06em] text-ink-secondary uppercase">
                      Selesai
                    </th>
                    <th className="px-3 py-2.5 text-right text-[11px] font-extrabold tracking-[0.06em] text-ink-secondary uppercase">
                      Skor
                    </th>
                    <th className="px-3 py-2.5 text-right text-[11px] font-extrabold tracking-[0.06em] text-ink-secondary uppercase">
                      Terakhir
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {student.moduleDetails.map((m) => (
                    <tr
                      key={m.moduleId}
                      className="border-b border-line-subtle last:border-0"
                    >
                      <td className="px-3 py-2.5">
                        <p className="font-semibold text-ink">{m.title}</p>
                        <p className="text-[11px] text-ink-muted">{m.topic}</p>
                      </td>
                      <td className="px-3 py-2.5 text-center font-bold text-ink">
                        {m.attempts}
                      </td>
                      <td className="px-3 py-2.5 text-center font-bold text-ink">
                        {m.completed}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <Badge tone={accuracyTone(m.avgScore)}>
                          {m.avgScore}
                        </Badge>
                      </td>
                      <td className="px-3 py-2.5 text-right text-[13px] text-ink-secondary">
                        {formatDate(m.lastAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------ *
 * Add-student modal
 * ------------------------------------------------------------------ */

function AddStudentModal({
  classes,
  defaultClassId,
  onClose,
  onAdded,
}: {
  classes: ClassOption[];
  defaultClassId: string;
  onClose: () => void;
  onAdded: () => void;
}) {
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [nisn, setNisn] = React.useState("");
  const [classId, setClassId] = React.useState(defaultClassId);
  const [error, setError] = React.useState<string | null>(null);
  const [tempPassword, setTempPassword] = React.useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    startTransition(async () => {
      try {
        const result = unwrap(await addStudentToClass({
          classId,
          name: name.trim(),
          email: email.trim().toLowerCase(),
          nisn: nisn.trim() ? nisn.trim() : undefined,
        }));
        onAdded();
        if (result.tempPassword) setTempPassword(result.tempPassword);
        else onClose();
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Gagal menambahkan siswa.",
        );
      }
    });
  }

  return (
    <Modal
      open
      onClose={onClose}
      dismissible={!tempPassword}
      size="md"
      title="Tambah Siswa"
      description="Siswa baru dibuat dengan password sementara acak."
      footer={
        tempPassword ? (
          <Button variant="primary" onClick={onClose}>
            Selesai
          </Button>
        ) : (
          <>
            <Button variant="ghost" onClick={onClose} disabled={pending}>
              Batal
            </Button>
            <Button
              variant="primary"
              loading={pending}
              onClick={handleSubmit}
              leftIcon={<Plus className="size-4" />}
            >
              Tambahkan
            </Button>
          </>
        )
      }
    >
      {tempPassword ? (
        <div role="status" className="rounded-md border border-teal-500 bg-teal-50 px-4 py-3 text-sm font-semibold text-ink">
          Siswa ditambahkan. Password sementara:{" "}
          <span className="font-mono text-base font-extrabold">{tempPassword}</span>{" "}
          — catat dan berikan ke siswa.
          <div className="mt-3">
            <CopyButton text={tempPassword} />
          </div>
        </div>
      ) : (
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Nama Lengkap"
          placeholder="cth. Dimas Aryo Wibowo"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          minLength={2}
          disabled={pending}
        />
        <Input
          label="Email"
          type="email"
          placeholder="cth. dimas.wibowo@siswa.ttsio.id"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          disabled={pending}
        />
        <Input
          label="NISN"
          hint={"4\u201310 digit angka (opsional)"}
          inputMode="numeric"
          placeholder="cth. 2015"
          value={nisn}
          onChange={(e) => setNisn(e.target.value.replace(/\D/g, ""))}
          disabled={pending}
        />
        <Select
          label="Kelas"
          value={classId}
          onChange={(e) => setClassId(e.target.value)}
          disabled={pending}
          options={classes.map((c) => ({
            value: c.id,
            label: `${c.name} (${c.memberCount} siswa)`,
          }))}
        />

        {error && (
          <div className="rounded-md border border-danger-500 bg-danger-50 px-4 py-3 text-sm font-semibold text-danger-500">
            {error}
          </div>
        )}

        <button type="submit" className="hidden" aria-hidden="true" tabIndex={-1} />
      </form>
      )}
    </Modal>
  );
}

/* ------------------------------------------------------------------ *
 * Main client
 * ------------------------------------------------------------------ */

export function StudentsClient({
  classes,
  students,
  stats,
  total,
  page,
  pageCount,
  classAccuracy,
  q,
  activeClass,
}: StudentsPageData & { q: string; activeClass: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [detailId, setDetailId] = React.useState<string | null>(null);
  const [addOpen, setAddOpen] = React.useState(false);
  const [codeClassId, setCodeClassId] = React.useState<string | null>(null);
  const [codeError, setCodeError] = React.useState<string | null>(null);
  const codeClass = classes.find((c) => c.id === codeClassId) ?? null;

  const className = React.useCallback(
    (id: string) => classes.find((c) => c.id === id)?.name ?? "Kelas",
    [classes],
  );

  const visible = students;

  // Filter/search/page live in the URL so the server only loads one page.
  const hrefFor = (over: { q?: string; kelas?: string; page?: number }) => {
    const p = new URLSearchParams();
    const query = over.q ?? q;
    const kelas = over.kelas ?? activeClass;
    if (query) p.set("q", query);
    if (kelas !== "ALL") p.set("kelas", kelas);
    if (over.page && over.page > 1) p.set("page", String(over.page));
    const qs = p.toString();
    return `/portal/siswa${qs ? `?${qs}` : ""}`;
  };

  const detailStudent =
    detailId === null
      ? null
      : (students.find((s) => s.id === detailId) ?? null);

  function rotateCode(id: string) {
    setCodeClassId(null);
    setCodeError(null);
    startTransition(async () => {
      try {
        unwrap(await regenerateJoinCode(id));
        router.refresh();
      } catch (e) {
        setCodeError(e instanceof Error ? e.message : "Gagal membuat kode baru.");
      }
    });
  }

  function refresh() {
    startTransition(() => {
      router.refresh();
    });
  }

  const chipBase =
    "inline-flex shrink-0 items-center rounded-pill border px-[18px] py-[7px] text-[13px] font-bold whitespace-nowrap uppercase transition-colors";
  const chipOn = "border-brand-700 bg-brand-700 text-white";
  const chipOff = "border-line bg-surface text-ink-secondary hover:text-ink";
  const activeName =
    activeClass === "ALL" ? "Semua Kelas" : className(activeClass);

  return (
    <>
      <PortalHeader
        breadcrumb="Portal / Siswa & Kelas"
        title="Manajemen Siswa & Kelas"
      >
        <Button
          size="sm"
          onClick={() => setAddOpen(true)}
          leftIcon={<Plus className="size-4" />}
        >
          Tambah Siswa / Buat Akun
        </Button>
      </PortalHeader>

      <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStat
          label="Total Siswa Aktif"
          value={`${stats.totalStudents} Siswa`}
          icon={<Users />}
          iconClass="bg-gold-50 text-gold-600"
          caption={`lintas ${classes.length} kelas`}
          captionClass="text-brand-500"
        />
        <AdminStat
          label="Rata-rata Penyelesaian"
          value={`${stats.avgCompletion}%`}
          icon={<Check />}
          iconClass="bg-cyan-50 text-cyan-600"
          caption="Modul yang ditugaskan dan rampung"
          captionClass="text-teal-500"
        />
        <AdminStat
          label="Total XP Terkumpul"
          value={`${stats.totalXp.toLocaleString("id-ID")} XP`}
          icon={<Sparkles />}
          iconClass="bg-gold-50 text-gold-600"
          caption={
            stats.totalStudents
              ? `Rata-rata ${Math.round(stats.totalXp / stats.totalStudents).toLocaleString("id-ID")} XP per siswa`
              : undefined
          }
          captionClass="text-gold-600"
        />
        <AdminStat
          label="Siswa Perlu Bantuan"
          value={
            <span className="text-danger-500">
              {stats.needingAttention} Siswa
            </span>
          }
          icon={<Target />}
          iconClass="bg-danger-50 text-danger-500"
          caption="Belum mengerjakan > 3 hari atau selesai < 50%"
          captionClass="text-danger-500"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 2xl:grid-cols-[2.1fr_1fr]">
        <div className="min-w-0">
          <div
            className="mb-4 flex flex-wrap gap-2"
            role="group"
            aria-label="Filter kelas"
          >
            <Link
              href={hrefFor({ kelas: "ALL" })}
              aria-current={activeClass === "ALL" ? "true" : undefined}
              className={`${chipBase} ${activeClass === "ALL" ? chipOn : chipOff}`}
            >
              Semua Kelas ({stats.totalStudents})
            </Link>
            {classes.map((c) => (
              <Link
                key={c.id}
                href={hrefFor({ kelas: c.id })}
                aria-current={activeClass === c.id ? "true" : undefined}
                className={`${chipBase} ${activeClass === c.id ? chipOn : chipOff}`}
              >
                {c.name} ({c.memberCount})
              </Link>
            ))}
          </div>

          <form
            className="mb-4"
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              const v = new FormData(e.currentTarget).get("q");
              router.push(hrefFor({ q: String(v ?? "").trim(), page: 1 }));
            }}
          >
            <Input
              key={q}
              name="q"
              type="search"
              defaultValue={q}
              aria-label="Cari siswa"
              placeholder="Cari nama atau NISN, lalu tekan Enter..."
              leftIcon={<Search aria-hidden="true" />}
              className="border-line bg-surface text-sm"
            />
          </form>

          <div className="overflow-hidden rounded-xl border border-line bg-surface shadow-sm">
            <div className="border-b border-line bg-page px-5 py-3.5 text-[15px] font-extrabold text-ink">
              Daftar Anggota Siswa ({activeName} • {total} Siswa)
            </div>
            {visible.length === 0 ? (
              <div className="px-6 py-10 text-center text-sm text-ink-secondary">
                {q
                  ? `Tidak ada siswa yang cocok dengan "${q}".`
                  : "Kelas ini masih kosong. Tambahkan siswa agar muncul di daftar."}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr>
                      {[
                        "Siswa",
                        "Kelas & NISN",
                        "Modul Selesai",
                        "Total Skor & XP",
                        "Streak",
                        "Tingkat Akurasi",
                        "Aksi",
                      ].map((h) => (
                        <th
                          key={h}
                          className="border-b border-line bg-page px-3 py-3.5 text-[11px] font-bold tracking-[0.04em] whitespace-nowrap text-ink-secondary uppercase"
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {visible.map((s) => {
                      const stat =
                        activeClass === "ALL"
                          ? null
                          : (s.perClass[activeClass] ?? null);
                      const done = stat ? stat.completed : s.modulesCompleted;
                      const acc = stat ? stat.accuracy : s.accuracy;
                      const attention =
                        s.lastAttemptDays === null || s.lastAttemptDays > 3;
                      const cell =
                        "border-b border-line-subtle px-3 py-3.5 text-[13px]";

                      return (
                        <tr key={s.id}>
                          <td className={cell}>
                            <div className="flex items-center gap-3">
                              <Avatar
                                name={s.name}
                                size="sm"
                                className={
                                  s.avatarColor
                                    ? "border-transparent text-white"
                                    : "border-transparent bg-brand-100 text-brand-600"
                                }
                                style={
                                  s.avatarColor
                                    ? { backgroundColor: s.avatarColor }
                                    : undefined
                                }
                              />
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <strong className="truncate">{s.name}</strong>
                                  {attention && (
                                    <span title="Perlu perhatian">
                                      <AlertTriangle className="size-3.5 shrink-0 text-gold-500" />
                                    </span>
                                  )}
                                </div>
                                <div className="truncate text-[11px] text-ink-secondary">
                                  {s.email}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className={`${cell}`}>
                            {s.classIds.map(className).join(", ") || "—"}
                            {s.nisn ? ` (${s.nisn})` : ""}
                          </td>
                          <td className={`${cell} whitespace-nowrap`}>
                            {stat
                              ? `${done}/${stat.assigned} Selesai`
                              : `${done} Selesai`}
                          </td>
                          <td className={`${cell} whitespace-nowrap`}>
                            <strong className="text-brand-500">
                              {s.totalXp.toLocaleString("id-ID")} XP
                            </strong>
                          </td>
                          <td className={`${cell} whitespace-nowrap`}>
                            <span className="inline-flex items-center gap-1">
                              <Flame className="size-4 text-brand-500" />
                              {s.streak} Hari
                            </span>
                          </td>
                          <td className={cell}>
                            <span
                              className={`rounded-pill px-2 py-[3px] text-[10px] font-extrabold ${
                                acc >= 85
                                  ? "bg-teal-50 text-teal-500"
                                  : acc >= 75
                                    ? "bg-gold-50 text-gold-600"
                                    : "bg-danger-50 text-danger-500"
                              }`}
                            >
                              {acc}%
                            </span>
                          </td>
                          <td className={cell}>
                            <button
                              type="button"
                              onClick={() => setDetailId(s.id)}
                              aria-label={`Detail ${s.name}`}
                              disabled={pending}
                              className="rounded-pill border border-line bg-surface px-2.5 py-1 text-[11px] font-bold text-ink-secondary transition-colors hover:text-ink"
                            >
                              Detail
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
            {pageCount > 1 && (
              <nav
                aria-label="Halaman daftar siswa"
                className="flex items-center justify-between gap-3 border-t border-line px-5 py-3 text-[13px] text-ink-secondary"
              >
                <Button
                  size="sm"
                  variant="ghost"
                  href={page <= 1 ? undefined : hrefFor({ page: page - 1 })}
                  disabled={page <= 1}
                >
                  Sebelumnya
                </Button>
                <span>
                  Halaman {page} dari {pageCount}
                </span>
                <Button
                  size="sm"
                  variant="ghost"
                  href={page >= pageCount ? undefined : hrefFor({ page: page + 1 })}
                  disabled={page >= pageCount}
                >
                  Berikutnya
                </Button>
              </nav>
            )}
          </div>
        </div>

        <aside className="h-fit rounded-xl border border-line bg-surface p-6 shadow-sm">
          <div className="mb-4 flex items-center gap-2.5 font-display text-[17px] font-extrabold text-ink">
            <span className="flex size-8 items-center justify-center rounded-md bg-teal-50 text-teal-500">
              <BookOpen className="size-4" />
            </span>
            Distribusi Kelas Aktif
          </div>
          {classes.map((c) => {
            const acc = classAccuracy[c.id] ?? null;
            return (
              <div
                key={c.id}
                className="mb-2 flex items-center justify-between gap-3 rounded-[16px] border border-line bg-surface px-5 py-4 shadow-sm"
              >
                <div className="min-w-0">
                  <div className="truncate font-extrabold">{c.name}</div>
                  <div className="text-xs text-ink-secondary">
                    {c.memberCount} Siswa •{" "}
                    {acc === null ? "Belum ada akurasi" : `Akurasi ${acc}%`}
                  </div>
                  <div className="text-xs text-ink-secondary">
                    Kode kelas:{" "}
                    <span className="font-mono font-bold text-ink">
                      {c.joinCode}
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={pending}
                      onClick={() => setCodeClassId(c.id)}
                      className="ml-2 h-auto px-2 py-0.5 text-xs"
                    >
                      Buat kode baru
                    </Button>
                  </div>
                </div>
                <Link
                  href={hrefFor({ kelas: c.id })}
                  aria-label={`Kelola ${c.name}`}
                  className="rounded-pill border border-line bg-surface px-2.5 py-1 text-[11px] font-bold text-ink-secondary transition-colors hover:text-ink"
                >
                  Kelola
                </Link>
              </div>
            );
          })}
          {codeError && (
            <p role="alert" className="mt-2 text-xs font-bold text-danger-500">
              {codeError}
            </p>
          )}
        </aside>
      </div>

      <ConfirmDialog
        open={codeClass !== null}
        tone="primary"
        title="Buat kode kelas baru?"
        description={`Kode lama (${codeClass ? codeClass.joinCode : ""}) tidak bisa dipakai lagi untuk mendaftar. Siswa yang sudah terdaftar tidak terpengaruh.`}
        confirmLabel="Buat kode baru"
        onCancel={() => setCodeClassId(null)}
        onConfirm={() => codeClass && rotateCode(codeClass.id)}
      />

      <StudentDetailModal
        student={detailStudent}
        className={className}
        onClose={() => setDetailId(null)}
      />

      {addOpen && (
        <AddStudentModal
          classes={classes}
          defaultClassId={
            activeClass === "ALL" ? (classes[0]?.id ?? "") : activeClass
          }
          onClose={() => setAddOpen(false)}
          onAdded={refresh}
        />
      )}
    </>
  );
}
