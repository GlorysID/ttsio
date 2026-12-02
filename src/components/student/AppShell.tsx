"use client";

import * as React from "react";
import Link from "next/link";
import {
  Home,
  Layers,
  Trophy,
  Settings,
  Menu,
  X,
  Flame,
  LogOut,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { IconButton } from "@/components/ui/IconButton";
import { Avatar } from "@/components/ui/Avatar";
import { LogoutButton } from "@/components/auth/LogoutButton";

export type StudentNavKey =
  | "home"
  | "levels"
  | "leaderboard"
  | "settings";

const NAV: {
  key: StudentNavKey;
  label: string;
  href: string;
  icon: React.ReactNode;
}[] = [
  { key: "home", label: "Beranda", href: "/beranda", icon: <Home /> },
  { key: "levels", label: "Modul", href: "/peta-level", icon: <Layers /> },
  {
    key: "leaderboard",
    label: "Peringkat",
    href: "/peringkat",
    icon: <Trophy />,
  },
];

const SETTINGS_NAV = {
  key: "settings",
  label: "Pengaturan",
  href: "/pengaturan",
  icon: <Settings />,
} as const;

export interface StudentStats {
  level: number;
  streak: number;
  xpCurrent: number;
  xpMax: number;
}

export interface AppShellProps {
  active: StudentNavKey;
  children: React.ReactNode;
  stats: StudentStats;
  userName?: string;
}

export function AppShell({
  active,
  children,
  stats,
  userName = "Siswa",
}: AppShellProps) {
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const closeButtonRef = React.useRef<HTMLButtonElement>(null);

  // Close the mobile drawer on ESC, and lock scroll while it's open.
  React.useEffect(() => {
    if (!drawerOpen) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setDrawerOpen(false);
    }
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [drawerOpen]);

  const pct = Math.min(100, Math.max(0, Math.round((stats.xpCurrent / stats.xpMax) * 100)));

  const renderNavItem = (item: (typeof NAV)[number] | typeof SETTINGS_NAV) => {
    const isActive = item.key === active;
    return (
      <Link
        key={item.key}
        href={item.href}
        aria-current={isActive ? "page" : undefined}
        onClick={() => setDrawerOpen(false)}
        className={cn(
          "flex items-center gap-3.5 rounded-md px-4 py-3 text-base font-semibold transition-all duration-150 focus-visible:outline-2 focus-visible:outline-brand-500",
          isActive
            ? "bg-brand-50 font-bold text-brand-500"
            : "text-ink-secondary hover:bg-page hover:text-ink",
        )}
      >
        <span className="flex size-5 items-center justify-center [&>svg]:size-[18px] [&>svg]:stroke-[2.3]">
          {item.icon}
        </span>
        {item.label}
      </Link>
    );
  };

  const sidebar = (
    <div className="flex h-full flex-col bg-surface px-4 py-6">
      <div className="px-3 pt-2 pb-7">
        <Link href="/beranda" aria-label="TTSIO — Beranda">
          <BrandLogo />
        </Link>
      </div>
      <nav aria-label="Menu utama" className="flex flex-1 flex-col gap-2">
        {NAV.map(renderNavItem)}
      </nav>
      <div className="mt-auto flex flex-col gap-2 border-t border-line pt-4">
        <div className="flex items-center gap-3 px-4 py-2">
          <Avatar name={userName} size="sm" />
          <p className="min-w-0 truncate text-sm font-bold text-ink">{userName}</p>
        </div>
        {renderNavItem(SETTINGS_NAV)}
        <LogoutButton
          icon={<LogOut className="size-4" />}
          className="justify-start gap-3.5 rounded-md bg-transparent px-4 text-base font-semibold text-ink-secondary hover:bg-page hover:text-ink focus-visible:outline-2 focus-visible:outline-brand-500"
        />
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-page">
      {/* Desktop sidebar */}
      <aside className="hidden w-[250px] shrink-0 border-r border-line lg:block">
        <div className="sticky top-0 h-screen">{sidebar}</div>
      </aside>

      {/* Mobile drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-90 lg:hidden">
          <div
            className="absolute inset-0 bg-ink/50 backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <div className="absolute inset-y-0 left-0 w-72 max-w-[85vw] shadow-modal">
            <button
              ref={closeButtonRef}
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Tutup menu"
              className="absolute top-4 right-3 z-10 flex size-9 items-center justify-center rounded-full text-ink-secondary hover:bg-page"
            >
              <X className="size-5" />
            </button>
            {sidebar}
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <main className="page-atmosphere flex-1 px-4 pt-4 pb-10 sm:px-6 lg:px-9 lg:pt-6">
          <div className="mx-auto w-full max-w-[1200px]">
            <header className="mb-7 flex flex-wrap items-center gap-x-3 gap-y-3">
              <IconButton
                label="Buka menu"
                variant="outline"
                size="md"
                className="lg:hidden"
                onClick={() => setDrawerOpen(true)}
              >
                <Menu className="size-5" />
              </IconButton>

              <Link href="/beranda" aria-label="TTSIO — Beranda" className="lg:hidden">
                <BrandLogo />
              </Link>

              <div className="ml-auto flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <span className="font-display text-sm font-extrabold text-ink">
                    Lv {stats.level}
                  </span>
                  <div
                    role="progressbar"
                    aria-valuenow={pct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`XP ${stats.xpCurrent} dari ${stats.xpMax}`}
                    className="h-2 w-16 overflow-hidden rounded-pill bg-line sm:w-24"
                  >
                    <div
                      className="h-full rounded-pill bg-brand-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <span className="inline-flex items-center gap-1.5 rounded-pill bg-gold-500 px-3 py-1 text-xs font-extrabold text-ink-on-gold">
                  <Flame className="size-4 fill-current" aria-hidden="true" />
                  <span aria-hidden="true">{stats.streak}</span>
                  <span className="sr-only">Streak {stats.streak} hari</span>
                </span>

              </div>
            </header>

            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
