import { PrismaClient } from "@/generated/prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";

import { serverEnv } from "@/lib/env";

const g = globalThis as unknown as { prisma?: PrismaClient };

// Fail fast when DATABASE_URL is missing/invalid instead of silently using a
// relative SQLite path. The fallback lives in the schema default only for
// tooling that runs before Next boots; the app always validates via serverEnv.
const adapter = new PrismaBetterSqlite3({
  url: serverEnv.DATABASE_URL,
});

export const prisma = g.prisma ?? new PrismaClient({ adapter });

if (process.env.NODE_ENV !== "production") g.prisma = prisma;