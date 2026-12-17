import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * What a page shows when it has nothing yet: what goes here, and the next
 * step to fill it. Never a blank screen (user story 60).
 */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  children,
  className,
}: {
  icon: LucideIcon;
  title: string;
  description: React.ReactNode;
  action?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "flex flex-col items-center rounded-xl border border-dashed bg-card/60 px-6 py-14 text-center",
        className,
      )}
    >
      <div className="grid size-11 place-items-center rounded-lg border bg-background text-primary">
        <Icon className="size-5" aria-hidden="true" />
      </div>
      <h2 className="mt-5 text-[17px] font-semibold">{title}</h2>
      <p className="mt-1.5 max-w-md text-[15px] text-muted-foreground">{description}</p>
      {children}
      {action && <div className="mt-6">{action}</div>}
    </section>
  );
}
