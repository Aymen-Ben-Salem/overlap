import type { RiskLevel } from "@/lib/analysis";
import { cn } from "@/lib/utils";

const LEVELS: Record<RiskLevel, { label: string; className: string }> = {
  high: { label: "High", className: "bg-risk-high-soft text-risk-high" },
  suspicious: { label: "Suspicious", className: "bg-risk-suspicious-soft text-risk-suspicious" },
  clear: { label: "Clear", className: "bg-risk-clear-soft text-risk-clear" },
};

/** A Risk Level, in the only colours the dashboard uses red and amber for. */
export function RiskBadge({ level, className }: { level: RiskLevel; className?: string }) {
  const { label, className: tone } = LEVELS[level];
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-[12px] font-semibold whitespace-nowrap",
        tone,
        className,
      )}
    >
      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
      {label}
    </span>
  );
}
