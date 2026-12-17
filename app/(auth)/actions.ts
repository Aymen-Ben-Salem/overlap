"use server";

import { redirect } from "next/navigation";
import { logIn, logOut, register } from "@/lib/auth";

export type AuthFormState = {
  errors: Partial<Record<"email" | "name" | "password" | "form", string>>;
  values: { email: string; name?: string };
} | null;

function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export async function registerAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const input = { email: text(formData, "email"), name: text(formData, "name"), password: text(formData, "password") };
  const result = await register(input);
  if (!result.ok) return { errors: result.errors, values: { email: input.email, name: input.name } };
  redirect("/");
}

export async function loginAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const input = { email: text(formData, "email"), password: text(formData, "password") };
  const result = await logIn(input);
  if (!result.ok) return { errors: result.errors, values: { email: input.email } };
  redirect("/");
}

export async function logoutAction(): Promise<void> {
  await logOut();
  redirect("/login");
}
