"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { ActionState, FieldErrors } from "@/lib/forms";
import { cn } from "@/lib/utils";
import { FieldError } from "./field-error";
import { SubmitButton } from "./submit-button";
import { useSavedToast } from "./use-saved-toast";

export type FormAction = (prev: ActionState, formData: FormData) => Promise<ActionState>;

/**
 * A form in a dialog, sent to a Server Action. On success the action either
 * redirects or returns `savedAt`, and the dialog closes with a toast.
 * `children` renders the fields from the latest errors, and from the values
 * last submitted (React resets the form after each submit).
 */
export function FormDialog({
  title,
  description,
  trigger,
  action,
  submitLabel,
  savedMessage,
  className,
  children,
}: {
  title: string;
  description: React.ReactNode;
  trigger: React.ReactNode;
  action: FormAction;
  submitLabel: string;
  savedMessage: string;
  className?: string;
  children: (errors: FieldErrors<string>, values: Record<string, string> | undefined) => React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className={cn("sm:max-w-md", className)}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {/* Mounted only while open, so each opening starts from fresh values. */}
        {open && (
          <DialogForm action={action} submitLabel={submitLabel} savedMessage={savedMessage} onSaved={() => setOpen(false)}>
            {children}
          </DialogForm>
        )}
      </DialogContent>
    </Dialog>
  );
}

function DialogForm({
  action,
  submitLabel,
  savedMessage,
  onSaved,
  children,
}: {
  action: FormAction;
  submitLabel: string;
  savedMessage: string;
  onSaved: () => void;
  children: (errors: FieldErrors<string>, values: Record<string, string> | undefined) => React.ReactNode;
}) {
  const [state, formAction] = useActionState(action, null);
  useSavedToast(state?.savedAt, savedMessage, onSaved);
  const errors = state?.errors ?? {};

  return (
    <form action={formAction} className="grid min-w-0 gap-5" noValidate>
      {children(errors, state?.values)}
      {errors.form && <FieldError id="dialog-form-error">{errors.form}</FieldError>}
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="outline" type="button">
            Cancel
          </Button>
        </DialogClose>
        <SubmitButton pendingLabel="Saving…">{submitLabel}</SubmitButton>
      </DialogFooter>
    </form>
  );
}
