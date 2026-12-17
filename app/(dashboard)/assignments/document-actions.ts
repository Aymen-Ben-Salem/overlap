"use server";

import { revalidatePath } from "next/cache";
import { ownsAssignment } from "@/lib/assignments";
import { requireUser } from "@/lib/auth";
import { type UploadDraft, parseKind } from "@/lib/documents/drafts";
import { checkText, extractText, nameFromFilename } from "@/lib/documents/extract";
import { REJECTION_MESSAGES } from "@/lib/documents/rules";
import { addDocuments, deleteDocument, type DocumentDraft, renameDocument, validateLabel } from "@/lib/documents/store";
import { type ActionState, formText, formValues } from "@/lib/forms";
import { MAX_DOCUMENTS } from "@/lib/limits";

const ASSIGNMENT_GONE = "This assignment no longer exists. Reload the page.";
const DOCUMENT_GONE = "This document no longer exists. Reload the page.";

const refreshAssignment = (assignmentId: string) => revalidatePath(`/assignments/${assignmentId}`);

/**
 * Bulk upload, step 1: read every file and return a draft for each, with the
 * name worked out from its filename or the reason it can't be used. Nothing
 * is saved: the teacher reviews the list first.
 */
export async function parseUploadAction(
  assignmentId: string,
  kindValue: string,
  formData: FormData,
): Promise<{ drafts: UploadDraft[] } | { error: string }> {
  const user = await requireUser();
  const kind = parseKind(kindValue);
  if (!kind || !(await ownsAssignment(user.id, String(assignmentId)))) return { error: ASSIGNMENT_GONE };

  const files = formData.getAll("files").filter((value): value is File => value instanceof File);
  if (files.length === 0) return { error: "Choose at least one file." };
  if (files.length > MAX_DOCUMENTS[kind]) {
    return { error: `Choose at most ${MAX_DOCUMENTS[kind]} files at once.` };
  }

  // One at a time keeps memory flat on a 40-file batch; each file is fast.
  const drafts: UploadDraft[] = [];
  for (const [index, file] of files.entries()) {
    const result = await extractText(file);
    const base = {
      key: `${index}-${file.name}`,
      filename: file.name,
      sizeBytes: file.size,
      mimeType: file.type || null,
      label: nameFromFilename(file.name),
    };
    drafts.push(
      result.ok
        ? { ...base, ok: true, text: result.text, wordCount: result.wordCount, language: result.language }
        : { ...base, ok: false, reason: REJECTION_MESSAGES[result.rejection] },
    );
  }
  return { drafts };
}

/** Bulk upload, step 2: save the drafts the teacher confirmed, all or nothing. */
export async function saveUploadAction(
  assignmentId: string,
  kindValue: string,
  drafts: DocumentDraft[],
): Promise<{ count: number } | { error: string }> {
  const user = await requireUser();
  const kind = parseKind(kindValue);
  if (!kind || !Array.isArray(drafts)) return { error: ASSIGNMENT_GONE };

  const clean: DocumentDraft[] = drafts.map((d) => ({
    label: String(d?.label ?? ""),
    text: String(d?.text ?? ""),
    originalFilename: d?.originalFilename ? String(d.originalFilename) : null,
    mimeType: d?.mimeType ? String(d.mimeType) : null,
    sizeBytes: Number.isFinite(d?.sizeBytes) ? Number(d.sizeBytes) : null,
  }));
  const result = await addDocuments(user.id, String(assignmentId), kind, clean);
  if (!result) return { error: ASSIGNMENT_GONE };
  if (!result.ok) return { error: result.message };
  refreshAssignment(String(assignmentId));
  return { count: result.count };
}

/** Add one pasted text as a submission or a reference. */
export async function pasteDocumentAction(
  assignmentId: string,
  kindValue: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const kind = parseKind(kindValue);
  if (!kind) return { errors: { form: ASSIGNMENT_GONE } };

  const label = formText(formData, "label");
  const text = formText(formData, "text");
  const labelError = validateLabel(label, kind);
  const checked = checkText(text);
  const textError = checked.ok ? undefined : REJECTION_MESSAGES[checked.rejection];
  if (labelError || textError) {
    return { errors: { label: labelError, text: textError }, values: formValues(formData) };
  }

  const result = await addDocuments(user.id, String(assignmentId), kind, [{ label, text }]);
  if (!result) return { errors: { form: ASSIGNMENT_GONE } };
  if (!result.ok) return { errors: { form: result.message }, values: formValues(formData) };
  refreshAssignment(String(assignmentId));
  return { errors: {}, savedAt: Date.now() };
}

export async function renameDocumentAction(
  documentId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const result = await renameDocument(user.id, String(documentId), formText(formData, "label"));
  if (!result) return { errors: { form: DOCUMENT_GONE } };
  if (!result.ok) return { errors: { label: result.error }, values: formValues(formData) };
  refreshAssignment(result.assignmentId);
  return { errors: {}, savedAt: Date.now() };
}

export async function deleteDocumentAction(documentId: string): Promise<{ error: string } | void> {
  const user = await requireUser();
  const assignmentId = await deleteDocument(user.id, String(documentId));
  if (!assignmentId) return { error: DOCUMENT_GONE };
  refreshAssignment(assignmentId);
}
