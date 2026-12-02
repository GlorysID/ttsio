import { requireRole } from "@/lib/auth-guards";
import { DailyChallengeClient } from "@/components/teacher/DailyChallengeClient";
import { getDailyChallengesPageData } from "@/features/daily/queries";

export default async function TantanganHarianPage() {
  const session = await requireRole("TEACHER", "ADMIN");
  const data = await getDailyChallengesPageData(
    session.user.id,
    session.user.role === "ADMIN",
  );

  return (
    <DailyChallengeClient {...data} />
  );
}
