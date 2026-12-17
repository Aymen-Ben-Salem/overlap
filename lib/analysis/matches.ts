/**
 * Locating copied passages. Every shingle the two texts share is a "hit";
 * hits that line up in both texts are chained into runs, neighbouring runs are
 * merged into passages, each passage is widened over the identical words that
 * shingling skipped (stop-words), then mapped back to character offsets.
 */

import type { PreparedText } from "./prepare";

export type Match = { aStart: number; aEnd: number; bStart: number; bEnd: number; wordCount: number };

/** Content terms that may separate two fragments and still count as one passage. */
const MERGE_GAP = 3;

/** A passage as inclusive term index ranges in A and B. */
type Span = { aFrom: number; aTo: number; bFrom: number; bTo: number };

export function matchPassages(a: PreparedText, b: PreparedText, shingleSize: number): Match[] {
  // Where each shingle of B starts.
  const positionsInB = new Map<number, number[]>();
  b.hashes.forEach((hash, j) => {
    const list = positionsInB.get(hash);
    if (list) list.push(j);
    else positionsInB.set(hash, [j]);
  });

  // Hits (i in A, j in B), sorted by diagonal j - i then by i, so shingles
  // that follow each other in both texts end up next to each other.
  const hits: { i: number; j: number }[] = [];
  a.hashes.forEach((hash, i) => {
    for (const j of positionsInB.get(hash) ?? []) hits.push({ i, j });
  });
  hits.sort((x, y) => x.j - x.i - (y.j - y.i) || x.i - y.i);

  // Chain hits into runs of overlapping shingles (in content-term indices).
  const runs: Span[] = [];
  for (const { i, j } of hits) {
    const last = runs[runs.length - 1];
    const sameDiagonal = last !== undefined && last.bFrom - last.aFrom === j - i;
    // The last shingle of the run starts at last.aTo - shingleSize + 1; this
    // hit continues the run if it starts at most one term after that.
    if (sameDiagonal && i <= last.aTo - shingleSize + 2) {
      last.aTo = i + shingleSize - 1;
      last.bTo = j + shingleSize - 1;
    } else {
      runs.push({ aFrom: i, aTo: i + shingleSize - 1, bFrom: j, bTo: j + shingleSize - 1 });
    }
  }

  const passages = mergeNeighbours(runs).map((span) => widen(toAllTerms(span, a, b), a, b));
  return keepNonOverlapping(passages).map((span) => toMatch(span, a, b));
}

/** Merge runs that touch or nearly touch in both texts (a changed or inserted word), until none do. */
function mergeNeighbours(runs: Span[]): Span[] {
  let spans = runs;
  let previousCount = Infinity;
  while (spans.length < previousCount) {
    previousCount = spans.length;
    const merged: Span[] = [];
    for (const run of [...spans].sort((x, y) => x.aFrom - y.aFrom || x.bFrom - y.bFrom)) {
      const near = merged.find((m) => isNear(m, run));
      if (near) {
        near.aFrom = Math.min(near.aFrom, run.aFrom);
        near.aTo = Math.max(near.aTo, run.aTo);
        near.bFrom = Math.min(near.bFrom, run.bFrom);
        near.bTo = Math.max(near.bTo, run.bTo);
      } else {
        merged.push({ ...run });
      }
    }
    spans = merged;
  }
  return spans;
}

function isNear(m: Span, run: Span): boolean {
  const reach = MERGE_GAP + 1;
  return (
    run.aFrom <= m.aTo + reach &&
    run.aTo >= m.aFrom - reach &&
    run.bFrom <= m.bTo + reach &&
    run.bTo >= m.bFrom - reach
  );
}

/** Convert a span of content-term indices to indices among all terms. */
function toAllTerms(span: Span, a: PreparedText, b: PreparedText): Span {
  return {
    aFrom: a.terms[span.aFrom].position,
    aTo: a.terms[span.aTo].position,
    bFrom: b.terms[span.bFrom].position,
    bTo: b.terms[span.bTo].position,
  };
}

/** Extend a passage over neighbouring words that are identical in both texts. */
function widen(span: Span, a: PreparedText, b: PreparedText): Span {
  const same = (i: number, j: number) => a.allTerms[i].value === b.allTerms[j].value;
  let { aFrom, aTo, bFrom, bTo } = span;
  while (aFrom > 0 && bFrom > 0 && same(aFrom - 1, bFrom - 1)) {
    aFrom--;
    bFrom--;
  }
  while (aTo + 1 < a.allTerms.length && bTo + 1 < b.allTerms.length && same(aTo + 1, bTo + 1)) {
    aTo++;
    bTo++;
  }
  return { aFrom, aTo, bFrom, bTo };
}

/**
 * Highlights in A must not overlap: when two passages do, keep the longer.
 * B ranges may repeat (A pasted the same source passage twice). Returned in
 * reading order of A.
 */
function keepNonOverlapping(spans: Span[]): Span[] {
  const byLength = [...spans].sort((x, y) => y.aTo - y.aFrom - (x.aTo - x.aFrom));
  const kept: Span[] = [];
  for (const span of byLength) {
    if (!kept.some((other) => span.aFrom <= other.aTo && span.aTo >= other.aFrom)) kept.push(span);
  }
  return kept.sort((x, y) => x.aFrom - y.aFrom);
}

/** Map a span of all-term indices to character ranges and a word count. */
function toMatch(span: Span, a: PreparedText, b: PreparedText): Match {
  const first = a.allTerms[span.aFrom];
  const last = a.allTerms[span.aTo];
  return {
    aStart: first.start,
    aEnd: last.end,
    bStart: b.allTerms[span.bFrom].start,
    bEnd: b.allTerms[span.bTo].end,
    wordCount: last.wordIndex - first.wordIndex + 1,
  };
}
