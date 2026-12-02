import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Offline unit tests for the AI service layer.
 *
 * The SDK, the `server-only` guard, and the env module are all mocked, so no
 * network calls are made and no real API key is required. CI-safe.
 */

const { createMock } = vi.hoisted(() => ({ createMock: vi.fn() }));

vi.mock("server-only", () => ({}));

const { envMock } = vi.hoisted(() => ({
  envMock: { GEMINI_API_KEY: undefined as string | undefined },
}));

vi.mock("../env", () => ({ env: envMock }));

vi.mock("@google/genai", () => ({
  GoogleGenAI: class {
    interactions = { create: createMock };
  },
}));

import {
  generateModuleWords,
  extractJson,
  classifyError,
  MAX_ATTEMPTS,
  REQUEST_TIMEOUT_MS,
} from "./gemini";
import { sanitizeWords } from "./sanitize";
import { GEMINI_MODELS } from "./model";
import type { GenerateModuleInput } from "./schema";

const VALID_INPUT: GenerateModuleInput = {
  topic: "Ibu Kota Dunia",
  subject: "Geografi/IPS",
  grade: "Kelas 7",
  difficulty: "MEDIUM",
  count: 6,
};

/** Build a text payload shaped like a valid generated module. */
function validModuleText(words: { answer: string; clue: string }[]): string {
  return JSON.stringify({
    moduleTitle: "TTS Geografi",
    description: "Modul latihan geografi.",
    words,
  });
}

const SIX_WORDS = [
  { answer: "JAKARTA", clue: "Ibu kota Indonesia." },
  { answer: "BANDUNG", clue: "Kota di Jawa Barat." },
  { answer: "SURABAYA", clue: "Ibu kota Jawa Timur." },
  { answer: "MEDAN", clue: "Ibu kota Sumatra Utara." },
  { answer: "MAKASSAR", clue: "Ibu kota Sulawesi Selatan." },
  { answer: "SEMARANG", clue: "Ibu kota Jawa Tengah." },
];

/** Build an error carrying an HTTP status, like the SDK's ApiError. */
function apiError(status: number, message = `HTTP ${status}`): Error & { status: number } {
  const err = new Error(message) as Error & { status: number };
  err.status = status;
  return err;
}

/** The model id passed to the Nth (1-based) SDK call. */
function modelOfCall(n: number): string {
  const args = createMock.mock.calls[n - 1]?.[0] as { model?: string } | undefined;
  return args?.model ?? "";
}

beforeEach(() => {
  createMock.mockReset();
  envMock.GEMINI_API_KEY = "test-key";
});

describe("model list", () => {
  it("starts with a verified-working primary and has a failover entry", () => {
    expect(GEMINI_MODELS.length).toBeGreaterThanOrEqual(2);
    expect(GEMINI_MODELS[0]).toBe("gemini-3.5-flash-lite");
    expect(GEMINI_MODELS[1]).toBe("gemini-flash-latest");
  });
});

describe("classifyError", () => {
  it("maps HTTP statuses to codes", () => {
    expect(classifyError(apiError(429))).toBe("RATE_LIMIT");
    expect(classifyError(apiError(503))).toBe("UNAVAILABLE");
    expect(classifyError(apiError(401))).toBe("INVALID_KEY");
    expect(classifyError(apiError(403))).toBe("INVALID_KEY");
    expect(classifyError(apiError(404))).toBe("NOT_FOUND");
    expect(classifyError(apiError(500))).toBe("SERVER");
  });

  it("maps timeouts and message-only failures", () => {
    const abort = new Error("aborted");
    abort.name = "AbortError";
    expect(classifyError(abort)).toBe("TIMEOUT");
    expect(classifyError(new Error("quota exceeded"))).toBe("RATE_LIMIT");
    expect(classifyError(new Error("503 high demand"))).toBe("UNAVAILABLE");
    expect(classifyError(new Error("404 not found"))).toBe("NOT_FOUND");
  });
});

