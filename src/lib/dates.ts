/**
 * Date/time helpers scoped to the project's operational timezone (WIB = UTC+7).
 * Intentionally avoids date-fns / luxon — uses only Intl APIs available in V8.
 */

/**
 * Return today's date in Asia/Jakarta (WIB, UTC+7) as a `YYYY-MM-DD` string.
 *
 * Works in both Node and Edge runtimes because it only uses `Intl.DateTimeFormat`.
 */
export function todayWIB(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** Streak to display: the stored one only counts if last played today or yesterday (WIB). */
export function liveStreak(lastPlayedDate: string | null, currentStreak: number): number {
  if (!lastPlayedDate) return 0;
  const yesterday = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(
    new Date(Date.now() - 86_400_000),
  );
  return lastPlayedDate === todayWIB() || lastPlayedDate === yesterday ? currentStreak : 0;
}

/**
 * Compute the new streak values after the user plays today.
 *
 * Rules:
 * - `lastPlayedDate` == today  → streak unchanged (already counted today)
 * - `lastPlayedDate` == yesterday → currentStreak + 1
 * - anything else (gap or null) → reset to 1
 */
export function calculateStreak(
  lastPlayedDate: string | null,
  currentStreak: number,
  bestStreak: number,
): { currentStreak: number; bestStreak: number } {
  const today = todayWIB();

  if (lastPlayedDate === today) {
    // Already played today — nothing changes.
    return { currentStreak, bestStreak };
  }

  // Compute yesterday in WIB.
  const yesterday = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(Date.now() - 86_400_000));

  const newStreak = lastPlayedDate === yesterday ? currentStreak + 1 : 1;
  return {
    currentStreak: newStreak,
    bestStreak: Math.max(bestStreak, newStreak),
  };
}

/**
 * Derive a player's level from their total accumulated XP.
 *
 * Level = floor(sqrt(xp / 100)) + 1  →  level 1 at 0 XP, level 2 at 100 XP, etc.
 * Single source of truth — used in both the server action and client display.
 */
export function xpForLevel(xp: number): number {
  return Math.floor(Math.sqrt(xp / 100)) + 1;
}

/**
 * Progress inside the current level band: level L spans (L-1)^2*100 .. L^2*100 XP.
 * `level` defaults to the XP-derived one; pass the stored UserStats.level to keep it.
 */
export function levelProgress(xp: number, level: number = xpForLevel(xp)) {
  const min = (level - 1) * (level - 1) * 100;
  const needed = level * level * 100 - min;
  const current = xp - min;
  return { level, current, needed, pct: Math.round((current / needed) * 100) };
}

/**
 * Compute XP earned for a completed attempt.
 *
 * Formula:
 *   base    = correctWords × 10
 *   speed   = +20 if timeSec < expectedSec  (expected = totalWords × 60 s/word)
 *   streak  = min(streak, 7) × 5
 *   penalty = hintsUsed × 10
 *   total   = max(0, base + speed + streak − penalty)
 *   An empty submit (no correct word) earns 0 — no speed/streak farming.
 */
export function xpGain(
  correctWords: number,
  totalWords: number,
  timeSec: number,
  hintsUsed: number,
  streak: number,
): number {
  if (correctWords === 0) return 0;
  const base = correctWords * 10;
  const expectedSec = totalWords * 60;
  const speedBonus = timeSec < expectedSec ? 20 : 0;
  const streakBonus = Math.min(streak, 7) * 5;
  const hintPenalty = hintsUsed * 10;
  return Math.max(0, base + speedBonus + streakBonus - hintPenalty);
}
