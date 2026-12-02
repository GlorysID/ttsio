"use client";

import * as React from "react";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { MODULE_GRADE_OPTIONS } from "@/lib/grades";
import { Textarea } from "@/components/ui/Textarea";
import { generateLayout, normalizeAnswer } from "@/lib/crossword";
import { unwrap } from "@/lib/action-result";
import {
  DifficultyToggle,
  EDITOR_CARD,
  EDITOR_TITLE,
  EditorHeader,
  GridPreviewCard,
  Stepper,
  WordsCard,
} from "@/components/teacher/ModuleEditorParts";
import {
  deleteModule,
  publishModule,
  regenerateGrid,
  unpublishModule,
  updateModule,
} from "@/features/modules/actions";
import { updateModuleSettings } from "@/app/(teacher)/portal/modul/[id]/actions";

/* ------------------------------------------------------------------ *
 * Props (serialised by the RSC page)
 * ------------------------------------------------------------------ */

export interface ModuleEditWord {
  id: string;
  answer: string;
  display: string | null;
  clue: string;
  direction: string;
  row: number;
  col: number;
  number: number;
  source: string;
}

export interface ModuleEditData {
  id: string;
  title: string;
  description: string | null;
  subject: string;
  gradeLevel: string;
  topic: string;
  category: string | null;
  difficulty: string;
  status: string;
  kkm: number;
  layoutJson: string;
  words: ModuleEditWord[];
}

interface EditableWord {
  id: string;
  answer: string;
  clue: string;
  direction: "across" | "down";
  row: number;
  col: number;
  number: number;
}

interface PreviewLayout {
  width: number;
  height: number;
  cells: { row: number; col: number; letter: string }[];
  words: { row: number; col: number; number: number }[];
}

/* ------------------------------------------------------------------ *
 * Helpers
 * ------------------------------------------------------------------ */

function parseLayout(json: string): PreviewLayout {
  try {
    const raw = JSON.parse(json) as Partial<PreviewLayout>;
    return {
      width: Number(raw.width) || 0,
      height: Number(raw.height) || 0,
      cells: Array.isArray(raw.cells) ? raw.cells : [],
      words: Array.isArray(raw.words) ? raw.words : [],
    };
  } catch {
    return { width: 0, height: 0, cells: [], words: [] };
  }
}

function toEditable(w: ModuleEditWord): EditableWord {
  return {
    id: w.id,
    answer: w.answer,
    clue: w.clue,
    direction: w.direction.toLowerCase() === "down" ? "down" : "across",
    row: w.row,
    col: w.col,
    number: w.number,
  };
}

function freshSeed(): number {
  return Math.floor((Date.now() % 1_000_000) / 3) + 1;
}

function message(err: unknown): string {
  return err instanceof Error ? err.message : "Terjadi kesalahan. Coba lagi.";
}

/* ------------------------------------------------------------------ *
 * Main editor
 * ------------------------------------------------------------------ */

