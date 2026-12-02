import { Crown, Flame, Sparkles, Trophy } from "lucide-react";
import { requireUser } from "@/lib/auth-guards";
import { prisma } from "@/lib/db";
import { getShellStats } from "@/features/student/queries";
import { levelProgress, liveStreak, xpForLevel } from "@/lib/dates";
import { AppShell } from "@/components/student/AppShell";
import { LeaderboardTabs } from "@/components/student/LeaderboardTabs";
import {
  isLeaderboardPeriod,
  type LeaderboardPeriod,
} from "@/lib/leaderboard";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";

// ─── Types ────────────────────────────────────────────────────────────────────

interface LeaderRow {
  rank: number;
  userId: string;
  name: string;
  avatarColor: string | null;
  xp: number;
  completions: number;
  avgScore: number;
  streak: number;
  level: number;
}

const PERIOD_LABEL: Record<LeaderboardPeriod, string> = {
  hari: "hari ini",
  minggu: "7 hari terakhir",
  bulan: "30 hari terakhir",
  semua: "sepanjang waktu",
};

const WIB_OFFSET_MS = 7 * 3_600_000;
const PERIOD_DEFAULT: LeaderboardPeriod = "minggu";

const ROWS_TO_SHOW = 50;

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Initials from a display name (max 2 letters). */
function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? "")
    .join("")
    .toUpperCase();
}

/** Pick white or ink text so the avatar initials stay legible on any colour. */
function avatarTextColor(hex: string): string {
  const h = hex.replace("#", "");
  if (h.length !== 6) return "#FFFFFF";
  const lin = (c: number) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  const r = lin(parseInt(h.slice(0, 2), 16) / 255);
  const g = lin(parseInt(h.slice(2, 4), 16) / 255);
  const b = lin(Math.max(0, parseInt(h.slice(4, 6), 16) / 255));
  const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const white = 1.05 / (l + 0.05);
  const black = (l + 0.05) / 0.05;
  return white >= black ? "#FFFFFF" : "#1C1917";
}

