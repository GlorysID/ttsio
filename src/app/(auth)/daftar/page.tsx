import Link from "next/link";

import { RegisterForm } from "@/components/auth/RegisterForm";

export const metadata = {
  title: "Daftar — TTSIO",
};

export default function DaftarPage() {
  return (
    <div className="rounded-lg border border-line bg-surface px-6 py-9 shadow-modal sm:px-11">
      <h1 className="mb-6 text-center font-display text-[26px] font-extrabold text-ink">
        Daftar
      </h1>
      <RegisterForm />
      <p className="mt-[18px] text-center text-sm text-ink-secondary">
        Sudah punya akun?{" "}
        <Link href="/masuk" className="font-bold text-brand-500 hover:underline">
          Masuk di sini
        </Link>
      </p>
    </div>
  );
}
