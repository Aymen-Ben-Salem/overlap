import { CircleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * A field's validation message. Ink with an alert icon, never red: red is
 * reserved for Risk Levels (and delete actions).
 */
export function FieldError({
  id,
  role,
  className,
  children,
}: {
  id?: string;
  /** "alert" for a message that appears on its own, not tied to one field. */
  role?: "alert";
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <p id={id} role={role} className={cn("flex items-start gap-1.5 text-[13px] font-medium text-invalid", className)}>
      <CircleAlert className="mt-px size-3.5 shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}