export function ModuleEditClient({ module }: { module: ModuleEditData }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const [confirmDelete, setConfirmDelete] = React.useState(false);
  const [confirmUnpublish, setConfirmUnpublish] = React.useState(false);
  const [title, setTitle] = React.useState(module.title);
  const [description, setDescription] = React.useState(module.description ?? "");
  const [subject, setSubject] = React.useState(module.subject);
  const [gradeLevel, setGradeLevel] = React.useState(module.gradeLevel);
  const [difficulty, setDifficulty] = React.useState<
    "EASY" | "MEDIUM" | "HARD"
  >(
    module.difficulty === "EASY" || module.difficulty === "HARD"
      ? module.difficulty
      : "MEDIUM",
  );
  const [kkm, setKkm] = React.useState(String(module.kkm));

  const [words, setWords] = React.useState<EditableWord[]>(
    module.words.map(toEditable),
  );
  const [preview, setPreview] = React.useState<PreviewLayout>(() =>
    parseLayout(module.layoutJson),
  );
  const [wordsDirty, setWordsDirty] = React.useState(false);
  const [unplaced, setUnplaced] = React.useState<string[]>([]);

  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  const isPublished = module.status === "PUBLISHED";

  /* ── Local editing ─────────────────────────────────────────────────── */

  function patchWord(index: number, patch: Partial<EditableWord>) {
    setWords((prev) =>
      prev.map((w, i) => (i === index ? { ...w, ...patch } : w)),
    );
    setWordsDirty(true);
  }

  function removeWord(index: number) {
    setWords((prev) => prev.filter((_, i) => i !== index));
    setWordsDirty(true);
  }

  function addWord() {
    setWords((prev) => [
      ...prev,
      {
        id: `new-${prev.length}-${prev.reduce((s, w) => s + w.answer.length, 0)}`,
        answer: "",
        clue: "",
        direction: "across" as const,
        row: 0,
        col: 0,
        number: prev.length + 1,
      },
    ]);
    setWordsDirty(true);
  }

  /* ── Validation ────────────────────────────────────────────────────── */

  function validWords(): EditableWord[] {
    return words.filter(
      (w) => normalizeAnswer(w.answer).length > 0 && w.clue.trim().length > 0,
    );
  }

  function validate(): string | null {
    if (!title.trim()) return "Judul modul tidak boleh kosong.";
    if (!subject.trim()) return "Mata pelajaran tidak boleh kosong.";
    if (!gradeLevel.trim()) return "Tingkat kelas tidak boleh kosong.";

    const kkmValue = Number(kkm);
    if (!Number.isInteger(kkmValue) || kkmValue < 0 || kkmValue > 100) {
      return "KKM harus bilangan bulat antara 0–100.";
    }

    const valid = validWords();
    if (valid.length < 3) {
      return "Minimal 3 kata yang punya jawaban dan petunjuk.";
    }
    return null;
  }

  function buildLayout() {
    const valid = validWords();
    const layout = generateLayout(
      valid.map((w) => ({ answer: w.answer, clue: w.clue.trim() })),
      { seed: freshSeed(), maxRetries: 60, allowUnplaced: true },
    );
    if (layout.words.length < 3) {
      throw new Error(
        "Kata tidak berhasil disusun menjadi grid. Periksa kembali jawaban (panjang 3–15 huruf, tanpa angka).",
      );
    }
    return layout;
  }

  /* ── Actions ───────────────────────────────────────────────────────── */

  function persistPending(): Promise<void> {
    const layout = buildLayout();
    // Send the real DB id of each existing word so the server updates it in place
    // (even when its answer was edited) and students' in-flight answers keep scoring.
    const pool = validWords().filter((w) => !w.id.startsWith("new-"));
    const placed = layout.words.map((w) => {
      const i = pool.findIndex((e) => normalizeAnswer(e.answer) === w.answer);
      return {
        id: i >= 0 ? pool.splice(i, 1)[0].id : undefined,
        answer: w.answer,
        display: w.display,
        clue: w.clue?.trim() || w.answer,
        direction: w.direction,
        row: w.row,
        col: w.col,
        number: w.number,
        source: "MANUAL" as const,
      };
    });

    setPreview({
      width: layout.width,
      height: layout.height,
      cells: layout.cells,
      words: layout.words.map((w) => ({
        row: w.row,
        col: w.col,
        number: w.number,
      })),
    });

    return updateModule(module.id, {
      title: title.trim(),
      description: description.trim(),
      subject: subject.trim(),
      gradeLevel: gradeLevel.trim(),
      difficulty,
      layout: {
        width: layout.width,
        height: layout.height,
        cells: layout.cells,
        words: placed,
      },
      words: placed,
    }).then((r) => {
      unwrap(r);
      setWordsDirty(false);
      setUnplaced(layout.unplaced.map((u) => u.answer));
    });
  }

  function handleSave() {
    const problem = validate();
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    setNotice(null);

    startTransition(async () => {
      try {
        if (wordsDirty) {
          await persistPending();
        } else {
          unwrap(
            await updateModule(module.id, {
              title: title.trim(),
              description: description.trim(),
              subject: subject.trim(),
              gradeLevel: gradeLevel.trim(),
              difficulty,
            }),
          );
        }

        unwrap(
          await updateModuleSettings(module.id, {
            kkm: Number(kkm),
          }),
        );

        setNotice("Perubahan tersimpan.");
        router.refresh();
      } catch (err) {
        setError(message(err));
      }
    });
  }

  function handleRegenerate() {
    setError(null);
    setNotice(null);

    startTransition(async () => {
      try {
        if (wordsDirty) await persistPending();

        const result = unwrap(await regenerateGrid(module.id, freshSeed()));
        const layout = result.layout as Partial<PreviewLayout>;
        setUnplaced(result.unplaced);
        setPreview({
          width: Number(layout.width) || 0,
          height: Number(layout.height) || 0,
          cells: Array.isArray(layout.cells) ? layout.cells : [],
          words: Array.isArray(layout.words) ? layout.words : [],
        });
        setNotice("Grid berhasil disusun ulang.");
        router.refresh();
      } catch (err) {
        setError(message(err));
      }
    });
  }

  function handlePublish() {
    setError(null);
    setNotice(null);
    startTransition(async () => {
      try {
        unwrap(await publishModule(module.id));
        setNotice("Modul berhasil diterbitkan.");
        router.refresh();
      } catch (err) {
        setError(message(err));
      }
    });
  }

  function handleUnpublish() {
    setError(null);
    setNotice(null);
    startTransition(async () => {
      try {
        unwrap(await unpublishModule(module.id));
        setNotice("Modul dikembalikan ke draf. Siswa tidak lagi melihatnya.");
        router.refresh();
      } catch (err) {
        setError(message(err));
      }
    });
  }

  function handleDelete() {
    setError(null);
    startTransition(async () => {
      try {
        unwrap(await deleteModule(module.id));
        router.push("/portal/modul");
      } catch (err) {
        setError(message(err));
      }
    });
  }

  /* ── Render ────────────────────────────────────────────────────────── */

  const hasGrid = preview.cells.length > 0;
  const steps = [
    { label: "Detail Modul", state: "done" },
    { label: "Input Kata & Petunjuk", state: wordsDirty ? "active" : "done" },
    { label: "Susunan Grid TTS", state: hasGrid && !wordsDirty ? "done" : "active" },
    { label: "Aturan & Rilis", state: isPublished ? "done" : "active" },
  ] as const;

  return (
    <div className="space-y-5">
      <EditorHeader
        crumb="Portal / Modul / Edit Modul"
        title="Editor & Generator Teka-Teki Silang"
        actions={
          <>
            <Button href="/portal/modul" variant="outline" size="sm">
              Kembali ke Modul
            </Button>
            <Button variant="outline" size="sm" disabled={pending} onClick={handleSave}>
              {isPublished ? "Simpan Perubahan" : "Simpan Draft"}
            </Button>
            {isPublished ? (
              <Button variant="outline" size="sm" disabled={pending} onClick={() => setConfirmUnpublish(true)}>
                Kembalikan ke draf
              </Button>
            ) : (
              <>
                {wordsDirty && <span className="text-xs font-semibold text-ink-secondary">Simpan perubahan dulu</span>}
                <Button size="sm" disabled={pending || wordsDirty} onClick={handlePublish}>
                  Publikasikan Modul
                </Button>
              </>
            )}
          </>
        }
      />

      {error && (
        <div role="alert" className="rounded-md border border-danger-500 bg-danger-50 px-4 py-3 text-sm font-semibold text-danger-500">
          {error}
        </div>
      )}
      {notice && (
        <div role="status" className="rounded-md border border-teal-500 bg-teal-50 px-4 py-3 text-sm font-semibold text-teal-700">
          {notice}
        </div>
      )}

      <Stepper steps={steps.map((s) => ({ ...s }))} />

      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={isPublished ? "teal" : "neutral"}>
          {isPublished ? "Terbit" : "Draft"}
        </Badge>
        <Badge tone="gold">KKM {kkm || "–"}</Badge>
        <Badge tone="purple">{module.topic}</Badge>
        {wordsDirty && <Badge tone="danger">Belum disimpan</Badge>}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.35fr_1.15fr]">
        <div className="space-y-5">
          <section className={EDITOR_CARD}>
            <h2 className={`${EDITOR_TITLE} mb-3.5`}>Detail Modul Pembelajaran</h2>
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <Input label="Judul Modul TTS" value={title} onChange={(e) => setTitle(e.target.value)} disabled={pending} />
                <Input label="Mata Pelajaran" value={subject} onChange={(e) => setSubject(e.target.value)} disabled={pending} />
              </div>
              <Select
                label="Tingkat Kelas"
                value={gradeLevel}
                onChange={(e) => setGradeLevel(e.target.value)}
                disabled={pending}
                options={
                  MODULE_GRADE_OPTIONS.some((o) => o.value === gradeLevel)
                    ? MODULE_GRADE_OPTIONS
                    : [{ value: gradeLevel, label: gradeLevel }, ...MODULE_GRADE_OPTIONS]
                }
              />
              <Textarea label="Deskripsi" value={description} onChange={(e) => setDescription(e.target.value)} rows={2} disabled={pending} />
              <Input label="KKM" type="number" min={0} max={100} value={kkm} onChange={(e) => setKkm(e.target.value)} disabled={pending || isPublished} hint={isPublished ? "Kembalikan ke draf untuk mengubah KKM." : "Nilai kelulusan minimal (0–100)"} />
              <DifficultyToggle value={difficulty} onChange={setDifficulty} disabled={pending} />
            </div>
          </section>

          <WordsCard
            words={words}
            layout={preview}
            disabled={pending || isPublished}
            onChange={patchWord}
            onDelete={removeWord}
            onAdd={addWord}
            hint={
              isPublished
                ? "Kembalikan ke draf untuk mengubah kata."
                : wordsDirty
                  ? "Daftar kata berubah — grid akan disusun ulang saat disimpan."
                  : null
            }
          />
        </div>

        <div className="space-y-5">
          <GridPreviewCard
            layout={preview}
            badge={
              hasGrid && (
                <span className="rounded-pill bg-teal-50 px-2 py-[3px] text-[10px] font-extrabold text-teal-500">
                  Tersusun Otomatis
                </span>
              )
            }
            footer={
              <Button
                variant="outline"
                size="sm"
                fullWidth
                disabled={pending || isPublished}
                onClick={handleRegenerate}
                leftIcon={<RefreshCw className="size-4" />}
              >
                Acak Ulang Grid
              </Button>
            }
          >
            {unplaced.length > 0 && (
              <p className="mt-3 text-xs font-semibold text-gold-600" role="alert">
                {unplaced.length} kata tidak muat di grid:{" "}
                {unplaced.join(", ")}.
              </p>
            )}
          </GridPreviewCard>
          <Button
            variant="danger"
            size="sm"
            disabled={pending}
            onClick={() => setConfirmDelete(true)}
            leftIcon={<Trash2 className="size-4" />}
          >
            Hapus Modul
          </Button>
        </div>
      </div>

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

      <ConfirmDialog
        open={confirmDelete}
        title="Hapus modul ini?"
        description="Hapus modul ini beserta semua kata dan percobaannya? Tindakan ini tidak bisa dibatalkan."
        confirmLabel="Ya, hapus"
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => {
          setConfirmDelete(false);
          handleDelete();
        }}
      />
    </div>
  );
}
