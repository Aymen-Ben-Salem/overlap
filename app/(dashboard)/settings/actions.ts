"use server";

import { revalidatePath } from "next/cache";
import { changePassword, requireUser } from "@/lib/auth";
import { setName, setThresholds } from "@/lib/account";
import { type FieldErrors, formText } from "@/lib/forms";

/**
 * Every settings form returns the same shape: field errors, or a `savedAt`
 * stamp the form uses to show its "Saved" toast once per save.
 */
export type SettingsFormState = {
  errors: FieldErrors<string>;
  savedAt?: number;
} | null;

export async function saveThresholdsAction(_prev: SettingsFormState, formData: FormData): Promise<SettingsFormState> {
  const user = await requireUser();
  const result = await setThresholds(user.id, {
    highPercent: formText(formData, "highPercent"),
    suspiciousPercent: formText(formData, "suspiciousPercent"),
  });
  if (!result.ok) return { errors: result.errors };
  // Risk Levels are never stored, so every page that shows one just re-renders.
  revalidatePath("/", "layout");
  return { errors: {}, savedAt: Date.now() };
}

export async function saveNameAction(_prev: SettingsFormState, formData: FormData): Promise<SettingsFormState> {
  const user = await requireUser();
  const result = await setName(user.id, formText(formData, "name"));
  if (!result.ok) return { errors: result.errors };
  revalidatePath("/", "layout");
  return { errors: {}, savedAt: Date.now() };
}

export async function savePasswordAction(_prev: SettingsFormState, formData: FormData): Promise<SettingsFormState> {
  const user = await requireUser();
  const result = await changePassword(user.id, {
    currentPassword: formText(formData, "currentPassword"),
    newPassword: formText(formData, "newPassword"),
  });
  if (!result.ok) return { errors: result.errors };
  return { errors: {}, savedAt: Date.now() };
}
