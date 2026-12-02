import type { CrosswordWord, GeneratedModule } from "./schema";
import { sanitizeWords } from "./sanitize";

/**
 * Curated fallback word sets, used when the AI is unavailable (no API key,
 * quota, timeout, or repeated malformed output). At least one set per subject
 * category covered by the platform.
 *
 * All answers are single uppercase A-Z tokens within 3..15 letters.
 */
export const FALLBACK_TEMPLATES: Record<string, CrosswordWord[]> = {
  "Geografi/IPS": [
    { answer: "GUNUNG", clue: "Bentang alam yang menjulang tinggi ke atas permukaan laut." },
    { answer: "SUNGAI", clue: "Aliran air alami yang mengalir dari hulu ke hilir menuju laut." },
    { answer: "PULAU", clue: "Daratan yang dikelilingi oleh perairan, seperti Jawa atau Sumatra." },
    { answer: "DANAU", clue: "Cekungan luas di daratan yang terisi air, contohnya Danau Toba." },
    { answer: "PESISIR", clue: "Daerah pertemuan antara daratan dan laut." },
    { answer: "IKLIM", clue: "Rata-rata keadaan cuaca suatu wilayah dalam jangka panjang." },
    { answer: "PENDUDUK", clue: "Orang-orang yang bertempat tinggal di suatu wilayah." },
  ],
  "IPA/Biologi": [
    { answer: "FOTOSINTESIS", clue: "Proses tumbuhan hijau membuat makanan dengan bantuan cahaya matahari." },
    { answer: "KROLOPLAS", clue: "Organel sel yang mengandung klorofil dan tempat fotosintesis." },
    { answer: "KAMBIUM", clue: "Jaringan pada batang tumbuhan yang berperan dalam pertumbuhan sekunder." },
    { answer: "MITOSIS", clue: "Pembelahan sel yang menghasilkan dua sel anak identik." },
    { answer: "INSEKTA", clue: "Kelompok hewan berbadan tiga ruas dengan enam kaki." },
    { answer: "OSMOSIS", clue: "Perpindahan air dari larutan encer ke larutan yang lebih pekat." },
    { answer: "RESPIRASI", clue: "Proses menghirup oksigen dan mengeluarkan karbon dioksida." },
  ],
  Sejarah: [
    { answer: "PROKLAMASI", clue: "Pernyataan kemerdekaan Indonesia pada 17 Agustus 1945." },
    { answer: "SUMPAHPEMUDA", clue: "Ikrar persatuan pemuda Indonesia tahun 1928 di Jakarta." },
    { answer: "MAJAPAHIT", clue: "Kerajaan besar Hindu-Buddha yang berpusat di Jawa Timur." },
    { answer: "VOC", clue: "Kongsi dagang Belanda yang berkuasa di Nusantara sejak 1602." },
    { answer: "DIPONEGORO", clue: "Pahlawan yang memimpin Perang Jawa melawan Belanda." },
    { answer: "CANDI", clue: "Bangunan batu bersejarah seperti Borobudur dan Prambanan." },
    { answer: "KAPITAN", clue: "Pattimura, tokoh perlawanan rakyat Maluku terhadap Belanda." },
  ],
  "Bahasa Indonesia": [
    { answer: "KALIMAT", clue: "Satuan bahasa yang terbentuk dari rangkaian kata bermakna." },
    { answer: "PARAGRAF", clue: "Kumpulan kalimat yang membahas satu ide pokok." },
    { answer: "PUISI", clue: "Karya sastra berisi ungkapan perasaan dengan rima dan irama." },
    { answer: "MAJAS", clue: "Gaya bahasa kiasan, misalnya metafora dan personifikasi." },
    { answer: "ANTONIM", clue: "Kata yang memiliki makna berlawanan dengan kata lain." },
    { answer: "SINONIM", clue: "Kata yang memiliki makna sama atau mirip dengan kata lain." },
    { answer: "PUJANGGA", clue: "Istilah untuk orang yang menulis karya sastra." },
  ],
  Matematika: [
    { answer: "SEGITIGA", clue: "Bangun datar yang memiliki tiga sisi dan tiga sudut." },
    { answer: "PERSEGI", clue: "Bangun datar dengan empat sisi sama panjang dan sudut siku-siku." },
    { answer: "PECAHAN", clue: "Bilangan yang menyatakan bagian dari keseluruhan, misalnya 1/2." },
    { answer: "KELILING", clue: "Jumlah panjang semua sisi suatu bangun datar." },
    { answer: "DIAMETER", clue: "Garis lurus yang membagi lingkaran menjadi dua bagian sama besar." },
    { answer: "PERSENTASE", clue: "Bilangan dalam bentuk per seratus, menggunakan lambang %." },
    { answer: "SUDUT", clue: "Daerah yang dibentuk oleh dua sinar garis yang berpotongan." },
  ],
};

export const DEFAULT_TEMPLATE_KEY = "Bahasa Indonesia";

/** Pick the best fallback template for a subject string. */
export function resolveTemplateKey(subject: string): string {
  const haystack = (subject ?? "").toLowerCase();
  if (/geo|ips|sosial|sejarah|sejarah|peta/i.test(haystack) && !/bahasa/i.test(haystack)) {
    if (/sejarah/i.test(haystack)) return "Sejarah";
    return "Geografi/IPS";
  }
  if (/biolog|ipa|sains|fisika|kimia|alam/i.test(haystack)) return "IPA/Biologi";
  if (/matemat|mtk|hitung|angka|aljabar|geometri/i.test(haystack)) return "Matematika";
  if (/bahasa|indonesia|sastra|literasi|menulis/i.test(haystack)) return "Bahasa Indonesia";
  return DEFAULT_TEMPLATE_KEY;
}

export interface FallbackOptions {
  subject: string;
  topic?: string;
  count?: number;
}

/**
 * Build a usable `GeneratedModule` from curated templates. Never throws and
 * always returns at least the template's entries (filtered/sanitized).
 */
export function buildFallbackModule(options: FallbackOptions): GeneratedModule {
  const key = resolveTemplateKey(options.subject);
  const template = FALLBACK_TEMPLATES[key] ?? FALLBACK_TEMPLATES[DEFAULT_TEMPLATE_KEY];

  const { words } = sanitizeWords(
    template.map((w) => ({ answer: w.answer, clue: w.clue })),
  );

  const requested = options.count ?? words.length;
  const count = Math.min(words.length, Math.max(5, Math.trunc(requested)));
  const selected = words.slice(0, count);

  const topic = (options.topic ?? "").trim();
  const subject = (options.subject ?? "").trim();
  const moduleTitle = topic
    ? `TTS ${subject}: ${topic}`.trim()
    : `TTS ${subject}`.trim();

  return {
    moduleTitle,
    description:
      "Modul TTS ini disusun dari bank kata bawaan karena layanan AI sedang tidak tersedia.",
    words: selected.map((w) => ({ answer: w.answer, clue: w.clue })),
  };
}