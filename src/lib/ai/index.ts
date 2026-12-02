/**
 * Public surface of the server-side AI service layer.
 *
 * This module is SERVER-ONLY; it transitively imports a `server-only` guard.
 * Grid placement is intentionally NOT handled here — see `src/lib/crossword`.
 */

export { generateModuleWords, extractJson, classifyError, messageForCode } from "./gemini";
export type { GenerateModuleResult, AiErrorCode } from "./gemini";

export {
  GeneratedModuleSchema,
  GenerateModuleInputSchema,
  CrosswordWordSchema,
} from "./schema";
export type {
  GeneratedModule,
  GenerateModuleInput,
  CrosswordWord,
} from "./schema";

export { sanitizeWords, normalizeAnswerText } from "./sanitize";
export type { SanitizeResult, SanitizedWord, DroppedWord, RawWordInput } from "./sanitize";

export { buildModulePrompt, buildCorrectionPrompt, MODULE_JSON_SCHEMA } from "./prompts";

export {
  FALLBACK_TEMPLATES,
  buildFallbackModule,
  resolveTemplateKey,
} from "./templates";

export { GEMINI_MODELS, GEMINI_MODEL, GEMINI_FALLBACK_MODEL } from "./model";