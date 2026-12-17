import { cn } from "@/lib/utils";

/** One headline number with its label, for a row of summary figures. */
export function StatTile({
  label,
  value,
  detail,
  tone,
  className,
}: {
  label: string;
  value: React.ReactNode;
  detail?: React.ReactNode;
  /** A risk tone for the number, only when the number counts that Risk Level. */
  tone?: "high" | "suspicious";
  className?: string;
}) {
  return (
    <div className={cn("min-w-0 px-5 py-4", className)}>
      <dt className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
        {tone && (
          <span
            className={cn("size-1.5 rounded-full", tone === "high" ? "bg-risk-high" : "bg-risk-suspicious")}
            aria-hidden="true"
          />
        )}
        {label}
      </dt>
      <dd
        className={cn(
          "tabular mt-1 font-mono text-[26px] leading-tight font-medium tracking-tight",
          tone === "high" && "text-risk-high",
          tone === "suspicious" && "text-risk-suspicious",
        )}
      >
        {value}
      </dd>
      {detail && <dd className="mt-0.5 truncate text-[12px] text-muted-foreground">{detail}</dd>}
    </div>
  );
}

/** A bordered row of StatTiles, divided by hairlines. Two columns on a phone, `columns` from md up. */
export function StatRow({
  children,
  columns = 4,
  className,
}: {
  children: React.ReactNode;
  columns?: 4 | 5;
  className?: string;
}) {
  return (
    <dl
      className={cn(
        "grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border [&>*]:bg-card [&>*:last-child:nth-child(odd)]:col-span-2 md:[&>*:last-child:nth-child(odd)]:col-span-1",
        columns === 4 ? "md:grid-cols-4" : "md:grid-cols-5",
        className,
      )}
    >
      {children}
    </dl>
  );
}
