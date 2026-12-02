-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Attempt" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "moduleId" TEXT NOT NULL,
    "classId" TEXT,
    "challengeId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'IN_PROGRESS',
    "startedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" DATETIME,
    "durationSec" INTEGER,
    "score" INTEGER,
    "accuracy" INTEGER,
    "xpEarned" INTEGER NOT NULL DEFAULT 0,
    "hintsUsed" INTEGER NOT NULL DEFAULT 0,
    "correctWords" INTEGER NOT NULL DEFAULT 0,
    "totalWords" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "Attempt_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Attempt_moduleId_fkey" FOREIGN KEY ("moduleId") REFERENCES "Module" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Attempt" ("accuracy", "challengeId", "classId", "completedAt", "correctWords", "durationSec", "hintsUsed", "id", "moduleId", "score", "startedAt", "status", "totalWords", "userId", "xpEarned") SELECT "accuracy", "challengeId", "classId", "completedAt", "correctWords", "durationSec", "hintsUsed", "id", "moduleId", "score", "startedAt", "status", "totalWords", "userId", "xpEarned" FROM "Attempt";
DROP TABLE "Attempt";
ALTER TABLE "new_Attempt" RENAME TO "Attempt";
CREATE INDEX "Attempt_userId_completedAt_idx" ON "Attempt"("userId", "completedAt");
CREATE INDEX "Attempt_moduleId_status_idx" ON "Attempt"("moduleId", "status");
CREATE INDEX "Attempt_challengeId_completedAt_idx" ON "Attempt"("challengeId", "completedAt");
CREATE TABLE "new_UserStats" (
    "userId" TEXT NOT NULL PRIMARY KEY,
    "xp" INTEGER NOT NULL DEFAULT 0,
    "level" INTEGER NOT NULL DEFAULT 1,
    "currentStreak" INTEGER NOT NULL DEFAULT 0,
    "bestStreak" INTEGER NOT NULL DEFAULT 0,
    "lastPlayedDate" TEXT,
    "modulesCompleted" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "UserStats_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_UserStats" ("bestStreak", "currentStreak", "lastPlayedDate", "level", "modulesCompleted", "userId", "xp") SELECT "bestStreak", "currentStreak", "lastPlayedDate", "level", "modulesCompleted", "userId", "xp" FROM "UserStats";
DROP TABLE "UserStats";
ALTER TABLE "new_UserStats" RENAME TO "UserStats";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

