"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Plus } from "lucide-react";

import { PortalHeader } from "@/components/teacher/PortalHeader";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { CopyButton } from "@/components/teacher/CopyButton";
import { Select } from "@/components/ui/Select";
import { createClass, createTeacher } from "@/features/admin/actions";
import type { getAdminManageData } from "@/features/admin/queries";
import { unwrap } from "@/lib/action-result";
import { GRADE_OPTIONS } from "@/lib/grades";

type ManageData = Awaited<ReturnType<typeof getAdminManageData>>;

const th =
  "border-b border-line bg-page px-3 py-3.5 text-[11px] font-bold tracking-[0.04em] whitespace-nowrap text-ink-secondary uppercase";
const td = "border-b border-line-subtle px-3 py-3.5 text-[13px]";
const errorBox =
  "rounded-md border border-danger-500 bg-danger-50 px-4 py-3 text-sm font-semibold text-danger-500";

function AddTeacherModal({
  onClose,
  onAdded,
}: {
  onClose: () => void;
  onAdded: () => void;
}) {
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [created, setCreated] = React.useState<{
    email: string;
    tempPassword: string;
  } | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      try {
        const trimmed = email.trim().toLowerCase();
        const result = unwrap(
          await createTeacher({ name: name.trim(), email: trimmed }),
        );
        onAdded();
        setCreated({ email: trimmed, tempPassword: result.tempPassword });
      } catch (err) {
        setError(err instanceof Error ? err.message : "Gagal menambahkan guru.");
      }
    });
  }

  return (
    <Modal
      open
      onClose={onClose}
      dismissible={!created}
      size="md"
      title="Tambah Guru"
      description="Guru baru dibuat dengan password sementara acak."
      footer={
        created ? (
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
      {created ? (
        <div
          role="status"
          className="rounded-md border border-teal-500 bg-teal-50 px-4 py-3 text-sm font-semibold text-ink"
        >
          Password sementara untuk {created.email}:{" "}
          <span className="font-mono text-base font-extrabold">
            {created.tempPassword}
          </span>
          . Catat sekarang — tidak ditampilkan lagi.
          <div className="mt-3">
            <CopyButton text={created.tempPassword} />
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Nama Lengkap"
            placeholder="cth. Siti Rahmawati, S.Pd."
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            minLength={2}
            disabled={pending}
          />
          <Input
            label="Email"
            type="email"
            placeholder="cth. siti.rahmawati@guru.ttsio.id"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            disabled={pending}
          />
          {error && <div className={errorBox}>{error}</div>}
          <button type="submit" className="hidden" aria-hidden="true" tabIndex={-1} />
        </form>
      )}
    </Modal>
  );
}

function AddClassModal({
  teachers,
  onClose,
  onAdded,
}: {
  teachers: ManageData["teachers"];
  onClose: () => void;
  onAdded: () => void;
}) {
  const [name, setName] = React.useState("");
  const [gradeLevel, setGradeLevel] = React.useState("VII");
  const [teacherId, setTeacherId] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!teacherId) return; // Enter key bypasses the disabled button
    setError(null);
    startTransition(async () => {
      try {
        unwrap(await createClass({ name: name.trim(), gradeLevel, teacherId }));
        onAdded();
        onClose();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Gagal membuat kelas.");
      }
    });
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="md"
      title="Tambah Kelas"
      description="Kode kelas dibuat otomatis dan tampil di tabel."
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={pending}>
            Batal
          </Button>
          <Button
            variant="primary"
            loading={pending}
            disabled={!teacherId}
            onClick={handleSubmit}
            leftIcon={<Plus className="size-4" />}
          >
            Buat Kelas
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Nama Kelas"
          placeholder="cth. VII-A"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          disabled={pending}
        />
        <Select
          label="Tingkat"
          value={gradeLevel}
          onChange={(e) => setGradeLevel(e.target.value)}
          disabled={pending}
          options={GRADE_OPTIONS}
        />
        <Select
          label="Guru"
          value={teacherId}
          onChange={(e) => setTeacherId(e.target.value)}
          disabled={pending}
          options={[{ value: "", label: "Pilih guru" }, ...teachers.map((t) => ({ value: t.id, label: t.name }))]}
        />
        {error && <div className={errorBox}>{error}</div>}
        <button type="submit" className="hidden" aria-hidden="true" tabIndex={-1} />
      </form>
    </Modal>
  );
}

export function AdminManageClient({ teachers, classes }: ManageData) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [modal, setModal] = React.useState<"teacher" | "class" | null>(null);

  function refresh() {
    startTransition(() => router.refresh());
  }

  return (
    <>
      <PortalHeader breadcrumb="Portal / Guru & Kelas" title="Guru & Kelas" />

      <div className="space-y-6">
        <section className="overflow-hidden rounded-xl border border-line bg-surface shadow-sm">
          <div className="flex items-center justify-between gap-3 border-b border-line bg-page px-5 py-3.5">
            <h2 className="text-[15px] font-extrabold text-ink">
              Guru ({teachers.length})
            </h2>
            <Button
              size="sm"
              onClick={() => setModal("teacher")}
              leftIcon={<Plus className="size-4" />}
            >
              Tambah Guru
            </Button>
          </div>
          {teachers.length === 0 ? (
            <div className="px-6 py-10 text-center text-sm text-ink-secondary">
              Belum ada guru. Tambahkan guru agar bisa membuat kelas.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr>
                    <th className={th}>Nama</th>
                    <th className={th}>Email</th>
                    <th className={th}>Jumlah kelas</th>
                  </tr>
                </thead>
                <tbody>
                  {teachers.map((t) => (
                    <tr key={t.id}>
                      <td className={td}>
                        <strong>{t.name}</strong>
                      </td>
                      <td className={td}>{t.email}</td>
                      <td className={td}>{t.classCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="overflow-hidden rounded-xl border border-line bg-surface shadow-sm">
          <div className="flex items-center justify-between gap-3 border-b border-line bg-page px-5 py-3.5">
            <h2 className="text-[15px] font-extrabold text-ink">
              Kelas ({classes.length})
            </h2>
            <div className="flex items-center gap-3">
              {teachers.length === 0 && (
                <span className="text-xs text-ink-secondary">
                  Tambah guru dulu
                </span>
              )}
              <Button
                size="sm"
                disabled={teachers.length === 0}
                onClick={() => setModal("class")}
                leftIcon={<Plus className="size-4" />}
              >
                Tambah Kelas
              </Button>
            </div>
          </div>
          {classes.length === 0 ? (
            <div className="px-6 py-10 text-center text-sm text-ink-secondary">
              Belum ada kelas.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr>
                    <th className={th}>Kelas</th>
                    <th className={th}>Tingkat</th>
                    <th className={th}>Guru</th>
                    <th className={th}>Kode kelas</th>
                    <th className={th}>Jumlah siswa</th>
                  </tr>
                </thead>
                <tbody>
                  {classes.map((c) => (
                    <tr key={c.id}>
                      <td className={td}>
                        <strong>{c.name}</strong>
                      </td>
                      <td className={td}>{c.gradeLevel}</td>
                      <td className={td}>{c.teacherName}</td>
                      <td className={`${td} font-mono font-bold`}>
                        {c.joinCode}
                      </td>
                      <td className={td}>{c.studentCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {modal === "teacher" && (
        <AddTeacherModal onClose={() => setModal(null)} onAdded={refresh} />
      )}
      {modal === "class" && (
        <AddClassModal
          teachers={teachers}
          onClose={() => setModal(null)}
          onAdded={refresh}
        />
      )}
    </>
  );
}
