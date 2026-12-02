/**
 * Deterministic demo roster: staff, classes and students with school-plausible
 * Indonesian names, NISN, grade levels, avatar colors and class memberships.
 * CORE_STUDENTS are the original hand-written accounts (kept exactly); the rest
 * are generated from a seeded RNG so every run yields the same roster.
 */
import { createRng } from "../../src/lib/crossword";

export interface StaffSpec {
  key: "admin" | "haryono" | "pertiwi" | "ridwan" | "wulandari" | "budi" | "dewi";
  email: string;
  name: string;
  role: "ADMIN" | "TEACHER";
  subjects: string[];
  avatarColor: string;
}

export interface StudentSpec {
  name: string;
  nisn: string;
  gradeLevel: "VII" | "VIII" | "IX";
  /** null = student who has not joined any class yet. */
  primaryClass: ClassKey | null;
  extraClasses: ClassKey[];
  avatarColor: string;
}

export type ClassKey =
  | "VIIA" | "VIIB" | "VIIC" | "VIID"
  | "VIIIA" | "VIIIB" | "VIIIC" | "VIIID"
  | "IXA" | "IXB" | "IXC";

export interface ClassSpec {
  key: ClassKey;
  name: string;
  gradeLevel: "VII" | "VIII" | "IX";
  teacherKey: Exclude<StaffSpec["key"], "admin">;
  joinCode: string;
}

/** Avatar palette drawn from the TTSIO brand theme (globals.css). */
export const AVATAR_COLORS = [
  "#F05D38", // brand
  "#0A7D75", // teal
  "#F7B500", // gold
  "#8B5CF6", // purple
  "#06B6D4", // cyan
  "#E11D48", // danger
  "#059669", // success
  "#DE4C27", // brand-600
] as const;

export const STAFF: StaffSpec[] = [
  {
    key: "admin",
    email: "admin@ttsio.id",
    name: "Admin TTSIO",
    role: "ADMIN",
    subjects: ["Umum"],
    avatarColor: "#1C1917",
  },
  {
    key: "haryono",
    email: "haryono@ttsio.id",
    name: "Bpk. Haryono",
    role: "TEACHER",
    subjects: ["IPS", "IPA"],
    avatarColor: "#0A7D75",
  },
  {
    key: "pertiwi",
    email: "pertiwi@ttsio.id",
    name: "Ibu Pertiwi",
    role: "TEACHER",
    subjects: ["IPA", "Biologi"],
    avatarColor: "#8B5CF6",
  },
  {
    key: "ridwan",
    email: "ridwan@ttsio.id",
    name: "Bpk. Ridwan",
    role: "TEACHER",
    subjects: ["Sejarah", "Bahasa Indonesia"],
    avatarColor: "#F7B500",
  },
  {
    key: "wulandari",
    email: "wulandari@ttsio.id",
    name: "Ibu Sri Wulandari",
    role: "TEACHER",
    subjects: ["Matematika", "IPA"],
    avatarColor: "#06B6D4",
  },
  {
    key: "budi",
    email: "budi@ttsio.id",
    name: "Bpk. Budi Santoso",
    role: "TEACHER",
    subjects: ["Bahasa Inggris", "Informatika"],
    avatarColor: "#E11D48",
  },
  {
    key: "dewi",
    email: "dewi@ttsio.id",
    name: "Ibu Dewi Kusumawati",
    role: "TEACHER",
    subjects: ["PKn", "IPS"],
    avatarColor: "#059669",
  },
];

export const CLASSES: ClassSpec[] = [
  { key: "VIIA", name: "Kelas VII-A", gradeLevel: "VII", teacherKey: "haryono", joinCode: "VIIA-2026" },
  { key: "VIIB", name: "Kelas VII-B", gradeLevel: "VII", teacherKey: "pertiwi", joinCode: "VIIB-2026" },
  { key: "VIIIA", name: "Kelas VIII-A", gradeLevel: "VIII", teacherKey: "ridwan", joinCode: "VIIIA-2026" },
  { key: "VIIIB", name: "Kelas VIII-B", gradeLevel: "VIII", teacherKey: "haryono", joinCode: "VIIIB-2026" },
  { key: "VIIC", name: "Kelas VII-C", gradeLevel: "VII", teacherKey: "wulandari", joinCode: "VIIC-2026" },
  { key: "VIID", name: "Kelas VII-D", gradeLevel: "VII", teacherKey: "budi", joinCode: "VIID-2026" },
  { key: "VIIIC", name: "Kelas VIII-C", gradeLevel: "VIII", teacherKey: "wulandari", joinCode: "VIIIC-2026" },
  { key: "VIIID", name: "Kelas VIII-D", gradeLevel: "VIII", teacherKey: "dewi", joinCode: "VIIID-2026" },
  { key: "IXA", name: "Kelas IX-A", gradeLevel: "IX", teacherKey: "ridwan", joinCode: "IXA-2026" },
  { key: "IXB", name: "Kelas IX-B", gradeLevel: "IX", teacherKey: "pertiwi", joinCode: "IXB-2026" },
  { key: "IXC", name: "Kelas IX-C", gradeLevel: "IX", teacherKey: "budi", joinCode: "IXC-2026" },
];

