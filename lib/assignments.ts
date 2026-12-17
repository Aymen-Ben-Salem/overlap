import "server-only";
import { db } from "@/lib/db";
import type { Prisma } from "@/lib/generated/prisma/client";
import type { DocumentKind, Language } from "@/lib/generated/prisma/enums";
import type { FieldErrors, FormResult } from "@/lib/forms";
import { isOutdated } from "@/lib/runs";

/**
 * Assignments. Ownership is checked through the course: an assignment whose
 * course isn't the user's is "not found" (null/false), never an error.
 */

export type AssignmentField = "title" | "description" | "dueDate";
export type AssignmentInput = Record<AssignmentField, string>;
type AssignmentData = { title: string; description: string | null; dueDate: Date | null };

/** The ownership filter every assignment query goes through. */
const ownedBy = (userId: string) => ({ course: { userId } }) satisfies Prisma.AssignmentWhereInput;

function parseAssignment(
  input: AssignmentInput,
): { ok: true; data: AssignmentData } | { ok: false; errors: FieldErrors<AssignmentField> } {
  const title = input.title.trim();
  const description = input.description.trim();
  const dueRaw = input.dueDate.trim();
  const errors: FieldErrors<AssignmentField> = {};
  if (!title) errors.title = "Enter a title.";
  else if (title.length > 120) errors.title = "Keep the title under 120 characters.";
  if (description.length > 1000) errors.description = "Keep the description under 1,000 characters.";

  // <input type="date"> sends YYYY-MM-DD; stored as midnight UTC, shown in UTC.
  let dueDate: Date | null = null;
  if (dueRaw) {
    dueDate = /^\d{4}-\d{2}-\d{2}$/.test(dueRaw) ? new Date(`${dueRaw}T00:00:00Z`) : null;
    if (!dueDate || Number.isNaN(dueDate.getTime())) errors.dueDate = "Pick a valid date.";
  }
  if (errors.title || errors.description || errors.dueDate) return { ok: false, errors };
  return { ok: true, data: { title, description: description || null, dueDate } };
}

/** Submission and reference counts per assignment, for every assignment matching `where`. */
export async function documentCounts(
  where: Prisma.AssignmentWhereInput,
): Promise<Map<string, Record<DocumentKind, number>>> {
  const rows = await db.document.groupBy({
    by: ["assignmentId", "kind"],
    where: { assignment: where },
    _count: { _all: true },
  });
  const counts = new Map<string, Record<DocumentKind, number>>();
  for (const row of rows) {
    const entry = counts.get(row.assignmentId) ?? { SUBMISSION: 0, REFERENCE: 0 };
    entry[row.kind] = row._count._all;
    counts.set(row.assignmentId, entry);
  }
  return counts;
}

export type AssignmentSummary = {
  id: string;
  title: string;
  description: string | null;
  dueDate: Date | null;
  submissionCount: number;
  referenceCount: number;
  runCount: number;
  /** The newest run, if any: when it ran, its highest score, and whether documents changed since. */
  latestRun: { createdAt: Date; maxScore: number; outdated: boolean } | null;
};

/** A course's assignments, newest first, with their counts and latest run. */
export async function listAssignments(userId: string, courseId: string): Promise<AssignmentSummary[]> {
  const where = { ...ownedBy(userId), courseId };
  const [assignments, counts] = await Promise.all([
    db.assignment.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        runs: { orderBy: { createdAt: "desc" }, take: 1, select: { createdAt: true, maxScore: true } },
        _count: { select: { runs: true } },
      },
    }),
    documentCounts(where),
  ]);

  return assignments.map((a) => {
    const run = a.runs[0];
    return {
      id: a.id,
      title: a.title,
      description: a.description,
      dueDate: a.dueDate,
      submissionCount: counts.get(a.id)?.SUBMISSION ?? 0,
      referenceCount: counts.get(a.id)?.REFERENCE ?? 0,
      runCount: a._count.runs,
      latestRun: run
        ? { createdAt: run.createdAt, maxScore: run.maxScore, outdated: isOutdated(run.createdAt, a.documentsChangedAt) }
        : null,
    };
  });
}

/** A document as listed in a table: everything but its text. */
export type DocumentRow = {
  id: string;
  kind: DocumentKind;
  label: string;
  originalFilename: string | null;
  wordCount: number;
  language: Language | null;
  createdAt: Date;
};

export type AssignmentDetail = {
  id: string;
  title: string;
  description: string | null;
  dueDate: Date | null;
  course: { id: string; name: string };
  submissions: DocumentRow[];
  references: DocumentRow[];
  runCount: number;
};

/** One assignment with its documents (no text), or null when it isn't the user's. */
export async function getAssignment(userId: string, assignmentId: string): Promise<AssignmentDetail | null> {
  const assignment = await db.assignment.findFirst({
    where: { ...ownedBy(userId), id: assignmentId },
    include: {
      course: { select: { id: true, name: true } },
      documents: {
        orderBy: [{ label: "asc" }],
        select: {
          id: true,
          kind: true,
          label: true,
          originalFilename: true,
          wordCount: true,
          language: true,
          createdAt: true,
        },
      },
      _count: { select: { runs: true } },
    },
  });
  if (!assignment) return null;
  return {
    id: assignment.id,
    title: assignment.title,
    description: assignment.description,
    dueDate: assignment.dueDate,
    course: assignment.course,
    submissions: assignment.documents.filter((d) => d.kind === "SUBMISSION"),
    references: assignment.documents.filter((d) => d.kind === "REFERENCE"),
    runCount: assignment._count.runs,
  };
}

/** Whether the assignment exists and is the user's. */
export async function ownsAssignment(userId: string, assignmentId: string): Promise<boolean> {
  const found = await db.assignment.findFirst({ where: { ...ownedBy(userId), id: assignmentId }, select: { id: true } });
  return found !== null;
}

/** Returns null when the course isn't the user's. */
export async function createAssignment(
  userId: string,
  courseId: string,
  input: AssignmentInput,
): Promise<(FormResult<AssignmentField> & { ok: false }) | { ok: true; id: string } | null> {
  const course = await db.course.findFirst({ where: { id: courseId, userId }, select: { id: true } });
  if (!course) return null;
  const parsed = parseAssignment(input);
  if (!parsed.ok) return parsed;
  const assignment = await db.assignment.create({ data: { ...parsed.data, courseId } });
  return { ok: true, id: assignment.id };
}

/** Returns null when the assignment isn't the user's. */
export async function updateAssignment(
  userId: string,
  assignmentId: string,
  input: AssignmentInput,
): Promise<FormResult<AssignmentField> | null> {
  const parsed = parseAssignment(input);
  if (!parsed.ok) return parsed;
  const { count } = await db.assignment.updateMany({
    where: { ...ownedBy(userId), id: assignmentId },
    data: parsed.data,
  });
  return count ? { ok: true } : null;
}

/**
 * Deletes the assignment with its documents and runs. Returns its course id
 * (to go back to), or null when it isn't the user's.
 */
export async function deleteAssignment(userId: string, assignmentId: string): Promise<string | null> {
  const assignment = await db.assignment.findFirst({
    where: { ...ownedBy(userId), id: assignmentId },
    select: { courseId: true },
  });
  if (!assignment) return null;
  await db.assignment.delete({ where: { id: assignmentId } });
  return assignment.courseId;
}
