"use client";

import { ClipboardPaste, Pencil } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Field } from "@/components/forms/field";
import { type FormAction, FormDialog } from "@/components/forms/form-dialog";
import { TextareaField } from "@/components/forms/textarea-field";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { MIN_WORDS } from "@/lib/documents/rules";
import { type DocumentKindName, KIND_WORDS } from "@/lib/limits";

/** Add a submission or reference by pasting its text. */
export function PasteDialog({ action, kind, disabled }: { action: FormAction; kind: DocumentKindName; disabled: boolean }) {
  const words = KIND_WORDS[kind];
  return (
    <FormDialog
      title={kind === "SUBMISSION" ? "Paste a submission" : "Paste a reference"}
      description={
        kind === "SUBMISSION"
          ? "For work that came in by email or chat. It is checked like an uploaded file."
          : "A known source students might have copied from. It is checked like an uploaded file."
      }
      trigger={
        <Button variant="outline" disabled={disabled}>
          <ClipboardPaste aria-hidden="true" />
          Paste text
        </Button>
      }
      action={action}
      submitLabel={`Add ${words.one}`}
      savedMessage={`${kind === "SUBMISSION" ? "Submission" : "Reference"} added.`}
      className="sm:max-w-2xl"
    >
      {(errors, values) => (
        <>
          <Field
            name="label"
            label={words.label}
            placeholder={kind === "SUBMISSION" ? "Amira Haddad" : "The printing press and the Reformation"}
            defaultValue={values?.label}
            error={errors.label}
            autoFocus
          />
          <TextareaField
            name="text"
            label="Text"
            rows={10}
            className="[&_textarea]:max-h-[45vh] [&_textarea]:field-sizing-fixed"
            defaultValue={values?.text}
            hint={`At least ${MIN_WORDS} words.`}
            error={errors.text}
          />
        </>
      )}
    </FormDialog>
  );
}

/** Fix a student's name or a reference's title. */
export function RenameDialog({ action, kind, label }: { action: FormAction; kind: DocumentKindName; label: string }) {
  const field = KIND_WORDS[kind].label;
  return (
    <FormDialog
      title={kind === "SUBMISSION" ? "Rename submission" : "Rename reference"}
      description="Past results keep the name they were run with."
      trigger={
        <Button variant="ghost" size="icon-sm" aria-label={`Rename ${label}`} title="Rename">
          <Pencil aria-hidden="true" />
        </Button>
      }
      action={action}
      submitLabel="Save name"
      savedMessage="Name saved."
    >
      {(errors, values) => (
        <Field name="label" label={field} defaultValue={values?.label ?? label} error={errors.label} autoFocus />
      )}
    </FormDialog>
  );
}

/**
 * A document's extracted text: what the analysis will see. Opened by the
 * page's ?doc= parameter, so it survives a reload; closing drops the parameter.
 */
export function DocumentViewer({
  title,
  meta,
  text,
}: {
  title: string;
  meta: string;
  text: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function close() {
    const params = new URLSearchParams(searchParams);
    params.delete("doc");
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  return (
    <Dialog open onOpenChange={(open) => !open && close()}>
      <DialogContent className="flex max-h-[88vh] flex-col sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-[17px] font-semibold">{title}</DialogTitle>
          <DialogDescription>{meta}</DialogDescription>
        </DialogHeader>
        {text && (
          <div className="-mx-4 -mb-4 min-h-0 flex-1 overflow-y-auto border-t px-6 py-5">
            <p className="max-w-prose text-[15px] leading-7 whitespace-pre-wrap">{text}</p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
