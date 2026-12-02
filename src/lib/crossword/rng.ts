/**
 * Deterministic, seedable pseudo-random number generator.
 *
 * mulberry32: small, fast, good-enough distribution for layout shuffling.
 * Same seed always yields the same sequence (and therefore the same layout).
 */
export function createRng(seed: number): () => number {
  // Normalize to an unsigned 32-bit integer so any number works as a seed.
  let a = (seed >>> 0) || 0x9e3779b9;

  return function next(): number {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher–Yates shuffle driven by a seeded RNG. Returns a new array. */
export function shuffle<T>(items: readonly T[], rng: () => number): T[] {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i]!;
    out[i] = out[j]!;
    out[j] = tmp;
  }
  return out;
}