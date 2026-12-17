/**
 * The shapes every form in the app shares: per-field error messages, and the
 * result a domain function (register, setName, ...) hands back to its action.
 */

export type FieldErrors<F extends string> = Partial<Record<F | "form", string>>;

export type FormResult<F extends string> = { ok: true } | { ok: false; errors: FieldErrors<F> };

/**
 * What a form's Server Action returns to useActionState: field errors, or a
 * `savedAt` stamp the form uses to react once per save (toast, close dialog).
 */
export type ActionState = {
  errors: FieldErrors<string>;
  /** What was submitted, so a form that failed validation keeps what was typed. */
  values?: Record<string, string>;
  savedAt?: number;
} | null;

/** The text fields of a submitted form, to hand back with its errors. */
export function formValues(formData: FormData): Record<string, string> {
  const values: Record<string, string> = {};
  for (const [key, value] of formData) {
    if (typeof value === "string" && !key.startsWith("$")) values[key] = value;
  }
  return values;
}

/** A text field from a submitted form; "" when missing or not text. */
export function formText(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}
