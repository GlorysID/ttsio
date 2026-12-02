/**
 * Single source of truth for Gemini model ids used by the AI service layer.
 *
 * Verified against the live API (genuinely `@google/genai@2.27.0`):
 * - `gemini-3.5-flash-lite` -> HTTP 200 OK, ~4-6s, reliable on the free tier
 * - `gemini-flash-latest`   -> HTTP 200 OK but aliases `gemini-3.8-flash`;
 *                              frequently 429 (free-tier 20 req/day) or 503.
 * - `gemini-3.8-flash`      -> HTTP 503 "high demand" (intermittent)
 * - `gemini-2.5-flash`      -> HTTP 404 (no longer available to new users)
 *
 * `GEMINI_MODELS` is the ORDERED failover list consumed by `callModel`:
 * reliable/working model first, then heavier models that may be rate-limited.
 * Keep edits here only.
 */
export const GEMINI_MODELS: string[] = [
  "gemini-3.5-flash-lite",
  "gemini-flash-latest",
];

/** Primary model id (alias for `GEMINI_MODELS[0]`). */
export const GEMINI_MODEL: string = GEMINI_MODELS[0];

/** Secondary/failover model id (alias for `GEMINI_MODELS[1]`). */
export const GEMINI_FALLBACK_MODEL: string = GEMINI_MODELS[1] ?? GEMINI_MODELS[0];