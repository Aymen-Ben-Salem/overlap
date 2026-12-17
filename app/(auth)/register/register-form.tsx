"use client";

import { useActionState } from "react";
import { Field } from "@/components/forms/field";
import { SubmitButton } from "@/components/forms/submit-button";
import { MIN_PASSWORD_LENGTH } from "@/lib/auth/validation";
import { registerAction } from "../actions";

export function RegisterForm() {
  const [state, action] = useActionState(registerAction, null);
  return (
    <form action={action} className="mt-8 grid gap-5" noValidate>
      <Field
        name="name"
        label="Name"
        autoComplete="name"
        required
        autoFocus
        defaultValue={state?.values.name}
        error={state?.errors.name}
      />
      <Field
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        required
        defaultValue={state?.values.email}
        error={state?.errors.email}
      />
      <Field
        name="password"
        label="Password"
        type="password"
        autoComplete="new-password"
        required
        hint={`At least ${MIN_PASSWORD_LENGTH} characters.`}
        error={state?.errors.password}
      />
      <SubmitButton size="lg" className="mt-1 w-full" pendingLabel="Creating account…">
        Create account
      </SubmitButton>
    </form>
  );
}