describe("sanitizeWords", () => {
  it("uppercases, strips spaces and non A-Z characters for the answer", () => {
    const { words } = sanitizeWords([
      { answer: "  kuala lumpur!  ", clue: "Ibu kota Malaysia." },
    ]);
    expect(words).toHaveLength(1);
    expect(words[0].answer).toBe("KUALALUMPUR");
    expect(words[0].display).toBe("kuala lumpur!");
  });

  it("strips diacritics", () => {
    const { words } = sanitizeWords([{ answer: "éclair", clue: "Kue." }]);
    // "ECLAIR" = 6 letters, passes length filter.
    expect(words[0].answer).toBe("ECLAIR");
  });

  it("dedupes by normalized answer (first wins)", () => {
    const { words, dropped } = sanitizeWords([
      { answer: "Jakarta", clue: "Pertama." },
      { answer: "JAK ARTA", clue: "Duplikat." },
    ]);
    expect(words).toHaveLength(1);
    expect(words[0].clue).toBe("Pertama.");
    expect(dropped.some((d) => d.reason === "duplicate")).toBe(true);
  });

  it("drops answers shorter than 3 or longer than 15", () => {
    const { words, dropped } = sanitizeWords([
      { answer: "AB", clue: "Terlalu pendek." },
      { answer: "ABCDEFGHIJKLMNOP", clue: "Terlalu panjang." },
      { answer: "BENAR", clue: "Pas." },
    ]);
    expect(words).toHaveLength(1);
    expect(words[0].answer).toBe("BENAR");
    const reasons = dropped.map((d) => d.reason).sort();
    expect(reasons).toEqual(["too_long", "too_short"]);
  });

  it("trims clues and never throws on garbage input", () => {
    const { words, dropped } = sanitizeWords([null, 42, { clue: "tanpa jawaban" }]);
    expect(words).toHaveLength(0);
    expect(dropped.length).toBeGreaterThan(0);
    expect(() => sanitizeWords("not-an-array")).not.toThrow();
    expect(sanitizeWords("not-an-array").words).toEqual([]);
  });
});

describe("extractJson", () => {
  it("parses fenced ```json content", () => {
    const value = extractJson('```json\n{"a":1}\n```');
    expect(value).toEqual({ a: 1 });
  });

  it("parses content with trailing prose", () => {
    const value = extractJson('{"a":1}\nSemoga membantu!');
    expect(value).toEqual({ a: 1 });
  });

  it("throws on empty / malformed JSON", () => {
    expect(() => extractJson("")).toThrow();
    expect(() => extractJson("bukan json sama sekali")).toThrow();
  });
});

