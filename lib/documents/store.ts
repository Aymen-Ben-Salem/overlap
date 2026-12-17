import "server-only";
import { db } from "@/lib/db";
import type { Prisma } from "@/lib/generated/prisma/client";
import type { DocumentKind } from "@/lib/generated/prisma/enums";
import { KIND_WORDS, MAX_DOCUMENTS, slotsLeft } from "@/lib/limits";
import { checkText } from "./extract";
import { MAX_FILE_BYTES, REJECTION_MESSAGES } from "./rules";

/**
 * Submissions and references. Every function checks ownership through
 * assignment → course → user, and every create, edit or delete stamps
 * Assignment.documentsChangedAt, which is how a run knows it is Outdated.
 */

export const MAX_LABEL_LENGTH = 120;

/** What the bulk upload preview (or the paste form) hands over to be saved. */
export type DocumentDraft = {
  label: string;
  text: string;
  originalFilename?: string | null;
  mimeType?: string | null;
  sizeBytes?: number | null;
};

export type SaveResult = { ok: true; count: number } | { ok: false; message: string };

const ownedBy = (userId: string) => ({ assignment: { course: { userId } } }) satisfies Prisma.DocumentWhereInput;

/** Stamp Assignment.documentsChangedAt, which marks its existing runs Outdated. */
function markDocumentsChanged(tx: Prisma.TransactionClient, assignmentId: string) {
  return tx.assignment.update({ where: { id: assignmentId }, data: { documentsChangedAt: new Date() } });
}

export function validateLabel(raw: string, kind: DocumentKind): string | undefined {
  const label = raw.trim();
  const noun = kind === "SUBMISSION" ? "the student's name" : "a title";
  if (!label) return `Enter ${noun}.`;
  if (label.length > MAX_LABEL_LENGTH) return `Keep it under ${MAX_LABEL_LENGTH} characters.`;
  return undefined;
}

/**
 * Save a batch of documents of one kind, all or nothing. The text is checked
 * again here (a Server Action is a public endpoint), and the limit is checked
 * inside the transaction so two uploads at once can't overshoot it.
 * Returns null when the assignment isn't the user's.
 */
export async function addDocuments(
  userId: string,
  assignmentId: string,
  kind: DocumentKind,
  drafts: DocumentDraft[],
): Promise<SaveResult | null> {
  // Validate before touching the database; a bad draft fails the whole batch.
  if (drafts.length === 0) return { ok: false, message: "There is nothing to save." };

  const rows: Prisma.DocumentCreateManyInput[] = [];
  for (const draft of drafts) {
    const name = draft.originalFilename || draft.label || "A document";
    const labelError = validateLabel(draft.label, kind);
    if (labelError) return { ok: false, message: `${name}: ${labelError}` };
    const checked = checkText(draft.text);
    if (!checked.ok) return { ok: false, message: `${name}: ${REJECTION_MESSAGES[checked.rejection]}` };
    rows.push({
      assignmentId,
      kind,
      label: draft.label.trim(),
      // Sent by the browser, so only kept within sane bounds.
      originalFilename: draft.originalFilename?.slice(0, 255) || null,
      mimeType: draft.mimeType?.slice(0, 127) || null,
      sizeBytes: draft.sizeBytes && draft.sizeBytes > 0 ? Math.min(Math.round(draft.sizeBytes), MAX_FILE_BYTES) : null,
      text: checked.text,
      wordCount: checked.wordCount,
      language: checked.language,
    });
  }

  // Ownership, the limit and the insert in one transaction: an assignment
  // deleted meanwhile, or a second upload at once, can't slip between them.
  return db.$transaction(async (tx) => {
    const assignment = await tx.assignment.findFirst({
      where: { id: assignmentId, course: { userId } },
      select: { id: true },
    });
    if (!assignment) return null;
    const existing = await tx.document.count({ where: { assignmentId, kind } });
    const left = slotsLeft(kind, existing);
    if (rows.length > left) {
      const words = KIND_WORDS[kind];
      return {
        ok: false,
        message:
          left === 0
            ? `This assignment already has the maximum of ${MAX_DOCUMENTS[kind]} ${words.many}.`
            : `Only ${left} ${words.one} ${left === 1 ? "slot is" : "slots are"} left, and you tried to add ${rows.length}.`,
      };
    }
    await tx.document.createMany({ data: rows });
    await markDocumentsChanged(tx, assignmentId);
    return { ok: true, count: rows.length };
  });
}

/** One document with its text, or null when it isn't the user's. */
export async function getDocument(userId: string, documentId: string) {
  return db.document.findFirst({
    where: { ...ownedBy(userId), id: documentId },
    select: {
      id: true,
      assignmentId: true,
      kind: true,
      label: true,
      originalFilename: true,
      wordCount: true,
      language: true,
      text: true,
      createdAt: true,
    },
  });
}

/** Returns the label error, "ok", or null when the document isn't the user's. */
export async function renameDocument(
  userId: string,
  documentId: string,
  rawLabel: string,
): Promise<{ ok: true; assignmentId: string } | { ok: false; error: string } | null> {
  const document = await db.document.findFirst({
    where: { ...ownedBy(userId), id: documentId },
    select: { kind: true, assignmentId: true },
  });
  if (!document) return null;
  const error = validateLabel(rawLabel, document.kind);
  if (error) return { ok: false, error };
  await db.$transaction(async (tx) => {
    await tx.document.update({ where: { id: documentId }, data: { label: rawLabel.trim() } });
    await markDocumentsChanged(tx, document.assignmentId);
  });
  return { ok: true, assignmentId: document.assignmentId };
}

/** Returns the assignment id, or null when the document isn't the user's. */
export async function deleteDocument(userId: string, documentId: string): Promise<string | null> {
  const document = await db.document.findFirst({
    where: { ...ownedBy(userId), id: documentId },
    select: { assignmentId: true },
  });
  if (!document) return null;
  await db.$transaction(async (tx) => {
    await tx.document.delete({ where: { id: documentId } });
    await markDocumentsChanged(tx, document.assignmentId);
  });
  return document.assignmentId;
}
