import "server-only";
import { db } from "@/lib/db";
import type { FieldErrors, FormResult } from "@/lib/forms";
import { documentCounts } from "@/lib/assignments";

/**
 * Courses. Every function takes the id requireUser() returned and only ever
 * sees that user's courses: someone else's course is "not found" (null/false).
 */

export type CourseField = "name" | "code" | "description";
export type CourseInput = Record<CourseField, string>;
type CourseData = { name: string; code: string | null; description: string | null };

export type CourseSummary = {
  id: string;
  name: string;
  code: string | null;
  description: string | null;
  assignmentCount: number;
  submissionCount: number;
  referenceCount: number;
  runCount: number;
};

function parseCourse(input: CourseInput): { ok: true; data: CourseData } | { ok: false; errors: FieldErrors<CourseField> } {
  const name = input.name.trim();
  const code = input.code.trim();
  const description = input.description.trim();
  const errors: FieldErrors<CourseField> = {};
  if (!name) errors.name = "Enter a course name.";
  else if (name.length > 100) errors.name = "Keep the name under 100 characters.";
  if (code.length > 20) errors.code = "Keep the code under 20 characters.";
  if (description.length > 500) errors.description = "Keep the description under 500 characters.";
  if (errors.name || errors.code || errors.description) return { ok: false, errors };
  return { ok: true, data: { name, code: code || null, description: description || null } };
}

/** All the user's courses, newest first, with what each one holds. */
export async function listCourses(userId: string): Promise<CourseSummary[]> {
  const [courses, counts] = await Promise.all([
    db.course.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      include: { assignments: { select: { id: true, _count: { select: { runs: true } } } } },
    }),
    documentCounts({ course: { userId } }),
  ]);

  return courses.map(({ assignments, ...course }) => ({
    id: course.id,
    name: course.name,
    code: course.code,
    description: course.description,
    assignmentCount: assignments.length,
    submissionCount: assignments.reduce((sum, a) => sum + (counts.get(a.id)?.SUBMISSION ?? 0), 0),
    referenceCount: assignments.reduce((sum, a) => sum + (counts.get(a.id)?.REFERENCE ?? 0), 0),
    runCount: assignments.reduce((sum, a) => sum + a._count.runs, 0),
  }));
}

/** One course with its counts, or null when it isn't the user's. */
export async function getCourse(userId: string, courseId: string): Promise<CourseSummary | null> {
  // Few courses per teacher: reusing the list keeps the counts in one place.
  return (await listCourses(userId)).find((course) => course.id === courseId) ?? null;
}

export async function createCourse(
  userId: string,
  input: CourseInput,
): Promise<(FormResult<CourseField> & { ok: false }) | { ok: true; id: string }> {
  const parsed = parseCourse(input);
  if (!parsed.ok) return parsed;
  const course = await db.course.create({ data: { ...parsed.data, userId } });
  return { ok: true, id: course.id };
}

/** Returns null when the course isn't the user's. */
export async function updateCourse(
  userId: string,
  courseId: string,
  input: CourseInput,
): Promise<FormResult<CourseField> | null> {
  const parsed = parseCourse(input);
  if (!parsed.ok) return parsed;
  const { count } = await db.course.updateMany({ where: { id: courseId, userId }, data: parsed.data });
  return count ? { ok: true } : null;
}

/** Deletes the course and, by cascade, its assignments, documents and runs. False when not the user's. */
export async function deleteCourse(userId: string, courseId: string): Promise<boolean> {
  const { count } = await db.course.deleteMany({ where: { id: courseId, userId } });
  return count > 0;
}
