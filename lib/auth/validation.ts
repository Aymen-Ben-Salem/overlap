export const MIN_PASSWORD_LENGTH = 8;

export type FieldErrors<F extends string> = Partial<Record<F | "form", string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function validateEmail(email: string): string | undefined {
  if (!email) return "Enter your email.";
  if (!EMAIL_PATTERN.test(email)) return "Enter a valid email, like name@school.edu.";
  return undefined;
}

export function validateName(name: string): string | undefined {
  if (!name) return "Enter your name.";
  if (name.length > 80) return "Keep your name under 80 characters.";
  return undefined;
}

export function validateNewPassword(password: string): string | undefined {
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Use at least ${MIN_PASSWORD_LENGTH} characters for your password.`;
  }
  return undefined;
}
