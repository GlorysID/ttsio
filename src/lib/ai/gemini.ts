import "server-only";

import { GoogleGenAI } from "@google/genai";

import { env } from "../env";
import { GEMINI_MODELS } from "./model";
import { buildCorrectionPrompt, buildModulePrompt, MODULE_JSON_SCHEMA } from "./prompts";
import {
  GeneratedModuleSchema,
  GenerateModuleInputSchema,
  type GenerateModuleInput,
  type GeneratedModule,
} from "./schema";
import { sanitizeWords } from "./sanitize";
import { buildFallbackModule } from "./templates";

/**
 * Request timeout around each SDK attempt (ms). Measured live latency of
 * gemini-3.5-flash-lite for this prompt is 13-55s (a 503 "high demand" reply
 * itself takes ~40s), so the old 20s limit timed out every attempt.
 */
export const REQUEST_TIMEOUT_MS = 60_000;

/** Minimum number of usable words required before we accept AI output. */
export const MIN_USABLE_WORDS = 5;

/** Maximum total SDK attempts across the WHOLE generateModuleWords call. */
export const MAX_ATTEMPTS = 3;

/** Backoff before retrying the SAME model once on a 503 (ms). */
export const SAME_MODEL_BACKOFF_MS = 600;

/**
 * Machine-readable failure classes surfaced to callers.
 * - RATE_LIMIT:  HTTP 429
 * - UNAVAILABLE: HTTP 503
 * - INVALID_KEY: HTTP 401/403
 * - NOT_FOUND:   HTTP 404 (dead model id)
 * - TIMEOUT:     request exceeded REQUEST_TIMEOUT_MS
 * - PARSE:       model replied but output was unusable (bad JSON/schema)
 * - SERVER:      HTTP 500 / other upstream failure
 * - UNKNOWN:     anything else
 */
export type AiErrorCode =
  | "RATE_LIMIT"
  | "UNAVAILABLE"
  | "INVALID_KEY"
  | "NOT_FOUND"
  | "TIMEOUT"
  | "PARSE"
  | "SERVER"
  | "UNKNOWN";

export type GenerateModuleResult =
  | { ok: true; source: "ai" | "fallback"; data: GeneratedModule; code?: AiErrorCode }
  | { ok: false; source: "fallback"; code: AiErrorCode; error: string; data: GeneratedModule };

/** Bahasa Indonesia message per code (user-safe, no SDK internals). */
const CODE_MESSAGES: Record<AiErrorCode, string> = {
  RATE_LIMIT: "Kuota AI sedang penuh. Coba lagi beberapa saat lagi.",
  UNAVAILABLE: "Model AI sedang sibuk. Silakan coba lagi.",
  INVALID_KEY: "Kunci API AI tidak valid atau tidak berizin.",
  NOT_FOUND: "Model AI tidak tersedia.",
  TIMEOUT: "Permintaan ke AI melebihi batas waktu.",
  PARSE: "Respons AI tidak dapat diproses.",
  SERVER: "Layanan AI mengalami gangguan.",
  UNKNOWN: "Terjadi kesalahan tidak terduga pada layanan AI.",
};

export function messageForCode(code: AiErrorCode): string {
  return CODE_MESSAGES[code] ?? CODE_MESSAGES.UNKNOWN;
}

/** Internal error carrying a classified code plus the underlying cause. */
class ClassifiedError extends Error {
  readonly code: AiErrorCode;
  readonly cause?: unknown;
  constructor(code: AiErrorCode, message: string, cause?: unknown) {
    super(message);
    this.name = "ClassifiedError";
    this.code = code;
    this.cause = cause;
  }
}

let client: GoogleGenAI | null = null;
let clientKey: string | null = null;

function getClient(apiKey: string): GoogleGenAI {
  if (!client || clientKey !== apiKey) {
    client = new GoogleGenAI({ apiKey });
    clientKey = apiKey;
  }
  return client;
}

