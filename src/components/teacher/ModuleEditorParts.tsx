import * as React from "react";
import { Check, Plus, Trash2 } from "lucide-react";
import { normalizeAnswer } from "@/lib/crossword";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { PageHeader } from "@/components/ui/PageHeader";

/** Shared presentational pieces for the create/edit module editors (mockup "Editor & Generator TTS"). */

export interface GridLayout {
  width: number;
  height: number;
  cells: { row: number; col: number; letter: string }[];
  words: {
    row: number;
    col: number;
    number: number;
    direction?: string;
    answer?: string;
  }[];
}

export const EDITOR_CARD =
  "rounded-xl border border-line bg-surface p-6 shadow-sm";
export const EDITOR_TITLE =
  "text-[15px] font-extrabold tracking-wide text-ink uppercase";

export function EditorHeader({
  crumb,
  title,
  actions,
}: {
  crumb: string;
  title: string;
  actions: React.ReactNode;
}) {
  return (
    <div>
      <p className="mb-1 text-xs font-bold tracking-wide text-ink-secondary uppercase">
        {crumb}
      </p>
      <PageHeader
        title={title}
        actions={<div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
      />
    </div>
  );
}

export function Stepper({
  steps,
}: {
  steps: { label: string; state: "done" | "active" | "todo" }[];
}) {
  return (
    <ol className="flex flex-wrap items-center gap-2 sm:gap-4">
      {steps.map((s, i) => (
        <li
          key={s.label}
          aria-current={s.state === "active" ? "step" : undefined}
          className={`inline-flex items-center gap-1 rounded-pill border px-4 py-1.5 text-[13px] ${
            s.state === "done"
              ? "border-[#A7F3D0] bg-teal-50 font-bold text-teal-500"
              : s.state === "active"
                ? "border-brand-100 bg-brand-50 font-extrabold text-brand-500"
                : "border-line bg-page font-bold text-ink-secondary"
          }`}
        >
          {s.state === "done" && <Check className="size-3.5" aria-hidden="true" />}
          {i + 1}. {s.label}
        </li>
      ))}
    </ol>
  );
}

export function DifficultyToggle({
  value,
  onChange,
  disabled,
}: {
  value: "EASY" | "MEDIUM" | "HARD";
  onChange: (v: "EASY" | "MEDIUM" | "HARD") => void;
  disabled?: boolean;
}) {
  const opts = [
    ["EASY", "Mudah"],
    ["MEDIUM", "Sedang"],
    ["HARD", "Sulit"],
  ] as const;
  return (
    <div
      role="group"
      aria-label="Tingkat kesulitan"
      className="inline-flex rounded-pill bg-line p-1"
    >
      {opts.map(([key, label]) => (
        <button
          key={key}
          type="button"
          disabled={disabled}
          aria-pressed={value === key}
          onClick={() => onChange(key)}
          className={`rounded-pill px-[18px] py-1.5 text-[13px] font-bold transition ${
            value === key
              ? "bg-surface text-ink shadow-[0_2px_6px_rgba(0,0,0,0.06)]"
              : "text-ink-secondary hover:text-ink"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

/** Words/clues list, mockup "DAFTAR KATA KUNCI & PETUNJUK". Rows stay editable. */
export function WordsCard({
  words,
  layout,
  onChange,
  onDelete,
  onAdd,
  headerExtra,
  hint,
  disabled,
}: {
  words: { answer: string; clue: string }[];
  layout: GridLayout | null;
  onChange: (i: number, patch: { answer?: string; clue?: string }) => void;
  onDelete: (i: number) => void;
  onAdd: () => void;
  headerExtra?: React.ReactNode;
  hint?: string | null;
  disabled?: boolean;
}) {
  const placed = new Map<string, { direction?: string; number: number }>();
  layout?.words.forEach((w) => {
    if (w.answer) placed.set(normalizeAnswer(w.answer), w);
  });

  return (
    <section className={EDITOR_CARD} aria-label="Daftar kata kunci dan petunjuk">
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
        <h2 className={EDITOR_TITLE}>
          Daftar Kata Kunci &amp; Petunjuk ({words.length} terdaftar)
        </h2>
        <div className="flex gap-2">
          {headerExtra}
          <Button size="sm" onClick={onAdd} disabled={disabled} leftIcon={<Plus className="size-3.5" />}>
            Tambah kata
          </Button>
        </div>
      </div>
      {hint && (
        <p className="mb-3 text-xs font-semibold text-gold-600">{hint}</p>
      )}
      {words.length === 0 ? (
        <div className="rounded-md border border-dashed border-line bg-page px-4 py-6 text-center text-sm text-ink-secondary">
          Belum ada kata. Tambahkan minimal 3 kata atau gunakan Generator Gemini AI.
        </div>
      ) : (
        <div className="space-y-2.5">
          {words.map((w, i) => {
            const p = placed.get(normalizeAnswer(w.answer));
            return (
              <div
                key={i}
                className="flex items-start gap-2 rounded-[12px] border border-line bg-page px-3 py-3"
              >
                <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-[minmax(0,10rem)_1fr]">
                  <div>
                    <Input
                      type="text"
                      value={w.answer}
                      disabled={disabled}
                      onChange={(e) =>
                        onChange(i, { answer: e.target.value.toUpperCase() })
                      }
                      placeholder="JAWABAN"
                      aria-label={`Jawaban kata ${i + 1}`}
                      className="h-9 rounded-sm border-[1.5px] border-line-strong bg-surface px-2.5 font-display text-[13px] font-extrabold uppercase"
                    />
                    {p && (
                      <span className="mt-1.5 inline-block rounded-pill bg-teal-50 px-2 py-0.5 text-[10px] font-extrabold text-teal-500 uppercase">
                        {p.direction === "down" ? "Menurun" : "Mendatar"} #
                        {p.number}
                      </span>
                    )}
                  </div>
                  <Input
                    type="text"
                    value={w.clue}
                    disabled={disabled}
                    onChange={(e) => onChange(i, { clue: e.target.value })}
                    placeholder="Petunjuk/definisi…"
                    aria-label={`Petunjuk kata ${i + 1}`}
                    className="h-9 rounded-sm border border-line bg-surface px-2.5 text-[13px]"
                  />
                </div>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onDelete(i)}
                  aria-label={`Hapus kata ${i + 1}`}
                  className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md text-ink-muted transition hover:bg-danger-50 hover:text-danger-500"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

/** Wooden-board grid preview, mockup "PRATINJAU GENERATOR". Intersections highlighted. */
export function GridPreviewCard({
  layout,
  badge,
  footer,
  children,
}: {
  layout: GridLayout | null;
  badge?: React.ReactNode;
  footer?: React.ReactNode;
  children?: React.ReactNode;
}) {
  const ok = !!layout && layout.width > 0 && layout.height > 0 && layout.cells.length > 0;
  const cellMap = new Map<string, string>();
  const numberMap = new Map<string, number>();
  const hits = new Map<string, number>();
  if (ok) {
    layout.cells.forEach((c) => cellMap.set(`${c.row},${c.col}`, c.letter));
    layout.words.forEach((w) => {
      numberMap.set(`${w.row},${w.col}`, w.number);
      if (!w.answer) return;
      const len = normalizeAnswer(w.answer).length;
      for (let k = 0; k < len; k++) {
        const key =
          w.direction === "down" ? `${w.row + k},${w.col}` : `${w.row},${w.col + k}`;
        hits.set(key, (hits.get(key) ?? 0) + 1);
      }
    });
  }
  const size = ok
    ? Math.max(22, Math.min(40, Math.floor(340 / Math.max(layout.width, layout.height))))
    : 0;
  const filledCount = ok ? cellMap.size : 0;
  const usage = ok ? Math.round((filledCount / (layout.width * layout.height)) * 100) : 0;

  return (
    <section className={EDITOR_CARD} aria-label="Pratinjau grid">
      <div className="mb-3.5 flex items-center justify-between gap-2">
        <h2 className={EDITOR_TITLE}>
          Pratinjau Grid{ok ? ` (${layout.width} x ${layout.height})` : ""}
        </h2>
        {badge}
      </div>

      {ok ? (
        <div className="mb-4 flex items-center justify-center overflow-auto rounded-[20px] bg-board p-5 shadow-[inset_0_3px_8px_rgba(0,0,0,0.25)]">
          <div
            className="grid gap-[3px]"
            style={{
              gridTemplateColumns: `repeat(${layout.width}, ${size}px)`,
              gridTemplateRows: `repeat(${layout.height}, ${size}px)`,
            }}
            role="img"
            aria-label={`Pratinjau grid TTS ${layout.width} kali ${layout.height}`}
          >
            {Array.from({ length: layout.height }, (_, row) =>
              Array.from({ length: layout.width }, (_, col) => {
                const key = `${row},${col}`;
                const letter = cellMap.get(key);
                if (letter === undefined) return <div key={key} />;
                const cross = (hits.get(key) ?? 0) > 1;
                const num = numberMap.get(key);
                return (
                  <div
                    key={key}
                    className={`relative flex items-center justify-center rounded-[5px] font-display text-[13px] font-extrabold shadow-[0_1px_3px_rgba(0,0,0,0.15)] ${
                      cross
                        ? "border-[1.5px] border-[#F59E0B] bg-gold-50 text-[#B45309]"
                        : "bg-surface text-[#231F1C]"
                    }`}
                  >
                    {num ? (
                      <span className="absolute top-0 left-[2px] text-[8px] leading-none font-extrabold text-brand-500">
                        {num}
                      </span>
                    ) : null}
                    {letter}
                  </div>
                );
              }),
            )}
          </div>
        </div>
      ) : (
        <div className="mb-4 rounded-md border border-dashed border-line bg-page px-4 py-8 text-center text-sm text-ink-secondary">
          Grid akan muncul setelah minimal 3 kata lengkap (jawaban + petunjuk).
        </div>
      )}

      {ok && (
        <div className="mb-3 space-y-0.5 text-[13px] text-ink-secondary">
          <p className="font-bold text-teal-500">
            ✓ {layout.words.length} kata tersusun saling berpotongan
          </p>
          <p>Kapasitas Grid: {usage}% Terpakai</p>
        </div>
      )}
      {footer}
      {children}
    </section>
  );
}
