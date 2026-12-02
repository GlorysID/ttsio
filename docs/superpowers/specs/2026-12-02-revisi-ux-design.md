# Revisi UX: navigasi, hierarki, dan pemangkasan fitur pajangan

Tanggal: 2026-12-02 · Status: menunggu persetujuan · Pendekatan A disetujui pengguna

## Intent dan alasan

Aplikasi TTS (TTScakio) dipakai untuk **presentasi dan demo**. Keluhan pengguna: UI/UX
membingungkan, tidak beraturan, fitur terpecah ke banyak tempat. Menu siswa penuh fitur
pajangan, login/daftar dan portal guru membingungkan. Hasil yang diinginkan: tampilan clean dan
minimalis, hierarki dan urutan baca jelas, navigasi mudah dibaca, **tanpa kehilangan fungsi**.
Fitur darah (nyawa/hearts) dihapus.

## Goals

- Navigasi lebih sedikit dan berlabel pendek, untuk siswa maupun guru.
- Setiap halaman punya satu judul (PageHeader), satu aksi utama, dan urutan blok yang jelas.
- Fitur yang tidak berfungsi atau dobel dihapus atau digabung.
- Semua halaman memakai komponen bersama `src/components/ui` dan token di `globals.css`.
- Demo tetap lancar: akun demo mudah dipakai, gameplay tidak rusak.

## Non-goals

- Identitas visual baru (warna brand oranye, krem, font Outfit/Plus Jakarta tetap).
- Fitur baru (suara, pengingat, duel, badge, leaderboard per kelas).
- Infrastruktur tes e2e baru.
- Memperbarui file `.pptx` (dicatat sebagai tindak lanjut).

## Anti-goals (gagal walau "jalan")

- Gameplay rusak: mulai attempt, isi TTS, hint, submit, skor, XP, streak.
- Akun demo hilang atau sulit ditemukan saat presentasi.
- Data guru (modul, kelas, siswa, tantangan) tidak bisa dijangkau lagi dari navigasi.

## Constraints

- Next.js 15 App Router, Tailwind 4 (`@theme` di `src/app/globals.css`), Prisma + SQLite
  (`prisma/dev.db`), NextAuth. Tes: vitest (`npm test`).
- Pedoman desain: skill Impeccable (bukan `frontend-design`).
- Verifikasi UI lewat Playwright di dev server.

## Approaches

- **A. Merapikan yang ada (dipilih).** Pakai halaman, komponen, dan token yang sekarang;
  gabung menu, hapus darah sampai database, hapus pengaturan tanpa efek, ganti gaya inline
  buatan sendiri dengan komponen bersama. Risiko kecil, cepat siap demo.
- B. Desain ulang total dengan arah visual baru. Ditolak: ~3x kerja, risiko rusak menjelang
  presentasi, semua screenshot di presentasi harus diganti.
- C. Hanya navigasi dan hapus fitur. Ditolak: tata letak dalam halaman tetap berantakan,
  tidak menjawab "clean dan minimalis".

## Desain

### 1. Siswa (`src/app/(student)`, `src/components/student/AppShell.tsx`)

**Navigasi sidebar** (route tetap, hanya label/menu berubah):

```
Beranda      /beranda
Modul        /peta-level     (menggantikan "Main" + "Peta Level")
Peringkat    /peringkat
─────────────
Pengaturan   /pengaturan     (bagian bawah sidebar)
Keluar       (LogoutButton, pindah dari topbar ke bawah sidebar)
```

- Item "Main" dihapus dari nav. `/main` sudah redirect ke `/peta-level`; cukup perbarui
  komentarnya. `/main/[moduleId]` (layar main) tetap.
- **Topbar**: kiri judul/brand; kanan hanya chip ringkas `Lv N · XP bar kecil` dan chip
  streak (`🔥 N`), plus link "Portal Guru" untuk staff. Darah dan LogoutButton dihapus dari
  topbar.