/** Extract an HTTP status from anything the SDK throws. */
function statusOf(err: unknown): number | undefined {
  if (err && typeof err === "object") {
    const rec = err as Record<string, unknown>;
    if (typeof rec.status === "number") return rec.status;
    if (typeof rec.statusCode === "number") return rec.statusCode;
    if (typeof rec.code === "number") return rec.code;
  }
  return undefined;
}

function isTimeoutError(err: unknown): boolean {
  if (err instanceof ClassifiedError) return err.code === "TIMEOUT";
  if (err instanceof Error) {
    return (
      err.name === "AbortError" ||
      /timeout|timed out|menunggu respons/i.test(err.message)
    );
  }
  return false;
}

/** Classify an arbitrary thrown value into an `AiErrorCode`. */
export function classifyError(err: unknown): AiErrorCode {
  if (err instanceof ClassifiedError) return err.code;
  if (isTimeoutError(err)) return "TIMEOUT";

  const status = statusOf(err);
  if (status !== undefined) {
    if (status === 429) return "RATE_LIMIT";
    if (status === 503) return "UNAVAILABLE";
    if (status === 500 || status === 502 || status === 504) return "SERVER";
    if (status === 401 || status === 403) return "INVALID_KEY";
    if (status === 404) return "NOT_FOUND";
  }

  const msg = err instanceof Error ? err.message : String(err ?? "");
  if (/\b429\b|rate.?limit|quota|resource.?exhausted/i.test(msg)) return "RATE_LIMIT";
  if (/\b503\b|unavailable|high demand|overloaded/i.test(msg)) return "UNAVAILABLE";
  if (/\b401\b|\b403\b|api.?key|permission|unauthor/i.test(msg)) return "INVALID_KEY";
  if (/\b404\b|not found|no longer available/i.test(msg)) return "NOT_FOUND";
  if (/\b5\d\d\b|internal/i.test(msg)) return "SERVER";

  return "UNKNOWN";
}

/** 503/429/500 and timeouts are worth retrying (same model) or failing over. */
function isRetryable(err: unknown): boolean {
  const code = classifyError(err);
  return code === "UNAVAILABLE" || code === "RATE_LIMIT" || code === "SERVER" || code === "TIMEOUT";
}

/** Reject after `ms` if the wrapped promise has not settled. */
function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new ClassifiedError("TIMEOUT", `Timeout setelah ${ms}ms menunggu respons model.`));
    }, ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Read `output_text` off an SDK interaction response. */
function readOutputText(res: unknown): string {
  if (res && typeof res === "object" && "output_text" in res) {
    const text = (res as { output_text?: unknown }).output_text;
    if (typeof text === "string") return text;
  }
  return "";
}

/** One SDK call against a specific model. */
async function callModelOnce(
  model: string,
  prompt: string,
  schema: Record<string, unknown>,
): Promise<string> {
  const apiKey = env.GEMINI_API_KEY;
  if (!apiKey) throw new ClassifiedError("INVALID_KEY", "GEMINI_API_KEY tidak tersedia.");

  const ai = getClient(apiKey);

  let interaction: unknown;
  try {
    interaction = await withTimeout(
      ai.interactions.create({
        model,
        input: prompt,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema,
        },
      }),
      REQUEST_TIMEOUT_MS,
    );
  } catch (err) {
    // Preserve the raw cause for server-side logging; classify for callers.
    throw new ClassifiedError(classifyError(err), CODE_MESSAGES[classifyError(err)], err);
  }

  return readOutputText(interaction);
}

/**
 * Shared attempt budget threaded through every `callModel` invocation so the
 * TOTAL number of SDK calls across the whole request stays bounded.
 */
interface AttemptBudget {
  used: number;
  readonly max: number;
}

function newAttemptBudget(): AttemptBudget {
  return { used: 0, max: MAX_ATTEMPTS };
}

