"use client";

import Link from "next/link";
import { cn } from "@/lib/utils/cn";
import type { LeaderboardPeriod } from "@/lib/leaderboard";

export type { LeaderboardPeriod } from "@/lib/leaderboard";

export interface LeaderboardTabsProps {
  active: LeaderboardPeriod;
  scope: "kelas" | "semua";
  hasClass: boolean;
}

const ITEMS: {
  value: LeaderboardPeriod;
  label: string;
}[] = [
  { value: "hari", label: "Hari Ini" },
  { value: "minggu", label: "Minggu Ini" },
  { value: "bulan", label: "Bulan Ini" },
];

const SCOPES = [
  { value: "kelas", label: "Kelas Saya" },
  { value: "semua", label: "Semua Siswa" },
] as const;

const NAV = "inline-flex w-full items-center rounded-pill bg-line p-1 sm:w-auto";

export function LeaderboardTabs({ active, scope, hasClass }: LeaderboardTabsProps) {
  const link = (periode: string, lingkup: string) =>
    `/peringkat?periode=${periode}&lingkup=${lingkup}`;
  return (
    <div className="flex flex-col gap-2 sm:items-end">
    {hasClass && (
      <nav aria-label="Lingkup peringkat" className={NAV}>
        {SCOPES.map((item) => (
          <Link
            key={item.value}
            href={link(active, item.value)}
            scroll={false}
            aria-current={item.value === scope ? "page" : undefined}
            className={cn(
              "inline-flex flex-1 items-center justify-center rounded-pill px-4 py-1.5 text-[13px] font-bold whitespace-nowrap transition-all duration-150 sm:flex-none sm:px-[18px]",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500",
              item.value === scope
                ? "bg-surface text-ink shadow-[0_2px_6px_rgba(0,0,0,0.06)]"
                : "text-ink-secondary hover:text-ink",
            )}
          >
            {item.label}
          </Link>
        ))}
      </nav>
    )}
    <nav aria-label="Periode peringkat" className={NAV}>
      {ITEMS.map((item) => {
        const isActive = item.value === active;
        return (
          <Link
            key={item.value}
            href={link(item.value, scope)}
            scroll={false}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "inline-flex flex-1 items-center justify-center rounded-pill px-4 py-1.5 text-[13px] font-bold whitespace-nowrap transition-all duration-150 sm:flex-none sm:px-[18px]",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500",
              isActive
                ? "bg-surface text-ink shadow-[0_2px_6px_rgba(0,0,0,0.06)]"
                : "text-ink-secondary hover:text-ink",
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
    </div>
  );
}