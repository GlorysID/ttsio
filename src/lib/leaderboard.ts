/**
 * Shared, framework-agnostic leaderboard period helpers.
 *
 * These live in their OWN module (no "use client") so BOTH the RSC page
 * (`/peringkat`) and the client `<LeaderboardTabs>` component can import them.
 * Importing them from a "use client" file would turn them into client
 * references and break server-side calls like `isLeaderboardPeriod(...)`.
 */

/** Period keys read by the RSC page via `searchParams` (`?periode=`). */
export type LeaderboardPeriod = "hari" | "minggu" | "bulan" | "semua";

export const LEADERBOARD_PERIODS: readonly LeaderboardPeriod[] = [
  "hari",
  "minggu",
  "bulan",
  "semua",
];

export function isLeaderboardPeriod(
  value: string | undefined,
): value is LeaderboardPeriod {
  return (
    value === "hari" ||
    value === "minggu" || value === "bulan" || value === "semua"
  );
}
