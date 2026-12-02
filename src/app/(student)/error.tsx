"use client";

import { Button } from "@/components/ui/Button";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 p-10 text-center">
      <h1 className="font-display text-2xl font-bold text-ink">
        Terjadi kesalahan
      </h1>
      <p className="text-ink-secondary">
        Halaman gagal dimuat. Silakan coba lagi.
      </p>
      <Button onClick={reset}>Coba lagi</Button>
    </div>
  );
}
