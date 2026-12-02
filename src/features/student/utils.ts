import { isStaff } from "@/lib/roles";

/**
 * The lock gate: a student may play a module unless it is "locked" in their
 * list. Every daily-challenge module open to the student today is always open, and staff are never locked.
 */
export function isModuleLocked(
  role: string,
  modules: { id: string; status: string }[],
  moduleId: string,
  challengeModuleIds: readonly string[],
): boolean {
  if (isStaff(role) || challengeModuleIds.includes(moduleId)) return false;
  return modules.find((m) => m.id === moduleId)?.status === "locked";
}
