/** Single source of truth for grade levels: SD I-VI, SMP VII-IX, SMA/SMK X-XII. */
export const GRADE_VALUES = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"] as const;
export type GradeValue = (typeof GRADE_VALUES)[number];

export function schoolLevel(grade: GradeValue): "SD" | "SMP" | "SMA/SMK" {
  const n = GRADE_VALUES.indexOf(grade) + 1;
  return n <= 6 ? "SD" : n <= 9 ? "SMP" : "SMA/SMK";
}

/** "Kelas IX (SMP)" */
export const gradeLabel = (g: GradeValue) => `Kelas ${g} (${schoolLevel(g)})`;

/** Select options. Module forms store the "Kelas X" form, classes store bare "X". */
export const GRADE_OPTIONS = GRADE_VALUES.map((g) => ({ value: g, label: gradeLabel(g) }));
export const MODULE_GRADE_OPTIONS = GRADE_VALUES.map((g) => ({ value: `Kelas ${g}`, label: gradeLabel(g) }));

/** "Kelas ix", " IX " or "IX" -> "IX"; null when it is not a known grade. */
export function normalizeGrade(raw: string | null | undefined): GradeValue | null {
  const g = (raw ?? "").trim().replace(/^kelas\s+/i, "").toUpperCase();
  return (GRADE_VALUES as readonly string[]).includes(g) ? (g as GradeValue) : null;
}

/** Numeric order (VII < X), unknown values last. Use in Array.sort. */
export function compareGrades(a: string, b: string): number {
  const rank = (s: string) => {
    const g = normalizeGrade(s);
    return g ? GRADE_VALUES.indexOf(g) : GRADE_VALUES.length;
  };
  return rank(a) - rank(b);
}
