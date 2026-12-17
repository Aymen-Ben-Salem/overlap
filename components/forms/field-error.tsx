import { CircleAlert } from "lucide-react";

/**
 * A field's validation message. Ink with an alert icon, never red: red is
 * reserved for Risk Levels (and delete actions).
 */
export function FieldError({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <p id={id} className="flex items-start gap-1.5 text-[13px] font-medium text-invalid">
      <CircleAlert className="mt-px size-3.5 shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}