**Beranda** (`/beranda`), urutan:
1. Kartu "Lanjutkan" (topik saat ini + progress + tombol utama Main).
2. Tantangan Harian.
3. Modul untukmu.
4. Baris statistik ringkas (modul selesai, akurasi, streak terbaik). Ikon gembok pada
   "Streak Terbaik" diganti ikon yang sesuai.

**Modul** (`/peta-level`): judul "Modul", filter tingkat kesulitan, daftar grup level.
Satu kartu progress saja; kartu samping kedua dihapus jika isinya mengulang progress.
CTA buatan tangan (`<a class="rounded-pill ...">`) diganti `Button`.

**Pengaturan** (`/pengaturan`): satu halaman tanpa tab, isi: Profil (nama, warna avatar)
dan Ganti Password. Tab Suara dan Pengingat dihapus beserta field preferensi yang hanya
dipakai di sana (sound, music, volume, reminder): panelnya di `SettingsPanels.tsx` dihapus,
begitu pula action/skema yang hanya dipakai untuk menyimpan preferensi itu di
`features/auth/profile.ts`. Data JSON lama di database tidak dimigrasi; cukup tidak dibaca
lagi. Komponen `Tabs` tetap ada (masih dipakai Peringkat). *(keputusan Claude)*

**Peringkat**: struktur tetap (tab periode, podium, tabel, baris "Anda"); hanya
dirapikan ke komponen bersama dan hapus tampilan darah bila ada.

### 2. Hapus fitur darah (end-to-end)

- Prisma: hapus `UserStats.hearts`, `UserStats.heartsUpdatedAt`, `Attempt.heartsLost`.
  Buat migrasi baru dengan `prisma migrate dev` pada `dev.db` yang ada (data demo
  dipertahankan, bukan reset), lalu `prisma generate` (klien di `src/generated/prisma`).
  Hapus `heartsLost` dari `prisma/seed.ts` dan pastikan seed masih jalan. `dev.db` yang
  sudah dimigrasi ikut di-commit seperti sekarang. *(keputusan Claude)*
- Server `src/features/play/actions.ts`: hapus `INITIAL_HEARTS`, field `hearts` /
  `heartsRemaining` di respons start/hint/submit, dan `hearts` di upsert UserStats.
- Klien: `GameTopbar.tsx` (tampilan nyawa), `RealPlayScreen.tsx` (`initialHearts`,
  `setHearts`), `StartAttemptGate.tsx` (`attempt.hearts`), `PlayScreen.tsx` (mock: hapus
  logika darah; jika komponen mock tidak dipakai route mana pun, hapus file dan ekspornya
  di `index.ts`), `features/student/queries.ts` (`hearts`), AppShell, halaman pengaturan dan
  peringkat yang memakai fallback `?? 5`.
- `features/play/utils.ts` dan tesnya: sesuaikan bila menyentuh darah.
- String "Sistem Peredaran Darah" di `CreateModuleForm.tsx` adalah topik biologi, **jangan**
  diubah.

### 3. Masuk dan Daftar (`src/app/(auth)`, `src/components/auth`)

- **Masuk**: form email + password memakai `Input`/`Button` bersama. Di bawah form, satu
  baris "Masuk cepat (demo): [Siswa] [Guru] [Admin]"; klik mengisi email dan password akun
  demo ke form (tidak auto-submit). Kotak daftar akun demo + password yang lama dihapus.
  Akun demo: nilai yang sekarang hardcode di `masuk/page.tsx` (siswa
  `aditya.pratama@siswa.ttsio.id`, guru `haryono@ttsio.id`, admin `admin@ttsio.id`, semua
  `password123`), dipindah jadi satu konstanta di dekat `LoginForm`. `LoginForm` dibuat bisa
  menerima isian dari tombol itu. Tampil selalu (aplikasi untuk demo). *(keputusan Claude)*
- **Daftar**: satu halaman berisi nama, email, password, kode kelas. Hapus indikator 3
  langkah dan radio "Daftar sebagai" (server tetap hanya menerima STUDENT).
- Pakai komponen `Input` bersama, bukan `<label>`/input buatan sendiri.

