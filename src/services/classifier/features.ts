/* eslint-disable no-bitwise -- hashing and base64 need bit operations */
/**
 * Text features for the on-device SMS classifier: hashed word unigrams and bigrams plus
 * character trigrams, after masking digits. Pure TypeScript with no imports, so the training
 * script (ml/train.ts) and the app use exactly the same code.
 */

export const FEATURE_DIM = 4096;

/** Lowercases, turns every digit into 0 and keeps letters, digits and a few signs. */
export const normalize = (text: string): string =>
  text
    .toLowerCase()
    .replace(/\d/g, '0')
    .replace(/0[0,]*(?:\.0+)?/g, '0')
    .replace(/[^a-z0\u0900-\u097f/&%@ ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** FNV-1a, 32-bit. */
const hash = (s: string): number => {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
};

/** Sparse feature vector: bucket index to weight, L2-normalized. */
export const featurize = (text: string): Map<number, number> => {
  const words = normalize(text).split(' ').filter(Boolean);
  const grams: string[] = [];
  for (let i = 0; i < words.length; i++) {
    grams.push(`w:${words[i]}`);
    if (i > 0) {
      grams.push(`b:${words[i - 1]} ${words[i]}`);
    }
    const padded = ` ${words[i]} `;
    for (let j = 0; j + 3 <= padded.length; j++) {
      grams.push(`c:${padded.slice(j, j + 3)}`);
    }
  }
  const out = new Map<number, number>();
  for (const g of grams) {
    const k = hash(g) % FEATURE_DIM;
    out.set(k, (out.get(k) ?? 0) + 1);
  }
  let norm = 0;
  out.forEach(v => (norm += v * v));
  norm = Math.sqrt(norm) || 1;
  out.forEach((v, k) => out.set(k, v / norm));
  return out;
};