/**
 * The ONLY function that touches the SDK.
 *
 * Iterates `GEMINI_MODELS` in order with failover:
 * - On a retryable error (503/500) against a model, retry the SAME
 *   model ONCE after a short backoff, then advance to the NEXT model.
 * - On 404 (dead model) advance immediately to the next model.
 * - On 401/403/400 abort immediately (no pointless looping).
 * - Total SDK attempts are capped by the shared `budget` (MAX_ATTEMPTS).
 *
 * @returns the raw model text plus the model that served it.
 * @throws {ClassifiedError} when every model/attempt fails or budget is spent.
 */
async function callModel(
  prompt: string,
  schema: Record<string, unknown>,
  budget: AttemptBudget,
): Promise<{ text: string; model: string }> {
  const models = GEMINI_MODELS.length > 0 ? GEMINI_MODELS : ["gemini-flash-latest"];

  let lastError: unknown = new ClassifiedError("UNKNOWN", CODE_MESSAGES.UNKNOWN);
  const triedSameModel = new Set<string>();

  for (let i = 0; i < models.length; i++) {
    const model = models[i];

    while (budget.used < budget.max) {
      budget.used += 1;
      try {
        const text = await callModelOnce(model, prompt, schema);
        return { text, model };
      } catch (err) {
        lastError = err;
        const code = classifyError(err);

        // Fatal, non-retryable auth/input problems: stop immediately.
        if (code === "INVALID_KEY") {
          throw err instanceof ClassifiedError
            ? err
            : new ClassifiedError(code, CODE_MESSAGES[code], err);
        }

        // 404: model is dead — advance to the next model (no same-model retry).
        if (code === "NOT_FOUND") {
          break;
        }

        // 429: a quota/rate limit will not clear in a short backoff; a timeout
        // already cost a full REQUEST_TIMEOUT_MS. Advance to the next model
        // immediately instead of burning the attempt budget.
        if (code === "RATE_LIMIT" || code === "TIMEOUT") {
          break;
        }

        // Retry the SAME model once after backoff for transient failures
        // (503/500), then advance to the next model.
        if (isRetryable(err) && !triedSameModel.has(model)) {
          triedSameModel.add(model);
          await delay(SAME_MODEL_BACKOFF_MS);
          continue; // same model, next attempt (bounded by the shared budget)
        }

        // Otherwise advance to the next model.
        break;
      }
    }

    if (budget.used >= budget.max) break;
  }

  throw lastError instanceof ClassifiedError
    ? lastError
    : new ClassifiedError(classifyError(lastError), CODE_MESSAGES[classifyError(lastError)], lastError);
}

/**
 * Defensively extract a JSON value from model text.
 * - strips ```json ... ``` fences
 * - tolerates leading/trailing prose by slicing the outer `{...}`
 * @throws when no parseable JSON object can be found.
 */
export function extractJson(text: string): unknown {
  if (typeof text !== "string" || text.trim().length === 0) {
    throw new Error("Respons model kosong.");
  }

  let candidate = text.trim();

  const fenced = candidate.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced && fenced[1]) {
    candidate = fenced[1].trim();
  }

  try {
    return JSON.parse(candidate);
  } catch {
    const start = candidate.indexOf("{");
    const end = candidate.lastIndexOf("}");
    if (start !== -1 && end !== -1 && end > start) {
      const sliced = candidate.slice(start, end + 1);
      return JSON.parse(sliced);
    }
    throw new Error("Respons model bukan JSON yang valid.");
  }
}