export const CORE_STUDENTS: StudentSpec[] = [
  // --- Kelas VII ---
  { name: "Aditya Pratama", nisn: "1001", gradeLevel: "VII", primaryClass: "VIIA", extraClasses: ["VIIB"], avatarColor: "#F05D38" },
  { name: "Bunga Citra Lestari", nisn: "1002", gradeLevel: "VII", primaryClass: "VIIA", extraClasses: [], avatarColor: "#0A7D75" },
  { name: "Cahyo Nugroho", nisn: "1003", gradeLevel: "VII", primaryClass: "VIIA", extraClasses: [], avatarColor: "#F7B500" },
  { name: "Dinda Ayu Safitri", nisn: "1004", gradeLevel: "VII", primaryClass: "VIIA", extraClasses: ["VIIB"], avatarColor: "#8B5CF6" },
  { name: "Eko Prasetyo", nisn: "1005", gradeLevel: "VII", primaryClass: "VIIA", extraClasses: [], avatarColor: "#06B6D4" },
  { name: "Fitriani Rahmawati", nisn: "1006", gradeLevel: "VII", primaryClass: "VIIA", extraClasses: [], avatarColor: "#E11D48" },
  { name: "Galih Permana", nisn: "1007", gradeLevel: "VII", primaryClass: "VIIA", extraClasses: [], avatarColor: "#059669" },
  { name: "Hana Zahira", nisn: "1008", gradeLevel: "VII", primaryClass: "VIIB", extraClasses: ["VIIA"], avatarColor: "#DE4C27" },
  { name: "Indra Gunawan", nisn: "1009", gradeLevel: "VII", primaryClass: "VIIB", extraClasses: [], avatarColor: "#F05D38" },
  { name: "Jihan Aulia", nisn: "1010", gradeLevel: "VII", primaryClass: "VIIB", extraClasses: [], avatarColor: "#0A7D75" },
  { name: "Krisna Bayu", nisn: "1011", gradeLevel: "VII", primaryClass: "VIIB", extraClasses: ["VIIA"], avatarColor: "#F7B500" },
  { name: "Larasati Dewi", nisn: "1012", gradeLevel: "VII", primaryClass: "VIIB", extraClasses: [], avatarColor: "#8B5CF6" },
  { name: "Muhammad Fajar Ramadhan", nisn: "1013", gradeLevel: "VII", primaryClass: "VIIB", extraClasses: [], avatarColor: "#06B6D4" },
  { name: "Nabila Putri", nisn: "1014", gradeLevel: "VII", primaryClass: "VIIB", extraClasses: [], avatarColor: "#E11D48" },
  // --- Kelas VIII ---
  { name: "Oscar Dwi Saputra", nisn: "2001", gradeLevel: "VIII", primaryClass: "VIIIA", extraClasses: ["VIIIB"], avatarColor: "#059669" },
  { name: "Putri Melati", nisn: "2002", gradeLevel: "VIII", primaryClass: "VIIIA", extraClasses: [], avatarColor: "#DE4C27" },
  { name: "Qori Amalia", nisn: "2003", gradeLevel: "VIII", primaryClass: "VIIIA", extraClasses: [], avatarColor: "#F05D38" },
  { name: "Rizky Febrian", nisn: "2004", gradeLevel: "VIII", primaryClass: "VIIIA", extraClasses: [], avatarColor: "#0A7D75" },
  { name: "Salsabila Nur", nisn: "2005", gradeLevel: "VIII", primaryClass: "VIIIA", extraClasses: ["VIIIB"], avatarColor: "#F7B500" },
  { name: "Taufik Hidayat", nisn: "2006", gradeLevel: "VIII", primaryClass: "VIIIA", extraClasses: [], avatarColor: "#8B5CF6" },
  { name: "Umi Kalsum", nisn: "2007", gradeLevel: "VIII", primaryClass: "VIIIA", extraClasses: [], avatarColor: "#06B6D4" },
  { name: "Vino Alkhalifi", nisn: "2008", gradeLevel: "VIII", primaryClass: "VIIIB", extraClasses: ["VIIIA"], avatarColor: "#E11D48" },
  { name: "Wulan Sari", nisn: "2009", gradeLevel: "VIII", primaryClass: "VIIIB", extraClasses: [], avatarColor: "#059669" },
  { name: "Yusuf Maulana", nisn: "2010", gradeLevel: "VIII", primaryClass: "VIIIB", extraClasses: [], avatarColor: "#DE4C27" },
  { name: "Zahra Anindya", nisn: "2011", gradeLevel: "VIII", primaryClass: "VIIIB", extraClasses: ["VIIIA"], avatarColor: "#F05D38" },
  { name: "Arif Setiawan", nisn: "2012", gradeLevel: "VIII", primaryClass: "VIIIB", extraClasses: [], avatarColor: "#0A7D75" },
  { name: "Bella Anggraini", nisn: "2013", gradeLevel: "VIII", primaryClass: "VIIIB", extraClasses: [], avatarColor: "#F7B500" },
  { name: "Chandra Wijaya", nisn: "2014", gradeLevel: "VIII", primaryClass: "VIIIB", extraClasses: [], avatarColor: "#8B5CF6" },
];

