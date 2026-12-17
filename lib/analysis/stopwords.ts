/**
 * Stop-words: very common words that carry no topic and appear in every text.
 * They are dropped before shingling so that "the", "of", "le", "de"... cannot
 * create matches on their own, and so swapping them does not hide copying.
 * Lists are stored already normalized (lowercase, no accents).
 *
 * Shingling drops the stop-words of BOTH languages from every text. If each
 * text dropped only its own language's list, an English passage pasted into
 * a French essay would keep "the", "of"... on one side and lose them on the
 * other, so its shingles would never line up with the source. One shared list
 * keeps every pair comparable. The per-text language is still detected, to
 * tag documents.
 */

import { normalize, type Term } from "./text";

export type Language = "en" | "fr";

const ENGLISH = `a about above after again against all am an and any are as at be because been
before being below between both but by can could did do does doing down during each few for
from further had has have having he her here hers herself him himself his how i if in into is
it its itself just me more most my myself no nor not now of off on once only or other our ours
ourselves out over own same she should so some such than that the their theirs them themselves
then there these they this those through to too under until up very was we were what when where
which while who whom why will with would you your yours yourself yourselves also may might must
shall upon yet s t d ll m re ve don doesn didn isn aren wasn weren hasn haven hadn won wouldn
shouldn couldn can cannot let us`;

const FRENCH = `a au aux avec ce ces cet cette dans de des du elle elles en et eux il ils je la le
les leur leurs lui ma mais me meme mes moi mon ne nos notre nous on ou par pas pour qu que qui
sa se ses son sur ta te tes toi ton tu un une vos votre vous c d j l m n s t y ete etre avoir
ai as avons avez ont est sont etait etaient sera seront fut a ici la ou donc car ni or si plus
moins tres tout tous toute toutes aussi comme dont quand puis sans sous entre vers chez deja
encore peu bien alors ainsi cela ceci celui celle ceux celles lorsque parce depuis`;

function toSet(words: string): Set<string> {
  return new Set(words.split(/\s+/).filter(Boolean).map(normalize));
}

const STOP_WORDS: Record<Language, Set<string>> = {
  en: toSet(ENGLISH),
  fr: toSet(FRENCH),
};

/** Every English and French stop-word: what shingling drops from every text. */
export const ALL_STOP_WORDS: ReadonlySet<string> = new Set([...STOP_WORDS.en, ...STOP_WORDS.fr]);

/**
 * Guess the language from normalized terms: whichever language's stop-words
 * occur more often wins. Ties (including empty text) go to English.
 */
export function guessLanguage(values: string[]): Language {
  let en = 0;
  let fr = 0;
  for (const value of values) {
    if (STOP_WORDS.en.has(value)) en++;
    if (STOP_WORDS.fr.has(value)) fr++;
  }
  return fr > en ? "fr" : "en";
}

/** Keep only the terms that are not stop-words. */
export function withoutStopWords(terms: Term[], stopWords: ReadonlySet<string>): Term[] {
  return terms.filter((term) => !stopWords.has(term.value));
}
