# Panduan Testing TTSIO

Pasang dan jalankan aplikasi lebih dulu dengan [README.md](README.md). Lalu buka http://localhost:3000.

## Persiapan

- Siapkan **2 browser**: jendela biasa dan jendela Incognito/Private, supaya bisa masuk sebagai guru dan siswa bersamaan.
- Semua akun memakai password `password123`.

| Peran | Email |
|---|---|
| Siswa | aditya.pratama@siswa.ttsio.id |
| Guru | haryono@ttsio.id |
| Admin | admin@ttsio.id |

- Kode kelas: `VIIA-2026`.
- **Modul uji**: beri judul berawalan **`UJI`** (misalnya "UJI Ibukota") dan hapus setelah selesai. Membersihkan semuanya sekaligus: reset database (lihat README, bagian "Kalau ada masalah").
- Centang kotak setiap langkah yang sudah dicoba. Format: **Langkah → Harusnya: hasil yang benar**.

## A. Landing (`/`)

- [ ] 1. Buka `/` di desktop → Harusnya: judul, tombol "Daftar", tombol "Masuk", kartu mode permainan, dan footer tampil rapi.
- [ ] 2. Klik "Daftar", lalu kembali dan klik "Masuk" → Harusnya: membuka `/daftar` dan `/masuk`.
- [ ] 3. Muat ulang `/`, tekan Tab sekali, lalu Enter → Harusnya: muncul "Lompat ke konten" dan Enter melompat ke konten.
- [ ] 4. Persempit jendela sampai sekitar 390px (atau F12 lalu mode HP) → Harusnya: tidak ada yang terpotong dan tidak ada scroll ke samping.
- [ ] 5. Baca semua teks → Harusnya: tidak ada teks berbahasa Inggris.

## B. Daftar dan masuk

- [ ] 6. Di `/daftar`, daftar siswa baru dengan email baru dan kode kelas `VIIA-2026` → Harusnya: berhasil dan langsung masuk ke `/beranda`.
- [ ] 7. Keluar, lalu daftar dengan kode kelas yang salah (misalnya `SALAH-1`) → Harusnya: muncul "Kode kelas tidak ditemukan. Minta kode ke guru kamu." Siswa hanya bisa bergabung ke kelas lewat pendaftaran ini.
- [ ] 8. Daftar memakai email yang sudah ada → Harusnya: pesan error berbahasa Indonesia.
- [ ] 9. Kosongkan form daftar atau isi dengan format salah → Harusnya: pesan error muncul per kolom.
- [ ] 10. Masuk dengan password salah → Harusnya: pesan error, bukan halaman rusak.
- [ ] 11. Masuk sebagai siswa → Harusnya: diarahkan ke `/beranda`.
- [ ] 12. Masuk sebagai guru, lalu sebagai admin → Harusnya: diarahkan ke `/portal`.
- [ ] 13. Klik "Keluar", lalu tekan tombol Back browser → Harusnya: halaman tidak bisa dibuka tanpa masuk lagi.
- [ ] 14. Salah password lebih dari 10 kali dalam 1 menit → Harusnya: muncul "Terlalu banyak percobaan. Coba lagi sebentar lagi."

## C. Guru membuat modul

Masuk sebagai guru, buka **Modul** lalu klik "Buat modul" (`/portal/modul/baru`).

- [ ] 15. Mode manual: isi judul (mulai dengan "UJI"), mapel, tingkat kelas, KKM, dan beberapa kata beserta petunjuknya, lalu klik "Simpan Draft" → Harusnya: modul tersimpan sebagai draft dan muncul di daftar Modul.
- [ ] 16. Buka pilihan tingkat kelas → Harusnya: lengkap dari SD (I) sampai SMA/SMK (XII).
- [ ] 17. Masukkan kata yang terlalu panjang untuk grid → Harusnya: kata yang tidak muat diberi tanda dengan jelas.
- [ ] 18. Mode AI: ketik judul, isi topik (misalnya "Nama nama ibukota indonesia"), lalu generate → Harusnya: kata yang muncul sesuai topik dan judul yang sudah kamu ketik tidak berubah. (Tanpa `GEMINI_API_KEY`, yang muncul adalah kata template bawaan, itu normal.)
- [ ] 19. Generate AI 6 kali dalam 1 menit → Harusnya: muncul "Terlalu banyak permintaan AI. Tunggu sebentar."

## D. Guru mengedit dan menerbitkan modul

Buka modul "UJI" dari daftar Modul (`/portal/modul/[id]`).

