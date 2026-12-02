"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  CalendarClock,
  Users,
  School,
  Menu,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { IconButton } from "@/components/ui/IconButton";
import { LogoutButton } from "@/components/auth/LogoutButton";

const NAV: {
  key: "overview" | "bank" | "daily" | "students" | "manage";
  label: string;
  href: string;
  icon: React.ReactNode;
  adminOnly?: boolean;
}[] = [
  { key: "overview", label: "Ringkasan", href: "/portal", icon: <BarChart3 /> },
  { key: "bank", label: "Modul", href: "/portal/modul", icon: <BookOpen /> },
  {
    key: "daily",
    label: "Tantangan Harian",
    href: "/portal/tantangan",
    icon: <CalendarClock />,
  },
  {
    key: "students",
    label: "Siswa & Kelas",
    href: "/portal/siswa",
    icon: <Users />,
  },
  {
    key: "manage",
    label: "Guru & Kelas",
    href: "/portal/guru-kelas",
    icon: <School />,
    adminOnly: true,
  },
];

export interface PortalShellProps {
  children: React.ReactNode;
  teacherName?: string;
  teacherRole?: string;
  role: "ADMIN" | "TEACHER";
}

export function PortalShell({
  children,
  teacherName = "Guru",
  teacherRole = "Portal Guru",
  role,
}: PortalShellProps) {
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const pathname = usePathname();
  const items = NAV.filter((n) => !n.adminOnly || role === "ADMIN");
  // Longest matching href wins, so /portal/modul/baru beats /portal/modul.
  const active = items.filter(
    (n) => pathname === n.href || pathname.startsWith(n.href + "/"),
  ).sort((a, b) => b.href.length - a.href.length)[0]?.key;
  const closeButtonRef = React.useRef<HTMLButtonElement>(null);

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

  const sidebar = (
    <div className="flex h-full flex-col bg-page px-[18px] py-6">
      <div className="px-3 pb-7">
        <BrandLogo role={teacherRole} />
      </div>
      <nav aria-label="Navigasi portal" className="flex-1 space-y-2">
        {items.map((item) => {
          const isActive = item.key === active;
          return (
            <Link
              key={item.key}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              onClick={() => setDrawerOpen(false)}
              className={cn(
                "flex items-center gap-3.5 rounded-md px-[18px] py-3 text-[15px] font-semibold whitespace-nowrap transition-colors duration-150",
                isActive
                  ? "bg-brand-50 text-brand-600"
                  : "text-ink-secondary hover:bg-surface hover:text-ink",
              )}
            >
              <span
                className={cn(
                  "flex [&>svg]:size-5",
                  isActive ? "text-brand-500" : "text-ink-secondary",
                )}
              >
                {item.icon}
              </span>
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>
      <div className="space-y-2.5 pt-4">
        <div className="flex items-center gap-2.5 rounded-md border border-line bg-surface p-2.5">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-ink font-extrabold text-white">
            {teacherName
              .split(" ")
              .slice(-2)
              .map((part) => part[0])
              .join("")
              .toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-extrabold text-ink">
              {teacherName}
            </p>
            <p className="truncate text-[11px] text-ink-secondary">
              {teacherRole}
            </p>
          </div>
        </div>
        <LogoutButton className="rounded-pill border border-line bg-surface text-ink-secondary hover:bg-surface hover:text-ink" />
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-page">
      <aside className="sticky top-0 hidden h-screen w-[250px] shrink-0 self-start overflow-y-auto border-r border-line lg:block">
        {sidebar}
      </aside>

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
              className="absolute top-4 right-3 z-10 flex size-9 items-center justify-center rounded-full text-ink-secondary hover:bg-surface"
            >
              <X className="size-5" />
            </button>
            {sidebar}
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex items-center gap-3 border-b border-line bg-page/85 px-4 py-3 backdrop-blur-md lg:hidden">
          <IconButton
            label="Buka menu"
            variant="outline"
            size="md"
            onClick={() => setDrawerOpen(true)}
          >
            <Menu className="size-5" />
          </IconButton>
          <span className="rounded-md border border-brand-100 bg-brand-50 px-2.5 py-1 text-[11px] font-extrabold tracking-[0.06em] text-brand-600 uppercase">
            {teacherRole}
          </span>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-9 lg:pt-6 lg:pb-10">
          <div className="w-full max-w-[1200px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
