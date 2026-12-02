/** Today's active challenge for a student: class-specific (member) beats global. */
export function pickTodayChallenge<
  T extends { date: string; isActive: boolean; classId: string | null },
>(rows: T[], today: string, classIds: string[]): T | null {
  const todays = rows.filter((r) => r.isActive && r.date === today);
  return (
    todays.find((r) => r.classId !== null && classIds.includes(r.classId)) ??
    todays.find((r) => r.classId === null) ??
    null
  );
}
