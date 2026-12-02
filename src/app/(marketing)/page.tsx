import Link from "next/link";
import Image from "next/image";
import { Map, Flame, Trophy, GraduationCap } from "lucide-react";
import { LandingNav } from "@/components/marketing/LandingNav";
import { Reveal } from "@/components/marketing/Reveal";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Card } from "@/components/ui/Card";

const STEPS = [
  { tone: "bg-gold-50 text-gold-600", title: "Pilih Topik & Level", desc: "Pilih modul dari Geografi, Sains, Sejarah, hingga Bahasa sesuai kurikulum kelasmu." },
  { tone: "bg-cyan-50 text-cyan-600", title: "Pecahkan Petunjuk", desc: "Gunakan teknik mengingat aktif untuk menebak kata mendatar dan menurun dalam kisi silang berpotongan." },
  { tone: "bg-purple-50 text-purple-600", title: "Kumpulkan XP & Streak", desc: "Raih XP dari setiap TTS yang selesai dan jaga streak harianmu tetap menyala." },
  { tone: "bg-brand-50 text-brand-700", title: "Naik Peringkat", desc: "Terus berlatih dan naik di papan peringkat XP." },
];

const MODES = [
  { id: "mode-stage", icon: Map, tone: "bg-brand-50 text-brand-500", title: "Main TTS per Modul", desc: "Pilih modul, lalu selesaikan TTS-nya di tingkat Mudah, Sedang, atau Sulit." },
  { id: "mode-harian", icon: Flame, tone: "bg-danger-50 text-danger-500", title: "Tantangan Harian", desc: "Puzzle baru setiap hari. Selesaikan untuk menjaga streak dan menambah XP." },
  { id: "peringkat", icon: Trophy, tone: "bg-gold-50 text-gold-600", title: "Peringkat XP", desc: "Kumpulkan XP dari setiap TTS yang kamu selesaikan dan naik ke puncak peringkat." },
  { id: "untuk-guru", icon: GraduationCap, tone: "bg-purple-50 text-purple-600", title: "Modul Buatan Guru (AI)", desc: "Guru membuat modul TTS dengan bantuan AI dalam hitungan detik dan memantau perkembangan kelas." },
];

const FOOTER_LINKS = [
  { label: "Cara Kerja", href: "#cara-kerja" },
  { label: "Mode Permainan", href: "#mode-permainan" },
  { label: "Masuk", href: "/masuk" },
  { label: "Daftar", href: "/daftar" },
];