function LeaderAvatar({
  name,
  color,
  size = "md",
}: {
  name: string;
  color: string | null;
  size?: "sm" | "md" | "lg";
}) {
  const bg = color ?? "#F3EFE4";
  const fg = color ? avatarTextColor(color) : "#78716C";
  const dimension =
    size === "lg" ? "size-16 text-lg" : size === "md" ? "size-11 text-sm" : "size-9 text-xs";

  return (
    <span
      role="img"
      aria-label={name}
      style={{ backgroundColor: bg, color: fg }}
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-extrabold ${dimension}`}
    >
      {initials(name)}
    </span>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function PeringkatPage({
  searchParams,
}: {
  searchParams: Promise<{ periode?: string; lingkup?: string }>;
}) {
  const session = await requireUser();
  const userId = session.user.id;

  const params = await searchParams;
  const period: LeaderboardPeriod = isLeaderboardPeriod(params.periode)
    ? params.periode
    : PERIOD_DEFAULT;

  // Default to the student's own classes; fall back to everyone without a class.
  const classmates = await prisma.classMember.findMany({
    where: { class: { members: { some: { userId } } } },
    select: { userId: true },
  });
  const hasClass = classmates.length > 0;
  const classScope = hasClass && params.lingkup !== "semua";
  const scopeIds = classScope ? [...new Set(classmates.map((m) => m.userId))] : null;

  // Rolling window anchored on today in WIB.
  const now = Date.now();
  const since =
    period === "hari"
      ? // Midnight WIB (UTC+7) of today.
        new Date(Math.floor((now + WIB_OFFSET_MS) / 86_400_000) * 86_400_000 - WIB_OFFSET_MS)
      : period === "minggu"
      ? new Date(now - 7 * 86_400_000)
      : period === "bulan"
        ? new Date(now - 30 * 86_400_000)
        : null;

  // Teachers/admins never appear; scope is the class (default) or all students. "semua" ranks by
  // UserStats.xp (source of truth); period tabs sum XP from attempts.
  const allTime = period === "semua";
  const attemptWhere = {
    status: "COMPLETED" as const,
    user: { role: "STUDENT" as const },
    ...(scopeIds ? { userId: { in: scopeIds } } : {}),
    ...(since ? { completedAt: { gte: since } } : {}),
  };
  const statsWhere = {
    user: { role: "STUDENT" as const },
    xp: { gt: 0 },
    ...(scopeIds ? { userId: { in: scopeIds } } : {}),
  };
  const userSelect = {
    id: true,
    name: true,
    avatarColor: true,
    stats: { select: { currentStreak: true, lastPlayedDate: true, level: true } },
  } as const;

  const { raw: stats, shell, name: myName } = await getShellStats(userId);
  const myXpAllTime = stats?.xp ?? 0;

  interface Agg {
    userId: string;
    xp: number;
    completions: number;
    avgScore: number;
  }
  let aggs: Agg[];
  let totalPlayers: number;
  let myRank: { rank: number; xp: number } | null = null;
  let myAbove: { rank: number; xp: number } | null = null;

  if (allTime) {
    const [top, total, aboveCount, nextAbove] = await Promise.all([
      prisma.userStats.findMany({
        where: statsWhere,
        orderBy: { xp: "desc" },
        take: ROWS_TO_SHOW,
        select: { userId: true, xp: true },
      }),
      prisma.userStats.count({ where: statsWhere }),
      prisma.userStats.count({
        where: { ...statsWhere, xp: { gt: myXpAllTime } },
      }),
      prisma.userStats.findFirst({
        where: { ...statsWhere, xp: { gt: myXpAllTime } },
        orderBy: { xp: "asc" },
        select: { xp: true },
      }),
    ]);
    const done = await prisma.attempt.groupBy({
      by: ["userId"],
      where: { ...attemptWhere, userId: { in: top.map((t) => t.userId) } },
      _count: { _all: true },
      _avg: { score: true },
    });
    const doneById = new Map(done.map((d) => [d.userId, d]));
    aggs = top.map((t) => ({
      userId: t.userId,
      xp: t.xp,
      completions: doneById.get(t.userId)?._count._all ?? 0,
      avgScore: Math.round(doneById.get(t.userId)?._avg.score ?? 0),
    }));
    totalPlayers = total;
    if (myXpAllTime > 0) {
      myRank = { rank: aboveCount + 1, xp: myXpAllTime };
      myAbove = nextAbove ? { rank: aboveCount, xp: nextAbove.xp } : null;
    }
  } else {
    // Blank (0 XP) attempts are not players, matching the 'semua' tab.
    const periodWhere = { ...attemptWhere, xpEarned: { gt: 0 } };
    const [groups, mine, everyone] = await Promise.all([
      // Rank: XP desc -> completions desc -> average score desc.
      prisma.attempt.groupBy({
        by: ["userId"],
        where: periodWhere,
        _sum: { xpEarned: true },
        _count: { _all: true },
        _avg: { score: true },
        orderBy: [
          { _sum: { xpEarned: "desc" } },
          { _count: { userId: "desc" } },
          { _avg: { score: "desc" } },
        ],
        take: ROWS_TO_SHOW,
      }),
      prisma.attempt.groupBy({
        by: ["userId"],
        where: { ...periodWhere, userId },
        _sum: { xpEarned: true },
      }),
      prisma.attempt.groupBy({ by: ["userId"], where: periodWhere }),
    ]);
    aggs = groups.map((g) => ({
      userId: g.userId,
      xp: g._sum.xpEarned ?? 0,
      completions: g._count._all,
      avgScore: Math.round(g._avg.score ?? 0),
    }));
    totalPlayers = everyone.length;
    if (mine[0]) {
      const myXp = mine[0]._sum.xpEarned ?? 0;
      // Strictly more XP ranks above me (ties share the better rank).
      const above = await prisma.attempt.groupBy({
        by: ["userId"],
        where: periodWhere,
        having: { xpEarned: { _sum: { gt: myXp } } },
        _sum: { xpEarned: true },
        orderBy: { _sum: { xpEarned: "asc" } },
      });
      myRank = { rank: above.length + 1, xp: myXp };
      const next = above[0];
      myAbove = next
        ? { rank: above.length, xp: next._sum.xpEarned ?? 0 }
        : null;
    }
  }

  const users = await prisma.user.findMany({
    where: { id: { in: aggs.map((g) => g.userId) } },
    select: userSelect,
  });
  const userById = new Map(users.map((u) => [u.id, u]));

  const visible: LeaderRow[] = aggs
    .map((g) => {
      const u = userById.get(g.userId);
      return {
        rank: 0,
        userId: g.userId,
        name: u?.name ?? "Siswa",
        avatarColor: u?.avatarColor ?? null,
        xp: g.xp,
        completions: g.completions,
        avgScore: g.avgScore,
        streak: liveStreak(u?.stats?.lastPlayedDate ?? null, u?.stats?.currentStreak ?? 0),
        level: u?.stats?.level ?? 1,
      };
    })
    .sort(
      (a, b) =>
        b.xp - a.xp ||
        b.completions - a.completions ||
        b.avgScore - a.avgScore ||
        a.name.localeCompare(b.name),
    )
    .map((row, index) => ({ ...row, rank: index + 1 }));

  const podium = visible.slice(0, 3);
  // Mockup order: #2, #1, #3 (champion in the middle).
  const podiumOrder = [podium[1], podium[0], podium[2]].filter(
    (r): r is LeaderRow => !!r,
  );

  // AppShell stats (same derivation as /beranda).
  const xp = stats?.xp ?? 0;
  const { level, current, needed } = levelProgress(xp, stats?.level ?? xpForLevel(xp));

  return (
    <AppShell
      active="leaderboard"
      userName={myName}
      stats={{
        level,
        streak: shell.streak,
        xpCurrent: current,
        xpMax: needed,
      }}
    >
      {/* Header */}
      <div className="mb-6">
        <PageHeader
          title="Peringkat"
          description="Peringkat para penakluk TTS. Dapatkan XP & raih puncak!"
          actions={<LeaderboardTabs active={period} scope={classScope ? "kelas" : "semua"} hasClass={hasClass} />}
        />
      </div>

      {totalPlayers === 0 ? (
        <EmptyState
          icon={<Trophy />}
          title="Belum ada peringkat"
          description={
            period === "semua"
              ? "Belum ada modul yang diselesaikan. Mulai dari halaman Modul untuk membuka papan peringkat."
              : `Belum ada yang menyelesaikan modul ${PERIOD_LABEL[period]}. Coba ganti periode.`
          }
        />
      ) : (
        <>
          {/* Podium */}
          <section
            aria-label="Tiga peringkat teratas"
            className="mx-auto my-7 flex items-end justify-center gap-3 pt-6 sm:gap-5"
          >
            {podiumOrder.map((row) => {
              const place = row.rank;
              const isFirst = place === 1;
              const tag =
                place === 1
                  ? { text: "#1 Juara", icon: <Crown />, cls: "bg-gold-500 text-ink-on-gold" }
                  : place === 2
                    ? { text: "#2 Perak", icon: <Sparkles />, cls: "bg-[#E2E8F0] text-[#334155]" }
                    : { text: "#3 Perunggu", icon: <Trophy />, cls: "bg-[#FED7AA] text-[#9A3412]" };
              return (
                <Card
                  key={row.userId}
                  flush
                  className={`relative flex min-w-0 flex-1 flex-col items-center px-3 py-6 text-center sm:px-5 ${
                    isFirst
                      ? "max-w-[230px] -translate-y-4 border-2 border-gold-500 shadow-card"
                      : "max-w-[210px]"
                  }`}
                >
                  <span
                    className={`absolute -top-3 inline-flex items-center gap-1 whitespace-nowrap rounded-pill px-3 py-1 text-xs font-black [&>svg]:size-3.5 ${tag.cls}`}
                  >
                    {tag.icon}
                    {tag.text}
                  </span>
                  <span
                    className={`mb-3 flex items-center justify-center rounded-full p-0.5 ${
                      isFirst ? "border-[3px] border-gold-500" : "border-2 border-line-strong"
                    }`}
                  >
                    <LeaderAvatar name={row.name} color={row.avatarColor} size="lg" />
                  </span>
                  <h3
                    className={`max-w-full truncate font-display font-extrabold text-ink ${isFirst ? "text-lg" : "text-base"}`}
                  >
                    {row.name}
                  </h3>
                  <p className="text-xs text-ink-secondary">
                    Level {row.level} • {row.streak} hari
                  </p>
                  <p className={`font-extrabold text-brand-500 ${isFirst ? "text-lg" : "text-base"}`}>
                    {row.xp.toLocaleString("id-ID")} XP
                  </p>
                </Card>
              );
            })}
          </section>

          {/* Table */}
          <section aria-label="Tabel peringkat lengkap">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-extrabold text-ink">
                Daftar Peringkat
              </h2>
              <p className="text-xs font-semibold text-ink-secondary">
                {totalPlayers} siswa di papan ini
                {totalPlayers > ROWS_TO_SHOW &&
                  ` · menampilkan ${visible.length} teratas`}
              </p>
            </div>

            <Card flush className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <caption className="sr-only">
                  Peringkat siswa berdasarkan XP {PERIOD_LABEL[period]}
                </caption>
                <thead>
                  <tr className="bg-page text-xs font-extrabold tracking-wide text-ink-secondary uppercase">
                    <th scope="col" className="px-3 py-3 text-center sm:px-4">
                      <span className="sr-only">Peringkat</span>
                      #
                    </th>
                    <th scope="col" className="px-3 py-3 sm:px-4">
                      Siswa
                    </th>
                    <th scope="col" className="px-3 py-3 text-right sm:px-4">
                      XP
                    </th>
                    <th
                      scope="col"
                      className="hidden px-3 py-3 text-right sm:table-cell sm:px-4"
                    >
                      Modul
                    </th>
                    <th
                      scope="col"
                      className="hidden px-3 py-3 text-right md:table-cell sm:px-4"
                    >
                      Rerata
                    </th>
                    <th
                      scope="col"
                      className="hidden px-3 py-3 text-right md:table-cell sm:px-4"
                    >
                      Streak
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((row) => {
                    const isMe = row.userId === userId;
                    return (
                      <tr
                        key={row.userId}
                        className={`border-b border-line-subtle text-sm last:border-b-0 ${
                          isMe ? "bg-brand-50" : ""
                        }`}
                      >
                        <td className="px-3 py-3 text-center sm:px-4">
                          <span
                            className={`inline-flex size-7 items-center justify-center rounded-full text-xs font-extrabold ${
                              row.rank === 1
                                ? "bg-gold-50 text-[#D97706]"
                                : row.rank === 2
                                  ? "bg-[#F1F5F9] text-[#64748B]"
                                  : row.rank === 3
                                    ? "bg-[#FFEDD5] text-[#C2410C]"
                                    : "text-ink-secondary"
                            }`}
                          >
                            {row.rank}
                          </span>
                        </td>
                        <td className="px-3 py-3 sm:px-4">
                          <span className="flex items-center gap-3">
                            <LeaderAvatar
                              name={row.name}
                              color={row.avatarColor}
                              size="sm"
                            />
                            <span className="min-w-0">
                              <span className="block truncate font-semibold text-ink">
                                {row.name}
                              </span>
                              {isMe && (
                                <span className="text-xs font-extrabold text-brand-600">
                                  Anda
                                </span>
                              )}
                            </span>
                          </span>
                        </td>
                        <td className="px-3 py-3 text-right font-extrabold text-brand-500 sm:px-4">
                          {row.xp.toLocaleString("id-ID")}
                        </td>
                        <td className="hidden px-3 py-3 text-right text-ink-secondary sm:table-cell sm:px-4">
                          {row.completions}
                        </td>
                        <td className="hidden px-3 py-3 text-right text-ink-secondary md:table-cell sm:px-4">
                          {row.avgScore}%
                        </td>
                        <td className="hidden px-3 py-3 text-right md:table-cell sm:px-4">
                          <span className="inline-flex items-center gap-1 font-semibold text-ink-secondary">
                            <Flame
                              className="size-3.5 text-danger-500"
                              aria-hidden="true"
                            />
                            {row.streak}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </Card>

          </section>
        </>
      )}

      {/* Anda (my rank) */}
      <Card
        as="section"
        aria-label="Peringkat Anda"
        className="mt-6 flex flex-wrap items-center justify-between gap-3 border-brand-100 bg-brand-50"
      >
        <div className="flex items-center gap-3.5">
          <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-500 text-sm font-extrabold text-white">
            {myRank ? myRank.rank : "–"}
          </span>
          <div>
            <p className="text-base font-extrabold text-ink">
              Anda • {myName}
            </p>
            <p className="text-xs text-ink-secondary">
              Level {level} • {shell.streak} Hari Streak
            </p>
          </div>
        </div>
        <div className="text-right">
          {myRank ? (
            <>
              <p className="text-base font-extrabold text-brand-500">
                {myRank.xp.toLocaleString("id-ID")} XP
              </p>
              <p className="text-xs font-bold text-teal-700">
                {myAbove
                  ? `+${(myAbove.xp - myRank.xp + 1).toLocaleString("id-ID")} XP menuju peringkat ${myAbove.rank}`
                  : "Anda di puncak papan peringkat"}
              </p>
            </>
          ) : (
            <p className="max-w-[260px] text-sm font-semibold text-ink-secondary">
              Selesaikan satu modul {PERIOD_LABEL[period]} untuk masuk papan peringkat.
            </p>
          )}
        </div>
      </Card>

      <div className="h-8" />
    </AppShell>
  );
}
