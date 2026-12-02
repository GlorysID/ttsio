import Image from "next/image";
import Link from "next/link";

import { LoginForm } from "@/components/auth/LoginForm";

export const metadata = {
  title: "Masuk — TTSIO",
};

export default function MasukPage() {
  return (
    <>
      <div className="rounded-lg border border-line bg-surface px-6 py-9 shadow-modal sm:px-11">
        <div className="mx-auto mb-3 size-[120px] overflow-hidden rounded-full border-[3px] border-[#FDF0C8] bg-[#FEF9E7]">
          <Image
            src="/assets/book_mascot.jpg"
            alt="Maskot TTSIO"
            width={120}
            height={120}
            priority
            className="size-full object-cover"
          />
        </div>
        <h1 className="mb-6 text-center font-display text-[26px] font-extrabold text-ink">
          Selamat Datang Kembali!
        </h1>
        <LoginForm />
        <p className="mt-[18px] text-center text-sm text-ink-secondary">
          Belum punya akun?{" "}
          <Link href="/daftar" className="font-bold text-brand-500 hover:underline">
            Daftar sekarang
          </Link>
        </p>
      </div>
    </>
  );
}
