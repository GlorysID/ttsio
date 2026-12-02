"use client";

import { Eye, EyeOff, Lock, Mail } from "lucide-react";
import { useActionState, useRef, useState } from "react";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { DEMO_ACCOUNTS } from "@/components/auth/demoAccounts";
import { loginAction, type AuthActionState } from "@/features/auth/actions";

const initialState: AuthActionState = {};

export function LoginForm() {
  const [state, formAction, pending] = useActionState(
    loginAction,
    initialState,
  );
  const [show, setShow] = useState(false);
  // Controlled so values survive React 19's post-action form reset.
  const [email, setEmail] = useState(state.email ?? "");
  const [password, setPassword] = useState("");
  const submitRef = useRef<HTMLButtonElement>(null);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {state.error ? (
        <p
          role="alert"
          className="rounded-md border border-danger-500/30 bg-danger-50 px-3 py-2 text-sm font-medium text-danger-600"
        >
          {state.error}
        </p>
      ) : null}

      <div className="space-y-1.5">
        <label htmlFor="email" className="sr-only">
          Email
        </label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          placeholder="Email (nama@sekolah.id)"
          leftIcon={<Mail aria-hidden />}
          error={state.fieldErrors?.email}
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="password" className="sr-only">
          Password
        </label>
        <Input
          id="password"
          name="password"
          type={show ? "text" : "password"}
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          placeholder="Password"
          leftIcon={<Lock aria-hidden />}
          error={state.fieldErrors?.password}
          rightSlot={
            <button
              type="button"
              onClick={() => setShow((v) => !v)}
              aria-label={show ? "Sembunyikan password" : "Tampilkan password"}
              aria-pressed={show}
              className="grid size-8 place-items-center rounded-md text-ink-secondary hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
            >
              {show ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
            </button>
          }
        />
      </div>

      <Button ref={submitRef} type="submit" variant="primary" size="lg" fullWidth loading={pending} className="mt-2">
        {pending ? "Memproses…" : "Masuk"}
      </Button>

      <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-ink-secondary">
        <span>Masuk cepat (demo):</span>
        {DEMO_ACCOUNTS.map((a) => (
          <Button
            key={a.label}
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 px-3"
            onClick={() => {
              setEmail(a.email);
              setPassword(a.password);
              submitRef.current?.focus();
            }}
          >
            {a.label}
          </Button>
        ))}
      </div>
    </form>
  );
}