const SECTION = "px-4 py-16 text-center sm:px-6 sm:py-20";
const H2 = "mb-3 font-display text-[clamp(26px,3.6vw,34px)] leading-tight font-black text-balance text-ink";
const LEAD = "mx-auto mb-10 max-w-[560px] text-base leading-relaxed text-pretty text-ink-secondary sm:mb-12";
const TEXT_LINK = "font-bold text-brand-800 underline underline-offset-4 hover:text-brand-700";

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-page">
      <a
        href="#konten"
        className="sr-only z-[60] rounded-pill bg-ink px-4 py-2 text-sm font-bold text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:px-4 focus:py-2"
      >
        Lompat ke konten
      </a>
      <LandingNav />
      <main id="konten" className="flex-1">
        <section className="mx-auto max-w-[980px] px-4 pt-12 pb-16 text-center sm:px-6 sm:pt-16 sm:pb-20">
          <h1 className="mx-auto max-w-[820px] font-display text-[clamp(32px,5.2vw,54px)] leading-[1.12] font-black text-balance text-ink">
            Cara yang <span className="text-brand-500">Gratis</span>,{" "}
            <span className="text-teal-500">Seru</span>, dan{" "}
            <span className="text-brand-800">Efektif</span> untuk menyelesaikan teka-teki silang!
          </h1>
          <p className="mx-auto mt-5 mb-8 max-w-[620px] text-base leading-relaxed text-pretty text-ink-secondary sm:text-lg">
            Platform Teka-Teki Silang edukatif bertenaga AI untuk siswa dan guru. Asah ingatan aktif lewat TTS per modul, tantangan harian, dan peringkat XP.
          </p>
          <div className="mb-12 flex flex-col items-center gap-4 sm:mb-14">
            <Button href="/daftar" size="lg">Main Sekarang</Button>
            <p className="text-sm text-ink-secondary">
              Sudah punya akun?{" "}
              <Link href="/masuk" className={TEXT_LINK}>Masuk di sini</Link>
            </p>
          </div>
          <div className="relative mx-auto aspect-[3/2] w-full max-w-[860px] overflow-hidden rounded-card border border-line bg-surface shadow-card">
            <Image src="/assets/hero_crossword.jpg" alt="Papan teka-teki silang TTSIO" fill priority sizes="(min-width: 900px) 860px, 100vw" className="object-cover" />
          </div>
        </section>

        <section id="cara-kerja" className={`scroll-mt-20 bg-page ${SECTION}`}>
          <Reveal>
            <Badge eyebrow tone="teal" className="mb-4 text-teal-700">Cara Kerja</Badge>
            <h2 className={H2}>4 Langkah Mudah Menguasai Materi</h2>
            <p className={LEAD}>
              Belajar mandiri maupun tugas sekolah jadi seru dan adiktif dengan mekanisme permainan interaktif.
            </p>
          </Reveal>
          <ol className="mx-auto grid max-w-[1100px] gap-4 text-left sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <Card key={s.title} as="li" className="flex gap-4 sm:block">
                <span className={`flex size-10 shrink-0 items-center justify-center rounded-md font-display text-lg font-black sm:mb-4 ${s.tone}`}>{i + 1}</span>
                <div>
                  <h3 className="mb-1.5 font-display text-[17px] leading-snug font-extrabold text-ink">{s.title}</h3>
                  <p className="text-sm leading-relaxed text-ink-secondary">{s.desc}</p>
                </div>
              </Card>
            ))}
          </ol>
        </section>

        <section id="mode-permainan" className={`scroll-mt-20 bg-surface ${SECTION}`}>
          <Reveal>
            <Badge eyebrow tone="brand" className="mb-4 text-brand-800">Mode Permainan</Badge>
            <h2 className={H2}>Pilihan Mode untuk Setiap Gaya Belajar</h2>
            <p className={LEAD}>Empat cara untuk berlatih dan terus termotivasi.</p>
          </Reveal>
          <ul className="mx-auto grid max-w-[1100px] gap-4 text-left sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
            {MODES.map((m) => (
              <li key={m.id} id={m.id} className="scroll-mt-24">
                <Card className="flex h-full gap-4 bg-page sm:block">
                  <span className={`flex size-12 shrink-0 items-center justify-center rounded-md sm:mb-4 ${m.tone}`}>
                    <m.icon className="size-6" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="mb-1.5 font-display text-[17px] leading-snug font-extrabold text-ink">{m.title}</h3>
                    <p className="text-sm leading-relaxed text-ink-secondary">{m.desc}</p>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
          <Button href="/daftar" size="lg" className="mt-10 sm:mt-12">Daftar dan Coba</Button>
        </section>

        <section className="bg-gradient-to-br from-brand-50 to-page px-4 py-16 text-center sm:px-6 sm:py-20">
          <div className="mx-auto max-w-[640px]">
            <h2 className={H2}>Siap Menjadi Master Teka-Teki Silang?</h2>
            <p className="mb-8 text-base text-ink-secondary">Daftar gratis dan mulai berlatih hari ini.</p>
            <div className="flex flex-col items-center gap-4">
              <Button href="/daftar" size="lg">Daftar Akun Gratis</Button>
              <p className="text-sm text-ink-secondary">
                Sudah punya akun?{" "}
                <Link href="/masuk" className={TEXT_LINK}>Masuk</Link>
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-ink text-[13px] text-stone-300">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-start md:justify-between">
          <div className="flex flex-col gap-2">
            <BrandLogo size="sm" className="[&_span.font-display]:text-white" />
            <p className="max-w-[280px] leading-relaxed text-stone-400">Ekosistem belajar teka-teki silang untuk siswa dan guru.</p>
          </div>
          <nav aria-label="Tautan footer">
            <ul className="flex flex-wrap gap-x-8 gap-y-3 text-sm font-semibold">
              {FOOTER_LINKS.map((l) => (
                <li key={l.href}>
                  {/* Plain <a> keeps #anchors in-page; Link handles the routes. */}
                  {l.href.startsWith("#") ? (
                    <a href={l.href} className="hover:text-white hover:underline hover:underline-offset-4">{l.label}</a>
                  ) : (
                    <Link href={l.href} className="hover:text-white hover:underline hover:underline-offset-4">{l.label}</Link>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="border-t border-white/10">
          <p className="mx-auto w-full max-w-6xl px-4 py-4 text-xs text-stone-400 sm:px-6">© {new Date().getFullYear()} TTSIO. Hak cipta dilindungi.</p>
        </div>
      </footer>
    </div>
  );
}
