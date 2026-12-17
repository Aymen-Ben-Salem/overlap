/**
 * The bulk upload's draft list: what the "parse" step hands to the browser
 * for review, before anything is saved. Shared by server and client.
 */

import type { Language } from "@/lib/analysis";
import { type DocumentKindName, MAX_DOCUMENTS } from "@/lib/limits";

export type UploadDraft = {
  /** Stable key for the review list. */
  key: string;
  filename: string;
  sizeBytes: number;
  mimeType: string | null;
  /** The name worked out from the filename; the teacher can edit it. */
  label: string;
} & (
  | { ok: true; text: string; wordCount: number; language: Language }
  /** Why the file can't be used, in words. */
  | { ok: false; reason: string }
);

/** A kind sent by the browser, checked: Server Actions are public endpoints. */
export function parseKind(value: unknown): DocumentKindName | null {
  return typeof value === "string" && Object.hasOwn(MAX_DOCUMENTS, value) ? (value as DocumentKindName) : null;
}
