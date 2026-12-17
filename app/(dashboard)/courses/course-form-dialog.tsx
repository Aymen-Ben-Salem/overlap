"use client";

import { Field } from "@/components/forms/field";
import { type FormAction, FormDialog } from "@/components/forms/form-dialog";
import { TextareaField } from "@/components/forms/textarea-field";

type CourseValues = { name: string; code: string | null; description: string | null };

/** Create a course, or edit one when `course` is given. */
export function CourseFormDialog({
  action,
  course,
  trigger,
}: {
  action: FormAction;
  course?: CourseValues;
  trigger: React.ReactNode;
}) {
  return (
    <FormDialog
      title={course ? "Edit course" : "New course"}
      description={course ? "Changes show everywhere the course appears." : "A course groups the assignments for one class."}
      trigger={trigger}
      action={action}
      submitLabel={course ? "Save course" : "Create course"}
      savedMessage="Course saved."
    >
      {(errors, values) => (
        <>
          <Field
            name="name"
            label="Name"
            placeholder="SPI2 – Software Engineering"
            defaultValue={values?.name ?? course?.name}
            error={errors.name}
            autoFocus
          />
          <Field name="code" label="Code (optional)" placeholder="SPI2" defaultValue={values?.code ?? course?.code ?? ""} error={errors.code} />
          <TextareaField
            name="description"
            label="Description (optional)"
            rows={3}
            defaultValue={values?.description ?? course?.description ?? ""}
            error={errors.description}
          />
        </>
      )}
    </FormDialog>
  );
}
