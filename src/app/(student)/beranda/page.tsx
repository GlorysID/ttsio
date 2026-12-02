import Link from "next/link";
import { BookOpen, CalendarDays, CheckCircle2, Flame, Lock, Target } from "lucide-react";
import { requireUser } from "@/lib/auth-guards";
import { prisma } from "@/lib/db";
import { AppShell } from "@/components/student/AppShell";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { StatCard } from "@/components/ui/StatCard";
import {
  getLastPlayedModuleId,
  getShellStats,
  getStudentModules,
  getTodayChallenge,
  getTodayChallengeModuleIds,
} from "@/features/student/queries";
import { isModuleLocked } from "@/features/student/utils";

const DIFFICULTY_TONE: Record<string, "teal" | "gold" | "danger"> = {
  EASY: "teal",
  MEDIUM: "gold",
  HARD: "danger",
};

const DIFFICULTY_LABEL: Record<string, string> = {
  EASY: "Mudah",
  MEDIUM: "Sedang",
  HARD: "Sulit",
};

export default async function BerandaPage() {
  const session = await requireUser();
  const userId = session.user.id;

  const [{ shell, raw, name: userName }, modules, challenge, challengeIds, accuracyAgg] = await Promise.all([
    getShellStats(userId),
    getStudentModules(userId),
    getTodayChallenge(userId),
    getTodayChallengeModuleIds(userId),
    prisma.attempt.aggregate({
      where: { userId, status: "COMPLETED" },
      _avg: { accuracy: true },
    }),
  ]);

  const lastId = await getLastPlayedModuleId(
    userId,
    modules.map((m) => m.id),
  );
  const topic =
    modules.find((m) => m.id === lastId && m.status !== "locked") ??
    modules.find((m) => m.status === "current") ??
    modules[0] ??
    null;
  const topicProgress = Math.min(100, topic?.bestScore ?? 0);

  const accuracy = Math.round(accuracyAgg._avg.accuracy ?? 0);

  return (
    <AppShell active="home" userName={userName} stats={shell}>
      <div className="flex flex-col gap-8">
        <PageHeader
          title="Beranda"
          description={`Halo, ${userName}! Lanjutkan belajarmu hari ini.`}
        />

        {/* 1. Lanjutkan */}
        <section
          aria-label="Lanjutkan"
          className="rounded-lg border border-line bg-surface p-6 shadow-sm sm:p-8"
        >
          {topic ? (
            <div className="flex flex-col gap-5">
              <div>
                <p className="mb-1 text-xs font-extrabold tracking-wider text-purple-600">
                  LANJUTKAN
                </p>
                <h2 className="font-display text-2xl leading-tight font-extrabold text-ink sm:text-3xl">
                  {topic.title}
                </h2>
                <p className="mt-1 text-sm text-ink-secondary">
                  Tingkat kesulitan: {DIFFICULTY_LABEL[topic.difficulty] ?? topic.difficulty}
                  {" · "}
                  {topic.category ?? topic.subject}
                </p>
              </div>
              <ProgressBar
                value={topicProgress}
                tone="teal"
                label="Progres"
                showValue
                ariaLabel="Progres topik saat ini"
              />
              <div>
                <Button
                  href={`/main/${topic.id}`}
                  size="lg"
                  rightIcon={<span aria-hidden="true">&gt;</span>}
                >
                  Lanjut Bermain
                </Button>
              </div>
            </div>
          ) : (
            <EmptyState
              icon={<BookOpen />}
              title="Belum ada topik"
              description="Minta gurumu untuk menugaskan modul ke kelasmu."
            />
          )}
        </section>

        {/* 2. Tantangan Harian */}
        <section
          aria-label="Tantangan Harian"
          className="flex flex-col gap-4 rounded-lg border border-line bg-surface p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="min-w-0">
            <h2 className="mb-2 flex items-center gap-2.5 font-display text-lg font-extrabold text-ink">
              <CalendarDays className="size-5 stroke-[2.3]" aria-hidden="true" />
              Tantangan Harian
            </h2>
            {challenge ? (
              <>
                <p className="text-sm font-bold text-ink">{challenge.title}</p>
                <p className="text-sm text-ink-secondary">
                  {challenge.subject} ·{" "}
                  <span className="font-bold text-brand-600">+{challenge.rewardXp} XP</span>
                </p>
                {challenge.done && (
                  <Badge tone="teal" className="mt-2" icon={<CheckCircle2 />}>
                    Sudah selesai
                  </Badge>
                )}
              </>
            ) : (
              <p className="text-sm text-ink-secondary">
                Belum ada tantangan harian hari ini. Cek lagi besok!
              </p>
            )}
          </div>
          {challenge ? (
            <Button href={`/main/${challenge.moduleId}`} variant="outline" className="shrink-0">
              {challenge.done ? "Main Lagi" : "Mulai Tantangan"}
            </Button>
          ) : (
            <Button href="/peta-level" variant="outline" className="shrink-0">
              Buka Modul
            </Button>
          )}
        </section>

        {/* 3. Modul Untukmu */}
        <section aria-labelledby="modul-title">
          <div className="mb-3 flex items-center justify-between">
            <h2 id="modul-title" className="font-display text-xl font-extrabold text-ink">
              Modul Untukmu
            </h2>
            <Link href="/peta-level" className="text-sm font-bold text-brand-600 hover:underline">
              Lihat semua →
            </Link>
          </div>
          {modules.length === 0 ? (
            <EmptyState
              icon={<BookOpen />}
              title="Belum ada modul"
              description="Minta gurumu untuk menugaskan modul ke kelasmu."
            />
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {modules.map((mod) => (
                <Card key={mod.id} hover flush as="article">
                  <div className="flex flex-col gap-3 p-4 sm:p-5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-display text-base font-extrabold text-ink">
                          {mod.title}
                        </p>
                        <p className="mt-0.5 text-xs text-ink-secondary">{mod.subject}</p>
                      </div>
                      <Badge
                        tone={DIFFICULTY_TONE[mod.difficulty] ?? "neutral"}
                        className="shrink-0"
                      >
                        {DIFFICULTY_LABEL[mod.difficulty] ?? mod.difficulty}
                      </Badge>
                    </div>
                    {isModuleLocked(session.user.role, modules, mod.id, challengeIds) ? (
                      <p className="flex items-center justify-center gap-1.5 rounded-md bg-field py-2 text-sm font-bold text-ink-secondary">
                        <Lock className="size-4" aria-hidden="true" />
                        Terkunci
                      </p>
                    ) : (
                      <Button href={`/main/${mod.id}`} variant="outline" size="sm" fullWidth>
                        Main
                      </Button>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </section>

        {/* 4. Statistik ringkas */}
        <section aria-label="Statistik" className="grid gap-4 sm:grid-cols-3">
          <StatCard
            tone="cyan"
            icon={<CheckCircle2 aria-hidden="true" />}
            value={modules.filter((m) => m.status === "done").length}
            label="Modul selesai"
          />
          <StatCard tone="purple" icon={<Target aria-hidden="true" />} value={`${accuracy}%`} label="Akurasi" />
          <StatCard
            tone="gold"
            icon={<Flame aria-hidden="true" />}
            value={raw?.bestStreak ?? 0}
            label="Streak terbaik"
          />
        </section>
      </div>
    </AppShell>
  );
}