describe("generateModuleWords", () => {
  it("returns fallback without calling the model when no API key is set", async () => {
    envMock.GEMINI_API_KEY = undefined;
    const result = await generateModuleWords(VALID_INPUT);
    expect(result.ok).toBe(false);
    expect(result.source).toBe("fallback");
    expect(result.ok === false && result.code).toBe("INVALID_KEY");
    expect(result.data.words.length).toBeGreaterThanOrEqual(5);
    expect(createMock).not.toHaveBeenCalled();
  });

  it("happy path: source ai with sanitized words", async () => {
    createMock.mockResolvedValueOnce({
      output_text: validModuleText([
        ...SIX_WORDS,
        { answer: "jakarta", clue: "Duplikat." }, // -> dropped as duplicate
        { answer: "KualaLumpur", clue: "Ibu kota Malaysia." },
      ]),
    });

    const result = await generateModuleWords(VALID_INPUT);

    expect(result.ok).toBe(true);
    expect(result.source).toBe("ai");
    const answers = result.data.words.map((w) => w.answer);
    expect(answers).toContain("JAKARTA");
    expect(answers).toContain("KUALALUMPUR");
    expect(answers).not.toContain("jakarta");
    // Duplicate removed.
    expect(answers.filter((a) => a === "JAKARTA")).toHaveLength(1);
    expect(createMock).toHaveBeenCalledTimes(1);
    // Served by the primary model.
    expect(modelOfCall(1)).toBe(GEMINI_MODELS[0]);
  });

  it("fails over on 503 to the next model and succeeds", async () => {
    createMock
      // primary: attempt 1 -> 503
      .mockRejectedValueOnce(apiError(503, "high demand"))
      // primary: attempt 2 (same-model backoff retry) -> 503
      .mockRejectedValueOnce(apiError(503, "high demand"))
      // secondary model -> OK
      .mockResolvedValueOnce({ output_text: validModuleText(SIX_WORDS) });

    const result = await generateModuleWords(VALID_INPUT);

    expect(result.ok).toBe(true);
    expect(result.source).toBe("ai");
    expect(createMock).toHaveBeenCalledTimes(3);
    expect(modelOfCall(1)).toBe(GEMINI_MODELS[0]);
    expect(modelOfCall(2)).toBe(GEMINI_MODELS[0]);
    expect(modelOfCall(3)).toBe(GEMINI_MODELS[1]);
  });

  it("dead-model 404 advances immediately to the next model (no same-model retry)", async () => {
    createMock
      // primary -> 404 (dead), must NOT retry same model
      .mockRejectedValueOnce(apiError(404, "no longer available to new users"))
      // secondary -> OK
      .mockResolvedValueOnce({ output_text: validModuleText(SIX_WORDS) });

    const result = await generateModuleWords(VALID_INPUT);

    expect(result.ok).toBe(true);
    expect(result.source).toBe("ai");
    expect(createMock).toHaveBeenCalledTimes(2);
    expect(modelOfCall(1)).toBe(GEMINI_MODELS[0]);
    expect(modelOfCall(2)).toBe(GEMINI_MODELS[1]);
  });

  it("429 rate limit fails over immediately to the next model (no same-model retry)", async () => {
    createMock
      .mockRejectedValueOnce(apiError(429, "rate limit exceeded"))
      .mockResolvedValueOnce({ output_text: validModuleText(SIX_WORDS) });

    const result = await generateModuleWords(VALID_INPUT);

    expect(result.ok).toBe(true);
    expect(result.source).toBe("ai");
    expect(createMock).toHaveBeenCalledTimes(2);
    expect(modelOfCall(1)).toBe(GEMINI_MODELS[0]);
    expect(modelOfCall(2)).toBe(GEMINI_MODELS[1]);
  });

  describe("slow model (live latency is 13-55s)", () => {
    const slow = (ms: number, value: unknown) =>
      new Promise((resolve) => setTimeout(() => resolve(value), ms));

    it("accepts a reply that takes 40s instead of timing out", async () => {
      vi.useFakeTimers();
      try {
        createMock.mockReturnValueOnce(slow(40_000, { output_text: validModuleText(SIX_WORDS) }));
        const pending = generateModuleWords(VALID_INPUT);
        await vi.advanceTimersByTimeAsync(40_000);
        const result = await pending;
        expect(result.source).toBe("ai");
        expect(createMock).toHaveBeenCalledTimes(1);
      } finally {
        vi.useRealTimers();
      }
    });

    it("every model timing out -> template fallback after exactly 2 calls (no correction pass)", async () => {
      vi.useFakeTimers();
      try {
        createMock.mockImplementation(() => new Promise(() => {}));
        const pending = generateModuleWords(VALID_INPUT);
        await vi.runAllTimersAsync();
        const result = await pending;
        expect(createMock).toHaveBeenCalledTimes(2);
        expect(result.source).toBe("fallback");
        expect(result.ok === false && result.code).toBe("TIMEOUT");
      } finally {
        vi.useRealTimers();
      }
    });

    it("a timeout fails over to the next model without retrying the same one", async () => {
      vi.useFakeTimers();
      try {
        createMock
          .mockReturnValueOnce(new Promise(() => {}))
          .mockResolvedValueOnce({ output_text: validModuleText(SIX_WORDS) });
        const pending = generateModuleWords(VALID_INPUT);
        await vi.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS);
        await vi.runAllTimersAsync();
        const result = await pending;
        expect(result.source).toBe("ai");
        expect(createMock).toHaveBeenCalledTimes(2);
        expect(modelOfCall(1)).toBe(GEMINI_MODELS[0]);
        expect(modelOfCall(2)).toBe(GEMINI_MODELS[1]);
      } finally {
        vi.useRealTimers();
      }
    });
  });

  it("all models fail with 503 -> fallback with code UNAVAILABLE and usable data", async () => {
    createMock.mockRejectedValue(apiError(503, "high demand"));

    const result = await generateModuleWords(VALID_INPUT);

    expect(result.ok).toBe(false);
    expect(result.source).toBe("fallback");
    expect(result.ok === false && result.code).toBe("UNAVAILABLE");
    expect(result.data.words.length).toBeGreaterThanOrEqual(5);
    // Bounded total attempts.
    expect(createMock.mock.calls.length).toBeLessThanOrEqual(MAX_ATTEMPTS);
  });

  it("invalid API key (401) aborts without hammering every model", async () => {
    createMock.mockRejectedValue(apiError(401, "API key not valid"));

    const result = await generateModuleWords(VALID_INPUT);
    expect(result.ok).toBe(false);
    expect(result.ok === false && result.code).toBe("INVALID_KEY");
    // Fatal error: stops within the first prompt cycle (<= MAX_ATTEMPTS-ish),
    // and never tries the secondary model after an auth failure.
    expect(modelOfCall(1)).toBe(GEMINI_MODELS[0]);
  });

  it("malformed JSON twice -> retries once then falls back with code PARSE", async () => {
    createMock
      .mockResolvedValueOnce({ output_text: "ini bukan json" })
      .mockResolvedValueOnce({ output_text: "masih bukan json" });

    const result = await generateModuleWords(VALID_INPUT);

    expect(result.ok).toBe(false);
    expect(result.source).toBe("fallback");
    expect(result.ok === false && result.code).toBe("PARSE");
    expect(createMock).toHaveBeenCalledTimes(2);
    expect(result.data.words.length).toBeGreaterThanOrEqual(5);
  });

  it("schema rejection (too few words) twice -> retry once then fallback", async () => {
    createMock
      .mockResolvedValueOnce({ output_text: validModuleText(SIX_WORDS.slice(0, 2)) })
      .mockResolvedValueOnce({ output_text: validModuleText(SIX_WORDS.slice(0, 1)) });

    const result = await generateModuleWords(VALID_INPUT);

    expect(result.ok).toBe(false);
    expect(result.source).toBe("fallback");
    expect(createMock).toHaveBeenCalledTimes(2);
  });

  it("wrong shape twice -> retry once then fallback", async () => {
    createMock
      .mockResolvedValueOnce({ output_text: JSON.stringify({ words: SIX_WORDS }) })
      .mockResolvedValueOnce({ output_text: JSON.stringify({ foo: "bar" }) });

    const result = await generateModuleWords(VALID_INPUT);
    expect(result.ok).toBe(false);
    expect(result.source).toBe("fallback");
    expect(createMock).toHaveBeenCalledTimes(2);
  });

  it("too few USABLE words after retry -> fallback", async () => {
    // Raw array is long enough for the schema, but every answer sanitizes to
    // < 3 letters, so usable count is below the minimum both times.
    const junk = [
      { answer: "A B", clue: "x" },
      { answer: "C-D", clue: "x" },
      { answer: "E!", clue: "x" },
      { answer: "F G", clue: "x" },
      { answer: "H", clue: "x" },
      { answer: "I J", clue: "x" },
    ];
    createMock
      .mockResolvedValueOnce({ output_text: validModuleText(junk) })
      .mockResolvedValueOnce({ output_text: validModuleText(junk) });

    const result = await generateModuleWords(VALID_INPUT);
    expect(result.ok).toBe(false);
    expect(result.source).toBe("fallback");
    expect(createMock).toHaveBeenCalledTimes(2);
  });

  it("retry can recover: first bad, second good -> source ai", async () => {
    createMock
      .mockResolvedValueOnce({ output_text: "```json\n{oops\n```" })
      .mockResolvedValueOnce({ output_text: validModuleText(SIX_WORDS) });

    const result = await generateModuleWords(VALID_INPUT);
    expect(result.ok).toBe(true);
    expect(result.source).toBe("ai");
    expect(createMock).toHaveBeenCalledTimes(2);
  });

  it("SDK rejection -> retry then fallback, never throws", async () => {
    createMock
      .mockRejectedValueOnce(new Error("boom"))
      .mockRejectedValueOnce(new Error("boom"));

    const result = await generateModuleWords(VALID_INPUT);
    expect(result.ok).toBe(false);
    expect(result.source).toBe("fallback");
    expect(result.data.words.length).toBeGreaterThanOrEqual(5);
  });

  it("invalid input -> fallback without calling the model", async () => {
    const result = await generateModuleWords({
      topic: "x",
      subject: "",
      grade: "",
      difficulty: "EASY",
    });
    expect(result.ok).toBe(false);
    expect(result.source).toBe("fallback");
    expect(createMock).not.toHaveBeenCalled();
  });

  it("fallback payload is a usable module (route can build a layout from it)", async () => {
    envMock.GEMINI_API_KEY = undefined;
    const result = await generateModuleWords(VALID_INPUT);
    expect(result.data.moduleTitle.length).toBeGreaterThan(0);
    expect(result.data.description.length).toBeGreaterThan(0);
    expect(result.data.words.length).toBeGreaterThanOrEqual(5);
    for (const w of result.data.words) {
      expect(w.answer).toMatch(/^[A-Z]{3,15}$/);
      expect(w.clue.trim().length).toBeGreaterThan(0);
    }
  });
});