- [ ] 20. Ubah kata atau petunjuk pada modul draft, klik "Simpan Draft", lalu muat ulang → Harusnya: perubahan tetap ada.
- [ ] 21. Klik "Acak Ulang Grid" → Harusnya: susunan grid berubah.
- [ ] 22. Klik "Publikasikan Modul" → Harusnya: selesai dengan cepat dan status berubah menjadi "Terbit".
- [ ] 23. Lihat modul yang sudah terbit → Harusnya: tombol ubah kata dan "Acak Ulang Grid" terkunci, dengan petunjuk "Kembalikan ke draf untuk mengubah kata."
- [ ] 24. Ubah judul dan deskripsi modul terbit, lalu "Simpan Perubahan" → Harusnya: tersimpan, tetapi kolom KKM tidak bisa diubah.
- [ ] 25. Klik "Kembalikan ke draf" → Harusnya: diminta konfirmasi dulu, lalu status kembali menjadi "Draft".
- [ ] 26. Di daftar Modul, lihat status dan jumlah "Siswa Selesai" → Harusnya: angkanya masuk akal.
- [ ] 27. Hapus modul "UJI" lewat "Hapus Modul" (ada konfirmasi) → Harusnya: modul hilang dari daftar. Jika gagal, pesan error tampil. Lakukan ini di akhir pengujian.

## E. Siswa: modul muncul

Masuk sebagai siswa Aditya di browser kedua. Guru menerbitkan modul "UJI" lebih dulu.

- [ ] 28. Muat ulang `/beranda` dan buka **Modul** (`/peta-level`) → Harusnya: modul UJI yang terbit langsung muncul.
- [ ] 29. Guru mengembalikan modul ke draft, siswa muat ulang → Harusnya: modul hilang dari siswa. Draft tidak pernah tampil.
- [ ] 30. Masuk sebagai siswa dari kelas lain (daftar dengan kode kelas lain, misalnya `VIIIB-2026`) → Harusnya: tidak melihat modul UJI, kecuali modul itu untuk semua kelas.
- [ ] 31. Lihat level di peta level → Harusnya: level berikutnya bertanda "Terkunci" sebelum level sebelumnya lulus.
- [ ] 32. Buka langsung `/main/<id modul terkunci>` → Harusnya: diarahkan kembali ke `/peta-level`.

## F. Siswa bermain

Buka satu modul dari **Modul** (`/main/[moduleId]`).

- [ ] 33. Ketik jawaban di grid, pindah kotak, dan ganti arah mendatar/menurun → Harusnya: semuanya berjalan lancar.
- [ ] 34. Klik petunjuk di daftar → Harusnya: kata yang sesuai tersorot di grid.
- [ ] 35. Klik tombol "Petunjuk" di atas → Harusnya: satu huruf terbuka dan angka di tombol berkurang. Jatahnya 3 kali, setelah itu tombol mati (tidak bisa diklik). Tidak ada batas jumlah percobaan bermain.
- [ ] 36. Jawab sebagian salah sehingga nilai di bawah KKM, lalu kirim → Harusnya: muncul "Belum mencapai KKM — XP diberikan saat lulus." dan XP tidak bertambah.
- [ ] 37. Ulangi dan jawab benar sampai lulus → Harusnya: XP dan streak bertambah, level berikutnya terbuka.
- [ ] 38. Mainkan lagi modul yang sudah lulus → Harusnya: muncul "XP modul ini sudah didapat." dan XP tidak bertambah lagi.
- [ ] 39. Saat siswa bermain, guru mengembalikan modul ke draft, lalu siswa menekan kirim → Harusnya: muncul "Modul ini sudah tidak tersedia." (bukan "Periksa koneksimu").
- [ ] 40. Mode HP (390px) → Harusnya: kotak grid bisa diketuk, petunjuk bisa dijangkau, dan kotak aktif tidak tertutup.

## G. Tantangan harian

Guru: menu **Tantangan Harian** (`/portal/tantangan`). Dibutuhkan modul yang sudah terbit.

