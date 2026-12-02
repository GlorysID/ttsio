import Link from "next/link";
import { Check, Clock, Sparkles, TrendingUp, Users } from "lucide-react";
import { requireRole } from "@/lib/auth-guards";
import { AdminStat } from "@/components/teacher/PortalHeader";
import { ReportSections } from "@/components/teacher/ReportSections";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";
import { ProgressBar } from "@/components/ui/ProgressBar";
import {
  getOverviewData,
  type OverviewPeriod,
} from "@/features/portal/overview";
import { getReportData } from "@/features/reports/queries";
import { cn } from "@/lib/utils/cn";

const PERIODS: { key: OverviewPeriod; label: string }[] = [
  { key: "minggu", label: "Minggu Ini" },
  { key: "bulan", label: "Bulan Ini" },
  { key: "semua", label: "Semua" },
];

const chip =
  "inline-flex items-center rounded-pill border px-[18px] py-[7px] text-[13px] font-bold whitespace-nowrap transition-colors";
const chipOff = "border-line bg-surface text-ink-secondary hover:text-ink";
const chipOn = "border-brand-700 bg-brand-700 text-white";

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0] ?? "")
    .join("")
    .toUpperCase();
}

function ago(date: Date): string {
  const min = Math.max(0, Math.floor((Date.now() - date.getTime()) / 60_000));
  if (min < 1) return "baru saja";
  if (min < 60) return `${min} menit yang lalu`;
  if (min < 1440) return `${Math.floor(min / 60)} jam yang lalu`;
  return `${Math.floor(min / 1440)} hari yang lalu`;
}

function solveTime(sec: number): string {
  if (!sec) return "–";
  return `${String(Math.floor(sec / 60)).padStart(2, "0")}m ${String(sec % 60).padStart(2, "0")}s`;
}

const AVATAR_TONES = [
  "bg-brand-100 text-brand-600",
  "bg-cyan-50 text-cyan-600",
  "bg-gold-50 text-gold-600",
  "bg-purple-50 text-purple-600",
  "bg-teal-50 text-teal-600",
];

export default async function PortalOverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ kelas?: string; periode?: string }>;
}) {
  const session = await requireRole("TEACHER", "ADMIN");
  const sp = await searchParams;
  const period: OverviewPeriod =
    PERIODS.find((p) => p.key === sp.periode)?.key ?? "minggu";
  const isAdmin = session.user.role === "ADMIN";
  const [data, report] = await Promise.all([
    getOverviewData(session.user.id, isAdmin, {
      classId: sp.kelas,
      period,
    }),
    getReportData(session.user.id, isAdmin),
  ]);
  const { kpi } = data;

  const href = (over: { kelas?: string; periode?: string }) => {
    const p = new URLSearchParams();
    const kelas = "kelas" in over ? over.kelas : sp.kelas;
    const periode = "periode" in over ? over.periode : period;
    if (kelas) p.set("kelas", kelas);
    if (periode && periode !== "minggu") p.set("periode", periode);
    const qs = p.toString();
    return qs ? `/portal?${qs}` : "/portal";
  };

  return (
    <>
      <div className="mb-7">
        <PageHeader title="Ringkasan" />
      </div>

      <div className="mb-[22px] flex flex-wrap items-center justify-between gap-3">
        <div
          className="flex flex-wrap gap-2"
          role="group"
          aria-label="Filter kelas"
        >
          <Link
            href={href({ kelas: undefined })}
            aria-current={!sp.kelas ? "true" : undefined}
            className={cn(chip, !sp.kelas ? chipOn : chipOff)}
          >
            Semua Kelas
          </Link>
          {data.classes.map((c) => (
            <Link
              key={c.id}
              href={href({ kelas: c.id })}
              aria-current={sp.kelas === c.id ? "true" : undefined}
              className={cn(chip, sp.kelas === c.id ? chipOn : chipOff)}
            >
              {c.name}
            </Link>
          ))}
        </div>
        <div className="flex items-center gap-2 text-[13px] font-bold text-ink-secondary">
          Periode:
          {PERIODS.map((p) => (
            <Link
              key={p.key}
              href={href({ periode: p.key })}
              aria-current={period === p.key ? "true" : undefined}
              className={cn(
                "rounded-pill px-2.5 py-1",
                period === p.key ? "bg-ink text-white" : "hover:text-ink",
              )}
            >
              {p.label}
            </Link>
          ))}
        </div>
      </div>

      <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStat
          label="Total Siswa Aktif"
          value={`${kpi.activeStudents} Siswa`}
          icon={<Users />}
          iconClass="bg-cyan-50 text-cyan-600"
          caption={`dari ${kpi.registeredStudents} siswa terdaftar`}
          captionClass="text-teal-500"
        />
        <AdminStat
          label="Rata-rata Skor Siswa"
          value={kpi.avgScore ? `${kpi.avgScore}% Rata-Rata` : "–"}
          icon={<TrendingUp />}
          iconClass="bg-gold-50 text-gold-600"
        >
          <ProgressBar
            value={kpi.avgScore}
            tone="gold"
            size="sm"
            ariaLabel={`Rata-rata skor ${kpi.avgScore}%`}
          />
        </AdminStat>
        <AdminStat
          label="Modul Terselesaikan"
          value={`${kpi.completionRate}% Selesai`}
          icon={<Check />}
          iconClass="bg-gold-50 text-gold-600"
          caption={`${kpi.attempts} percobaan dimulai`}
          captionClass="text-teal-500"
        />
        <AdminStat
          label="Rata-rata Waktu Solve"
          value={
            <>
              {solveTime(kpi.avgSolveSec)}
              {kpi.avgSolveSec > 0 && (
                <span className="text-base font-bold"> /TTS</span>
              )}
            </>
          }
          icon={<Clock />}
          iconClass="bg-purple-50 text-purple-600"
        />
      </div>

      <div>
        <section className="h-fit rounded-xl border border-line bg-surface p-6 shadow-sm">
          <h2 className="mb-4 flex items-center gap-2.5 font-display text-[17px] font-extrabold text-ink">
            <span className="flex size-8 items-center justify-center rounded-md bg-gold-50 text-gold-600">
              <Sparkles className="size-4" />
            </span>
            Aktivitas Siswa Terkini
          </h2>
          {data.activity.length === 0 ? (
            <EmptyState title="Belum ada aktivitas pada periode ini." />
          ) : (
            data.activity.map((a, i) => (
              <div
                key={a.id}
                className="flex items-center gap-3 border-b border-line-subtle py-3 text-[13.5px] last:border-0"
              >
                <span
                  className={cn(
                    "flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-extrabold",
                    AVATAR_TONES[i % AVATAR_TONES.length],
                  )}
                >
                  {initials(a.studentName)}
                </span>
                <div className="min-w-0 flex-1">
                  <div>
                    <strong>{a.studentName}</strong> menyelesaikan{" "}
                    <em>{a.moduleTitle}</em>
                  </div>
                  <div className="text-[11px] text-ink-secondary">
                    Skor {a.score ?? "–"} • {ago(a.at)}
                  </div>
                </div>
              </div>
            ))
          )}
        </section>
      </div>

      <section className="mt-10">
        <h2 className="mb-4 font-display text-xl font-extrabold text-ink">
          Tren 6 minggu terakhir · semua kelas
        </h2>
        <ReportSections data={report} />
      </section>
    </>
  );
}
