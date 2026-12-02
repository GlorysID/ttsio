"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Sparkles, Rocket } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Select } from "@/components/ui/Select";
import { Modal } from "@/components/ui/Modal";
import { saveDraftModule, publishModule } from "@/features/modules/actions";
import { MODULE_GRADE_OPTIONS } from "@/lib/grades";
import { unwrap } from "@/lib/action-result";
import { generateLayout, normalizeAnswer } from "@/lib/crossword";
import {
  DifficultyToggle,
  EDITOR_CARD,
  EDITOR_TITLE,
  EditorHeader,
  GridPreviewCard,
  Stepper,
  WordsCard,
  type GridLayout,
} from "@/components/teacher/ModuleEditorParts";

type Difficulty = "EASY" | "MEDIUM" | "HARD";

interface WordDraft {
  answer: string;
  clue: string;
}

interface GenerateResponse {
  ok: boolean;
  source: string;
  module: { title: string; description: string; words: WordDraft[] };
  warnings: string[];
}

const LOADING_MESSAGES = [
  "Mengakses silabus & kurikulum…",
  "Menemukan kata kunci saling berpotongan…",
  "Merumuskan petunjuk edukatif menantang…",
  "Memeriksa petunjuk…",
  "Hampir selesai…",
];

const SUBJECTS = [
  "IPS",
  "IPA Biologi",
  "IPA Fisika",
  "Sejarah",
  "Bahasa Indonesia",
  "Matematika",
  "PKn",
  "Lainnya",
];


const QUICK_TOPICS = [
  { label: "Sistem Peredaran Darah", topic: "Sistem Peredaran Darah Manusia", subject: "IPA Biologi", grade: "Kelas VIII" },
  { label: "Ibukota Asia Tenggara", topic: "Ibukota & Geografi Asia Tenggara", subject: "IPS", grade: "Kelas VII" },
  { label: "Tata Surya & Atmosfer", topic: "Tata Surya & Lapisan Atmosfer", subject: "IPA Fisika", grade: "Kelas VII" },
  { label: "Tokoh Kemerdekaan", topic: "Tokoh & Peristiwa Proklamasi 1945", subject: "Sejarah", grade: "Kelas VIII" },
];

const emptyRows = (): WordDraft[] =>
  Array.from({ length: 3 }, () => ({ answer: "", clue: "" }));

