import Link from "next/link";
import { BookOpen, Lock } from "lucide-react";
import { requireUser } from "@/lib/auth-guards";
import { AppShell } from "@/components/student/AppShell";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";
import { ProgressBar } from "@/components/ui/ProgressBar";
import {
  getShellStats,
  getStudentModules,
  getTodayChallenge,
  getTodayChallengeModuleIds,
  type StudentModule,
} from "@/features/student/queries";
import { isModuleLocked } from "@/features/student/utils";
import { cn } from "@/lib/utils/cn";

const DIFFICULTIES = [
  { value: "EASY", label: "Mudah" },
  { value: "MEDIUM", label: "Sedang" },
  { value: "HARD", label: "Sulit" },
] as const;

/** 0 = belum selesai dimainkan, 1 = di bawah KKM, 2 = lulus KKM, 3 = nilai >= 90. */
function starsFor(m: StudentModule): number {
  if (m.bestScore === null) return 0;
  if (m.bestScore >= 90 && m.bestScore >= m.kkm) return 3;
  return m.bestScore >= m.kkm ? 2 : 1;
}

const worldOf = (m: StudentModule) => m.category?.trim() || m.subject;

function initials(name: string) {
  const words = name.split(/\s+/).filter(Boolean);
  return (words.length > 1 ? words[0][0] + words[1][0] : name.slice(0, 2)).toUpperCase();
}

