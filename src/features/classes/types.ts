/**
 * Shared (serializable) types for the "Siswa & Kelas" portal screen.
 *
 * Kept free of `server-only` so the client component can import them.
 */

export interface ClassOption {
  id: string;
  name: string;
  gradeLevel: string;
  joinCode: string;
  memberCount: number;
}

export interface StudentModuleDetail {
  moduleId: string;
  title: string;
  topic: string;
  attempts: number;
  completed: number;
  avgScore: number;
  lastAt: string | null;
}

export interface ClassStudentStat {
  assigned: number;
  completed: number;
  /** 0–100 */
  rate: number;
  /** 0–100 */
  accuracy: number;
}

export interface StudentRow {
  id: string;
  name: string;
  email: string;
  nisn: string | null;
  gradeLevel: string | null;
  avatarColor: string | null;
  classIds: string[];
  /** Distinct modules visible to this student's classes with best score ≥ KKM. */
  modulesCompleted: number;
  totalXp: number;
  streak: number;
  /** 0–100, computed over completed attempts on modules assigned to this teacher. */
  accuracy: number;
  /** 0–100, completed assigned modules ÷ assigned modules across their classes. */
  completionRate: number;
  /** Whole days since the student's last attempt; `null` when they never played. */
  lastAttemptDays: number | null;
  perClass: Record<string, ClassStudentStat>;
  moduleDetails: StudentModuleDetail[];
}

export interface StudentsPageData {
  classes: ClassOption[];
  /** One page (25) of rows matching the current search/class filter. */
  students: StudentRow[];
  /** Rows matching the filter, across all pages. */
  total: number;
  page: number;
  pageCount: number;
  /** classId → mean accuracy, null when nobody has one. */
  classAccuracy: Record<string, number | null>;
  stats: {
    totalStudents: number;
    avgCompletion: number;
    totalXp: number;
    needingAttention: number;
  };
}