export function CreateModuleForm() {
  const router = useRouter();

  // Module details
  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [subject, setSubject] = React.useState("IPS");
  const [grade, setGrade] = React.useState("Kelas VII");
  const [difficulty, setDifficulty] = React.useState<Difficulty>("MEDIUM");
  const [topic, setTopic] = React.useState("");
  const [words, setWords] = React.useState<WordDraft[]>(emptyRows);
  const [seed, setSeed] = React.useState(1);

  // AI modal
  const [modalOpen, setModalOpen] = React.useState(false);
  const [aiTopic, setAiTopic] = React.useState("");
  const [aiSubject, setAiSubject] = React.useState("IPS");
  const [aiGrade, setAiGrade] = React.useState("Kelas VII");
  const [aiDifficulty, setAiDifficulty] = React.useState<Difficulty>("MEDIUM");
  const [aiCount, setAiCount] = React.useState(10);
  const [generating, setGenerating] = React.useState(false);
  const [msgIndex, setMsgIndex] = React.useState(0);
  const [aiError, setAiError] = React.useState<string | null>(null);
  const [aiNote, setAiNote] = React.useState<string | null>(null);

  // Save state
  const [saving, setSaving] = React.useState<"draft" | "publish" | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  // Draft already created by a previous attempt; `sig` is the payload it was saved with.
  const [draft, setDraft] = React.useState<{ id: string; sig: string } | null>(null);

  React.useEffect(() => {
    if (!generating) return;
    const id = window.setInterval(() => setMsgIndex((i) => i + 1), 1500);
    return () => window.clearInterval(id);
  }, [generating]);

  // Live grid built from the CURRENT word list; the exact same layout is saved.
  const deferredWords = React.useDeferredValue(words);
  const validWords = React.useMemo(
    () =>
      deferredWords.filter(
        (w) => normalizeAnswer(w.answer).length > 0 && w.clue.trim().length > 0,
      ),
    [deferredWords],
  );
  const layout = React.useMemo(() => {
    if (validWords.length < 3) return null;
    const l = generateLayout(
      validWords.map((w) => ({
        answer: normalizeAnswer(w.answer),
        clue: w.clue.trim(),
      })),
      { seed, maxRetries: 60, allowUnplaced: true },
    );
    return l.words.length >= 3 ? l : null;
  }, [validWords, seed]);

  const unplaced = layout?.unplaced ?? [];

  // Seed the generator with the form's current subject and grade, not a fixed default.
  function openGenerator() {
    setAiError(null);
    setAiSubject(subject.trim() || "IPS");
    setAiGrade(grade);
    setModalOpen(true);
  }

  async function handleGenerate() {
    if (!aiTopic.trim()) return;
    setAiError(null);
    setGenerating(true);
    setMsgIndex(0);
    try {
      const res = await fetch("/api/ai/generate-module", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // Server worst case is ~120s (2 x 60s model timeouts).
        signal: AbortSignal.timeout(130_000),
        body: JSON.stringify({
          topic: aiTopic.trim(),
          subject: aiSubject,
          grade: aiGrade,
          difficulty: aiDifficulty,
          count: aiCount,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!json) throw new Error("Server AI mengirim respons yang tidak valid. Coba lagi.");
      if (!res.ok || !json.ok) {
        throw new Error(json.error ?? "Generasi gagal. Coba lagi.");
      }
      const data = json as GenerateResponse;
      // Keep a title the teacher already typed instead of overwriting it.
      if (!title.trim()) setTitle(data.module.title);
      setDescription(data.module.description ?? "");
      setWords(data.module.words.map((w) => ({ answer: w.answer, clue: w.clue })));
      setSubject(aiSubject);
      setGrade(aiGrade);
      setDifficulty(aiDifficulty);
      setTopic(aiTopic.trim());
      setSeed((s) => s + 1);
      setAiNote(
        data.source === "ai" || data.source === "AI"
          ? "Soal dibuat oleh Gemini AI. Periksa dan sunting bila perlu."
          : "AI sedang tidak tersedia, soal diambil dari template. Periksa dan sunting bila perlu.",
      );
      setModalOpen(false);
    } catch (err) {
      const timedOut = err instanceof DOMException && (err.name === "TimeoutError" || err.name === "AbortError");
      setAiError(
        timedOut
          ? "AI terlalu lama merespons. Coba lagi sebentar lagi."
          : err instanceof Error
            ? err.message
            : "Terjadi kesalahan. Coba lagi.",
      );
    } finally {
      setGenerating(false);
    }
  }

  async function handleSave(andPublish: boolean) {
    if (!title.trim()) {
      setError("Judul modul tidak boleh kosong.");
      return;
    }
    if (!subject.trim()) {
      setError("Mata pelajaran tidak boleh kosong.");
      return;
    }
    const current = words.filter(
      (w) => normalizeAnswer(w.answer).length > 0 && w.clue.trim().length > 0,
    );
    if (current.length < 3) {
      setError("Minimal 3 kata yang valid (jawaban + petunjuk).");
      return;
    }
    setError(null);
    setSaving(andPublish ? "publish" : "draft");
    try {
      // Rebuild from the current list so `cells` and `words` always agree.
      const l = generateLayout(
        current.map((w) => ({
          answer: normalizeAnswer(w.answer),
          clue: w.clue.trim(),
        })),
        { seed, maxRetries: 60, allowUnplaced: true },
      );
      if (l.words.length < 3) {
        throw new Error(
          "Kata tidak berhasil disusun menjadi grid (minimal 3). Periksa kembali jawaban (panjang 3–15 huruf, tanpa angka) dan coba lagi.",
        );
      }
      const placed = l.words.map((w) => ({
        answer: w.answer,
        display: w.display,
        clue: w.clue?.trim() || w.answer,
        direction: w.direction,
        row: w.row,
        col: w.col,
        number: w.number,
        source: "MANUAL" as const,
      }));
      const payload = {
        title: title.trim(),
        description: description.trim() || undefined,
        subject: subject.trim(),
        gradeLevel: grade,
        topic: topic.trim() || title.trim(),
        difficulty,
        kkm: 75,
        layout: { width: l.width, height: l.height, cells: l.cells, words: placed },
        words: placed,
      };
      // Retrying after a failed publish must reuse the draft, not create a duplicate.
      const sig = JSON.stringify(payload);
      let moduleId = draft?.sig === sig ? draft.id : null;
      if (!moduleId) {
        moduleId = unwrap(await saveDraftModule(payload)).moduleId;
        setDraft({ id: moduleId, sig });
      }
      if (andPublish) {
        unwrap(await publishModule(moduleId));
      }
      router.push("/portal/modul");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan modul.");
      setSaving(null);
    }
  }

  const hasDetails = !!title.trim() && !!subject.trim();
  const steps = [
    { label: "Detail Modul", state: hasDetails ? "done" : "active" },
    {
      label: "Input Kata & Petunjuk",
      state: validWords.length >= 3 ? "done" : hasDetails ? "active" : "todo",
    },
    {
      label: "Susunan Grid TTS",
      state: layout ? "done" : validWords.length >= 3 ? "active" : "todo",
    },
    { label: "Aturan & Rilis", state: layout ? "active" : "todo" },
  ] as const;

  const busy = saving !== null;

  return (
    <div className="space-y-5">
      <EditorHeader
        crumb="Portal / Buat Modul TTS Baru"
        title="Editor & Generator Teka-Teki Silang"
        actions={
          <>
            <Button variant="outline" size="sm" disabled={busy} onClick={() => handleSave(false)}>
              {saving === "draft" ? "Menyimpan…" : "Simpan Draft"}
            </Button>
            <Button size="sm" disabled={busy} onClick={() => handleSave(true)}>
              {saving === "publish" ? "Menerbitkan…" : "Publikasikan Modul"}
            </Button>
          </>
        }
      />

      <Stepper steps={steps.map((s) => ({ ...s }))} />

      {/* Gemini AI banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border-[1.5px] border-brand-100 bg-[linear-gradient(135deg,#FFF0EB_0%,#F5EEFE_50%,#E0F7FA_100%)] px-5 py-4 shadow-[0_4px_14px_rgba(240,93,56,0.08)]">
        <div className="flex items-center gap-3.5">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-[12px] bg-[linear-gradient(135deg,#F05D38_0%,#8B5CF6_100%)] text-white shadow-[0_4px_12px_rgba(240,93,56,0.3)]">
            <Sparkles className="size-5" />
          </span>
          <div>
            <span className="mb-0.5 inline-block rounded-pill bg-[linear-gradient(135deg,#F05D38_0%,#8B5CF6_100%)] px-2.5 py-1 text-[11px] font-black tracking-[0.06em] text-white">
              GENERATOR GEMINI AI
            </span>
            <p className="text-[15px] font-extrabold text-ink">
              Buat Soal &amp; Kisi-Kisi TTS Otomatis dengan AI
            </p>
            <p className="text-xs text-ink-secondary">
              Ketik topik kurikulum, biarkan Gemini AI menyusun kosakata
              berpotongan dan petunjuk edukatif menantang.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={openGenerator}
          className="inline-flex items-center gap-1.5 rounded-pill bg-[linear-gradient(135deg,#F05D38_0%,#7C3AED_100%)] px-5 py-2.5 text-[13.5px] font-extrabold text-white shadow-[0_4px_12px_rgba(124,58,237,0.25)] transition hover:-translate-y-0.5"
        >
          <Sparkles className="size-4" />
          Buka Generator Gemini
        </button>
      </div>

      {aiNote && (
        <p role="status" className="rounded-md border border-teal-100 bg-teal-50 px-4 py-2.5 text-sm font-semibold text-teal-700">
          {aiNote}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.35fr_1.15fr]">
        <div className="space-y-5">
          <section className={EDITOR_CARD}>
            <h2 className={`${EDITOR_TITLE} mb-3.5`}>Detail Modul Pembelajaran</h2>
            <div className="mb-3 grid gap-3 sm:grid-cols-2">
              <Input
                label="Judul Modul TTS"
                value={title}
                onChange={(e) => { setTitle(e.target.value); setError(null); }}
                disabled={busy}
              />
              <Input
                label="Mata Pelajaran"
                value={subject}
                onChange={(e) => { setSubject(e.target.value); setError(null); }}
                disabled={busy}
              />
            </div>
            <div className="mb-3 grid gap-3 sm:grid-cols-2">
              <Select
                label="Tingkat Kelas"
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                disabled={busy}
                options={MODULE_GRADE_OPTIONS}
              />
              <Input
                label="Topik"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                disabled={busy}
                placeholder={title || "Sama dengan judul"}
              />
            </div>
            <Textarea
              label="Deskripsi"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              disabled={busy}
            />
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <DifficultyToggle value={difficulty} onChange={setDifficulty} disabled={busy} />
              <span className="text-xs text-ink-secondary">KKM: 75%</span>
            </div>
          </section>

          <WordsCard
            words={words}
            layout={layout as GridLayout | null}
            disabled={busy}
            onChange={(i, patch) =>
              setWords((p) => p.map((w, idx) => (idx === i ? { ...w, ...patch } : w)))
            }
            onDelete={(i) => setWords((p) => p.filter((_, idx) => idx !== i))}
            onAdd={() => setWords((p) => [...p, { answer: "", clue: "" }])}
            headerExtra={
              <Button size="sm" onClick={openGenerator}>
                + Buat via AI
              </Button>
            }
          />
        </div>

        <div>
          <GridPreviewCard
            layout={layout as GridLayout | null}
            badge={
              layout && (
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
                onClick={() => setSeed((s) => s + 1)}
                disabled={!layout}
              >
                Acak Ulang Grid
              </Button>
            }
          >
            {unplaced.length > 0 && (
              <p className="mt-3 text-xs font-semibold text-gold-600" role="alert">
                {unplaced.length} kata tidak dapat masuk ke grid dan tidak akan disimpan:{" "}
                {unplaced.map((u) => u.answer).join(", ")}.
              </p>
            )}
          </GridPreviewCard>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-md border border-danger-500 bg-danger-50 px-4 py-3 text-sm font-semibold text-danger-500">
          {error}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => {
          if (!generating) setModalOpen(false);
        }}
        size="lg"
        title="Generator TTS dengan Gemini AI"
        description="Ketik topik, lalu biarkan Gemini AI menyusun kata dan petunjuk."
        footer={
          generating ? (
            <span className="text-sm font-bold text-ink-secondary">Sedang Memproses AI…</span>
          ) : (
            <>
              <Button variant="outline" size="sm" onClick={() => setModalOpen(false)}>
                Batal
              </Button>
              <button
                type="button"
                onClick={handleGenerate}
                disabled={!aiTopic.trim()}
                className="inline-flex items-center gap-1.5 rounded-pill bg-[linear-gradient(135deg,#F05D38_0%,#7C3AED_100%)] px-5 py-2.5 text-[13.5px] font-extrabold text-white shadow-[0_4px_12px_rgba(124,58,237,0.25)] transition hover:-translate-y-0.5 disabled:opacity-60"
              >
                <Rocket className="size-4" />
                Buat Soal &amp; Kunci Jawaban
              </button>
            </>
          )
        }
      >
        {generating ? (
          <div
            role="status"
            className="flex flex-col items-center gap-3 rounded-[16px] border-[1.5px] border-dashed border-brand-100 bg-[linear-gradient(135deg,#FFF9F6_0%,#F5EEFE_100%)] px-5 py-7 text-center"
          >
            <div className="size-11 animate-spin rounded-full border-[3.5px] border-brand-100 border-t-brand-500" />
            <p className="text-base font-extrabold text-ink">
              Gemini AI Sedang Merumuskan TTS…
            </p>
            <p className="text-[13px] font-bold text-brand-500">
              {LOADING_MESSAGES[msgIndex % LOADING_MESSAGES.length]}
            </p>
            {msgIndex >= 20 && (
              <p className="text-xs text-ink-secondary">
                Server AI sedang sibuk, ini bisa sampai 2 menit…
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <Input
                label="TOPIK PEMBELAJARAN ATAU BAB MATERI"
                value={aiTopic}
                maxLength={200}
                onChange={(e) => setAiTopic(e.target.value)}
                placeholder="Contoh: Sistem Peredaran Darah Manusia"
              />
              <p className="mt-2.5 text-[11.5px] font-bold text-ink-secondary uppercase">
                Pilih template topik cepat:
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {QUICK_TOPICS.map((q) => (
                  <button
                    key={q.label}
                    type="button"
                    onClick={() => {
                      setAiTopic(q.topic);
                      setAiSubject(q.subject);
                      setAiGrade(q.grade);
                    }}
                    className="rounded-pill border border-line-strong bg-page px-3 py-1.5 text-xs font-semibold text-ink-secondary transition hover:border-brand-500 hover:bg-brand-50 hover:text-brand-500"
                  >
                    {q.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid gap-3.5 sm:grid-cols-2">
              <Select
                label="Mata Pelajaran"
                value={aiSubject}
                onChange={(e) => setAiSubject(e.target.value)}
                options={(SUBJECTS.includes(aiSubject) ? SUBJECTS : [aiSubject, ...SUBJECTS]).map((s) => ({ value: s, label: s }))}
              />
              <Select
                label="Tingkat Kelas"
                value={aiGrade}
                onChange={(e) => setAiGrade(e.target.value)}
                options={MODULE_GRADE_OPTIONS}
              />
            </div>
            <div className="grid gap-3.5 sm:grid-cols-2">
              <Select
                label="Tingkat Kesulitan"
                value={aiDifficulty}
                onChange={(e) => setAiDifficulty(e.target.value as Difficulty)}
                options={[
                  { value: "EASY", label: "Mudah" },
                  { value: "MEDIUM", label: "Sedang" },
                  { value: "HARD", label: "Sulit" },
                ]}
              />
              <div>
                <label htmlFor="ai-count" className="mb-1.5 block text-[13px] font-bold text-ink">
                  Jumlah Kata: <span className="text-brand-500">{aiCount}</span>
                </label>
                <input
                  id="ai-count"
                  type="range"
                  min={8}
                  max={15}
                  value={aiCount}
                  onChange={(e) => setAiCount(Number(e.target.value))}
                  className="h-2 w-full cursor-pointer accent-brand-500"
                />
              </div>
            </div>
            {aiError && (
              <div role="alert" className="rounded-md border border-danger-500 bg-danger-50 px-4 py-3 text-sm font-semibold text-danger-500">
                {aiError}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
