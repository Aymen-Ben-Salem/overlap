"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { type CourseInput, createCourse, deleteCourse, updateCourse } from "@/lib/courses";
import { type ActionState, formText, formValues } from "@/lib/forms";

const NOT_FOUND = "This course no longer exists. Reload the page.";

function courseInput(formData: FormData): CourseInput {
  return {
    name: formText(formData, "name"),
    code: formText(formData, "code"),
    description: formText(formData, "description"),
  };
}

/** Creates the course and opens it, since adding an assignment is the next step. */
export async function createCourseAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const result = await createCourse(user.id, courseInput(formData));
  if (!result.ok) return { errors: result.errors, values: formValues(formData) };
  revalidatePath("/courses");
  redirect(`/courses/${result.id}`);
}

export async function updateCourseAction(
  courseId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const result = await updateCourse(user.id, String(courseId), courseInput(formData));
  if (!result) return { errors: { form: NOT_FOUND } };
  if (!result.ok) return { errors: result.errors, values: formValues(formData) };
  revalidatePath("/", "layout");
  return { errors: {}, savedAt: Date.now() };
}

export async function deleteCourseAction(courseId: string): Promise<{ error: string } | void> {
  const user = await requireUser();
  if (!(await deleteCourse(user.id, String(courseId)))) return { error: NOT_FOUND };
  revalidatePath("/", "layout");
  redirect("/courses");
}