- [ ] 41. Pilih modul, tanggal hari ini, klik "Jadwalkan" → Harusnya: tantangan muncul di daftar dengan status "Aktif".
- [ ] 42. Siswa buka `/beranda` → Harusnya: kartu "Tantangan hari ini" tampil dan bisa dimainkan meski level modulnya masih terkunci.
- [ ] 43. Lihat pilihan modul di form → Harusnya: modul yang sudah dijadwalkan hilang dari pilihan.
- [ ] 44. Masuk sebagai guru **lain** (buat lewat Admin, bagian J), jadwalkan tanggal yang sudah dipakai guru pertama → Harusnya: muncul "Tanggal ini sudah dipakai tantangan lain."
- [ ] 45. Guru yang **sama** menjadwalkan tanggal yang sama dengan modul lain → Harusnya: menggantikan tantangannya sendiri, tanpa pesan error.
- [ ] 46. Pada tantangan hari ini, klik "Nonaktifkan", lalu "Aktifkan" lagi → Harusnya: status berubah. "Nonaktifkan" hanya ada untuk tantangan hari ini.
- [ ] 47. Klik "Batalkan" lalu "Yakin?" pada tantangan → Harusnya: tantangan hilang dari daftar.
- [ ] 48. Kembalikan modul tantangan ke draft → Harusnya: siswa tidak melihat kartu tantangan yang mati.

## H. Peringkat dan pengaturan (siswa)

- [ ] 49. Buka **Peringkat** (`/peringkat`) → Harusnya: langsung membuka tab "Kelas Saya", dan pindah tab berjalan.
- [ ] 50. Bandingkan urutan dengan XP → Harusnya: urut berdasarkan XP, dan XP siswa yang baru lulus ikut naik.
- [ ] 51. Lihat streak di header → Harusnya: benar, dan menjadi 0 jika siswa tidak bermain lebih dari sehari.
- [ ] 52. Buka **Pengaturan** (`/pengaturan`), ubah satu pilihan, lalu muat ulang → Harusnya: perubahan tersimpan.

## I. Guru: kelas dan siswa

- [ ] 53. Buka **Ringkasan** (`/portal`) → Harusnya: angka modul aktif dan jumlah siswa masuk akal dan sama dengan halaman lain.
- [ ] 54. Buka **Siswa & Kelas** (`/portal/siswa`): cari nama atau NISN, ganti halaman, filter per kelas → Harusnya: semua bekerja (25 siswa per halaman).
- [ ] 55. Klik "Tambah Siswa / Buat Akun" dan buat siswa → Harusnya: muncul password sementara dengan tombol "Salin" (berubah menjadi "Tersalin"). Jendela tidak tertutup lewat Esc atau klik di luar, hanya lewat "Selesai".
- [ ] 56. Masuk dengan akun siswa baru memakai password sementara tadi → Harusnya: berhasil.
- [ ] 57. Pada kelas, buat ulang kode kelas (konfirmasi "Buat kode kelas baru?") → Harusnya: kode lama tidak berlaku lagi di `/daftar` dan kode baru berfungsi.
- [ ] 58. Buka laporan per siswa dan per modul → Harusnya: tampil dengan benar.

## J. Admin

Masuk sebagai admin, buka **Guru & Kelas** (`/portal/guru-kelas`).

- [ ] 59. Klik "Tambah Guru" → Harusnya: password sementara bisa disalin, dan masuk dengan akun guru baru itu berhasil.
- [ ] 60. Lihat tombol "Buat Kelas" sebelum memilih guru → Harusnya: tombol mati sampai guru dipilih.
- [ ] 61. Buka halaman ini di mode HP → Harusnya: tabel bisa digeser ke samping, tidak ada isi terpotong.

## K. Hak akses (ketik URL langsung)

- [ ] 62. Siswa membuka `/portal` → Harusnya: ditolak atau diarahkan ke beranda.
- [ ] 63. Guru membuka `/portal/guru-kelas` (khusus admin) → Harusnya: diarahkan ke `/portal`.
- [ ] 64. Tanpa masuk, buka `/beranda` atau `/portal` → Harusnya: diarahkan ke `/masuk`.
- [ ] 65. Guru lain membuka `/portal/modul/<id modul milik guru lain>` → Harusnya: tidak bisa mengedit.

## L. Umum

- [ ] 66. Buka Console browser (F12) di semua halaman di atas → Harusnya: tidak ada error merah.
- [ ] 67. Klik tombol yang memproses sesuatu → Harusnya: tampil status loading dan tidak bisa diklik dua kali.
- [ ] 68. Baca semua halaman → Harusnya: semua teks berbahasa Indonesia.

## Cara melaporkan temuan

Untuk setiap masalah, tulis satu baris dengan format:

> **nomor langkah – yang terjadi – yang seharusnya**

Contoh: `35 – tombol Petunjuk tetap bisa diklik setelah 3 kali – seharusnya mati`

Sertakan screenshot jika bisa. Setelah selesai, hapus modul "UJI" yang kamu buat, atau reset database (lihat README).
