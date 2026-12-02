/**
 * Shared (serializable) types for the "Tantangan Harian" portal screen.
 */

export interface DailyChallengeRow {
  id: string;
  date: string;
  title: string;
  rewardXp: number;
  isActive: boolean;
  /** True when this is today's (WIB) challenge. */
  isToday: boolean;
  moduleId: string;
  moduleTitle: string;
  moduleSubject: string;
  completionCount: number;
  /** Only the module's author (or an admin) may toggle/cancel it. */
  canManage: boolean;
}

export interface SchedulableModule {
  id: string;
  title: string;
  subject: string;
  gradeLevel: string;
}

export interface DailyChallengesPageData {
  challenges: DailyChallengeRow[];
  modules: SchedulableModule[];
  today: string;
  totalCompletions: number;
  /** Students enrolled in the teacher's classes (all, for admins). */
  studentCount: number;
  /** Fastest/highest completions of today's challenge (max 5). */
  topSolvers: { name: string; durationSec: number | null; score: number | null }[];
  /** Mean solve time (seconds) of today's completions, null if none. */
  avgSolveSec: number | null;
}
