"use client";

import * as React from "react";
import { useActionState } from "react";
import { CheckCircle2, ShieldCheck } from "lucide-react";

import {
  changePassword,
  updateProfile,
  type ProfileActionState,
} from "@/features/auth/profile";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/utils/cn";

// ─── Types ───────────────────────────────────────────────────────────────────

export interface SettingsInitial {
  name: string;
  email: string;
  role: string;
  avatarColor: string;
}

const EMPTY_STATE: ProfileActionState = {};

/** Swatch palette matches the seeded avatar colours. */
const AVATAR_COLORS = [
  { hex: "#F05D38", label: "Jingga" },
  { hex: "#DE4C27", label: "Merah bata" },
  { hex: "#0A7D75", label: "Teal" },
  { hex: "#06B6D4", label: "Sian" },
  { hex: "#8B5CF6", label: "Ungu" },
  { hex: "#F7B500", label: "Emas" },
  { hex: "#059669", label: "Hijau" },
  { hex: "#E11D48", label: "Merah muda" },
  { hex: "#1C1917", label: "Arang" },
];

const ROLE_LABEL: Record<string, string> = {
  STUDENT: "Siswa",
  TEACHER: "Guru",
  ADMIN: "Admin",
};

function avatarTextColor(hex: string): string {
  const h = hex.replace("#", "");
  if (h.length !== 6) return "#FFFFFF";
  const lin = (c: number) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  const r = lin(parseInt(h.slice(0, 2), 16) / 255);
  const g = lin(parseInt(h.slice(2, 4), 16) / 255);
  const b = lin(parseInt(h.slice(4, 6), 16) / 255);
  const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return 1.05 / (l + 0.05) >= (l + 0.05) / 0.05 ? "#FFFFFF" : "#1C1917";
}

function initial(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0] ?? "")
      .join("")
      .toUpperCase() || "?"
  );
}

// ─── Small shared bits ───────────────────────────────────────────────────────

function StatusLine({
  state,
}: {
  state: { message?: string; error?: string };
}) {
  if (!state.message && !state.error) return null;
  return (
    <p
      role="status"
      className={cn(
        "flex items-center gap-1.5 rounded-md border px-3 py-2 text-sm font-medium",
        state.error
          ? "border-danger-500/30 bg-danger-50 text-danger-600"
          : "border-teal-500/30 bg-teal-50 text-teal-700",
      )}
    >
      {state.error ? (
        state.error
      ) : (
        <>
          <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
          {state.message}
        </>
      )}
    </p>
  );
}

// ─── Panels ──────────────────────────────────────────────────────────────────

export function SettingsPanels({ initial: data }: { initial: SettingsInitial }) {
  const [profileState, profileAction, profilePending] = useActionState(
    updateProfile,
    EMPTY_STATE,
  );
  const [passwordState, passwordAction, passwordPending] = useActionState(
    changePassword,
    EMPTY_STATE,
  );
  const [color, setColor] = React.useState(data.avatarColor);
  const [name, setName] = React.useState(data.name);

  return (
    <div className="mx-auto max-w-xl space-y-5">
      {/* Profile card */}
      <Card as="section" aria-label="Profil">
        <div className="mb-5 flex items-center gap-4">
          <span
            role="img"
            aria-label={`Avatar ${name}`}
            style={{ backgroundColor: color, color: avatarTextColor(color) }}
            className="flex size-16 shrink-0 items-center justify-center rounded-full font-display text-xl font-extrabold shadow-sm"
          >
            {initial(name)}
          </span>
          <div className="min-w-0">
            <p className="truncate font-display text-lg font-extrabold text-ink">
              {name || data.name}
            </p>
            <p className="truncate text-sm text-ink-secondary">{data.email}</p>
            <div className="mt-1.5">
              <Badge tone="brand">{ROLE_LABEL[data.role] ?? data.role}</Badge>
            </div>
          </div>
        </div>

        <form action={profileAction} className="space-y-4">
          <div>
            <span className="mb-2 block text-sm font-bold text-ink">
              Nama tampilan
            </span>
            <Input
              name="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Nama lengkap"
              autoComplete="name"
              error={profileState.fieldErrors?.name}
            />
          </div>

          <fieldset>
            <legend className="mb-2 text-sm font-bold text-ink">
              Warna avatar
            </legend>
            <div className="flex flex-wrap gap-2">
              {AVATAR_COLORS.map((option) => {
                const selected = color === option.hex;
                return (
                  <label
                    key={option.hex}
                    title={option.label}
                    className={cn(
                      "relative cursor-pointer rounded-full transition-transform duration-150",
                      selected
                        ? "scale-110 ring-2 ring-offset-2 ring-ink"
                        : "hover:scale-105",
                    )}
                    style={
                      {
                        backgroundColor: option.hex,
                        "--tw-ring-color": option.hex,
                      } as React.CSSProperties
                    }
                  >
                    <input
                      type="radio"
                      name="avatarColor"
                      value={option.hex}
                      checked={selected}
                      onChange={() => setColor(option.hex)}
                      className="absolute inset-0 cursor-pointer opacity-0"
                      aria-label={`Warna ${option.label}`}
                    />
                    <span
                      aria-hidden="true"
                      className="block size-9 rounded-full"
                    />
                    <span className="sr-only">{option.label}</span>
                  </label>
                );
              })}
            </div>
            <p className="mt-2 text-xs text-ink-secondary">
              Warna ini dipakai pada avatar, papan peringkat, dan daftar kelas.
            </p>
          </fieldset>

          <StatusLine state={profileState} />

          <Button
            type="submit"
            variant="primary"
            loading={profilePending}
            size="md"
          >
            {profilePending ? "Menyimpan…" : "Simpan Profil"}
          </Button>
        </form>
      </Card>

      {/* Password card */}
      <Card as="section" aria-label="Ganti password">
        <div className="mb-5 flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-md bg-teal-50 text-teal-600">
            <ShieldCheck className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h3 className="font-display text-base font-extrabold text-ink">
              Ganti Password
            </h3>
            <p className="text-xs text-ink-secondary">
              Minimal 8 karakter, dan berbeda dari password lama.
            </p>
          </div>
        </div>

        <form action={passwordAction} className="space-y-4">
          <div className="space-y-1.5">
            <Input
              name="currentPassword"
              type="password"
              autoComplete="current-password"
              label="Password saat ini"
              placeholder="••••••••"
              error={passwordState.fieldErrors?.currentPassword}
            />
          </div>
          <div className="space-y-1.5">
            <Input
              name="newPassword"
              type="password"
              autoComplete="new-password"
              label="Password baru"
              placeholder="Minimal 8 karakter"
              error={passwordState.fieldErrors?.newPassword}
            />
          </div>
          <div className="space-y-1.5">
            <Input
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              label="Ulangi password baru"
              placeholder="••••••••"
              error={passwordState.fieldErrors?.confirmPassword}
            />
          </div>

          <StatusLine state={passwordState} />

          <Button
            type="submit"
            variant="outline"
            loading={passwordPending}
            size="md"
          >
            {passwordPending ? "Memproses…" : "Ubah Password"}
          </Button>
        </form>
      </Card>
    </div>
  );
}

