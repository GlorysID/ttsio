import "dotenv/config";
import bcrypt from "bcryptjs";
import { prisma } from "../src/lib/db";
import { createRng, generateLayout, shuffle, type Layout } from "../src/lib/crossword";
import { xpForLevel, xpGain } from "../src/lib/dates";
import { TOPICS, type TopicSpec } from "./seed-data/topics";
import { EXTRA_TOPICS } from "./seed-data/topics-extra";
import {
  CLASSES,
  STAFF,
  STUDENTS,
  studentEmail,
  slugify,
  type ClassKey,
  type StudentSpec,
} from "./seed-data/people";

/* ------------------------------------------------------------------ *
 * Deterministic helpers
 * ------------------------------------------------------------------ */

const DAY_MS = 24 * 60 * 60 * 1000;
const SEED_HISTORY = 0x5eed1234;
const HISTORY_DAYS = 60;
const CHALLENGE_DAYS = 15; // today + 14 previous days
/** NISN of the demo login student (aditya.pratama@siswa.ttsio.id). */
const HERO_NISN = "1001";

/** Fixed reference "now" rounded to the current day keeps counts stable. */
const NOW = new Date();

const wibFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Jakarta",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** YYYY-MM-DD in Asia/Jakarta. */
function wibDate(d: Date): string {
  return wibFormatter.format(d);
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

/** Stable integer hash for deterministic per-entity variation. */
function hashInt(n: number): number {
  let x = (n >>> 0) || 1;
  x ^= x << 13;
  x ^= x >>> 17;
  x ^= x << 5;
  return x >>> 0;
}

/* ------------------------------------------------------------------ *
 * Wipe (dependency order)
 * ------------------------------------------------------------------ */

async function wipe(): Promise<void> {
  await prisma.challengeCompletion.deleteMany();
  await prisma.attemptAnswer.deleteMany();
  await prisma.attempt.deleteMany();
  await prisma.dailyChallenge.deleteMany();
  await prisma.word.deleteMany();
  await prisma.module.deleteMany();
  await prisma.classMember.deleteMany();
  await prisma.class.deleteMany();
  await prisma.userStats.deleteMany();
  await prisma.user.deleteMany();
  await prisma.passwordResetToken.deleteMany();
  await prisma.aiGenerationCache.deleteMany();
}

/* ------------------------------------------------------------------ *
 * Main
 * ------------------------------------------------------------------ */

async function main(): Promise<void> {
  console.log("TTSIO seed — starting (wipe + deterministic reseed)\n");
  await wipe();

  const passwordHash = bcrypt.hashSync("password123", 10);

  /* ---------------- Users: staff ---------------- */

  const staffId = new Map<string, string>();
  for (const s of STAFF) {
    const user = await prisma.user.create({
      data: {
        email: s.email,
        passwordHash,
        name: s.name,
        role: s.role,
        avatarColor: s.avatarColor,
        preferences: { subjects: s.subjects, demo: true },
      },
    });
    staffId.set(s.key, user.id);
  }
  console.log(`Users (staff): ${staffId.size}`);

  /* ---------------- Users: students ---------------- */

  interface StudentRow extends StudentSpec {
    id: string;
  }

  const students: StudentRow[] = [];
  for (const spec of STUDENTS) {
    const email = studentEmail(spec);
    if (students.some((s) => studentEmail(s) === email)) {
      throw new Error(`Duplicate student email: ${email}`);
    }
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        name: spec.name,
        role: "STUDENT",
        nisn: spec.nisn,
        gradeLevel: spec.gradeLevel,
        avatarColor: spec.avatarColor,
        preferences: { demo: true },
      },
    });
    students.push({ ...spec, id: user.id });
  }
  console.log(`Users (students): ${students.length}`);
  console.log(`Users total: ${staffId.size + students.length}`);

  /* ---------------- Classes + members ---------------- */

  const classId = new Map<ClassKey, string>();
  for (const c of CLASSES) {
    const teacherId = staffId.get(c.teacherKey);
    if (!teacherId) throw new Error(`Missing teacher ${c.teacherKey}`);
    const created = await prisma.class.create({
      data: {
        name: c.name,
        gradeLevel: c.gradeLevel,
        school: "SMP Negeri 1 Nusantara",
        joinCode: c.joinCode,
        teacherId,
      },
    });
    classId.set(c.key, created.id);
  }

  // Same rule as features/modules/visibility.ts: a student sees a published
  // module when its author is an admin or teaches one of the student's classes.
  const classesOf = (s: StudentRow): ClassKey[] => (s.primaryClass ? [s.primaryClass, ...s.extraClasses] : []);
  const classTaughtBy = (s: StudentRow, author: string) =>
    classesOf(s).find((k) => CLASSES.find((c) => c.key === k)!.teacherKey === author);

  const memberRows = students.flatMap((s) =>
    classesOf(s).map((key) => {
      const cid = classId.get(key);
      if (!cid) throw new Error(`Missing class ${key}`);
      return { classId: cid, userId: s.id, joinedAt: new Date(NOW.getTime() - 60 * DAY_MS) };
    }),
  );
  await prisma.classMember.createMany({ data: memberRows });
  console.log(`Classes: ${classId.size}`);
  console.log(`ClassMembers: ${memberRows.length}`);

  /* ---------------- Modules + Words ---------------- */

  interface ModuleRow {
    id: string;
    spec: TopicSpec;
    publishedAt: Date | null;
    words: { id: string; answer: string; clue: string }[];
    totalWords: number;
  }

  const modules: ModuleRow[] = [];
  const unplacedReport: { title: string; words: string[] }[] = [];

  for (const topic of [...TOPICS, ...EXTRA_TOPICS]) {
    const layout: Layout = generateLayout(
      topic.words.map((w) => ({ answer: w.answer, clue: w.clue })),
      { seed: topic.seed, maxWidth: 15, maxHeight: 15, maxRetries: 60, allowUnplaced: true },
    );

    const authorId = staffId.get(topic.author);
    if (!authorId) throw new Error(`Missing author ${topic.author}`);

    const publishedAt =
      topic.status === "PUBLISHED"
        ? new Date(NOW.getTime() - (3 + hashInt(topic.seed) % 57) * DAY_MS)
        : null;

    const mod = await prisma.module.create({
      data: {
        title: topic.title,
        description: topic.description,
        subject: topic.subject,
        gradeLevel: topic.gradeLevel,
        category: topic.category,
        topic: topic.topic,
        difficulty: topic.difficulty,
        status: topic.status,
        kkm: topic.kkm,
        timeLimitSec: topic.timeLimitSec,
        gridWidth: layout.width,
        gridHeight: layout.height,
        layoutJson: JSON.stringify(layout),
        createdById: authorId,
        publishedAt,
      },
    });

    const wordRows: { id: string; answer: string; clue: string }[] = [];
    for (const w of layout.words) {
      const created = await prisma.word.create({
        data: {
          moduleId: mod.id,
          answer: w.answer,
          display: w.display,
          clue: w.clue ?? "",
          direction: w.direction.toUpperCase(),
          row: w.row,
          col: w.col,
          number: w.number,
          source: topic.source,
        },
      });
      wordRows.push({ id: created.id, answer: created.answer, clue: created.clue });
    }

    if (layout.unplaced.length > 0) {
      unplacedReport.push({ title: topic.title, words: layout.unplaced.map((u) => u.answer) });
    }
    for (const warning of layout.warnings) {
      if (warning.startsWith("Tidak dapat menempatkan")) {
        console.warn(`  [${topic.title}] ${warning}`);
      }
    }

    modules.push({ id: mod.id, spec: topic, publishedAt, words: wordRows, totalWords: wordRows.length });
  }
  console.log(`Modules: ${modules.length}`);
  console.log(`Words total: ${modules.reduce((a, m) => a + m.totalWords, 0)}`);

  /* ---------------- Daily challenges (today + 14 previous days) ---------------- */

  const published = modules.filter((m) => m.spec.status === "PUBLISHED");
  const day0 = new Date(`${wibDate(NOW)}T00:00:00.000+07:00`); // WIB midnight today
  const dayStart = (offset: number) => new Date(day0.getTime() - offset * DAY_MS);

  interface ChallengeRow {
    id: string;
    date: string;
    module: ModuleRow;
    rewardXp: number;
  }
  const challengeByDate = new Map<string, ChallengeRow>();
  const usedChallengeModules = new Set<string>();

  for (let i = 0; i < CHALLENGE_DAYS; i++) {
    const start = dayStart(i);
    // Today's challenge is an admin module, so every student (even without a class) can play it.
    const candidates = published.filter(
      (m) =>
        !usedChallengeModules.has(m.id) &&
        m.publishedAt! <= start &&
        (i > 0 || m.spec.author === "admin"),
    );
    if (candidates.length === 0) throw new Error(`No module available for challenge day -${i}`);
    const mod = candidates[(i * 7) % candidates.length]!;
    usedChallengeModules.add(mod.id);

    const date = wibDate(start);
    const rewardXp = 150;
    const challenge = await prisma.dailyChallenge.create({
      data: {
        date,
        title: `Tantangan Harian — ${mod.spec.title}`,
        moduleId: mod.id,
        rewardXp,
        publishAt: start,
        expiresAt: new Date(start.getTime() + DAY_MS),
        isActive: i === 0,
        classId: null,
      },
    });
    challengeByDate.set(date, { id: challenge.id, date, module: mod, rewardXp });
  }
  console.log(`DailyChallenges: ${challengeByDate.size}`);

  /* ---------------- Attempt history (day-by-day simulation) ---------------- */

  const rng = createRng(SEED_HISTORY);

  interface PendingAnswer {
    wordId: string;
    submitted: string;
    isCorrect: boolean;
    usedHint: boolean;
  }

  interface PendingAttempt {
    id: string;
    userId: string;
    moduleId: string;
    classId: string | null;
    challengeId: string | null;
    status: "IN_PROGRESS" | "COMPLETED" | "ABANDONED";
    startedAt: Date;
    completedAt: Date | null;
    durationSec: number | null;
    score: number | null;
    accuracy: number | null;
    xpEarned: number;
    hintsUsed: number;
    correctWords: number;
    totalWords: number;
    answers: PendingAnswer[];
  }

  /** Running per-student totals, updated exactly as `submitAttempt` updates UserStats. */
  interface StudentState {
    xp: number;
    cur: number;
    best: number;
    last: string | null;
    passed: number;
    bestScore: Map<string, number>;
    tries: Map<string, number>;
    challengesDone: Set<string>;
  }

  const pending: PendingAttempt[] = [];
  const completions: { challengeId: string; userId: string; attemptId: string; completedAt: Date }[] = [];
  const state = new Map<string, StudentState>();
  const skill = new Map<string, number>(); // 0.5 .. 0.95
  const activity = new Map<string, number>(); // chance of playing on a given day
  for (const s of students) {
    state.set(s.id, {
      xp: 0, cur: 0, best: 0, last: null, passed: 0,
      bestScore: new Map(), tries: new Map(), challengesDone: new Set(),
    });
    const isHero = s.nisn === HERO_NISN;
    skill.set(s.id, isHero ? 0.8 : 0.5 + rng() * 0.45);
    // ~8% never play, a few rarely, most casually, some every other day, a handful nearly daily.
    const r = rng();
    activity.set(s.id, isHero ? 0.85 : r < 0.08 ? 0 : r < 0.28 ? 0.05 : r < 0.63 ? 0.2 : r < 0.88 ? 0.45 : 0.8);
  }

  // Which published modules can a student see (visibility rule above)?
  const studentModules = new Map<string, ModuleRow[]>();
  for (const s of students) {
    studentModules.set(
      s.id,
      modules.filter(
        (m) => m.spec.status === "PUBLISHED" && (m.spec.author === "admin" || classTaughtBy(s, m.spec.author)),
      ),
    );
  }

  /** The student's class taught by the module author; null for admin modules. */
  function resolveClassId(student: StudentRow, mod: ModuleRow): string | null {
    const key = classTaughtBy(student, mod.spec.author);
    return key ? classId.get(key)! : null;
  }

  /** Unplayed modules are likeliest, then ones still below KKM (retries), then passed ones. */
  function pickModule(avail: ModuleRow[], st: StudentState): ModuleRow | undefined {
    const weights = avail.map((m) => {
      const best = st.bestScore.get(m.id);
      return best === undefined ? 3 : best < m.spec.kkm ? 2 : 0.35;
    });
    let roll = rng() * weights.reduce((a, b) => a + b, 0);
    for (let i = 0; i < avail.length; i++) {
      roll -= weights[i]!;
      if (roll < 0) return avail[i];
    }
    return avail[avail.length - 1];
  }

  /** Same rule as `calculateStreak` in src/lib/dates.ts, but for an explicit date. */
  function nextStreak(st: StudentState, date: string): void {
    if (st.last === date) return;
    const yesterday = wibDate(new Date(new Date(`${date}T00:00:00+07:00`).getTime() - DAY_MS));
    st.cur = st.last === yesterday ? st.cur + 1 : 1;
    st.best = Math.max(st.best, st.cur);
    st.last = date;
  }

  for (let offset = HISTORY_DAYS - 1; offset >= 0; offset--) {
    const start = dayStart(offset);
    const dayEnd = start.getTime() + DAY_MS;
    const date = wibDate(start);
    const chal = challengeByDate.get(date);
    // Noon WIB falls on the same weekday in UTC; weekends see less play.
    const weekend = [0, 6].includes(new Date(start.getTime() + 12 * 3600_000).getUTCDay());

    for (const student of students) {
      const roll = rng();
      if (roll >= activity.get(student.id)! * (weekend ? 0.6 : 1)) continue;
      // Keep the demo student's challenge for today unplayed, so the demo can play it live.
      if (offset === 0 && student.nisn === HERO_NISN) continue;

      const st = state.get(student.id)!;
      let cursor: number;
      if (offset === 0) {
        const elapsed = NOW.getTime() - start.getTime();
        if (elapsed < 2 * 3600_000) continue;
        cursor = start.getTime() + elapsed * (0.15 + 0.5 * rng());
      } else {
        cursor = start.getTime() + (7 + rng() * 14) * 3600_000;
      }

      const count = 1 + (rng() < 0.35 ? 1 : 0) + (rng() < 0.12 ? 1 : 0);
      for (let k = 0; k < count; k++) {
        const avail = studentModules.get(student.id)!.filter((m) => m.publishedAt! <= start);
        const chalPick = k === 0 && chal !== undefined && !st.challengesDone.has(chal.id) && rng() < 0.5;
        const mod = chalPick ? chal.module : pickModule(avail, st);
        if (!mod || cursor > dayEnd - 30 * 60_000) break;

        const totalWords = mod.totalWords;
        const base = {
          id: `att-${String(pending.length + 1).padStart(5, "0")}`,
          userId: student.id,
          moduleId: mod.id,
          classId: resolveClassId(student, mod),
          startedAt: new Date(cursor),
          totalWords,
        };

        const kind = rng();
        if (kind < 0.1) {
          // Only a few recent attempts are still open; older ones were abandoned.
          if (chalPick) continue; // an unfinished challenge try would sit on a module the student may not see
          const status = kind < 0.05 && offset <= 5 ? "IN_PROGRESS" : "ABANDONED";
          pending.push({
            ...base, challengeId: null, status, completedAt: null, durationSec: null,
            score: null, accuracy: null, xpEarned: 0, hintsUsed: 0, correctWords: 0, answers: [],
          });
          cursor += (3 + rng() * 7) * 60_000;
          continue;
        }

        // Accuracy: ability + topic difficulty + practice on repeated tries + noise.
        const tries = st.tries.get(mod.id) ?? 0;
        const accuracy = clamp(
          0.45 * skill.get(student.id)! + 0.55 * mod.spec.accuracyTarget + Math.min(tries, 3) * 0.05 + (rng() - 0.5) * 0.24,
          0.2,
          1,
        );
        const correctWords = clamp(Math.round(accuracy * totalWords), 0, totalWords);
        const hintsUsed = Math.min(correctWords, Math.floor(rng() * (mod.spec.difficulty === "HARD" ? 4 : 3)));
        let durationSec = Math.round(totalWords * (18 + rng() * 55) + hintsUsed * 12);
        if (mod.spec.timeLimitSec) durationSec = Math.min(durationSec, mod.spec.timeLimitSec);
        const completedAt = new Date(cursor + durationSec * 1000);
        // A challenge module may be outside the student's visibility, so it only counts on its own day.
        if (completedAt > NOW || (chalPick && wibDate(completedAt) !== date)) break;

        const order = shuffle(mod.words, rng);
        const answers: PendingAnswer[] = order.map((word, idx) => {
          const correct = idx < correctWords;
          return {
            wordId: word.id,
            submitted: correct ? word.answer : rng() < 0.3 ? "" : word.answer.slice(0, Math.max(1, word.answer.length - 1)) + "X",
            isCorrect: correct,
            usedHint: idx < hintsUsed,
          };
        });

        // Same bookkeeping as submitAttempt: score, streak, XP (+ challenge reward), first pass.
        const score = Math.round((correctWords / totalWords) * 100);
        const passed = score > 0 && score >= mod.spec.kkm;
        const completedDate = wibDate(completedAt);
        nextStreak(st, completedDate);
        const onChallenge = chal !== undefined && chal.module.id === mod.id && chal.date === completedDate;
        const reward = onChallenge && passed && !st.challengesDone.has(chal.id) ? chal.rewardXp : 0;
        const xpEarned = xpGain(correctWords, totalWords, durationSec, hintsUsed, st.cur) + reward;

        const bestBefore = st.bestScore.get(mod.id);
        if (passed && !(bestBefore !== undefined && bestBefore >= mod.spec.kkm)) st.passed++;
        st.bestScore.set(mod.id, Math.max(bestBefore ?? 0, score));
        st.tries.set(mod.id, tries + 1);
        st.xp += xpEarned;

        pending.push({
          ...base,
          challengeId: onChallenge ? chal.id : null,
          status: "COMPLETED",
          completedAt,
          durationSec,
          score,
          accuracy: score,
          xpEarned,
          hintsUsed,
          correctWords,
          answers,
        });
        if (reward > 0) {
          st.challengesDone.add(chal!.id);
          completions.push({ challengeId: chal!.id, userId: student.id, attemptId: base.id, completedAt });
        }
        cursor = completedAt.getTime() + (2 + rng() * 20) * 60_000;
      }
    }
  }

  /** Insert in chunks to stay under SQLite's bound-variable limit. */
  async function insertChunks<T>(rows: T[], size: number, insert: (chunk: T[]) => Promise<unknown>): Promise<void> {
    for (let i = 0; i < rows.length; i += size) await insert(rows.slice(i, i + size));
  }

  await insertChunks(pending, 1000, (chunk) =>
    prisma.attempt.createMany({
      data: chunk.map((a) => {
        const row: Partial<PendingAttempt> = { ...a };
        delete row.answers;
        return row as Omit<PendingAttempt, "answers">;
      }),
    }),
  );
  const answerRows = pending.flatMap((a) =>
    a.answers.map((ans) => ({
      id: `${a.id}_${ans.wordId}`, // same id scheme as submitAttempt / useHint
      attemptId: a.id,
      wordId: ans.wordId,
      submitted: ans.submitted,
      isCorrect: ans.isCorrect,
      usedHint: ans.usedHint,
    })),
  );
  await insertChunks(answerRows, 2000, (chunk) => prisma.attemptAnswer.createMany({ data: chunk }));
  console.log(`Attempts: ${pending.length}`);
  console.log(`AttemptAnswers: ${answerRows.length}`);

  /* ---------------- Challenge completions ---------------- */

  await prisma.challengeCompletion.createMany({ data: completions });
  console.log(`ChallengeCompletions: ${completions.length}`);

  /* ---------------- UserStats ---------------- */

  await prisma.userStats.createMany({
    data: students.map((s) => {
      const st = state.get(s.id)!;
      return {
        userId: s.id,
        xp: st.xp,
        level: xpForLevel(st.xp),
        currentStreak: st.cur,
        bestStreak: st.best,
        lastPlayedDate: st.last,
        modulesCompleted: st.passed,
      };
    }),
  });
  console.log(`UserStats: ${students.length}`);

  /* ---------------- Summary ---------------- */

  const [
    users,
    staffUsers,
    studentUsers,
    classes,
    members,
    moduleCount,
    wordCount,
    attemptTotal,
    answerTotal,
    challengeTotal,
    completionTotal,
    statsTotal,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { role: { in: ["ADMIN", "TEACHER"] } } }),
    prisma.user.count({ where: { role: "STUDENT" } }),
    prisma.class.count(),
    prisma.classMember.count(),
    prisma.module.count(),
    prisma.word.count(),
    prisma.attempt.count(),
    prisma.attemptAnswer.count(),
    prisma.dailyChallenge.count(),
    prisma.challengeCompletion.count(),
    prisma.userStats.count(),
  ]);

  console.log("\n================ SEED SUMMARY ================");
  console.log(`User                : ${users} (staff ${staffUsers}, students ${studentUsers})`);
  console.log(`Class               : ${classes}`);
  console.log(`ClassMember         : ${members}`);
  console.log(`Module              : ${moduleCount}`);
  console.log(`Word                : ${wordCount}`);
  console.log(`Attempt             : ${attemptTotal}`);
  console.log(`AttemptAnswer       : ${answerTotal}`);
  console.log(`DailyChallenge      : ${challengeTotal}`);
  console.log(`ChallengeCompletion : ${completionTotal}`);
  console.log(`UserStats           : ${statsTotal}`);
  console.log("=============================================\n");

  if (unplacedReport.length > 0) {
    console.log("Words that failed placement (seeded the placed ones only):");
    for (const r of unplacedReport) {
      console.log(`  - ${r.title}: ${r.words.join(", ")}`);
    }
  } else {
    console.log("All curated words placed successfully.");
  }

  console.log(`\nDemo login: admin@ttsio.id / password123 (and all other demo users).`);
  console.log(`Student sample: ${slugify(STUDENTS[0]!.name)}@siswa.ttsio.id / password123`);
}

main()
  .then(async () => {
    await prisma.$disconnect();
    process.exit(0);
  })
  .catch(async (err) => {
    console.error("Seed failed:", err);
    await prisma.$disconnect();
    process.exit(1);
  });