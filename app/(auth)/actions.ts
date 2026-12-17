"use server";

import { redirect } from "next/navigation";
import { logIn, logOut, register } from "@/lib/auth";
import { type FieldErrors, formText } from "@/lib/forms";

export type AuthFormState = {
  errors: FieldErrors<"email" | "name" | "password">;
  values: { email: string; name?: string };
} | null;

export async function registerAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const input = { email: formText(formData, "email"), name: formText(formData, "name"), password: formText(formData, "password") };
  const result = await register(input);
  if (!result.ok) return { errors: result.errors, values: { email: input.email, name: input.name } };
  redirect("/");
}

export async function loginAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const input = { email: formText(formData, "email"), password: formText(formData, "password") };
  const result = await logIn(input);
  if (!result.ok) return { errors: result.errors, values: { email: input.email } };
  redirect("/");
}

export async function logoutAction(): Promise<void> {
  await logOut();
  redirect("/login");
}
