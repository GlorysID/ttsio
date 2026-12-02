import { requireUser } from "@/lib/auth-guards";
import { prisma } from "@/lib/db";
import { levelProgress, liveStreak, xpForLevel } from "@/lib/dates";
import { AppShell } from "@/components/student/AppShell";
import { PageHeader } from "@/components/ui/PageHeader";
import {
  SettingsPanels,
  type SettingsInitial,
} from "@/components/student/SettingsPanels";

export const metadata = {
  title: "Pengaturan — TTSIO",
};

export default async function PengaturanPage() {
  const session = await requireUser();
  const userId = session.user.id;

  // Read the profile from the database: the JWT still carries the name from
  // sign-in time, so the DB row is the source of truth after a rename.
  const [user, stats] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        name: true,
        email: true,
        role: true,
        avatarColor: true,
      },
    }),
    prisma.userStats.findUnique({ where: { userId } }),
  ]);

  const name = user?.name ?? session.user.name ?? "Siswa";
  const avatarColor = user?.avatarColor ?? session.user.avatarColor ?? "#F05D38";

  const initial: SettingsInitial = {
    name,
    email: user?.email ?? session.user.email ?? "",
    role: user?.role ?? session.user.role,
    avatarColor,
  };

  const xp = stats?.xp ?? 0;
  const { level, current, needed } = levelProgress(xp, stats?.level ?? xpForLevel(xp));

  return (
    <AppShell
      active="settings"
      userName={name}
      stats={{
        level,
        streak: liveStreak(stats?.lastPlayedDate ?? null, stats?.currentStreak ?? 0),
        xpCurrent: current,
        xpMax: needed,
      }}
    >
      <div className="mb-6">
        <PageHeader
          title="Pengaturan"
          description="Kelola profil dan password akun Anda."
        />
      </div>

      <SettingsPanels initial={initial} />

      <div className="h-8" />
    </AppShell>
  );
}