export default async function PetaLevelPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const session = await requireUser();
  const userId = session.user.id;
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

  const [{ shell, name }, modules, challenge, challengeIds] = await Promise.all([
    getShellStats(userId),
    getStudentModules(userId),
    getTodayChallenge(userId),
    getTodayChallengeModuleIds(userId),
  ]);
  // A "locked" module that is open through a daily challenge (or for staff) is playable, so show it as such.
  const all = modules.map((m) =>
    m.status === "locked" && !isModuleLocked(session.user.role, modules, m.id, challengeIds)
      ? { ...m, status: "current" as const }
      : m,
  );

  const diffParam = one(sp.kesulitan);
  const difficulty = DIFFICULTIES.some((d) => d.value === diffParam) ? diffParam : undefined;
  const categories = [...new Set(all.map(worldOf))];
  const catParam = one(sp.kategori);
  const category = catParam && categories.includes(catParam) ? catParam : undefined;

  // Lock rules are computed on the full list; filters only change what's shown.
  const levelNo = new Map(all.map((m, i) => [m.id, i + 1]));
  const visible = all.filter(
    (m) => (!difficulty || m.difficulty === difficulty) && (!category || worldOf(m) === category),
  );
  const worlds = new Map<string, StudentModule[]>();
  for (const m of visible) worlds.set(worldOf(m), [...(worlds.get(worldOf(m)) ?? []), m]);

  const doneCount = all.filter((m) => m.status === "done").length;
  const overallPct = all.length ? Math.round((doneCount / all.length) * 100) : 0;

  const href = (next: { kesulitan?: string; kategori?: string }) => {
    const q = new URLSearchParams();
    const d = "kesulitan" in next ? next.kesulitan : difficulty;
    const c = "kategori" in next ? next.kategori : category;
    if (d) q.set("kesulitan", d);
    if (c) q.set("kategori", c);
    const s = q.toString();
    return s ? `/peta-level?${s}` : "/peta-level";
  };

  const chip = (active: boolean) =>
    cn(
      "rounded-pill border px-4 py-2 text-[13px] font-bold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500",
      active
        ? "border-ink bg-ink text-white"
        : "border-line bg-surface text-ink-secondary hover:border-line-strong hover:text-ink",
    );
  const seg = (active: boolean) =>
    cn(
      "rounded-pill px-4 py-1.5 text-[13px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500",
      active ? "bg-surface text-ink shadow-sm" : "text-ink-secondary",
    );

  return (
    <AppShell active="levels" userName={name} stats={shell}>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <PageHeader
          title="Modul"
          description="Pilih modul TTS, kumpulkan bintang, dan buka level berikutnya."
        />
        <nav aria-label="Filter kesulitan" className="flex rounded-pill bg-line p-1">
          <Link href={href({ kesulitan: undefined })} aria-current={!difficulty ? "true" : undefined} className={seg(!difficulty)}>
            Semua
          </Link>
          {DIFFICULTIES.map((d) => (
            <Link
              key={d.value}
              href={href({ kesulitan: d.value })}
              aria-current={difficulty === d.value ? "true" : undefined}
              className={seg(difficulty === d.value)}
            >
              {d.label}
            </Link>
          ))}
        </nav>
      </div>

      <section
        aria-label="Kemajuan"
        className="mb-6 flex flex-col gap-4 rounded-lg border border-line bg-surface p-6 shadow-sm sm:flex-row sm:items-center sm:gap-8"
      >
        <div className="min-w-0 flex-1">
          <p className="mb-2 text-sm text-ink-secondary">
            Kemajuan: {overallPct}% · {doneCount} dari {all.length} level selesai
          </p>
          <ProgressBar value={overallPct} tone="teal" ariaLabel="Kemajuan seluruh level" />
        </div>
        {challenge && (
          <div className="flex shrink-0 flex-col gap-2 sm:items-end">
            <p className="text-sm text-ink-secondary">
              Tantangan harian: {challenge.title} ·{" "}
              <span className="font-bold text-brand-600">+{challenge.rewardXp} XP</span>
            </p>
            <Button href={`/main/${challenge.moduleId}`} variant="outline" size="sm">
              {challenge.done ? "Main Lagi" : "Mulai Tantangan Harian"}
            </Button>
          </div>
        )}
      </section>

      <nav aria-label="Filter kategori" className="mb-6 flex items-center gap-2 overflow-x-auto pb-3">
        <Link href={href({ kategori: undefined })} aria-current={!category ? "true" : undefined} className={chip(!category)}>
          Semua Kategori
        </Link>
        {categories.map((c) => (
          <Link key={c} href={href({ kategori: c })} aria-current={category === c ? "true" : undefined} className={chip(category === c)}>
            {c}
          </Link>
        ))}
      </nav>

      <div className="flex flex-col gap-6">
          {worlds.size === 0 ? (
            <EmptyState
              icon={all.length === 0 ? <Lock /> : <BookOpen />}
              title={all.length === 0 ? "Belum ada modul" : "Tidak ada level yang cocok"}
              description={
                all.length === 0
                  ? "Minta gurumu untuk menugaskan modul ke kelasmu."
                  : "Coba ubah filter kesulitan atau kategori."
              }
            />
          ) : (
            [...worlds.entries()].map(([name, mods]) => {
              const stars = mods.reduce((s, m) => s + starsFor(m), 0);
              const pct = Math.round((mods.filter((m) => m.status === "done").length / mods.length) * 100);
              return (
                <section
                  key={name}
                  aria-label={`Level ${name}`}
                  className="rounded-lg border border-line bg-surface p-5 shadow-sm sm:p-7"
                >
                  <div className="mb-4 flex items-center gap-3.5 border-b border-line-subtle pb-4">
                    <div
                      aria-hidden="true"
                      className="flex size-12 shrink-0 items-center justify-center rounded-full bg-teal-50 text-xl font-black text-teal-500"
                    >
                      {initials(name)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display text-lg font-extrabold text-ink">{name}</h2>
                        <span className="rounded-pill bg-teal-50 px-2 py-[3px] text-[11px] font-extrabold text-teal-500">
                          {stars}/{mods.length * 3} Bintang
                        </span>
                      </div>
                      <p className="text-[13px] text-ink-secondary">
                        {mods.length} level • {pct}% Selesai
                      </p>
                    </div>
                  </div>

                  <ol className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {mods.map((m) => {
                      const n = starsFor(m);
                      return (
                        <li
                          key={m.id}
                          className={cn(
                            "flex min-h-40 flex-col justify-between rounded-card px-4 py-5 transition-all duration-200",
                            m.status === "current" &&
                              "border-2 border-brand-500 bg-surface shadow-card",
                            m.status === "done" &&
                              "border-[1.5px] border-line bg-page hover:-translate-y-0.5 hover:shadow-hover",
                            m.status === "locked" && "border-[1.5px] border-line bg-field opacity-60",
                          )}
                        >
                          <div>
                            <div className="mb-2 flex items-center justify-between gap-2">
                              <span
                                className={cn(
                                  "text-[11px] font-extrabold tracking-[0.05em]",
                                  m.status === "current" ? "text-brand-500" : "text-ink-secondary",
                                )}
                              >
                                LEVEL {levelNo.get(m.id)}
                              </span>
                              {m.status === "done" && (
                                <span className="rounded-pill bg-teal-50 px-2 py-[3px] text-[11px] font-extrabold text-teal-500">
                                  Selesai
                                </span>
                              )}
                              {m.status === "current" && (
                                <span className="rounded-pill bg-gold-500 px-2 py-[3px] text-[11px] font-extrabold text-ink-on-gold">
                                  LEVEL AKTIF
                                </span>
                              )}
                              {m.status === "locked" && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-ink-secondary">
                                  <Lock className="size-3" aria-hidden="true" />
                                  Terkunci
                                </span>
                              )}
                            </div>
                            <h3 className="mb-1.5 font-display text-base leading-tight font-extrabold text-ink">
                              {m.title}
                            </h3>
                            <div
                              className="mb-3 text-sm tracking-wider text-gold-500"
                              role="img"
                              aria-label={`${n} dari 3 bintang`}
                            >
                              {"★".repeat(n)}
                              <span className="text-line">{"★".repeat(3 - n)}</span>
                            </div>
                          </div>
                          {m.status === "current" && (
                            <Button
                              href={`/main/${m.id}`}
                              size="sm"
                              fullWidth
                              rightIcon={<span aria-hidden="true">&gt;</span>}
                            >
                              Mainkan
                            </Button>
                          )}
                          {m.status === "done" && (
                            <Button
                              href={`/main/${m.id}`}
                              aria-label={`Ulang ${m.title}`}
                              variant="outline"
                              size="sm"
                              fullWidth
                            >
                              Ulang
                            </Button>
                          )}
                        </li>
                      );
                    })}
                  </ol>
                </section>
              );
            })
          )}
      </div>
    </AppShell>
  );
}
