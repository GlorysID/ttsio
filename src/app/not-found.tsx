import { Button } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="font-display text-2xl font-bold text-ink">
        Halaman tidak ditemukan
      </h1>
      <p className="text-ink-secondary">
        Alamat yang kamu buka tidak ada atau sudah dipindahkan.
      </p>
      <Button href="/">Kembali ke beranda</Button>
    </main>
  );
}
