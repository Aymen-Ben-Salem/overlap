import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { ConfirmDelete } from "@/components/confirm-delete";
import { OutdatedBadge } from "@/components/outdated-badge";
import { formatDateTime, formatPercent, plural } from "@/lib/format";
import type { RunListItem } from "@/lib/runs";
import { cn } from "@/lib/utils";
import { deleteRunAction } from "./actions";

function Count({ value, tone, label }: { value: number; tone: "high" | "suspicious"; label: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5", value === 0 && "text-muted-foreground")}>
      <span
        className={cn("size-1.5 rounded-full", value === 0 ? "bg-border" : tone === "high" ? "bg-risk-high" : "bg-risk-suspicious")}
        aria-hidden="true"
      />
      <span className="tabular font-mono">{value}</span> {label}
    </span>
  );
}

/** An assignment's past runs, newest first. Each opens exactly as it was saved. */
export function RunHistory({ runs }: { runs: RunListItem[] }) {
  return (
    <ol className="divide-y rounded-xl border bg-card">
      {runs.map((run, index) => (
        <li key={run.id} className="group relative flex flex-wrap items-center gap-x-6 gap-y-2 px-5 py-4 transition-colors hover:bg-muted/40">
          <div className="min-w-48 flex-1">
            <Link
              href={`/runs/${run.id}`}
              className="text-[14px] font-medium after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:rounded-xl focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset"
            >
              {formatDateTime(run.createdAt)}
            </Link>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-[13px] text-muted-foreground">
              {index === 0 && <span className="font-medium text-foreground">Latest</span>}
              <span>
                {plural(run.submissionCount, "submission")}
                {run.referenceCount > 0 && `, ${plural(run.referenceCount, "reference")}`}
                {" · "}
                {plural(run.pairCount, "pair")}
              </span>
              {run.outdated && <OutdatedBadge className="h-5" />}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[13px]">
            <Count value={run.highCount} tone="high" label="High" />
            <Count value={run.suspiciousCount} tone="suspicious" label="Suspicious" />
            <span className="text-muted-foreground">
              Highest <span className="tabular font-mono text-foreground">{formatPercent(run.maxScore)}</span>
            </span>
          </div>
          {/* Above the row's stretched link, so it stays clickable. */}
          <div className="relative z-10 flex items-center gap-1">
            <ConfirmDelete
              title={`Delete the run of ${formatDateTime(run.createdAt)}?`}
              description="Its results and scores go for good. The documents stay, and you can run the analysis again at any time."
              action={deleteRunAction.bind(null, run.id, false)}
              doneMessage="Run deleted."
              label={`Delete the run of ${formatDateTime(run.createdAt)}`}
              iconOnly
            />
            <ChevronRight
              className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </div>
        </li>
      ))}
    </ol>
  );
}
