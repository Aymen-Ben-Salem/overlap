import { cn } from "@/lib/utils";

/**
 * Marks a run whose assignment's documents changed after it ran. Neutral, not
 * a risk colour: the results aren't wrong, they're just older than the documents.
 */
export function OutdatedBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center rounded-full border border-dashed border-muted-foreground/50 px-2.5 text-[12px] font-medium whitespace-nowrap text-muted-foreground",
        className,
      )}
      title="Documents were added, renamed or deleted after this run. Run the analysis again to update the results."
    >
      Outdated
    </span>
  );
}
