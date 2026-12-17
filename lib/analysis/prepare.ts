/**
 * The per-document part of the pipeline: tokenize → normalize → detect the
 * language → drop stop-words → hash 5-word shingles.
 */

import { shingleHashes } from "./shingles";
import { guessLanguage, withoutStopWords, type Language } from "./stopwords";
import { tokenize, type Term } from "./text";

export type PreparedText = {
  language: Language;
  wordCount: number;
  /** Every term, stop-words included, in reading order. */
  allTerms: Term[];
  /** Content terms (stop-words removed), with their original offsets. */
  terms: Term[];
  /** hashes[i] is the shingle covering terms[i .. i+k-1]. */
  hashes: number[];
};

export function prepare(text: string, shingleSize: number): PreparedText {
  const { terms: allTerms, wordCount } = tokenize(text);
  const language = guessLanguage(allTerms.map((t) => t.value));
  const terms = withoutStopWords(allTerms, language);
  const hashes = shingleHashes(terms.map((t) => t.value), shingleSize);
  return { language, wordCount, allTerms, terms, hashes };
}
