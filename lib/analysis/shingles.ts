/**
 * Shingles: overlapping windows of k consecutive terms, each hashed to a
 * 32-bit integer. Two documents share a shingle when they share k words in a row.
 */

const FNV_OFFSET = 0x811c9dc5;
const FNV_PRIME = 0x01000193;

/** FNV-1a: a fast, well-spread 32-bit string hash. */
function fnv1a(text: string): number {
  let hash = FNV_OFFSET;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, FNV_PRIME);
  }
  return hash >>> 0;
}

/**
 * Hash of the shingle starting at each term position: entry i covers
 * terms[i .. i+k-1]. Empty when there are fewer than k terms.
 */
export function shingleHashes(terms: string[], k: number): number[] {
  const hashes: number[] = [];
  for (let i = 0; i + k <= terms.length; i++) {
    hashes.push(fnv1a(terms.slice(i, i + k).join(" ")));
  }
  return hashes;
}