### 4. Guru dan admin (`src/app/(teacher)/portal`, `PortalShell.tsx`, `PortalHeader.tsx`)

**Navigasi sidebar**:

```
Ringkasan          /portal
Modul              /portal/modul
Tantangan Harian   /portal/tantangan
Siswa & Kelas      /portal/siswa
Guru & Kelas       /portal/guru-kelas   (hanya ADMIN)
─────────────
Lihat sebagai siswa  /beranda
Keluar
```

- Item "Buat Modul TTS (AI)" dihapus dari sidebar. Tombol "Buat modul" hanya ada di header
  halaman Modul (aksi utama) dan di empty state yang relevan. Hapus di tempat lain jika ada
  (header Ringkasan, CTA Laporan). Saat berada di `/portal/modul/baru` atau `/portal/modul/[id]`, item
  "Modul" tetap aktif di sidebar.
- **Ringkasan** (`/portal`) menggabungkan Laporan. Urutan: filter kelas + periode, kartu
  statistik, tren mingguan, tabel per kelas, distribusi skor, aktivitas terbaru. Daftar
  "modul terbaru" dihapus (sudah ada di halaman Modul). Filter kelas/periode
  (`?kelas`, `?periode`, `features/portal/overview.ts`) hanya mengatur kartu statistik dan
  aktivitas. Blok dari Laporan (`getReportData` di `features/reports/queries.ts`, tetap 6
  minggu, semua kelas) **tidak** ikut filter: taruh di bagian terpisah di bawahnya dengan
  judul jelas "Tren 6 minggu terakhir · semua kelas", supaya tidak terlihat seperti
  terfilter. Query tidak diubah. *(keputusan Claude)*
- `/portal/laporan` redirect ke `/portal`.
- Heading di halaman guru memakai `PageHeader`/`font-display` yang sama.

### 5. Landing (`src/app/(marketing)/page.tsx`, `LandingNav.tsx`)

- Nav: Cara Kerja, Mode Permainan, lalu tombol "Masuk" dan "Daftar". Hapus "Sistem
  Peringkat" (anchor tidak ada) dan "Portal Guru".
- Hapus klaim fitur yang tidak ada ("duel TTS", leaderboard kelas mingguan).
- Kartu mode tidak lagi masing-masing link ke `/masuk`; satu CTA di bagian itu cukup.
- Footer: hapus link palsu (Beranda Siswa, Peta Level, Portal Guru yang semuanya ke `/masuk`).

### 6. Aturan konsistensi (berlaku di semua halaman yang disentuh)

- Satu `PageHeader` per halaman; satu tombol primary per area.
- Pakai komponen `src/components/ui` (Button, Input, Card, Badge, Tabs, EmptyState, dst.).
- Ganti nilai arbitrer (`text-[13px]`, `rounded-[28px]`, `bg-[#FDF0C8]`) dengan token bila
  token yang setara ada; jangan buat token baru kecuali benar-benar perlu.
- Jaga aksesibilitas: label form, fokus terlihat, kontras, nav mobile (drawer) tetap jalan.

## Urutan kerja

1. Hapus darah (DB + server + klien) dan navigasi/topbar siswa.
2. Halaman siswa: Beranda, Modul, Pengaturan, Peringkat.
3. Masuk dan Daftar.
4. Portal guru/admin (nav, gabung Laporan ke Ringkasan, posisi "Buat modul").
5. Landing.
6. Verifikasi end-to-end di dev server dengan Playwright untuk tiap peran (siswa main satu
   modul sampai selesai, guru buka setiap menu, admin buka Guru & Kelas, daftar akun siswa
   baru dengan kode kelas).

## Diserahkan ke builder

- Detail visual per komponen (spasi, ukuran chip, ikon) mengikuti Impeccable dan token yang ada.
- Isi kartu samping Peta Level: dihapus atau digabung, tergantung isinya.
- Apakah query Laporan bisa ikut filter Ringkasan.
- Nama file migrasi Prisma.

## Tindak lanjut (di luar scope)

- Perbarui screenshot di `docs/presentasi/*.pptx` setelah revisi.
