/**
 * The shapes every form in the app shares: per-field error messages, and the
 * result a domain function (register, setName, ...) hands back to its action.
 */

export type FieldErrors<F extends string> = Partial<Record<F | "form", string>>;

export type FormResult<F extends string> = { ok: true } | { ok: false; errors: FieldErrors<F> };

/** A text field from a submitted form; "" when missing or not text. */
export function formText(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}
