import { Download } from "lucide-react";
import { OutdatedBadge } from "@/components/outdated-badge";
import { StatRow, StatTile } from "@/components/stat-tile";
import { Button } from "@/components/ui/button";
import { riskLevel, type RiskThresholds } from "@/lib/analysis";
import { formatDateTime, formatPercent, plural } from "@/lib/format";
import type { PairRow, RunDetail } from "@/lib/runs";
import { Heatmap, type HeatmapDocument, type HeatmapPair } from "./heatmap";
import { type ResultRow, ResultsTable } from "./results-table";

/** A document's identity in the heatmap: its id, or its label once it has been deleted. */
function heatmapKey(id: string | null, label: string): string {
  return id ?? `deleted:${label}`;
}

/** The submissions of a run, by name, and their pairs with each other. */
function heatmapData(pairs: PairRow[], thresholds: RiskThresholds) {
  const documents = new Map<string, HeatmapDocument>();
  const cells: HeatmapPair[] = [];
  for (const pair of pairs) {
    if (pair.docAKind !== "SUBMISSION" || pair.docBKind !== "SUBMISSION") continue;
    const a = heatmapKey(pair.docAId, pair.docALabel);
    const b = heatmapKey(pair.docBId, pair.docBLabel);
    documents.set(a, { key: a, label: pair.docALabel });
    documents.set(b, { key: b, label: pair.docBLabel });
    cells.push({ id: pair.id, a, b, score: pair.score, level: riskLevel(pair.score, thresholds) });
  }
  return {
    documents: [...documents.values()].sort((x, y) => x.label.localeCompare(y.label)),
    pairs: cells,
  };
}

/**
 * A run's results: the summary numbers, the heatmap and the ranked table.
 * Risk Levels come from the current thresholds, so changing them in Settings
 * relabels the results straight away.
 */
export function RunResults({
  run,
  thresholds,
  heading,
}: {
  run: RunDetail;
  thresholds: RiskThresholds;
  /** Shown above the numbers, e.g. "Latest run". Omitted on the run's own page. */
  heading?: string;
}) {
  const rows: ResultRow[] = run.pairs.map((p) => ({
    id: p.id,
    docALabel: p.docALabel,
    docBLabel: p.docBLabel,
    docAIsReference: p.docAKind === "REFERENCE",
    docBIsReference: p.docBKind === "REFERENCE",
    containmentAB: p.containmentAB,
    containmentBA: p.containmentBA,
    score: p.score,
    topicSimilarity: p.topicSimilarity,
    level: riskLevel(p.score, thresholds),
  }));
  const high = rows.filter((r) => r.level === "high").length;
  const suspicious = rows.filter((r) => r.level === "suspicious").length;
  const top = run.pairs[0];
  const heatmap = heatmapData(run.pairs, thresholds);

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 text-[14px]">
          {heading && <span className="font-semibold">{heading}</span>}
          <span className="text-muted-foreground">
            {formatDateTime(run.createdAt)} · {plural(run.submissionCount, "submission")}
            {run.referenceCount > 0 && `, ${plural(run.referenceCount, "reference")}`}
          </span>
          {run.outdated && <OutdatedBadge />}
        </div>
        <Button variant="outline" size="sm" asChild>
          <a href={`/runs/${run.id}/export`} download>
            <Download aria-hidden="true" />
            Export CSV
          </a>
        </Button>
      </div>

      <StatRow>
        <StatTile label="Pairs compared" value={run.pairCount.toLocaleString("en-GB")} />
        <StatTile
          label="High"
          value={high}
          tone={high > 0 ? "high" : undefined}
          detail={`Score ${formatPercent(thresholds.highThreshold)} or more`}
        />
        <StatTile
          label="Suspicious"
          value={suspicious}
          tone={suspicious > 0 ? "suspicious" : undefined}
          detail={`${formatPercent(thresholds.suspiciousThreshold)} to ${formatPercent(thresholds.highThreshold)}`}
        />
        <StatTile
          label="Highest score"
          value={formatPercent(run.maxScore)}
          detail={top ? `${top.docALabel} ↔ ${top.docBLabel}` : undefined}
        />
      </StatRow>

      {heatmap.documents.length >= 2 && <Heatmap runId={run.id} {...heatmap} />}

      <ResultsTable runId={run.id} rows={rows} />
    </div>
  );
}