/** Validate + sanitize one raw model response into a usable module, or an error. */
function interpretResponse(
  raw: string,
): { module: GeneratedModule; usable: number } | { error: string } {
  let parsed: unknown;
  try {
    parsed = extractJson(raw);
  } catch (err) {
    return { error: err instanceof Error ? err.message : "JSON tidak dapat diurai." };
  }

  const validated = GeneratedModuleSchema.safeParse(parsed);
  if (!validated.success) {
    return { error: "Struktur respons tidak sesuai skema." };
  }

  const { words } = sanitizeWords(validated.data.words);
  if (words.length < MIN_USABLE_WORDS) {
    return { error: `Kata layak pakai kurang dari ${MIN_USABLE_WORDS}.` };
  }

  return {
    module: {
      moduleTitle: validated.data.moduleTitle,
      description: validated.data.description,
      words: words.map((w) => ({ answer: w.answer, clue: w.clue })),
    },
    usable: words.length,
  };
}

function safeFallback(
  input: Partial<GenerateModuleInput>,
  code: AiErrorCode,
  cause?: unknown,
): GenerateModuleResult {
  const message = messageForCode(code);
  // Server-side only: log the raw cause once, never leak it to the client.
  console.error("[ai]", code, message, cause ?? "");
  return {
    ok: false,
    source: "fallback",
    code,
    error: message,
    data: buildFallbackModule({
      subject: typeof input.subject === "string" ? input.subject : "",
      topic: typeof input.topic === "string" ? input.topic : "",
      count: typeof input.count === "number" ? input.count : undefined,
    }),
  };
}

/**
 * Generate a validated crossword module from teacher input.
 *
 * Contract:
 * - Validates input; NEVER throws to the caller.
 * - Missing API key -> immediate template fallback (code INVALID_KEY).
 * - Model output is parsed defensively, schema-validated and sanitized.
 * - On an unusable reply, retries ONCE with a corrective prompt.
 * - `callModel` itself fails over across `GEMINI_MODELS`.
 * - If everything fails -> template fallback carrying a machine-readable code.
 */
export async function generateModuleWords(
  rawInput: GenerateModuleInput,
): Promise<GenerateModuleResult> {
  const inputForFallback = (rawInput ?? {}) as Partial<GenerateModuleInput>;

  const inputCheck = GenerateModuleInputSchema.safeParse(rawInput);
  if (!inputCheck.success) {
    return safeFallback(inputForFallback, "PARSE");
  }
  const input = inputCheck.data;

  if (!env.GEMINI_API_KEY) {
    return safeFallback(input, "INVALID_KEY");
  }

  // First attempt (with internal model failover).
  let lastRaw = "";
  let lastCode: AiErrorCode = "UNKNOWN";
  let lastCause: unknown;
  const budget = newAttemptBudget();
  try {
    const { text } = await callModel(buildModulePrompt(input), MODULE_JSON_SCHEMA, budget);
    lastRaw = text;
    const interpreted = interpretResponse(lastRaw);
    if ("module" in interpreted) {
      return { ok: true, source: "ai", data: interpreted.module };
    }
    lastCode = "PARSE";
  } catch (err) {
    lastCode = classifyError(err);
    lastCause = err instanceof ClassifiedError ? err.cause ?? err : err;
    console.error("[ai]", lastCode, messageForCode(lastCode), lastCause ?? "");
  }

  // Single corrective retry (also fails over across models internally),
  // sharing the same global attempt budget. Only for an unusable reply: after
  // timeouts/503s another full pass would just double the wait.
  if (lastCode === "PARSE" && budget.used < budget.max) {
    try {
      const { text } = await callModel(
        buildCorrectionPrompt(input, lastRaw, messageForCode(lastCode)),
        MODULE_JSON_SCHEMA,
        budget,
      );
      const interpreted = interpretResponse(text);
      if ("module" in interpreted) {
        return { ok: true, source: "ai", data: interpreted.module };
      }
      lastCode = "PARSE";
    } catch (err) {
      lastCode = classifyError(err);
      lastCause = err instanceof ClassifiedError ? err.cause ?? err : err;
      console.error("[ai]", lastCode, messageForCode(lastCode), lastCause ?? "");
    }
  }

  return safeFallback(input, lastCode, lastCause);
}