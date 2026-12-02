"use client";

import * as React from "react";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarCheck2, Clock, Flame, Settings, Sparkles, ToggleLeft, ToggleRight, Trophy, Users } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Input } from "@/components/ui/Input";
import { PageHeader } from "@/components/ui/PageHeader";
import { Select } from "@/components/ui/Select";
import { unwrap } from "@/lib/action-result";
import {
  cancelDailyChallenge,
  scheduleDailyChallenge,
  toggleDailyChallenge,
} from "@/features/daily/actions";
import type {
  DailyChallengeRow,
  DailyChallengesPageData,
} from "@/features/daily/types";

type Filter = "ALL" | "TODAY" | "UPCOMING" | "ARCHIVE";

const CARD = "rounded-xl border border-line bg-surface p-6 shadow-sm";

function dateParts(date: string) {
  const d = new Date(`${date}T00:00:00+07:00`);
  const f = (o: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", ...o }).format(d);
  return {
    day: f({ day: "2-digit" }),
    month: f({ month: "short" }).toUpperCase(),
    weekday: f({ weekday: "long" }),
    full: f({ day: "numeric", month: "short", year: "numeric" }).toUpperCase(),
  };
}

function fmtDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function StatTile({
  label,
  icon,
  iconClass,
  value,
  note,
  noteClass,
}: {
  label: string;
  icon: React.ReactNode;
  iconClass: string;
  value: React.ReactNode;
  note: string;
  noteClass: string;
}) {
  return (
    <div className="flex flex-col justify-between gap-2 rounded-[18px] border border-line bg-surface p-5 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-extrabold tracking-[0.05em] text-ink-secondary uppercase">
          {label}
        </span>
        <span className={`flex size-8 shrink-0 items-center justify-center rounded-[10px] [&>svg]:size-4 ${iconClass}`}>
          {icon}
        </span>
      </div>
      <div className="font-display text-xl leading-tight font-black text-ink sm:text-[22px]">
        {value}
      </div>
      <div className={`text-xs font-bold ${noteClass}`}>{note}</div>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Scheduler form
 * ------------------------------------------------------------------ */

function ScheduleForm({
  modules,
  today,
  onDone,
}: {
  modules: DailyChallengesPageData["modules"];
  today: string;
  onDone: () => void;
}) {
  const [moduleId, setModuleId] = React.useState("");
  const [date, setDate] = React.useState(today);
  const [reward, setReward] = React.useState(150);
  const [error, setError] = React.useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    if (!moduleId) {
      setError("Pilih modul yang akan dijadwalkan.");
      return;
    }
    startTransition(async () => {
      try {
        unwrap(await scheduleDailyChallenge({ date, moduleId, rewardXp: reward }));
        setModuleId("");
        onDone();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Gagal menjadwalkan tantangan.");
      }
    });
  }

  return (
    <section id="jadwalkan" className={`${CARD} scroll-mt-24`}>
      <h2 className="mb-4 flex items-center gap-2.5 text-[17px] font-extrabold text-ink">
        <span className="flex size-8 items-center justify-center rounded-[10px] bg-brand-50 text-brand-500">
          <CalendarCheck2 className="size-4" />
        </span>
        Jadwalkan Tantangan
      </h2>
      {modules.length === 0 ? (
        <div className="text-center">
          <p className="text-sm font-semibold text-ink">
            Tidak ada modul terbit yang bisa dijadwalkan.
          </p>
          <p className="mt-1 text-sm text-ink-secondary">
            Terbitkan modul Anda terlebih dahulu untuk membuat tantangan harian.
          </p>
          <Button href="/portal/modul/baru" size="sm" className="mt-4" leftIcon={<Sparkles className="size-4" />}>
            Buat modul
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <Select
            label="Modul Terbit"
            value={moduleId}
            onChange={(e) => setModuleId(e.target.value)}
            disabled={pending}
            options={[
              { value: "", label: "— Pilih modul —" },
              ...modules.map((m) => ({ value: m.id, label: `${m.title} · ${m.subject}` })),
            ]}
          />
          <div className="grid grid-cols-[1.6fr_1fr] gap-3">
            <Input label="Tanggal" type="date" value={date} min={today} onChange={(e) => setDate(e.target.value)} disabled={pending} className="px-2.5" />
            <Input label="Reward XP" type="number" min={0} max={5000} step={10} value={reward} onChange={(e) => setReward(Number(e.target.value))} disabled={pending} />
          </div>
          {error && (
            <div role="alert" className="rounded-md border border-danger-500 bg-danger-50 px-4 py-3 text-sm font-semibold text-danger-500">
              {error}
            </div>
          )}
          <Button type="submit" size="sm" fullWidth loading={pending}>
            {pending ? "Menjadwalkan…" : "Jadwalkan"}
          </Button>
        </form>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ *
 * Schedule row (mockup .daily-schedule-card)
 * ------------------------------------------------------------------ */

function ScheduleRow({
  row,
  today,
  busy,
  onToggle,
  onCancel,
}: {
  row: DailyChallengeRow;
  today: string;
  busy: boolean;
  onToggle: (row: DailyChallengeRow, active: boolean) => void;
  onCancel: (row: DailyChallengeRow) => void;
}) {
  const [confirm, setConfirm] = React.useState(false);
  const p = dateParts(row.date);
  const status = row.isToday && row.isActive ? "Aktif" : row.date >= today ? "Terjadwal" : "Selesai";

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-line bg-surface px-[22px] py-[18px]">
      <div className="flex min-w-0 items-center gap-4">
        <div className="flex size-14 shrink-0 flex-col items-center justify-center rounded-[12px] bg-page leading-none">
          <span className="font-display text-xl font-extrabold text-ink">{p.day}</span>
          <span className="mt-0.5 text-[10px] font-extrabold text-ink-secondary">{p.month}</span>
        </div>
        <div className="min-w-0">
          <p className="truncate text-[15px] font-extrabold text-ink">{row.title}</p>
          <p className="text-xs text-ink-secondary">
            {row.moduleSubject} • {p.weekday} • {status} • +{row.rewardXp} XP • {row.completionCount} selesai
          </p>
        </div>
      </div>
      {row.canManage && (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={busy}
            onClick={() => onToggle(row, !row.isActive)}
            title={row.isActive ? "Nonaktifkan" : "Aktifkan"}
            aria-label={row.isActive ? `Nonaktifkan ${row.title}` : `Aktifkan ${row.title}`}
            className="flex size-9 items-center justify-center rounded-md text-ink-muted transition hover:bg-page hover:text-ink"
          >
            {row.isActive ? <ToggleRight className="size-5 text-teal-500" /> : <ToggleLeft className="size-5" />}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              if (!confirm) {
                setConfirm(true);
                window.setTimeout(() => setConfirm(false), 3000);
                return;
              }
              onCancel(row);
            }}
            className={`h-9 rounded-pill px-3.5 text-xs font-bold transition ${
              confirm
                ? "bg-danger-500 text-white"
                : "border border-line text-ink-secondary hover:border-danger-500 hover:text-danger-500"
            }`}
          >
            {confirm ? "Yakin?" : "Batalkan"}
          </button>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Main client
 * ------------------------------------------------------------------ */

export function DailyChallengeClient(props: DailyChallengesPageData) {
  const { challenges, modules, today, studentCount, topSolvers, avgSolveSec } = props;
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = React.useState<string | null>(null);
  const [filter, setFilter] = React.useState<Filter>("ALL");
  const [confirmCancelToday, setConfirmCancelToday] = React.useState(false);

  function mutate(run: () => Promise<unknown>) {
    setError(null);
    startTransition(async () => {
      try {
        unwrap(await run());
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Terjadi kesalahan. Coba lagi.");
      }
    });
  }

  const todayRow = challenges.find((c) => c.isToday && c.isActive);
  const upcoming = challenges.filter((c) => c.date > today).sort((a, b) => a.date.localeCompare(b.date));
  const archive = challenges.filter((c) => c.date < today);
  const upcomingOrToday = challenges.filter((c) => c.date >= today && c !== todayRow).sort((a, b) => a.date.localeCompare(b.date));

  const showToday = (filter === "ALL" || filter === "TODAY") && !!todayRow;
  const listRows =
    filter === "ALL"
      ? upcomingOrToday
      : filter === "UPCOMING"
        ? upcoming
        : filter === "ARCHIVE"
          ? archive
          : [];
  const listTitle = filter === "ARCHIVE" ? "RIWAYAT ARSIP" : "JADWAL MENDATANG";

  const pct = todayRow && studentCount > 0 ? Math.min(100, Math.round((todayRow.completionCount / studentCount) * 100)) : 0;
  const todayParts = dateParts(today);

  const chips: [Filter, string][] = [
    ["ALL", "Semua Kalender"],
    ["TODAY", "Aktif Hari Ini"],
    ["UPCOMING", `Mendatang (${upcoming.length} Jadwal)`],
    ["ARCHIVE", "Riwayat Arsip"],
  ];

  return (
    <div className="space-y-6">
      <div>
        <p className="mb-1 text-xs font-bold tracking-wide text-ink-secondary uppercase">
          Portal / Tantangan Harian
        </p>
        <PageHeader
          title={
            <span className="flex flex-wrap items-center gap-2.5">
              Manajemen Tantangan Harian
              <span className="rounded-pill bg-gold-500 px-2.5 py-[3px] font-sans text-[10px] font-extrabold tracking-[0.05em] text-ink-on-gold uppercase">
                {todayRow ? "Aktif hari ini" : "Hari ini"}: {todayParts.full}
              </span>
            </span>
          }
          actions={
            <Button href="#jadwalkan" size="sm">
              + Buat Tantangan Baru
            </Button>
          }
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Tantangan hari ini"
          icon={<Flame />}
          iconClass="bg-gold-50 text-gold-600"
          value={todayRow ? todayRow.moduleTitle : "—"}
          note={todayRow ? "Sedang Berjalan Aktif" : "Belum ada tantangan aktif"}
          noteClass="text-teal-500"
        />
        <StatTile
          label="Total siswa menyelesaikan"
          icon={<Users />}
          iconClass="bg-cyan-50 text-cyan-600"
          value={todayRow ? `${todayRow.completionCount}${studentCount ? ` / ${studentCount}` : ""} Siswa` : "—"}
          note={todayRow && studentCount ? `${pct}% Partisipasi Kelas` : "Belum ada data"}
          noteClass="text-teal-500"
        />
        <StatTile
          label="Rata-rata waktu solve"
          icon={<Clock />}
          iconClass="bg-gold-50 text-gold-600"
          value={avgSolveSec ? `${fmtDuration(avgSolveSec)} /TTS` : "—"}
          note={avgSolveSec ? "Dari penyelesaian hari ini" : "Belum ada data"}
          noteClass="text-gold-600"
        />
        <StatTile
          label="Total EXP dibagikan"
          icon={<Sparkles />}
          iconClass="bg-purple-50 text-purple-600"
          value={todayRow ? `+ ${todayRow.completionCount * todayRow.rewardXp} XP` : "—"}
          note={todayRow ? `${todayRow.rewardXp} XP per siswa` : "Belum ada data"}
          noteClass="text-purple-600"
        />
      </div>

      {error && (
        <div role="alert" className="rounded-md border border-danger-500 bg-danger-50 px-4 py-3 text-sm font-semibold text-danger-500">
          {error}
        </div>
      )}

      <div className="grid min-w-0 gap-6 grid-cols-1 lg:grid-cols-[2fr_1fr]">
        <div className="min-w-0 space-y-5">
          <div className="flex items-center gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter kalender tantangan">
            {chips.map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={filter === key}
                onClick={() => setFilter(key)}
                className={`rounded-pill border px-[18px] py-[7px] text-[13px] font-bold whitespace-nowrap transition ${
                  filter === key
                    ? key === "TODAY"
                      ? "border-brand-700 bg-brand-700 text-white"
                      : "border-ink bg-ink text-white"
                    : "border-line bg-surface text-ink-secondary hover:border-line-strong hover:text-ink"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {showToday && todayRow && (
            <article className="rounded-xl border-2 border-brand-500 bg-surface p-7 shadow-sm">
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-pill bg-brand-700 px-2 py-[3px] text-[10px] font-extrabold text-white uppercase">
                  Hari ini ({todayParts.weekday})
                </span>
                <span className="text-[11px] font-extrabold text-ink-secondary uppercase">
                  Reward: {todayRow.rewardXp} XP + streak
                </span>
              </div>
              <h2 className="mb-1 text-xl font-extrabold text-ink">{todayRow.moduleTitle}</h2>
              <p className="mb-4 text-[13px] text-ink-secondary">
                {todayRow.moduleSubject} · {todayRow.title}
              </p>
              <div className="mb-4">
                <div className="mb-1 flex justify-between text-[13px] font-bold">
                  <span>
                    {todayRow.completionCount}
                    {studentCount ? ` dari ${studentCount}` : ""} Siswa Selesai
                  </span>
                  {studentCount > 0 && <span className="text-teal-500">{pct}%</span>}
                </div>
                <div
                  className="h-2 w-full overflow-hidden rounded-pill bg-line-strong"
                  role="progressbar"
                  aria-valuenow={pct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Partisipasi siswa"
                >
                  <div className="h-full bg-teal-500" style={{ width: `${pct}%` }} />
                </div>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {todayRow.canManage && (
                  <>
                    <Button href={`/portal/modul/${todayRow.moduleId}`} size="sm">
                      Ubah Soal
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={pending}
                      onClick={() => mutate(() => toggleDailyChallenge({ id: todayRow.id, active: false }))}
                    >
                      Nonaktifkan
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={pending}
                      onClick={() => setConfirmCancelToday(true)}
                    >
                      Batalkan
                    </Button>
                  </>
                )}
              </div>
            </article>
          )}

          {filter !== "TODAY" && (
            <section>
              <h3 className="mb-3 text-base font-extrabold text-ink">{listTitle}</h3>
              {listRows.length === 0 ? (
                <div className="rounded-[16px] border border-line bg-surface px-6 py-8 text-center text-sm text-ink-secondary">
                  {filter === "ARCHIVE"
                    ? "Belum ada riwayat tantangan."
                    : "Belum ada tantangan terjadwal. Gunakan formulir Jadwalkan Tantangan."}
                </div>
              ) : (
                <div className="space-y-3">
                  {listRows.map((row) => (
                    <ScheduleRow
                      key={row.id}
                      row={row}
                      today={today}
                      busy={pending}
                      onToggle={(r, active) => mutate(() => toggleDailyChallenge({ id: r.id, active }))}
                      onCancel={(r) => mutate(() => cancelDailyChallenge({ id: r.id }))}
                    />
                  ))}
                </div>
              )}
            </section>
          )}

          {filter === "TODAY" && !todayRow && (
            <div className="rounded-[16px] border border-line bg-surface px-6 py-8 text-center text-sm text-ink-secondary">
              Belum ada tantangan aktif hari ini.
            </div>
          )}
        </div>

        <aside className="min-w-0 space-y-5">
          <div className={CARD}>
            <h2 className="mb-4 flex items-center gap-2.5 text-[17px] font-extrabold text-ink">
              <span className="flex size-8 items-center justify-center rounded-[10px] bg-teal-50 text-teal-500">
                <Settings className="size-4" />
              </span>
              Pengaturan Tantangan
            </h2>
            <dl className="space-y-2 text-[13px]">
              <div className="flex justify-between">
                <dt>Waktu Rilis</dt>
                <dd className="font-bold">00:00 WIB</dd>
              </div>
              <div className="flex justify-between">
                <dt>Batas Waktu</dt>
                <dd className="font-bold">23:59 WIB</dd>
              </div>
            </dl>
          </div>

          <ScheduleForm modules={modules} today={today} onDone={() => router.refresh()} />

          <div className={CARD}>
            <h2 className="mb-4 flex items-center gap-2.5 text-[17px] font-extrabold text-ink">
              <span className="flex size-8 items-center justify-center rounded-[10px] bg-gold-50 text-gold-600">
                <Trophy className="size-4" />
              </span>
              Top 5 Solver Hari Ini
            </h2>
            {topSolvers.length === 0 ? (
              <p className="text-[13px] text-ink-secondary">Belum ada siswa yang menyelesaikan.</p>
            ) : (
              <ol className="space-y-2.5">
                {topSolvers.map((s, i) => (
                  <li key={i} className="flex items-center gap-2.5 text-[13px]">
                    <span className="flex size-[22px] shrink-0 items-center justify-center rounded-full bg-gold-500 text-[11px] font-extrabold text-ink">
                      {i + 1}
                    </span>
                    <strong className="min-w-0 flex-1 truncate">{s.name}</strong>
                    <span className="text-xs font-extrabold text-teal-500">
                      {s.durationSec ? `${fmtDuration(s.durationSec)} • ` : ""}
                      {s.score ?? 0} Poin
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </aside>
      </div>
      <ConfirmDialog
        open={confirmCancelToday}
        title="Batalkan tantangan hari ini?"
        confirmLabel="Ya, batalkan"
        onCancel={() => setConfirmCancelToday(false)}
        onConfirm={() => {
          setConfirmCancelToday(false);
          if (todayRow) mutate(() => cancelDailyChallenge({ id: todayRow.id }));
        }}
      />
    </div>
  );
}
