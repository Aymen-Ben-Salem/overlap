import { cn } from "@/lib/utils";

/**
 * The top of every dashboard page: an optional eyebrow (the parent, e.g. the
 * course above an assignment), the title, one line of description, and the
 * page's actions on the right.
 */
export function PageHeader({
  title,
  description,
  eyebrow,
  actions,
  className,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  eyebrow?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("flex flex-wrap items-end justify-between gap-x-6 gap-y-4 border-b pb-6", className)}>
      <div className="min-w-0 max-w-2xl">
        {eyebrow && <div className="mb-2 text-[13px] text-muted-foreground">{eyebrow}</div>}
        <h1 className="text-[26px] font-semibold leading-tight">{title}</h1>
        {description && <p className="mt-1.5 text-[15px] text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </header>
  );
}
