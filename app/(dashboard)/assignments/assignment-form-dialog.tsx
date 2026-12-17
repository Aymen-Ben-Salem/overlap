"use client";

import { Field } from "@/components/forms/field";
import { type FormAction, FormDialog } from "@/components/forms/form-dialog";
import { TextareaField } from "@/components/forms/textarea-field";

/** The editable fields, with the due date already as YYYY-MM-DD. */
type AssignmentValues = { title: string; description: string | null; dueDate: string };

/** Create an assignment, or edit one when `assignment` is given. */
export function AssignmentFormDialog({
  action,
  assignment,
  trigger,
}: {
  action: FormAction;
  assignment?: AssignmentValues;
  trigger: React.ReactNode;
}) {
  return (
    <FormDialog
      title={assignment ? "Edit assignment" : "New assignment"}
      description={
        assignment
          ? "Its submissions, references and results stay as they are."
          : "One piece of coursework. Its submissions are compared with each other."
      }
      trigger={trigger}
      action={action}
      submitLabel={assignment ? "Save assignment" : "Create assignment"}
      savedMessage="Assignment saved."
    >
      {(errors, values) => (
        <>
          <Field
            name="title"
            label="Title"
            placeholder="Essay 2 – Phones in the classroom"
            defaultValue={values?.title ?? assignment?.title}
            error={errors.title}
            autoFocus
          />
          <TextareaField
            name="description"
            label="Description (optional)"
            rows={3}
            defaultValue={values?.description ?? assignment?.description ?? ""}
            error={errors.description}
          />
          <Field
            name="dueDate"
            label="Due date (optional)"
            type="date"
            className="max-w-48"
            defaultValue={values?.dueDate ?? assignment?.dueDate ?? ""}
            error={errors.dueDate}
          />
        </>
      )}
    </FormDialog>
  );
}
