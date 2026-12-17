/**
 * Turning raw text into comparable terms, while remembering where each term
 * came from in the original text so matches can be highlighted later.
 */

/** One comparable unit of text, pointing back to the original. */
export type Term = {
  /** Normalized form: lowercase, no accents, no punctuation. */
  value: string;
  /** Position of this term among all the text's terms, stop-words included. */
  position: number;
  /** Index of the word (in the original text) this term belongs to. */
  wordIndex: number;
  /** Character range of that word in the original text. */
  start: number;
  end: number;
};

// A word is a run of letters/digits, optionally joined by apostrophes
// ("don't", "l'homme"), so the word count reads naturally.
const WORD = /[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu;
const APOSTROPHE = /['’]/;
const LIGATURES: Record<string, string> = { œ: "oe", æ: "ae", ß: "ss" };

/** Lowercase, strip accents (NFD + drop combining marks), expand ligatures. */
export function normalize(word: string): string {
  return word
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[œæß]/g, (c) => LIGATURES[c]);
}

/**
 * Split text into terms. Words joined by an apostrophe yield one term per part
 * ("l'homme" → "l", "homme"), so elided stop-words can be dropped later.
 */
export function tokenize(text: string): { terms: Term[]; wordCount: number } {
  const terms: Term[] = [];
  let wordIndex = 0;
  for (const match of text.matchAll(WORD)) {
    const start = match.index;
    const end = start + match[0].length;
    for (const part of match[0].split(APOSTROPHE)) {
      terms.push({ value: normalize(part), position: terms.length, wordIndex, start, end });
    }
    wordIndex++;
  }
  return { terms, wordCount: wordIndex };
}
