"use client";

import { useActionState } from "react";
import { Field } from "@/components/forms/field";
import { SubmitButton } from "@/components/forms/submit-button";
import { loginAction } from "../actions";

export function LoginForm() {
  const [state, action] = useActionState(loginAction, null);
  return (
    <form action={action} className="mt-8 grid gap-5" noValidate>
      <Field
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        required
        autoFocus
        defaultValue={state?.values.email}
        error={state?.errors.email}
      />
      <Field
        name="password"
        label="Password"
        type="password"
        autoComplete="current-password"
        required
        error={state?.errors.password}
      />
      <SubmitButton size="lg" className="mt-1 w-full" pendingLabel="Logging in…">
        Log in
      </SubmitButton>
    </form>
  );
}
