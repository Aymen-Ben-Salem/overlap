/**
 * Overlap's analysis engine: pure plagiarism detection, no I/O.
 * This file is the only entry point; everything else in the folder is internal.
 */

import { addToGroup } from "./groups";
import { matchPassages, type Match } from "./matches";
import { prepare, type Settings } from "./prepare";
import { ALL_STOP_WORDS, guessLanguage, type Language } from "./stopwords";
import { tokenize } from "./text";
import { cosine, tfidfVectors } from "./tfidf";

export type { Language, Match };

export type DocumentKind = "submission" | "reference";
export type AnalysisDocument = { id: string; kind: DocumentKind; text: string };
/** Only tests override these; the app always uses the defaults. */
export type EngineOptions = {
  /** Words per shingle. Default 5. */
  shingleSize?: number;
  /** Words dropped before shingling, normalized. Default: English + French stop-words. */
  stopWords?: ReadonlySet<string>;
};

export type DocumentResult = { id: string; language: Language; wordCount: number };
export type AnalysisPair = {
  aId: string;
  bId: string;
  /** Fraction of A's shingles found in B ("how much of A is in B"). */
  containmentAB: number;
  /** Fraction of B's shingles found in A. */
  containmentBA: number;
  /** max(containmentAB, containmentBA): the headline number. */
  score: number;
  /** TF-IDF cosine (shared vocabulary), for information only. */
  topicSimilarity: number;
};
export type AnalysisResult = { documents: DocumentResult[]; pairs: AnalysisPair[] };

const DEFAULT_SHINGLE_SIZE = 5;

function settingsFrom(options: EngineOptions): Settings {
  return {
    shingleSize: options.shingleSize ?? DEFAULT_SHINGLE_SIZE,
    stopWords: options.stopWords ?? ALL_STOP_WORDS,
  };
}

/**
 * Compare every submission with every other submission and with every
 * reference (never reference with reference) and score each pair.
 */
export function analyze(documents: AnalysisDocument[], options: EngineOptions = {}): AnalysisResult {
  const settings = settingsFrom(options);
  const n = documents.length;

  const prepared = documents.map((doc) => {
    const { language, wordCount, terms, hashes } = prepare(doc.text, settings);
    return { doc, language, wordCount, terms, shingles: new Set(hashes) };
  });
  const vectors = tfidfVectors(prepared.map((p) => p.terms.map((t) => t.value)));

  // Inverted index: shingle hash → documents containing it. Counting shared
  // shingles through it only touches shingles that are actually shared.
  const index = new Map<number, number[]>();
  prepared.forEach(({ shingles }, docIndex) => {
    for (const hash of shingles) addToGroup(index, hash, docIndex);
  });
  // shared[i * n + j] = number of shingles documents i and j (i < j) have in common.
  const shared = new Uint32Array(n * n);
  for (const holders of index.values()) {
    for (let first = 0; first < holders.length; first++) {
      for (let second = first + 1; second < holders.length; second++) {
        shared[holders[first] * n + holders[second]]++;
      }
    }
  }

  const pairs: AnalysisPair[] = [];
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const a = prepared[i];
      const b = prepared[j];
      if (a.doc.kind === "reference" && b.doc.kind === "reference") continue;
      const common = shared[i * n + j];
      const containmentAB = a.shingles.size ? common / a.shingles.size : 0;
      const containmentBA = b.shingles.size ? common / b.shingles.size : 0;
      pairs.push({
        aId: a.doc.id,
        bId: b.doc.id,
        containmentAB,
        containmentBA,
        score: Math.max(containmentAB, containmentBA),
        topicSimilarity: cosine(vectors[i], vectors[j]),
      });
    }
  }

  return {
    documents: prepared.map(({ doc, language, wordCount }) => ({ id: doc.id, language, wordCount })),
    pairs,
  };
}

/**
 * Find the passages two texts share, as character ranges in the original
 * texts (ready to highlight). Neighbouring fragments are merged into one
 * passage; passages never overlap and come back in the order of textA.
 */
export function findMatches(textA: string, textB: string, options: EngineOptions = {}): Match[] {
  const settings = settingsFrom(options);
  return matchPassages(prepare(textA, settings), prepare(textB, settings), settings.shingleSize);
}

/** Detect whether a text is English or French, from its stop-word frequency. */
export function detectLanguage(text: string): Language {
  return guessLanguage(tokenize(text).terms.map((t) => t.value));
}

export type RiskLevel = "high" | "suspicious" | "clear";
/** Same shape as the user's stored thresholds (fractions, e.g. 0.5). */
export type RiskThresholds = { highThreshold: number; suspiciousThreshold: number };

/** Label a score high, suspicious or clear. A score exactly on a threshold gets the higher level. */
export function riskLevel(score: number, thresholds: RiskThresholds): RiskLevel {
  if (score >= thresholds.highThreshold) return "high";
  if (score >= thresholds.suspiciousThreshold) return "suspicious";
  return "clear";
}
