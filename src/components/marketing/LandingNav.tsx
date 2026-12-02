"use client";

import * as React from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";

const LINKS = [
  { label: "Cara Kerja", href: "#cara-kerja" },
  { label: "Mode Permainan", href: "#mode-permainan" },
];

export function LandingNav() {
  const [open, setOpen] = React.useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-line/70 bg-page/80 backdrop-blur-md">
      <nav
        aria-label="Navigasi utama"
        className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6"
      >
        <Link
          href="/"
          className="rounded-sm focus-visible:outline-2.5 focus-visible:outline-offset-4 focus-visible:outline-brand-500"
        >
          <BrandLogo />
        </Link>

        <ul className="hidden items-center gap-8 lg:flex">
          {LINKS.map((link) => (
            <li key={link.href}>
              <a
                href={link.href}
                className="text-[15px] font-semibold text-ink-secondary transition-colors hover:text-brand-700"
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="hidden items-center gap-2 lg:flex">
          <Button href="/masuk" variant="outline" size="sm">Masuk</Button>
          <Button href="/daftar" size="sm">Daftar</Button>
        </div>

        <IconButton
          label={open ? "Tutup menu" : "Buka menu"}
          variant="outline"
          aria-expanded={open}
          aria-controls="menu-seluler"
          className="lg:hidden"
          onClick={() => setOpen((prev) => !prev)}
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </IconButton>
      </nav>

      {open && (
        <div
          id="menu-seluler"
          className="border-t border-line bg-surface px-4 py-4 lg:hidden"
        >
          <ul className="flex flex-col gap-1">
            {LINKS.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className="block rounded-md px-3 py-3 text-base font-semibold text-ink-secondary transition-colors hover:bg-page hover:text-ink"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex flex-col gap-2 border-t border-line pt-4">
            <Button href="/masuk" variant="outline" fullWidth>Masuk</Button>
            <Button href="/daftar" fullWidth>Daftar</Button>
          </div>
        </div>
      )}
    </header>
  );
}