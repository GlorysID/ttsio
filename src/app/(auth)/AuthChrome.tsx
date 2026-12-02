"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const tiles = [
  { l: "B", s: "top-[10%] left-[6%]", c: "", r: -6 },
  { l: "K", s: "top-[17%] left-[3%]", c: "", r: 4 },
  { l: "P", s: "top-[35%] left-[7%]", c: "", r: 10 },
  { l: "X", s: "top-[75%] left-[4%]", c: "dark", r: -8 },
  { l: "T", s: "top-[72%] left-[8%]", c: "gold", r: 6 },
  { l: "X", s: "top-[6%] right-[14%]", c: "orange", r: 8 },
  { l: "O", s: "top-[6%] right-[7%]", c: "gold", r: -5 },
  { l: "Y", s: "top-[21%] right-[6%]", c: "orange", r: 14 },
  { l: "L", s: "top-[68%] right-[12%]", c: "", r: 6 },
  { l: "R", s: "top-[92%] right-[20%]", c: "", r: -4 },
];

const tone: Record<string, string> = {
  "": "bg-[#F3EBD8] border-[#E2D7C2] text-[#38332A]",
  orange: "bg-brand-500 border-brand-600 text-white",
  gold: "bg-[#F59E0B] border-gold-600 text-white",
  dark: "bg-[#38332A] border-[#231F1A] text-white",
};

export function AuthChrome() {
  const path = usePathname();
  const pill = (href: string, label: string) => (
    <Link
      href={href}
      aria-current={path === href ? "page" : undefined}
      className={`rounded-pill px-[18px] py-1.5 text-[13.5px] font-bold outline-none focus-visible:ring-2 focus-visible:ring-white ${
        path === href ? "bg-brand-700 text-white" : "text-[#D6D3D1]"
      }`}
    >
      {label}
    </Link>
  );
  return (
    <>
      <Link
        href="/"
        aria-label="Kembali ke beranda"
        className="absolute left-4 top-6 z-10 grid size-11 place-items-center rounded-[12px] border border-line bg-white text-ink shadow-sm outline-none transition-transform hover:-translate-x-0.5 hover:bg-page focus-visible:ring-2 focus-visible:ring-brand-500 sm:left-9 sm:top-8"
      >
        <ArrowLeft size={20} strokeWidth={2.5} aria-hidden />
      </Link>
      <nav
        aria-label="Masuk atau daftar"
        className="absolute left-1/2 top-6 z-10 flex -translate-x-1/2 rounded-pill bg-[#3B3835] p-1 shadow-[0_4px_12px_rgba(0,0,0,0.15)] sm:top-8"
      >
        {pill("/masuk", "Masuk")}
        {pill("/daftar", "Daftar")}
      </nav>
      <div aria-hidden className="pointer-events-none absolute inset-0 z-[1] overflow-hidden">
        {tiles.map((t, i) => (
          <div
            key={i}
            style={{ transform: `rotate(${t.r}deg)` }}
            className={`absolute ${t.s} hidden size-[42px] place-items-center rounded-[9px] border-[1.5px] font-display text-lg font-extrabold shadow-[0_4px_8px_rgba(45,35,20,0.08)] sm:grid ${tone[t.c]}`}
          >
            {t.l}
          </div>
        ))}
      </div>
    </>
  );
}
