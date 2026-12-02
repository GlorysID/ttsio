import { EmptyState } from "@/components/ui/EmptyState";
import type { ClassStatus, getReportData } from "@/features/reports/queries";

const pill: Record<ClassStatus, string> = {
  "Sangat Baik": "bg-teal-50 text-teal-500",
  Optimal: "bg-teal-50 text-teal-500",
  "Perlu Perhatian": "bg-gold-500 text-ink-on-gold",
};

const th =
  "border-b border-line bg-page px-4 py-3.5 text-left text-xs font-bold tracking-[0.05em] whitespace-nowrap text-ink-secondary uppercase";
const td = "border-b border-line-subtle px-4 py-4 text-sm";

const masteryColor = (v: number) =>
  v >= 85 ? "text-teal-500" : v >= 75 ? "text-gold-600" : "text-danger-500";
const masteryFill = (v: number) =>
  v >= 85 ? "bg-teal-500" : v >= 75 ? "bg-gold-500" : "bg-danger-500";

export function ReportSections({
  data,
}: {
  data: Awaited<ReturnType<typeof getReportData>>;
}) {
  const active = data.weekly.filter((w) => w.attempts > 0);
  const last = data.weekly[data.weekly.length - 1];
  const prev = data.weekly[data.weekly.length - 2];
  const peak = active.reduce<(typeof active)[number] | null>(
    (best, w) => (!best || w.avgScore > best.avgScore ? w : best),
    null,
  );
  const delta =
    last && prev && last.attempts > 0 && prev.attempts > 0
      ? last.avgScore - prev.avgScore
      : null;
  const classes = [...data.classes].sort((a, b) => b.avgScore - a.avgScore);

  return (
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[2fr_1fr]">
        <div className="min-w-0">
          {/* Weekly trend */}
          <section className="mb-6 rounded-xl border border-line bg-surface px-7 py-[26px] shadow-sm">
            <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="mb-0.5 font-display text-[17px] font-extrabold text-ink">
                  Tren Rata-rata Skor & Partisipasi Mingguan
                </h3>
                <p className="text-[13px] text-ink-secondary">
                  Perkembangan nilai rata-rata siswa dan tingkat penyelesaian
                  tugas per minggu.
                </p>
              </div>
              <div className="flex gap-4 text-[13px] font-bold">
                <span className="flex items-center gap-1.5">
                  <span className="size-2.5 rounded-[3px] bg-brand-500" />
                  Rata-rata Skor
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="size-2.5 rounded-[3px] bg-success-500" />
                  Partisipasi (%)
                </span>
              </div>
            </div>

            <div
              className="flex h-[200px] items-end justify-between gap-2 border-b-[1.5px] border-line px-2 pt-2.5 pb-6 sm:gap-4 sm:px-5"
              role="img"
              aria-label="Grafik rata-rata skor dan partisipasi per minggu selama 6 minggu terakhir"
            >
              {data.weekly.map((w, i) => {
                const isLast = i === data.weekly.length - 1;
                return (
                  <div
                    key={w.key}
                    className="relative flex flex-1 flex-col items-center gap-2"
                  >
                    <div className="flex h-[160px] w-full items-end justify-center gap-1.5">
                      <div
                        className={`w-3 rounded-t-[4px] sm:w-4 ${isLast ? "bg-brand-600" : "bg-brand-500"}`}
                        style={{ height: `${Math.max(w.avgScore * 1.6, 3)}px` }}
                        title={`Skor: ${w.avgScore}`}
                      />
                      <div
                        className={`w-3 rounded-t-[4px] sm:w-4 bg-success-500`}
                        style={{
                          height: `${Math.max(w.participation * 1.6, 3)}px`,
                        }}
                        title={`Partisipasi: ${w.participation}%`}
                      />
                    </div>
                    <span
                      className={`absolute -bottom-[26px] text-[11px] font-bold whitespace-nowrap ${isLast ? "text-brand-500" : "text-ink-secondary"}`}
                    >
                      {w.label}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-ink-secondary">
              <span>
                {delta === null
                  ? "Belum cukup data untuk membandingkan dengan minggu sebelumnya."
                  : delta >= 0
                    ? `Rata-rata skor naik ${delta} poin dibanding minggu lalu.`
                    : `Rata-rata skor turun ${Math.abs(delta)} poin dibanding minggu lalu.`}
              </span>
              {peak && (
                <span className="rounded-pill bg-teal-50 px-2 py-[3px] text-[11px] font-extrabold text-teal-500">
                  Puncak Skor: {peak.avgScore} ({peak.label})
                </span>
              )}
            </div>
          </section>

          {/* Class comparison */}
          <section className="overflow-hidden rounded-xl border border-line bg-surface shadow-sm">
            <div className="px-5 pt-[18px] pb-2.5">
              <h3 className="font-display text-base font-extrabold text-ink">
                Perbandingan Performa Antar Rombel
              </h3>
              <p className="text-xs text-ink-secondary">
                Hasil kumulatif pengerjaan modul pembelajaran TTS, diurutkan
                per skor
              </p>
            </div>
            {classes.length === 0 ? (
              <EmptyState title="Belum ada kelas yang Anda ajar." className="m-5" />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr>
                      <th className={th}>Rombel</th>
                      <th className={th}>Siswa</th>
                      <th className={th}>Modul Selesai</th>
                      <th className={th}>Rata-rata Skor</th>
                      <th className={th}>Partisipasi</th>
                      <th className={th}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {classes.map((c) => (
                      <tr key={c.classId}>
                        <td className={td}>
                          <strong>{c.name}</strong>
                        </td>
                        <td className={td}>{c.students} Siswa</td>
                        <td className={td}>{c.modulesDone} Modul</td>
                        <td
                          className={`${td} font-extrabold ${c.avgScore >= 80 ? "text-brand-500" : "text-gold-600"}`}
                        >
                          {c.avgScore || "–"}
                        </td>
                        <td
                          className={`${td} font-bold ${c.participation >= 80 ? "text-teal-500" : "text-gold-600"}`}
                        >
                          {c.participation}%
                        </td>
                        <td className={td}>
                          <span
                            className={`rounded-pill px-2 py-[3px] text-[10px] font-extrabold whitespace-nowrap ${pill[c.status]}`}
                          >
                            {c.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        <div className="min-w-0">
          {/* Topic mastery */}
          <section className="mb-5 rounded-xl border border-line bg-surface p-6 shadow-sm">
            <h3 className="mb-1 flex items-center gap-2.5 font-display text-[17px] font-extrabold text-ink">
              <span aria-hidden="true">🎯</span>
              Penguasaan Materi (Topik)
            </h3>
            <p className="mb-3.5 text-xs text-ink-secondary">
              Berdasarkan persentase akurasi jawaban siswa
            </p>
            {data.topics.length === 0 ? (
              <EmptyState title="Belum ada percobaan selesai untuk ditampilkan." className="py-8" />
            ) : (
              data.topics.slice(0, 6).map((t) => (
                <div key={t.topic} className="mb-3.5 last:mb-0">
                  <div className="mb-1 flex justify-between gap-2 text-[13px] font-bold">
                    <span>{t.topic}</span>
                    <span className={masteryColor(t.accuracy)}>
                      {t.accuracy}%
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-label={`Penguasaan topik ${t.topic}`}
                    aria-valuenow={t.accuracy}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="h-1.5 w-full overflow-hidden rounded-pill bg-line-subtle"
                  >
                    <div
                      className={`h-full rounded-pill ${masteryFill(t.accuracy)}`}
                      style={{ width: `${t.accuracy}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </section>

          {/* Remedial */}
          <section className="rounded-xl border border-line bg-surface p-6 shadow-sm">
            <h3 className="mb-1 flex items-center gap-2.5 font-display text-[17px] font-extrabold text-ink">
              <span aria-hidden="true">⚠️</span>
              Topik yang Perlu Remidi
            </h3>
            <p className="mb-3.5 text-xs text-ink-secondary">
              Topik dengan akurasi &lt; 75% membutuhkan pengayaan
            </p>
            {data.remedial.length === 0 ? (
              <p className="text-sm text-ink-secondary">
                Semua topik di atas KKM 75%. Pertahankan performa kelas Anda!
              </p>
            ) : (
              data.remedial.map((t) => (
                <div
                  key={t.topic}
                  className="mb-2.5 border-b border-line pb-3 last:mb-0 last:border-0 last:pb-0"
                >
                  <div className="flex justify-between gap-2 text-[13px] font-extrabold">
                    <span>{t.topic}</span>
                    <span className="whitespace-nowrap text-danger-500">
                      {100 - t.accuracy}% Salah
                    </span>
                  </div>
                  <div className="mb-1.5 text-[11.5px] text-ink-secondary">
                    {t.subject} • {t.correctWords}/{t.totalWords} kata benar •{" "}
                    {t.attempts} percobaan
                  </div>
                </div>
              ))
            )}
          </section>
        </div>
      </div>
  );
}
