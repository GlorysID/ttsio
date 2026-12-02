# TTSIO — Teka-Teki Silang Interaktif

Aplikasi web teka-teki silang untuk siswa SD sampai SMA. Guru membuat modul (manual atau dibantu AI Gemini), memantau siswa, dan menjadwalkan tantangan harian.

Panduan ini untuk menjalankan aplikasi di laptop sendiri (Windows) lalu mengujinya. Daftar yang perlu dicoba ada di [TESTING.md](TESTING.md).

## Yang perlu dipasang dulu

- **Node.js 24** (LTS, versi 20 ke atas juga bisa): https://nodejs.org. Cek dengan `node -v`.
- **Git**: https://git-scm.com/downloads

## Langkah pemasangan

Buka **PowerShell** atau **Command Prompt**, lalu jalankan satu per satu.

**1. Unduh kode**

```bash
git clone https://github.com/GlorysID/ttsio.git
cd ttsio
```

**2. Pasang paket** (butuh beberapa menit)

```bash
npm install
```

**3. Buat file `.env`**

PowerShell:

```powershell
Copy-Item .env.example .env
```

Command Prompt (cmd):

```bash
copy .env.example .env
```

Git Bash / macOS / Linux:

```bash
cp .env.example .env
```

**4. Isi `AUTH_SECRET`**. Buat kunci acak dengan perintah ini:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Salin hasilnya (deretan huruf dan angka), buka `.env` dengan Notepad, lalu ganti `replace-with-a-random-32-byte-hex` dengan hasil tadi. Simpan file.

**5. (Opsional) `GEMINI_API_KEY`**

Kunci ini hanya untuk fitur "buat kata otomatis dengan AI" saat guru membuat modul. **Boleh dikosongkan.** Tanpa kunci, aplikasi tetap jalan penuh. Tombol AI memakai kumpulan kata bawaan (template) sebagai pengganti, jadi hasilnya tidak benar-benar dibuat AI.

Untuk memakai AI sungguhan: buka https://aistudio.google.com/apikey, masuk dengan akun Google, klik **Create API key**, lalu tempel ke `.env`: `GEMINI_API_KEY="kunci-kamu"`.

**6. Buat database dan isi data contoh**

```bash
npx prisma migrate deploy
npm run db:seed
```

Perintah pertama membuat file database `prisma/dev.db`. Perintah kedua mengisi akun, kelas, dan modul contoh.

**7. Jalankan aplikasi**

```bash
npm run dev
```

Buka **http://localhost:3000** di browser. Hentikan dengan `Ctrl+C`.

## Akun demo

Semua akun memakai password **`password123`**.

| Peran | Email |
|---|---|
| Siswa | aditya.pratama@siswa.ttsio.id |
| Guru | haryono@ttsio.id |
| Admin | admin@ttsio.id |

Kode kelas untuk mendaftar akun siswa baru: **`VIIA-2026`**.

## Opsional

```bash
npm test                  # jalankan tes otomatis
npm run build             # build produksi
npm start                 # jalankan hasil build di http://localhost:3000
```

## Kalau ada masalah

- **`npm install` gagal di `better-sqlite3` (node-gyp, Python, Visual Studio)**: paling mudah pakai Node.js versi LTS (24 atau 22), karena paket ini punya berkas siap pakai untuk versi tersebut. Hapus folder `node_modules`, lalu jalankan `npm install` lagi. Kalau tetap gagal, pasang "Desktop development with C++" lewat Visual Studio Build Tools (https://visualstudio.microsoft.com/visual-cpp-build-tools/), lalu ulangi.
- **Port 3000 sudah dipakai**: jalankan di port lain, `npx next dev -p 3001`, lalu buka http://localhost:3001.
- **Mengembalikan database ke kondisi awal** (menghapus semua data uji): hentikan aplikasi (`Ctrl+C`), hapus file database (PowerShell: `Remove-Item prisma\dev.db*`), lalu ulangi langkah 6.
- **Tidak bisa masuk atau muncul error soal `AUTH_SECRET` / `DATABASE_URL`**: pastikan file `.env` ada di folder `ttsio` dan `AUTH_SECRET` sudah diisi, lalu jalankan ulang `npm run dev`.

## Teknologi

Next.js 15, React 19, Tailwind CSS 4, Prisma 7 (SQLite), Auth.js, Google Gemini. Diagram UML ada di `docs/uml/`.
