"use server";

import { revalidatePath } from "next/cache";
import { changePassword, requireUser } from "@/lib/auth";
import { setName, setThresholds } from "@/lib/account";

/**
 * Every settings form returns the same shape: field errors, or a `savedAt`
 * stamp the form uses to show its "Saved" toast once per save.
 */
export type SettingsFormState = {
  errors: Record<string, string | undefined>;
  savedAt?: number;
} | null;

function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export async function saveThresholdsAction(_prev: SettingsFormState, formData: FormData): Promise<SettingsFormState> {
  const user = await requireUser();
  const result = await setThresholds(user.id, {
    highPercent: text(formData, "highPercent"),
    suspiciousPercent: text(formData, "suspiciousPercent"),
  });
  if (!result.ok) return { errors: result.errors };
  // Risk Levels are never stored, so every page that shows one just re-renders.
  revalidatePath("/", "layout");
  return { errors: {}, savedAt: Date.now() };
}

export async function saveNameAction(_prev: SettingsFormState, formData: FormData): Promise<SettingsFormState> {
  const user = await requireUser();
  const result = await setName(user.id, text(formData, "name"));
  if (!result.ok) return { errors: result.errors };
  revalidatePath("/", "layout");
  return { errors: {}, savedAt: Date.now() };
}

export async function savePasswordAction(_prev: SettingsFormState, formData: FormData): Promise<SettingsFormState> {
  const user = await requireUser();
  const result = await changePassword(user.id, {
    currentPassword: text(formData, "currentPassword"),
    newPassword: text(formData, "newPassword"),
  });
  if (!result.ok) return { errors: result.errors };
  return { errors: {}, savedAt: Date.now() };
}
