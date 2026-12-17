/**
 * How many documents an assignment may hold (spec, Limits). Shared by the
 * server, which enforces them, and the UI, which explains them.
 */

export type DocumentKindName = "SUBMISSION" | "REFERENCE";

export const MAX_DOCUMENTS: Record<DocumentKindName, number> = {
  SUBMISSION: 40,
  REFERENCE: 10,
};

/** Words for each kind, so messages read naturally ("3 submission slots left"). */
export const KIND_WORDS: Record<DocumentKindName, { one: string; many: string; label: string }> = {
  SUBMISSION: { one: "submission", many: "submissions", label: "Student name" },
  REFERENCE: { one: "reference", many: "references", label: "Title" },
};

export function slotsLeft(kind: DocumentKindName, existing: number): number {
  return Math.max(0, MAX_DOCUMENTS[kind] - existing);
}

/** "12 of 40 slots left", or the reason no more can be added. */
export function describeSlots(kind: DocumentKindName, existing: number): string {
  const left = slotsLeft(kind, existing);
  const max = MAX_DOCUMENTS[kind];
  if (left === 0) return `All ${max} ${KIND_WORDS[kind].many} slots are used. Delete one to add another.`;
  return `${left} of ${max} ${left === 1 ? "slot" : "slots"} left.`;
}
