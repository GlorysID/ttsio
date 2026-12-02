import { gradeLabel, normalizeGrade } from "@/lib/grades";
import type { GenerateModuleInput } from "./schema";

/** "Kelas IX (SMP)" so the model targets the right school level. */
function gradeText(grade: string): string {
  const g = normalizeGrade(grade);
  return g ? gradeLabel(g) : grade;
}

/**
 * JSON Schema (draft-style) describing the structured output we want.
 *
 * Used both for the modern `response_format.text.schema` (JSON Schema) and,
 * if needed, the legacy `config.responseSchema`. Only OpenAPI-subset keywords
 * are used (type / properties / required / items / minItems / maxItems), which
 * both surfaces accept.
 */
export const MODULE_JSON_SCHEMA: Record<string, unknown> = {
  type: "object",
  properties: {
    moduleTitle: {
      type: "string",
      description: "Judul singkat modul TTS dalam Bahasa Indonesia.",
    },
    description: {
      type: "string",
      description: "Deskripsi singkat modul (1-2 kalimat) dalam Bahasa Indonesia.",
    },
    words: {
      type: "array",
      minItems: 5,
      maxItems: 15,
      description: "Daftar kata TTS beserta petunjuknya.",
      items: {
        type: "object",
        properties: {
          answer: {
            type: "string",
            description:
              "Jawaban berupa SATU token huruf kapital A-Z tanpa spasi/tanda baca (3-15 huruf).",
          },
          clue: {
            type: "string",
            description: "Petunjuk jawaban dalam Bahasa Indonesia, singkat dan jelas.",
          },
        },
        required: ["answer", "clue"],
      },
    },
  },
  required: ["moduleTitle", "description", "words"],
} as const;

/**
 * Build the teacher-persona prompt sent to the model.
 *
 * The prompt states every hard constraint so that the model output can be
 * validated and sanitized deterministically afterwards.
 */
export function buildModulePrompt(input: GenerateModuleInput): string {
  const requested = input.count ?? 8;
  const count = Math.min(15, Math.max(5, Math.trunc(requested)));

  const difficultyLabel: Record<GenerateModuleInput["difficulty"], string> = {
    EASY: "MUDAH (untuk pemula, kata-kata umum)",
    MEDIUM: "SEDANG (kata cukup menantang)",
    HARD: "SULIT (kata spesifik/teknis sesuai materi)",
  };

  return [
    "Kamu adalah guru berpengalaman di Indonesia yang membuat teka-teki silang (TTS) edukatif",
    "untuk siswa sekolah, mengikuti kurikulum nasional (Kurikulum Merdeka).",
    "",
    "Data modul yang diminta:",
    `- Topik: ${input.topic}`,
    `- Mata pelajaran: ${input.subject}`,
    `- Kelas/Jenjang: ${gradeText(input.grade)}`,
    `- Tingkat kesulitan: ${difficultyLabel[input.difficulty]}`,
    `- Jumlah kata yang diinginkan: ${count}`,
    "",
    "ATURAN WAJIB (jangan dilanggar):",
    "1. Semua PETUNJUK (clue) ditulis dalam Bahasa Indonesia yang baku, singkat, dan jelas.",
    "2. JAWABAN hanya boleh berupa SATU token huruf KAPITAL (A-Z), tanpa spasi, tanpa tanda baca,",
    "   tanpa angka, tanpa diakritik. Istilah multi-kata HARUS dipadatkan menjadi satu token",
    "   (contoh: \"KUALA LUMPUR\" -> \"KUALALUMPUR\", \"DKI JAKARTA\" -> \"DKIJAKARTA\").",
    "3. Panjang setiap jawaban 3 sampai 15 huruf.",
    "4. Tidak boleh ada jawaban yang duplikat atau berbeda hanya karena spasi/tanda baca.",
    "5. Kata harus relevan dengan mata pelajaran, topik, kelas, dan tingkat kesulitan.",
    "6. Hindari nama diri/proper noun yang ambigu atau bisa ditafsirkan lebih dari satu jawaban.",
    "7. Jangan gunakan singkatan yang tidak baku untuk siswa.",
    "8. Sediakan minimal 5 kata dan maksimal 15 kata.",
    "",
    "KELUARAN (OUTPUT):",
    "- Balas HANYA dengan SATU objek JSON yang valid, tanpa penjelasan tambahan, tanpa markdown.",
    "- Struktur JSON:",
    '  { "moduleTitle": string, "description": string,',
    '    "words": [ { "answer": string, "clue": string } ] }',
    "- Jangan membungkus JSON dengan blok kode ```.",
  ].join("\n");
}

/**
 * Corrective prompt used for the single retry when the first response is
 * unusable (bad JSON, schema mismatch, or too few usable words).
 */
export function buildCorrectionPrompt(
  input: GenerateModuleInput,
  previous: string,
  problem: string,
): string {
  return [
    buildModulePrompt(input),
    "",
    "---",
    "Respons sebelumnya TIDAK VALID dan harus diperbaiki.",
    `Alasan: ${problem}`,
    "Respons sebelumnya (untuk referensi, jangan disalin apa adanya):",
    previous.slice(0, 2000),
    "",
    "Kirim ulang HANYA objek JSON yang valid sesuai struktur di atas.",
  ].join("\n");
}