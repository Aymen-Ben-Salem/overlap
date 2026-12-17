/**
 * Turning stored results into what the pages show: CSV rows, histogram bins
 * and the highlighted segments of the compare view. Pure functions, no I/O.
 */

import { type Match, riskLevel, type RiskLevel, type RiskThresholds } from "@/lib/analysis";
import type { PairRow } from "@/lib/runs";

const LEVEL_NAMES: Record<RiskLevel, string> = { high: "High", suspicious: "Suspicious", clear: "Clear" };
const KIND_NAMES = { SUBMISSION: "Submission", REFERENCE: "Reference" } as const;

/** Whether a pair compares a submission with a reference (rather than two submissions). */
export function isReferencePair(pair: Pick<PairRow, "docAKind" | "docBKind">): boolean {
  return pair.docAKind === "REFERENCE" || pair.docBKind === "REFERENCE";
}

// ------------------------------------------------------------------- CSV

/** One CSV field: quoted when needed, and never read as a formula by a spreadsheet. */
function csvField(value: string | number): string {
  let text = String(value);
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

function percent(fraction: number): string {
  return (fraction * 100).toFixed(1);
}

/** One row per pair, highest score first, with the Risk Level from the current thresholds. */
export function resultsCsv(pairs: PairRow[], thresholds: RiskThresholds): string {
  const header = [
    "Document A",
    "Document B",
    "Kind A",
    "Kind B",
    "Score (%)",
    "Containment A→B (%)",
    "Containment B→A (%)",
    "Topic similarity (%)",
    "Risk level",
  ];
  const rows = [...pairs]
    .sort((x, y) => y.score - x.score)
    .map((p) => [
      p.docALabel,
      p.docBLabel,
      KIND_NAMES[p.docAKind],
      KIND_NAMES[p.docBKind],
      percent(p.score),
      percent(p.containmentAB),
      percent(p.containmentBA),
      percent(p.topicSimilarity),
      LEVEL_NAMES[riskLevel(p.score, thresholds)],
    ]);
  // CRLF line endings, as RFC 4180 and Excel expect.
  return [header, ...rows].map((row) => row.map(csvField).join(",")).join("\r\n") + "\r\n";
}

// -------------------------------------------------------------- histogram

export type ScoreBin = { from: number; to: number; count: number };

/** Scores counted in equal bins from 0 to 1. A score of exactly 1 lands in the last bin. */
export function scoreHistogram(scores: number[], binCount = 10): ScoreBin[] {
  const bins = Array.from({ length: binCount }, (_, i) => ({ from: i / binCount, to: (i + 1) / binCount, count: 0 }));
  for (const score of scores) {
    const index = Math.min(binCount - 1, Math.max(0, Math.floor(score * binCount)));
    bins[index].count++;
  }
  return bins;
}

// ------------------------------------------------------------- highlights

/** A run of text: plain, or a highlight standing for one or more matches. */
export type Segment = { start: number; end: number; matches: number[] };

/**
 * Cut a text into plain and highlighted segments. Ranges may repeat or
 * overlap (the second text of a pair can hold one passage that several
 * matches point at): overlapping ranges become one highlight that lists
 * every match it stands for.
 */
export function highlightSegments(textLength: number, ranges: { start: number; end: number }[]): Segment[] {
  const sorted = ranges
    .map((range, match) => ({ ...range, match }))
    .filter((r) => r.end > r.start)
    .sort((x, y) => x.start - y.start || x.end - y.end);

  const merged: Segment[] = [];
  for (const range of sorted) {
    const last = merged.at(-1);
    if (last && range.start < last.end) {
      last.end = Math.max(last.end, range.end);
      last.matches.push(range.match);
    } else {
      merged.push({ start: range.start, end: range.end, matches: [range.match] });
    }
  }

  const segments: Segment[] = [];
  let cursor = 0;
  for (const mark of merged) {
    if (mark.start > cursor) segments.push({ start: cursor, end: mark.start, matches: [] });
    segments.push(mark);
    cursor = mark.end;
  }
  if (cursor < textLength) segments.push({ start: cursor, end: textLength, matches: [] });
  return segments;
}

/** Both texts' segments for a pair's matches. */
export function pairSegments(textA: string, textB: string, matches: Match[]) {
  return {
    a: highlightSegments(
      textA.length,
      matches.map((m) => ({ start: m.aStart, end: m.aEnd })),
    ),
    b: highlightSegments(
      textB.length,
      matches.map((m) => ({ start: m.bStart, end: m.bEnd })),
    ),
  };
}
