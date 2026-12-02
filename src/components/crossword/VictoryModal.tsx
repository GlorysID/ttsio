"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { Flame, RotateCcw, Trophy } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/utils/cn";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface VictoryResult {
  /** 0–100 percentage of correctly solved words. */
  scorePercent: number;
  /** XP earned this round. */
  xpEarned: number;
  /** Elapsed seconds. */
  timeSeconds: number;
  /** How many words were solved correctly. */
  wordsSolved: number;
  /** Total words in the puzzle. */
  totalWords: number;
  /** Current daily streak (days). */
  streak: number;
  /** Reached the module's KKM. */
  passed: boolean;
  /** First pass of this module (earns XP). */
  firstPass: boolean;
}

export interface VictoryModalProps {
  open: boolean;
  result: VictoryResult;
  moduleTitle?: string;
  onContinue: () => void;
  onRetry: () => void;
  onClose: () => void;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function padTwo(n: number): string {
  return String(Math.floor(n)).padStart(2, "0");
}

function formatTime(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${padTwo(m)}:${padTwo(s)}`;
}

function gradeLabel(pct: number): { label: string; tone: string } {
  if (pct >= 90) return { label: "Luar Biasa!", tone: "text-teal-600" };
  if (pct >= 70) return { label: "Bagus!", tone: "text-brand-600" };
  if (pct >= 50) return { label: "Lumayan!", tone: "text-gold-600" };
  return { label: "Terus Berlatih!", tone: "text-ink-secondary" };
}

// ─── Stat item ────────────────────────────────────────────────────────────────

function StatItem({
  icon,
  label,
  value,
  accent,
}: {
  icon?: React.ReactNode;
  label: string;
  value: React.ReactNode;
  accent: string;
}) {
  return (
    <div className="flex flex-col items-center gap-1">
      <span className={cn("flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide", accent)}>
        {icon}
        {label}
      </span>
      <span className={cn("font-display text-2xl font-extrabold", accent)}>
        {value}
      </span>
    </div>
  );
}

// ─── Component ────────────────────────────────────────────────────────────────

export function VictoryModal({
  open,
  result,
  moduleTitle,
  onContinue,
  onRetry,
  onClose,
}: VictoryModalProps) {
  const { scorePercent, xpEarned, timeSeconds, wordsSolved, totalWords, streak, passed, firstPass } = result;
  const { label: grade } = gradeLabel(scorePercent);
  const isPerfect = scorePercent >= 100;

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title={undefined}
      className="overflow-hidden !rounded-lg border-2 border-brand-100"
    >
      <div className="flex flex-col items-center pb-2 pt-1 text-center">
        <motion.div
          initial={{ scale: 0.4, rotate: -12, opacity: 0 }}
          animate={{ scale: 1, rotate: 0, opacity: 1 }}
          transition={{ type: "spring", stiffness: 280, damping: 22, delay: 0.05 }}
          className="mb-4 flex size-20 items-center justify-center rounded-full bg-gradient-to-br from-gold-50 to-gold-100 shadow-[0_10px_24px_rgba(245,158,11,0.3)]"
          aria-hidden="true"
        >
          <Trophy className="size-10 text-gold-600" />
        </motion.div>

        <Badge tone={isPerfect ? "gold" : "brand"} eyebrow>
          {isPerfect ? "Puzzle selesai 100%" : `Nilai ${scorePercent}%`}
        </Badge>
        <h2 className="mt-3 font-display text-[26px] font-black text-ink">
          {grade}
        </h2>
        <p className="mb-5 mt-1.5 text-sm text-ink-secondary">
          {wordsSolved} dari {totalWords} kata benar
          {moduleTitle ? (
            <>
              {" "}pada topik <strong className="text-ink">{moduleTitle}</strong>
            </>
          ) : null}
          {" "}· waktu {formatTime(timeSeconds)}
        </p>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="mb-6 w-full rounded-2xl border-[1.5px] border-brand-100 bg-brand-50 p-4"
        >
          <div className="grid grid-cols-3 divide-x divide-brand-100">
            <StatItem label="Hadiah XP" value={`+${xpEarned}`} accent="text-brand-500" />
            <StatItem
              icon={<Flame className="size-4" />}
              label="Streak Harian"
              value={`${streak} Hari`}
              accent="text-gold-600"
            />
            <StatItem label="Akurasi" value={`${scorePercent}%`} accent="text-teal-500" />
          </div>
          {xpEarned === 0 && (!passed || !firstPass) && (
            <p className="mt-3 text-xs text-ink-secondary">
              {passed ? "XP modul ini sudah didapat." : "Belum mencapai KKM — XP diberikan saat lulus."}
            </p>
          )}
        </motion.div>

        <div className="flex w-full flex-col gap-2.5">
          <Button variant="primary" size="lg" fullWidth onClick={onContinue} rightIcon={<span aria-hidden="true">›</span>}>
            Lanjut
          </Button>
          <div className="grid grid-cols-2 gap-2.5">
            <Link
              href="/peringkat"
              className="inline-flex items-center justify-center gap-1.5 rounded-pill border border-line bg-surface px-4 py-2.5 text-[13px] font-extrabold text-ink transition-colors hover:bg-page"
            >
              <Trophy className="size-3.5" aria-hidden="true" />
              Lihat Peringkat
            </Link>
            <Button variant="outline" size="sm" onClick={onRetry} leftIcon={<RotateCcw className="size-3.5" />}>
              Ulangi
            </Button>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose}>
            Tutup
          </Button>
        </div>
      </div>
    </Modal>
  );
}
