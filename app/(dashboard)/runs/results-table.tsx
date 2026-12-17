"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, BookMarked } from "lucide-react";
import { RiskBadge } from "@/components/risk-badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { RiskLevel } from "@/lib/analysis";
import { formatPercent } from "@/lib/format";
import { cn } from "@/lib/utils";

/** A pair as the table shows it; the server has already worked out its Risk Level. */
export type ResultRow = {
  id: string;
  docALabel: string;
  docBLabel: string;
  docAIsReference: boolean;
  docBIsReference: boolean;
  containmentAB: number;
  containmentBA: number;
  score: number;
  topicSimilarity: number;
  level: RiskLevel;
};

type SortKey = "score" | "containmentAB" | "containmentBA" | "topicSimilarity";
type Filter = "all" | RiskLevel | "reference";

const COLUMNS: { key: SortKey; label: string; title: string }[] = [
  { key: "score", label: "Score", title: "The higher of the two containments: the headline number." },
  { key: "containmentAB", label: "A → B", title: "How much of document A is found in document B." },
  { key: "containmentBA", label: "B → A", title: "How much of document B is found in document A." },
  {
    key: "topicSimilarity",
    label: "Topic",
    title: "TF-IDF similarity: shared vocabulary. For information only; it never decides the Risk Level.",
  },
];

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "high", label: "High" },
  { value: "suspicious", label: "Suspicious" },
  { value: "clear", label: "Clear" },
  { value: "reference", label: "Against a reference" },
];

const PAGE = 50;

function matches(row: ResultRow, filter: Filter): boolean {
  if (filter === "all") return true;
  if (filter === "reference") return row.docAIsReference || row.docBIsReference;
  return row.level === filter;
}

const BAR_TONE: Record<RiskLevel, string> = {
  high: "bg-risk-high",
  suspicious: "bg-risk-suspicious",
  clear: "bg-muted-foreground/40",
};

function DocName({ label, reference }: { label: string; reference: boolean }) {
  return (
    <span className="flex min-w-0 items-center gap-1.5">
      <span className="truncate">{label}</span>
      {reference && (
        <span
          className="inline-flex shrink-0 items-center gap-1 rounded-sm border px-1.5 py-px text-[11px] font-medium text-muted-foreground"
          title="A reference: a known source, not a student"
        >
          <BookMarked className="size-3" aria-hidden="true" />
          Reference
        </span>
      )}
    </span>
  );
}

/**
 * Every pair of a run, ranked by score. Sort by any score column, filter by
 * Risk Level; a row opens the compare view.
 */
export function ResultsTable({ runId, rows }: { runId: string; rows: ResultRow[] }) {
  const [sort, setSort] = useState<{ key: SortKey; descending: boolean }>({ key: "score", descending: true });
  const [filter, setFilter] = useState<Filter>("all");
  const [limit, setLimit] = useState(PAGE);

  const counts = useMemo(
    () => Object.fromEntries(FILTERS.map(({ value }) => [value, rows.filter((r) => matches(r, value)).length])),
    [rows],
  );
  const shown = useMemo(() => {
    const direction = sort.descending ? -1 : 1;
    return rows
      .filter((row) => matches(row, filter))
      .sort((x, y) => direction * (x[sort.key] - y[sort.key]) || y.score - x.score);
  }, [rows, filter, sort]);

  function toggleSort(key: SortKey) {
    setSort((current) => ({ key, descending: current.key === key ? !current.descending : true }));
  }

  return (
    <div className="rounded-xl border bg-card">
      <div className="flex flex-wrap items-center gap-1.5 border-b px-4 py-3" role="group" aria-label="Filter pairs">
        {FILTERS.filter((f) => f.value !== "reference" || counts.reference > 0).map(({ value, label }) => (
          <button
            key={value}
            type="button"
            onClick={() => {
              setFilter(value);
              setLimit(PAGE);
            }}
            aria-pressed={filter === value}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium transition-[background-color,color,transform] duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              filter === value
                ? "border-foreground bg-foreground text-background"
                : "bg-background text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            {value === "high" && <span className="size-1.5 rounded-full bg-risk-high" aria-hidden="true" />}
            {value === "suspicious" && <span className="size-1.5 rounded-full bg-risk-suspicious" aria-hidden="true" />}
            {label}
            <span className="tabular font-mono text-[12px] opacity-70">{counts[value]}</span>
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <p className="px-5 py-10 text-center text-[14px] text-muted-foreground">
          No pairs at this level. Try another filter.
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="pl-5">Document A</TableHead>
              <TableHead>Document B</TableHead>
              {COLUMNS.map(({ key, label, title }) => {
                const active = sort.key === key;
                return (
                  <TableHead
                    key={key}
                    className={cn("text-right", key === "score" && "w-44")}
                    aria-sort={active ? (sort.descending ? "descending" : "ascending") : "none"}
                  >
                    <button
                      type="button"
                      onClick={() => toggleSort(key)}
                      title={title}
                      className={cn(
                        "-mr-1 inline-flex items-center gap-1 rounded-sm px-1 py-0.5 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        active && "text-foreground",
                      )}
                    >
                      {label}
                      {active ? (
                        sort.descending ? (
                          <ArrowDown className="size-3.5" aria-hidden="true" />
                        ) : (
                          <ArrowUp className="size-3.5" aria-hidden="true" />
                        )
                      ) : (
                        <ArrowDown className="size-3.5 opacity-0" aria-hidden="true" />
                      )}
                    </button>
                  </TableHead>
                );
              })}
              <TableHead className="pr-5">Risk</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {shown.slice(0, limit).map((row) => (
              <TableRow key={row.id} className="group relative">
                <TableCell className="max-w-52 py-3 pl-5 text-[14px] font-medium">
                  <Link
                    href={`/runs/${runId}/pairs/${row.id}`}
                    className="rounded-sm after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset"
                    aria-label={`Compare ${row.docALabel} and ${row.docBLabel}`}
                  >
                    <DocName label={row.docALabel} reference={row.docAIsReference} />
                  </Link>
                </TableCell>
                <TableCell className="max-w-52 text-[14px] font-medium">
                  <DocName label={row.docBLabel} reference={row.docBIsReference} />
                </TableCell>
                <TableCell className="text-right">
                  <span className="flex items-center justify-end gap-3">
                    <span className="h-1.5 w-20 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                      <span
                        className={cn("block h-full rounded-full", BAR_TONE[row.level])}
                        style={{ width: `${Math.max(row.score * 100, row.score > 0 ? 2 : 0)}%` }}
                      />
                    </span>
                    <span className="tabular w-10 font-mono text-[14px] font-medium">{formatPercent(row.score)}</span>
                  </span>
                </TableCell>
                <TableCell className="tabular text-right font-mono text-[13px] text-muted-foreground">
                  {formatPercent(row.containmentAB)}
                </TableCell>
                <TableCell className="tabular text-right font-mono text-[13px] text-muted-foreground">
                  {formatPercent(row.containmentBA)}
                </TableCell>
                <TableCell className="tabular text-right font-mono text-[13px] text-muted-foreground">
                  {formatPercent(row.topicSimilarity)}
                </TableCell>
                <TableCell className="pr-5">
                  <RiskBadge level={row.level} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      {shown.length > limit && (
        <div className="flex items-center justify-between gap-3 border-t px-5 py-3 text-[13px] text-muted-foreground">
          Showing {limit} of {shown.length} pairs.
          <Button variant="outline" size="sm" onClick={() => setLimit(shown.length)}>
            Show all
          </Button>
        </div>
      )}
    </div>
  );
}
