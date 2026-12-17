import { cn } from "@/lib/utils";

/** The Overlap mark: two offset squares whose shared corner is filled. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={cn("size-6", className)}>
      <rect x="2.75" y="2.75" width="12.5" height="12.5" rx="2" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <rect x="8.75" y="8.75" width="12.5" height="12.5" rx="2" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <rect x="8.75" y="8.75" width="6.5" height="6.5" fill="currentColor" />
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-primary", className)}>
      <BrandMark />
      <span className="text-[17px] font-semibold tracking-[-0.02em] text-foreground">Overlap</span>
    </span>
  );
}