const FIRST_NAMES = [
  "Adinda", "Agus", "Aisyah", "Alya", "Andika", "Anggun", "Arya", "Ayu", "Azzahra", "Bagas",
  "Bayu", "Benny", "Callista", "Citra", "Daffa", "Danu", "Dewi", "Dimas", "Elsa", "Fadil",
  "Farhan", "Farah", "Gilang", "Hafiz", "Hendra", "Intan", "Irfan", "Isyana", "Jessica", "Joko",
  "Kevin", "Khairunnisa", "Kirana", "Lestari", "Lintang", "Lukman", "Maya", "Mikail", "Naufal", "Nadia",
  "Nayla", "Nicholas", "Novita", "Olivia", "Panji", "Permata", "Rafi", "Raka", "Rani", "Rendi",
  "Reza", "Rina", "Salma", "Satria", "Selvi", "Sinta", "Syifa", "Tegar", "Tiara", "Vania",
  "Wahyu", "Widya", "Yoga", "Yuni", "Zaki", "Zidan", "Putu", "Kadek", "Made", "Wayan",
  "Siti", "Nur", "Dian", "Eka", "Fajar", "Gita", "Hanif", "Ilham", "Kania", "Laila",
];

const LAST_NAMES = [
  "Pratama", "Saputra", "Wijaya", "Kusuma", "Hidayat", "Nugraha", "Ramadhan", "Santoso", "Wibowo", "Utami",
  "Lestari", "Permata", "Susanto", "Firmansyah", "Maulana", "Setiawan", "Purnama", "Rahmawati", "Anggraini", "Fauzi",
  "Hakim", "Kurniawan", "Pangestu", "Siregar", "Nasution", "Harahap", "Simanjuntak", "Sihombing", "Tanjung", "Lubis",
  "Gunawan", "Hartono", "Wahyuni", "Handayani", "Cahyani", "Prakoso", "Syahputra", "Aditya", "Putri", "Salsabila",
  "Ardiansyah", "Budiman", "Pamungkas", "Rachman", "Sulistyo", "Yulianto", "Marpaung", "Sembiring", "Pane", "Damanik",
  "Wardhana", "Mahendra", "Suryani", "Oktaviani", "Febriyanti", "Amelia", "Kartika", "Natasya", "Ramdani", "Zulkarnain",
];

/** How many generated students each class gets as primary class (so classes end up ~15 strong). */
const GENERATED_PER_CLASS: [ClassKey, number][] = [
  ["VIIA", 8], ["VIIB", 8], ["VIIC", 16], ["VIID", 16],
  ["VIIIA", 8], ["VIIIB", 8], ["VIIIC", 16], ["VIIID", 15],
  ["IXA", 16], ["IXB", 15], ["IXC", 16],
];

function generateStudents(): StudentSpec[] {
  const rng = createRng(0xc1a55);
  const pick = <T,>(xs: readonly T[]): T => xs[Math.floor(rng() * xs.length)]!;
  const gradeOf = (k: ClassKey) => CLASSES.find((c) => c.key === k)!.gradeLevel;
  const taken = new Set(CORE_STUDENTS.map(studentEmail));
  const out: StudentSpec[] = [];

  const make = (grade: StudentSpec["gradeLevel"], primaryClass: ClassKey | null, extra: ClassKey[]): StudentSpec => {
    let name: string;
    do {
      name = rng() < 0.35 ? `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)} ${pick(LAST_NAMES)}` : `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`;
    } while (taken.has(`${slugify(name)}@siswa.ttsio.id`));
    taken.add(`${slugify(name)}@siswa.ttsio.id`);
    const birthYear = { VII: 2013, VIII: 2012, IX: 2011 }[grade];
    const seq = String(out.length + 1).padStart(4, "0");
    return {
      name,
      nisn: `00${birthYear}${seq}`,
      gradeLevel: grade,
      primaryClass,
      extraClasses: extra,
      avatarColor: AVATAR_COLORS[(CORE_STUDENTS.length + out.length) % AVATAR_COLORS.length]!,
    };
  };

  for (const [key, n] of GENERATED_PER_CLASS) {
    const grade = gradeOf(key);
    const siblings = CLASSES.filter((c) => c.gradeLevel === grade && c.key !== key);
    for (let i = 0; i < n; i++) {
      // ~1 in 8 students also sits in a second class of the same grade.
      const extra = rng() < 0.125 ? [pick(siblings).key] : [];
      out.push(make(grade, key, extra));
    }
  }
  // Students who have not joined any class yet (they only see admin modules).
  out.push(make("VII", null, []), make("IX", null, []));
  return out;
}

export const STUDENTS: StudentSpec[] = [...CORE_STUDENTS, ...generateStudents()];

/** "Aditya Pratama" -> "aditya.pratama" */
export function slugify(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ".")
    .replace(/^\.+|\.+$/g, "");
}

export function studentEmail(spec: StudentSpec): string {
  return `${slugify(spec.name)}@siswa.ttsio.id`;
}