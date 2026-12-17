import "server-only";
import { db } from "@/lib/db";
import type { Theme } from "@/lib/generated/prisma/enums";
import type { FieldErrors } from "@/lib/auth/validation";
import { validateName } from "@/lib/auth/validation";
import { type ThresholdField, parseThresholds } from "@/lib/thresholds";

/** Account preferences. Every function takes the id that requireUser() returned. */

export type AccountResult<F extends string> = { ok: true } | { ok: false; errors: FieldErrors<F> };

export async function setTheme(userId: string, theme: Theme): Promise<void> {
  await db.user.update({ where: { id: userId }, data: { theme } });
}

export async function setName(userId: string, rawName: string): Promise<AccountResult<"name">> {
  const name = rawName.trim();
  const error = validateName(name);
  if (error) return { ok: false, errors: { name: error } };
  await db.user.update({ where: { id: userId }, data: { name } });
  return { ok: true };
}

export async function setThresholds(
  userId: string,
  input: { highPercent: string; suspiciousPercent: string },
): Promise<AccountResult<ThresholdField>> {
  const parsed = parseThresholds(input);
  if (!parsed.ok) return parsed;
  await db.user.update({ where: { id: userId }, data: parsed.thresholds });
  return { ok: true };
}
