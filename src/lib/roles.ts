export const ROLES = ["STUDENT", "TEACHER", "ADMIN"] as const;
export type Role = (typeof ROLES)[number];

export const DIFFICULTIES = ["EASY", "MEDIUM", "HARD"] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export const DIRECTIONS = ["ACROSS", "DOWN"] as const;
export type Direction = (typeof DIRECTIONS)[number];

export const MODULE_STATUSES = ["DRAFT", "PUBLISHED", "ARCHIVED"] as const;
export type ModuleStatus = (typeof MODULE_STATUSES)[number];

export const ATTEMPT_STATUSES = ["IN_PROGRESS", "COMPLETED", "ABANDONED"] as const;
export type AttemptStatus = (typeof ATTEMPT_STATUSES)[number];

export const CLUE_SOURCES = ["AI", "MANUAL"] as const;
export type ClueSource = (typeof CLUE_SOURCES)[number];

export const SCOPES = ["GLOBAL", "CLASS"] as const;
export type Scope = (typeof SCOPES)[number];

export const isStaff = (role: string | null | undefined): boolean =>
  role === "TEACHER" || role === "ADMIN";
