"use client";

import { useActionState, useRef } from "react";
import { Field } from "@/components/forms/field";
import { SubmitButton } from "@/components/forms/submit-button";
import { MIN_PASSWORD_LENGTH } from "@/lib/auth/validation";
import { saveNameAction, savePasswordAction } from "./actions";
import { useSavedToast } from "@/components/forms/use-saved-toast";

export function NameForm({ name, email }: { name: string; email: string }) {
  const [state, action] = useActionState(saveNameAction, null);
  useSavedToast(state?.savedAt, "Name saved.");
  return (
    <form action={action} className="grid max-w-md gap-5" noValidate>
      <Field name="name" label="Name" autoComplete="name" defaultValue={name} error={state?.errors.name} />
      <Field name="email" label="Email" value={email} readOnly disabled hint="Your email is your login and can't be changed." />
      <div>
        <SubmitButton pendingLabel="Saving…">Save name</SubmitButton>
      </div>
    </form>
  );
}

export function PasswordForm() {
  const [state, action] = useActionState(savePasswordAction, null);
  const formRef = useRef<HTMLFormElement>(null);
  useSavedToast(state?.savedAt, "Password changed.", () => formRef.current?.reset());
  return (
    <form ref={formRef} action={action} className="grid max-w-md gap-5" noValidate>
      <Field
        name="currentPassword"
        label="Current password"
        type="password"
        autoComplete="current-password"
        error={state?.errors.currentPassword}
      />
      <Field
        name="newPassword"
        label="New password"
        type="password"
        autoComplete="new-password"
        hint={`At least ${MIN_PASSWORD_LENGTH} characters.`}
        error={state?.errors.newPassword}
      />
      <div>
        <SubmitButton pendingLabel="Changing…">Change password</SubmitButton>
      </div>
    </form>
  );
}
