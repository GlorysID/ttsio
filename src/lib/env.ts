import { z } from "zod";

/**
 * Core environment required by the DB / auth path. Validated eagerly so a
 * production deploy that is missing `DATABASE_URL` or `AUTH_SECRET` fails fast
 * instead of silently falling back to a relative SQLite file.
 *
 * The AI-only variables are optional here; `serverEnv` (below) is the superset
 * that the AI layer should read from.
 */
const dbEnvSchema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL wajib diisi"),
  AUTH_SECRET: z.string().min(1, "AUTH_SECRET wajib diisi"),
});

const aiEnvSchema = dbEnvSchema.extend({
  GEMINI_API_KEY: z.string().optional(),
});

export const env = aiEnvSchema.parse({
  DATABASE_URL: process.env.DATABASE_URL,
  AUTH_SECRET: process.env.AUTH_SECRET,
  GEMINI_API_KEY: process.env.GEMINI_API_KEY,
});

/** The DB/auth subset: everything the database + auth path needs, nothing more. */
export const serverEnv = dbEnvSchema.parse({
  DATABASE_URL: process.env.DATABASE_URL,
  AUTH_SECRET: process.env.AUTH_SECRET,
});
