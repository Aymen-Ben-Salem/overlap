import "server-only";
import { randomBytes } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import type { Theme } from "@/lib/generated/prisma/enums";
import { SESSION_COOKIE } from "./cookie";
import {
  type FieldErrors,
  normalizeEmail,
  validateEmail,
  validateName,
  validateNewPassword,
} from "./validation";

/**
 * Auth for Overlap: email + password, a Session row and an httpOnly cookie.
 *
 * Pages and Server Actions only ever call `requireUser()` (or
 * `getCurrentUser()` where being logged out is allowed). Nothing outside this
 * module touches the session table or the cookie.
 */

const SESSION_DAYS = 30;
const BCRYPT_ROUNDS = 10;

export type CurrentUser = {
  id: string;
  email: string;
  name: string;
  theme: Theme;
  highThreshold: number;
  suspiciousThreshold: number;
};

export type AuthResult<F extends string> = { ok: true } | { ok: false; errors: FieldErrors<F> };

// ---------------------------------------------------------------- sessions

async function startSession(userId: string): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await db.session.create({ data: { token, userId, expiresAt } });

  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

/**
 * The logged-in user, or null. Cached for the length of one request, so a
 * layout and a page can both ask without a second query.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const session = await db.session.findUnique({
    where: { token },
    include: { user: true },
  });
  if (!session) return null;

  if (session.expiresAt <= new Date()) {
    await db.session.delete({ where: { id: session.id } }).catch(() => {});
    return null;
  }

  const { id, email, name, theme, highThreshold, suspiciousThreshold } = session.user;
  return { id, email, name, theme, highThreshold, suspiciousThreshold };
});

/** The one way pages and actions get the current user. Redirects to /login when logged out. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

// ---------------------------------------------------------------- register / log in / log out

export async function register(input: {
  email: string;
  name: string;
  password: string;
}): Promise<AuthResult<"email" | "name" | "password">> {
  const email = normalizeEmail(input.email);
  const name = input.name.trim();

  const errors: FieldErrors<"email" | "name" | "password"> = {
    email: validateEmail(email),
    name: validateName(name),
    password: validateNewPassword(input.password),
  };
  if (errors.email || errors.name || errors.password) return { ok: false, errors };

  const existing = await db.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) {
    return { ok: false, errors: { email: "An account with this email already exists. Log in instead." } };
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
  const user = await db.user.create({ data: { email, name, passwordHash } });
  await startSession(user.id);
  return { ok: true };
}

export async function logIn(input: {
  email: string;
  password: string;
}): Promise<AuthResult<"email" | "password">> {
  const email = normalizeEmail(input.email);
  const emailError = validateEmail(email);
  if (emailError) return { ok: false, errors: { email: emailError } };
  if (!input.password) return { ok: false, errors: { password: "Enter your password." } };

  const user = await db.user.findUnique({ where: { email } });
  if (!user) {
    return { ok: false, errors: { email: "No account uses this email. Check it, or create an account." } };
  }
  if (!(await bcrypt.compare(input.password, user.passwordHash))) {
    return { ok: false, errors: { password: "Wrong password. Try again." } };
  }

  await startSession(user.id);
  return { ok: true };
}

export async function logOut(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db.session.deleteMany({ where: { token } });
  jar.delete(SESSION_COOKIE);
}

// ---------------------------------------------------------------- account changes

export async function changePassword(
  userId: string,
  input: { currentPassword: string; newPassword: string },
): Promise<AuthResult<"currentPassword" | "newPassword">> {
  const user = await db.user.findUniqueOrThrow({ where: { id: userId } });
  if (!(await bcrypt.compare(input.currentPassword, user.passwordHash))) {
    return { ok: false, errors: { currentPassword: "Your current password is wrong." } };
  }
  const newPasswordError = validateNewPassword(input.newPassword);
  if (newPasswordError) return { ok: false, errors: { newPassword: newPasswordError } };

  const passwordHash = await bcrypt.hash(input.newPassword, BCRYPT_ROUNDS);
  await db.user.update({ where: { id: userId }, data: { passwordHash } });
  return { ok: true };
}
