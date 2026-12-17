"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { type AssignmentInput, createAssignment, deleteAssignment, updateAssignment } from "@/lib/assignments";
import { type ActionState, formText, formValues } from "@/lib/forms";

function assignmentInput(formData: FormData): AssignmentInput {
  return {
    title: formText(formData, "title"),
    description: formText(formData, "description"),
    dueDate: formText(formData, "dueDate"),
  };
}

/** Creates the assignment and opens it, since uploading submissions is the next step. */
export async function createAssignmentAction(
  courseId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const result = await createAssignment(user.id, String(courseId), assignmentInput(formData));
  if (!result) return { errors: { form: "This course no longer exists. Reload the page." } };
  if (!result.ok) return { errors: result.errors, values: formValues(formData) };
  revalidatePath("/", "layout");
  redirect(`/assignments/${result.id}`);
}

export async function updateAssignmentAction(
  assignmentId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const result = await updateAssignment(user.id, String(assignmentId), assignmentInput(formData));
  if (!result) return { errors: { form: "This assignment no longer exists. Reload the page." } };
  if (!result.ok) return { errors: result.errors, values: formValues(formData) };
  revalidatePath("/", "layout");
  return { errors: {}, savedAt: Date.now() };
}

export async function deleteAssignmentAction(assignmentId: string): Promise<{ error: string } | void> {
  const user = await requireUser();
  const courseId = await deleteAssignment(user.id, String(assignmentId));
  if (!courseId) return { error: "This assignment no longer exists. Reload the page." };
  revalidatePath("/", "layout");
  redirect(`/courses/${courseId}`);
}
