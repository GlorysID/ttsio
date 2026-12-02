"use client";

import * as React from "react";
import { LogOut } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { logoutAction } from "@/features/auth/actions";

export interface LogoutButtonProps {
  /** Visible label. Defaults to "Keluar". */
  label?: string;
  /** Icon element; defaults to a `LogOut` icon. Pass `null` to hide. */
  icon?: React.ReactNode | null;
  className?: string;
}

/**
 * Real logout control.
 *
 * A `<Link href="/masuk">` does NOT clear the session cookie — `/masuk` is a
 * public route, so the cookie survives and the user stays logged in. Instead we
 * submit the `logoutAction` server action, which calls Auth.js `signOut` and
 * clears the cookie server-side.
 *
 * Rendered as a client component so it can be dropped into the (client)
 * `AppShell` / `PortalShell` sidebars. The `className` prop keeps the visual
 * design identical to the control it replaces.
 */
export function LogoutButton({
  label = "Keluar",
  icon = <LogOut className="size-4" />,
  className,
}: LogoutButtonProps) {
  return (
    <form action={logoutAction}>
      <button
        type="submit"
        className={cn(
          "flex w-full items-center justify-center gap-2 bg-ink px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-ink/90",
          className,
        )}
      >
        {icon}
        {label}
      </button>
    </form>
  );
}
