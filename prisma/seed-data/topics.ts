/**
 * Curated Indonesian topic word sets for the TTSIO demo seed.
 *
 * Every entry is a real, accurate Indonesian clue. `answer` is given in the
 * human form (spaces / punctuation allowed); the crossword generator normalizes
 * it to compact uppercase A-Z. Keep answers between 3 and 15 letters.
 */

import type { StaffSpec } from "./people";

export interface TopicWord {
  answer: string;
  clue: string;
}

export interface TopicSpec {
  key: string;
  title: string;
  description: string;
  subject: string;
  gradeLevel: string;
  category: string;
  topic: string;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  status: "DRAFT" | "PUBLISHED";
  kkm: number;
  timeLimitSec: number | null;
  seed: number;
  source: "MANUAL" | "AI";
  /** Mean accuracy this topic should produce in generated attempt history. */
  accuracyTarget: number;
  /** Roster key of the authoring teacher/admin. */
  author: StaffSpec["key"];
  words: TopicWord[];
}

export const TOPICS: TopicSpec[] = [
  {
    key: "geografi-asean",
    title: "Ibu Kota & Geografi Asia Tenggara",
    description:
      "Kenali ibu kota dan kota penting di kawasan Asia Tenggara. Cocok untuk memperkuat pemahaman peta dan negara tetangga.",
    subject: "IPS",
    gradeLevel: "VII",
    category: "Geografi",
    topic: "Negara ASEAN",
    difficulty: "MEDIUM",
    status: "PUBLISHED",
    kkm: 75,
    timeLimitSec: 420,
    seed: 1011,
    source: "MANUAL",
    accuracyTarget: 0.82,
    author: "haryono",
    words: [
      { answer: "Jakarta", clue: "Ibu kota Indonesia yang terletak di Pulau Jawa." },
      { answer: "Bangkok", clue: "Ibu kota Thailand yang dikenal sebagai Kota Malaikat." },
      { answer: "Manila", clue: "Ibu kota Filipina yang berada di Pulau Luzon." },
      { answer: "Hanoi", clue: "Ibu kota Vietnam di bagian utara." },
      { answer: "Kuala Lumpur", clue: "Ibu kota Malaysia dengan menara kembar ikonik." },
      { answer: "Singapura", clue: "Negara kota di ujung Semenanjung Malaya." },
      { answer: "Vientiane", clue: "Ibu kota Laos di tepi Sungai Mekong." },
      { answer: "Phnom Penh", clue: "Ibu kota Kamboja di pertemuan Sungai Mekong." },
      { answer: "Yangon", clue: "Kota terbesar Myanmar dan bekas ibu kotanya." },
      { answer: "Naypyidaw", clue: "Ibu kota baru Myanmar yang menggantikan Yangon." },
      { answer: "Putrajaya", clue: "Pusat pemerintahan Malaysia, kota administrasi." },
    ],
  },
  {
    key: "anatomi-tubuh",
    title: "Anatomi & Organ Tubuh Manusia",
    description:
      "Uji pengetahuan tentang organ-organ penting tubuh manusia dan fungsinya sehari-hari.",
    subject: "IPA",
    gradeLevel: "VIII",
    category: "Biologi",
    topic: "Organ Tubuh",
    difficulty: "MEDIUM",
    status: "PUBLISHED",
    kkm: 75,
    timeLimitSec: 480,
    seed: 2022,
    source: "AI",
    accuracyTarget: 0.8,
    author: "pertiwi",
    words: [
      { answer: "Jantung", clue: "Organ pemompa darah ke seluruh tubuh." },
      { answer: "Paru-paru", clue: "Organ pernapasan tempat pertukaran oksigen dan karbon dioksida." },
      { answer: "Lambung", clue: "Organ pencernaan yang menghasilkan asam klorida." },
      { answer: "Ginjal", clue: "Organ penyaring darah yang membentuk urine." },
      { answer: "Hati", clue: "Organ penghasil empedu dan penetral racun." },
      { answer: "Otak", clue: "Pusat sistem saraf dan pengendali seluruh tubuh." },
      { answer: "Usus besar", clue: "Bagian akhir saluran pencernaan tempat penyerapan air." },
      { answer: "Usus halus", clue: "Tempat penyerapan sari-sari makanan." },
      { answer: "Kulit", clue: "Organ terluar yang melindungi tubuh." },
      { answer: "Mata", clue: "Indera penglihatan." },
      { answer: "Telinga", clue: "Indera pendengaran." },
      { answer: "Pankreas", clue: "Kelenjar penghasil insulin pengatur gula darah." },
    ],
  },
  {
    key: "tata-surya",
    title: "Tata Surya & Planet",
    description:
      "Jelajahi planet-planet dan benda langit anggota Tata Surya beserta ciri khasnya.",
    subject: "IPA",
    gradeLevel: "VII",
    category: "Fisika",
    topic: "Tata Surya",
    difficulty: "HARD",
    status: "PUBLISHED",
    kkm: 75,
    timeLimitSec: 540,
    seed: 3033,
    source: "MANUAL",
    accuracyTarget: 0.62,
    author: "pertiwi",
    words: [
      { answer: "Merkurius", clue: "Planet terdekat dengan Matahari." },
      { answer: "Venus", clue: "Planet terpanas yang dikenal sebagai bintang kejora." },
      { answer: "Bumi", clue: "Planet ketiga dari Matahari, tempat kehidupan." },
      { answer: "Mars", clue: "Planet merah yang menjadi tetangga Bumi." },
      { answer: "Jupiter", clue: "Planet terbesar di Tata Surya." },
      { answer: "Saturnus", clue: "Planet bercincin indah dari es dan debu." },
      { answer: "Uranus", clue: "Planet yang berputar menyamping." },
      { answer: "Neptunus", clue: "Planet terjauh dari Matahari." },
      { answer: "Matahari", clue: "Bintang pusat Tata Surya." },
      { answer: "Bulan", clue: "Satelit alami yang mengelilingi Bumi." },
      { answer: "Komet", clue: "Benda langit berekor yang mengelilingi Matahari." },
      { answer: "Asteroid", clue: "Benda langit berbatu di antara Mars dan Jupiter." },
    ],
  },
  {
    key: "pahlawan-nasional",
    title: "Pahlawan & Kemerdekaan Indonesia",
    description:
      "Peringati jasa para pahlawan nasional yang memperjuangkan dan mempertahankan kemerdekaan Indonesia.",
    subject: "Sejarah",
    gradeLevel: "VIII",
    category: "Sejarah Nasional",
    topic: "Pahlawan Indonesia",
    difficulty: "MEDIUM",
    status: "PUBLISHED",
    kkm: 75,
    timeLimitSec: 480,
    seed: 4044,
    source: "MANUAL",
    accuracyTarget: 0.84,
    author: "ridwan",
    words: [
      { answer: "Soekarno", clue: "Presiden pertama RI yang membacakan teks Proklamasi." },
      { answer: "Hatta", clue: "Wakil presiden pertama, pendamping Bung Karno." },
      { answer: "Diponegoro", clue: "Pangeran pemimpin Perang Jawa 1825-1830." },
      { answer: "Kartini", clue: "Pahlawan emansipasi wanita, lahir 21 April." },
      { answer: "Sudirman", clue: "Jenderal besar yang memimpin perang gerilya." },
      { answer: "Imam Bonjol", clue: "Pemimpin Perang Padri di Sumatera Barat." },
      { answer: "Pattimura", clue: "Kapitan dari Maluku yang melawan penjajah Belanda." },
      { answer: "Tan Malaka", clue: "Pejuang dan pemikir yang dijuluki Bapak Republik." },
      { answer: "Cut Nyak Dhien", clue: "Pahlawan perempuan dari Aceh yang gigih." },
      { answer: "Teuku Umar", clue: "Pahlawan dari Aceh yang melawan Belanda." },
      { answer: "Dewi Sartika", clue: "Pahlawan pendidikan dan emansipasi perempuan." },
    ],
  },
  {
    key: "kata-baku",
    title: "Kosakata & Kata Baku",
    description:
      "Latih penggunaan kata baku sesuai Kamus Besar Bahasa Indonesia untuk penulisan yang benar.",
    subject: "Bahasa Indonesia",
    gradeLevel: "VII",
    category: "Kebahasaan",
    topic: "Kata Baku",
    difficulty: "EASY",
    status: "PUBLISHED",
    kkm: 75,
    timeLimitSec: 360,
    seed: 5055,
    source: "MANUAL",
    accuracyTarget: 0.88,
    author: "ridwan",
    words: [
      { answer: "Apotek", clue: "Ejaan baku untuk tempat menjual obat (bukan apotik)." },
      { answer: "Izin", clue: "Kata baku untuk persetujuan (bukan ijin)." },
      { answer: "Jadwal", clue: "Kata baku untuk daftar rencana waktu (bukan jadual)." },
      { answer: "Kualitas", clue: "Kata baku untuk mutu (bukan kwalitas)." },
      { answer: "Aktivitas", clue: "Kata baku untuk kegiatan (bukan aktifitas)." },
      { answer: "Praktik", clue: "Kata baku untuk pelaksanaan (bukan praktek)." },
      { answer: "Napas", clue: "Kata baku untuk udara pernapasan (bukan nafas)." },
      { answer: "Kreatif", clue: "Kata baku untuk memiliki daya cipta (bukan kreatip)." },
      { answer: "Analisis", clue: "Kata baku untuk penguraian (bukan analisa)." },
      { answer: "Standar", clue: "Kata baku untuk ukuran baku (bukan standart)." },
      { answer: "Sistem", clue: "Kata baku untuk tatanan (bukan sistim)." },
      { answer: "Teknik", clue: "Kata baku untuk cara/metode (bukan tehnik)." },
    ],
  },
  {
    key: "bangun-datar",
    title: "Istilah & Bangun Datar",
    description:
      "Kenali nama dan sifat bangun datar serta bangun ruang dalam matematika.",
    subject: "Matematika",
    gradeLevel: "VII",
    category: "Geometri",
    topic: "Bangun Datar",
    difficulty: "MEDIUM",
    status: "PUBLISHED",
    kkm: 75,
    timeLimitSec: 450,
    seed: 6066,
    source: "AI",
    accuracyTarget: 0.72,
    author: "haryono",
    words: [
      { answer: "Segitiga", clue: "Bangun datar yang memiliki tiga sisi." },
      { answer: "Persegi", clue: "Bangun datar dengan empat sisi sama panjang dan sudut siku-siku." },
      { answer: "Lingkaran", clue: "Bangun datar yang semua titiknya berjarak sama dari pusat." },
      { answer: "Trapesium", clue: "Segi empat dengan sepasang sisi sejajar." },
      { answer: "Belah Ketupat", clue: "Segi empat dengan diagonal saling tegak lurus." },
      { answer: "Jajar Genjang", clue: "Segi empat dengan dua pasang sisi sejajar." },
      { answer: "Persegi Panjang", clue: "Persegi dengan sisi berhadapan sama panjang." },
      { answer: "Layang-layang", clue: "Segi empat dengan dua pasang sisi sama panjang berdekatan." },
      { answer: "Kubus", clue: "Bangun ruang dengan enam sisi berbentuk persegi." },
      { answer: "Balok", clue: "Bangun ruang dengan enam sisi berbentuk persegi panjang." },
      { answer: "Tabung", clue: "Bangun ruang dengan alas dan tutup berbentuk lingkaran." },
      { answer: "Kerucut", clue: "Bangun ruang dengan alas lingkaran dan satu titik puncak." },
    ],
  },
  {
    key: "peredaran-darah",
    title: "Sistem Peredaran Darah",
    description:
      "Pelajari organ, pembuluh, dan komponen darah pada sistem peredaran darah manusia.",
    subject: "IPA",
    gradeLevel: "VIII",
    category: "Biologi",
    topic: "Sistem Peredaran Darah",
    difficulty: "HARD",
    status: "PUBLISHED",
    kkm: 75,
    timeLimitSec: 540,
    seed: 7077,
    source: "AI",
    accuracyTarget: 0.68,
    author: "pertiwi",
    words: [
      { answer: "Arteri", clue: "Pembuluh darah yang membawa darah keluar dari jantung." },
      { answer: "Vena", clue: "Pembuluh darah yang membawa darah menuju jantung." },
      { answer: "Kapiler", clue: "Pembuluh darah terkecil penghubung arteri dan vena." },
      { answer: "Plasma", clue: "Cairan darah yang mengangkut sari makanan." },
      { answer: "Eritrosit", clue: "Sel darah merah pengangkut oksigen." },
      { answer: "Leukosit", clue: "Sel darah putih yang membasmi kuman." },
      { answer: "Trombosit", clue: "Keping darah yang membantu pembekuan." },
      { answer: "Hemoglobin", clue: "Pigmen merah pengikat oksigen dalam darah." },
      { answer: "Darah", clue: "Jaringan cair yang mengalir dalam pembuluh." },
      { answer: "Jantung", clue: "Organ pemompa darah ke seluruh tubuh." },
      { answer: "Diastol", clue: "Fase jantung mengembang saat mengisi darah." },
      { answer: "Sistol", clue: "Fase jantung menguncup saat memompa darah." },
    ],
  },
  {
    key: "peta-alam",
    title: "Peta & Kenampakan Alam",
    description:
      "Draf modul pengenalan kenampakan alam dan istilah geografi dasar (masih disusun).",
    subject: "IPS",
    gradeLevel: "VII",
    category: "Geografi",
    topic: "Kenampakan Alam",
    difficulty: "EASY",
    status: "DRAFT",
    kkm: 75,
    timeLimitSec: null,
    seed: 8088,
    source: "MANUAL",
    accuracyTarget: 0.8,
    author: "admin",
    words: [
      { answer: "Gunung", clue: "Bagian permukaan bumi yang menjulang tinggi." },
      { answer: "Sungai", clue: "Aliran air alami yang mengalir menuju laut." },
      { answer: "Danau", clue: "Genangan air luas yang dikelilingi daratan." },
      { answer: "Laut", clue: "Kumpulan air asin yang sangat luas." },
      { answer: "Pantai", clue: "Batas antara daratan dan laut." },
      { answer: "Hutan", clue: "Kawasan lebat yang ditumbuhi pepohonan." },
      { answer: "Lembah", clue: "Daerah rendah yang terletak di antara dua gunung." },
      { answer: "Delta", clue: "Endapan di muara sungai yang membentuk daratan." },
      { answer: "Rawa", clue: "Daerah tergenang air yang berlumpur." },
      { answer: "Bukit", clue: "Dataran tinggi yang tidak terlalu tinggi." },
    ],
  },
];