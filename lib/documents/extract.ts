/**
 * Text extraction: turns an uploaded file (or pasted text) into the clean
 * text the analysis compares, or a typed reason it can't be used.
 *
 * Expected failures (a scanned PDF, a 20-word file) are returned as a
 * `Rejection`, never thrown, so one bad file in a batch of 40 never blocks
 * the rest. Pure: no database, no Next.js, so it is tested directly.
 */

import mammoth from "mammoth";
import { extractText as extractPdfText, getDocumentProxy } from "unpdf";
import { analyze, type Language } from "@/lib/analysis";

export const MIN_WORDS = 50;
export const MAX_FILE_BYTES = 5 * 1024 * 1024;

export type Rejection = "unsupported-type" | "too-large" | "no-text" | "too-short" | "unreadable";

/** What the teacher reads next to a rejected file. */
export const REJECTION_MESSAGES: Record<Rejection, string> = {
  "unsupported-type": "Not a PDF, DOCX or TXT file.",
  "too-large": "Over 5 MB.",
  "no-text": "No text found. A scanned PDF has only images of text.",
  "too-short": `Under ${MIN_WORDS} words, too short to compare.`,
  unreadable: "The file is damaged or isn't really this type.",
};

export type Extracted ={ ok: true; text: string; wordCount: number; language: Language };
export type ExtractResult = Extracted | { ok: false; rejection: Rejection };

/**
 * Validate text that is already text (pasted, or just pulled out of a file):
 * normalize its whitespace, then require at least MIN_WORDS words.
 */
export function checkText(raw: string): ExtractResult {
  const text = normalizeWhitespace(raw);
  // The engine's own count, so "50 words" means the same here as in the results.
  const [{ wordCount, language }] = analyze([{ id: "text", kind: "submission", text }]).documents;
  if (wordCount === 0) return { ok: false, rejection: "no-text" };
  if (wordCount < MIN_WORDS) return { ok: false, rejection: "too-short" };
  return { ok: true, text, wordCount, language };
}

/** The file types the upload accepts, by extension (browsers often send no MIME type). */
// A reader throws when a file is corrupt; extractText turns that into "unreadable".
const READERS: Record<string, (bytes: Uint8Array) => Promise<string>> = {
  txt: async (bytes) => decodeText(bytes),
  pdf: async (bytes) => {
    const pdf = await getDocumentProxy(bytes);
    const { text } = await extractPdfText(pdf, { mergePages: false });
    return text.join("\n\n");
  },
  docx: async (bytes) => (await mammoth.extractRawText({ buffer: Buffer.from(bytes) })).value,
};

// Control characters other than tab, newline, form feed and carriage return:
// plenty of them means the "text" file is really binary.
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000E-\u001F]/g;

/**
 * UTF-8 first; a file that isn't valid UTF-8 is read as Windows-1252, the
 * usual encoding of older French and English Windows text files.
 */
function decodeText(bytes: Uint8Array): string {
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    text = new TextDecoder("windows-1252").decode(bytes);
  }
  const controls = text.match(CONTROL_CHARS)?.length ?? 0;
  if (controls > text.length / 100) throw new Error("Binary content in a text file");
  return text;
}

export const ACCEPTED_EXTENSIONS = Object.keys(READERS).map((ext) => `.${ext}`);

function extensionOf(filename: string): string {
  const match = /\.([^.]+)$/.exec(filename);
  return match ? match[1].toLowerCase() : "";
}

/** Pull the text out of an uploaded file and validate it like pasted text. */
export async function extractText(file: File): Promise<ExtractResult> {
  const read = READERS[extensionOf(file.name)];
  if (!read) return { ok: false, rejection: "unsupported-type" };
  if (file.size > MAX_FILE_BYTES) return { ok: false, rejection: "too-large" };

  let raw: string;
  try {
    raw = await read(new Uint8Array(await file.arrayBuffer()));
  } catch {
    // A parser failing on a corrupt or disguised file is an expected outcome
    // for that one file, not an error for the batch.
    return { ok: false, rejection: "unreadable" };
  }
  return checkText(raw);
}

/**
 * One line-ending style, single spaces inside lines, and at most one blank
 * line between paragraphs, so the text reads cleanly in the viewer.
 */
function normalizeWhitespace(raw: string): string {
  return raw
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.replace(/[^\S\n]+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Guess a student's name from a filename: drop the extension, turn
 * underscores, dashes and dots into spaces, then Title Case each word.
 */
export function nameFromFilename(filename: string): string {
  const stem = filename.replace(/\.[^.]*$/, "");
  return stem
    .split(/[\s_.-]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}
