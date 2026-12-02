/**
 * Normalize a raw answer into a compact uppercase A–Z string.
 *
 * - Uppercases.
 * - Strips diacritics (NFD + remove combining marks), e.g. "é" -> "E".
 * - Removes every character that is not A–Z (spaces, digits, punctuation).
 *
 * "Kuala Lumpur" -> "KUALALUMPUR"
 * "  Éclair!  "  -> "ECLAIR"
 */
export function normalizeAnswer(raw: string): string {
  if (typeof raw !== "string") return "";
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z]/g, "");
}