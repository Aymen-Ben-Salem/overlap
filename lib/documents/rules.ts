/**
 * The upload rules (spec, Limits), on their own so the browser can show them
 * without bundling the PDF and Word parsers that extract.ts loads.
 */

export const MIN_WORDS = 50;
export const MAX_FILE_BYTES = 5 * 1024 * 1024;
export const ACCEPTED_EXTENSIONS = [".pdf", ".docx", ".txt"] as const;

export type Rejection = "unsupported-type" | "too-large" | "no-text" | "too-short" | "unreadable";

/** What the teacher reads next to a rejected file. */
export const REJECTION_MESSAGES: Record<Rejection, string> = {
  "unsupported-type": "Not a PDF, DOCX or TXT file.",
  "too-large": "Over 5 MB.",
  "no-text": "No text found. A scanned PDF has only images of text.",
  "too-short": `Under ${MIN_WORDS} words, too short to compare.`,
  unreadable: "The file is damaged or isn't really this type.",
};
