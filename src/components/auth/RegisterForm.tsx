"use client";

import { Eye, EyeOff, KeyRound, Lock, Mail, User } from "lucide-react";
import { useActionState, useState } from "react";

import { registerUser, type AuthActionState } from "@/features/auth/actions";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

const initialState: AuthActionState = {};

export function RegisterForm() {
  const [state, formAction, pending] = useActionState(
    registerUser,
    initialState,
  );
  const [show, setShow] = useState(false);
  // Controlled so values survive React 19's post-action form reset.
  const [values, setValues] = useState({ name: "", email: "", password: "", joinCode: "" });
  const setField = (k: keyof typeof values) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setValues((v) => ({ ...v, [k]: e.target.value }));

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

      {/* Server schema requires a role; only students self-register. */}
      <input type="hidden" name="role" value="STUDENT" />

      <Input
        id="name"
        name="name"
        label="Nama lengkap"
        value={values.name}
        onChange={setField("name")}
        type="text"
        autoComplete="name"
        required
        placeholder="Nama kamu"
        leftIcon={<User aria-hidden />}
        error={state.fieldErrors?.name}
      />

      <Input
        id="email"
        name="email"
        label="Email"
        value={values.email}
        onChange={setField("email")}
        type="email"
        autoComplete="email"
        required
        placeholder="nama@sekolah.id"
        leftIcon={<Mail aria-hidden />}
        error={state.fieldErrors?.email}
      />

      <Input
        id="password"
        name="password"
        label="Password"
        value={values.password}
        onChange={setField("password")}
        type={show ? "text" : "password"}
        autoComplete="new-password"
        required
        placeholder="Minimal 8 karakter"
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

      <Input
        id="joinCode"
        name="joinCode"
        label="Kode kelas"
        value={values.joinCode}
        onChange={setField("joinCode")}
        type="text"
        autoComplete="off"
        autoCapitalize="characters"
        maxLength={12}
        required
        placeholder="Contoh: VIIA-2026"
        leftIcon={<KeyRound aria-hidden />}
        error={state.fieldErrors?.joinCode}
        hint="Minta kode kelas ke guru kamu. Akun Guru dibuat oleh admin sekolah."
      />

      <Button type="submit" variant="primary" size="lg" fullWidth loading={pending} className="mt-2">
        {pending ? "Mendaftarkan…" : "Daftar"}
      </Button>
    </form>
  );
}
