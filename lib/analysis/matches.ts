/**
 * Locating copied passages. Every shingle the two texts share is a "hit";
 * hits that line up in both texts are chained into runs, neighbouring runs are
 * merged into passages, and passages are mapped back to character offsets.
 */

import type { PreparedText } from "./prepare";

export type Match = { aStart: number; aEnd: number; bStart: number; bEnd: number; wordCount: number };

/** Content terms that may separate two fragments and still count as one passage. */
const MERGE_GAP = 3;

/** A passage as inclusive content-term index ranges in A and B. */
type Span = { aFrom: number; aTo: number; bFrom: number; bTo: number };

export function matchPassages(a: PreparedText, b: PreparedText, k: number): Match[] {
  // Where each shingle of B starts.
  const positionsInB = new Map<number, number[]>();
  b.hashes.forEach((hash, j) => {
    const list = positionsInB.get(hash);
    if (list) list.push(j);
    else positionsInB.set(hash, [j]);
  });

  // Hits (i in A, j in B), grouped by diagonal j - i so that shingles lining
  // up one after the other in both texts sit next to each other once sorted.
  const hits: { i: number; j: number }[] = [];
  a.hashes.forEach((hash, i) => {
    for (const j of positionsInB.get(hash) ?? []) hits.push({ i, j });
  });
  hits.sort((x, y) => x.j - x.i - (y.j - y.i) || x.i - y.i);

  const runs: Span[] = [];
  for (const { i, j } of hits) {
    const last = runs[runs.length - 1];
    if (last && last.bFrom - last.aFrom === j - i && i <= last.aTo - k + 2) {
      last.aTo = i + k - 1;
      last.bTo = j + k - 1;
    } else {
      runs.push({ aFrom: i, aTo: i + k - 1, bFrom: j, bTo: j + k - 1 });
    }
  }

  return keepNonOverlapping(mergeNeighbours(runs)).map((span) => toMatch(span, a, b));
}

/** Merge runs that touch or nearly touch in both texts (a changed or inserted word). */
function mergeNeighbours(runs: Span[]): Span[] {
  const sorted = [...runs].sort((x, y) => x.aFrom - y.aFrom || x.bFrom - y.bFrom);
  const merged: Span[] = [];
  for (const run of sorted) {
    const near = merged.find(
      (m) =>
        run.aFrom <= m.aTo + MERGE_GAP + 1 &&
        run.aTo >= m.aFrom - MERGE_GAP - 1 &&
        run.bFrom <= m.bTo + MERGE_GAP + 1 &&
        run.bTo >= m.bFrom - MERGE_GAP - 1,
    );
    if (near) {
      near.aFrom = Math.min(near.aFrom, run.aFrom);
      near.aTo = Math.max(near.aTo, run.aTo);
      near.bFrom = Math.min(near.bFrom, run.bFrom);
      near.bTo = Math.max(near.bTo, run.bTo);
    } else {
      merged.push({ ...run });
    }
  }
  return merged;
}

/**
 * A phrase repeated in one text can match in several places. Keep the longest
 * passages first and drop any that overlap one already kept, so highlights
 * never overlap; return them in reading order of A.
 */
function keepNonOverlapping(spans: Span[]): Span[] {
  const byLength = [...spans].sort((x, y) => y.aTo - y.aFrom - (x.aTo - x.aFrom));
  const kept: Span[] = [];
  for (const span of byLength) {
    const clashes = kept.some(
      (k) => (span.aFrom <= k.aTo && span.aTo >= k.aFrom) || (span.bFrom <= k.bTo && span.bTo >= k.bFrom),
    );
    if (!clashes) kept.push(span);
  }
  return kept.sort((x, y) => x.aFrom - y.aFrom);
}

function toMatch(span: Span, a: PreparedText, b: PreparedText): Match {
  const first = a.terms[span.aFrom];
  const last = a.terms[span.aTo];
  return {
    aStart: first.start,
    aEnd: last.end,
    bStart: b.terms[span.bFrom].start,
    bEnd: b.terms[span.bTo].end,
    wordCount: last.wordIndex - first.wordIndex + 1,
  };
}
