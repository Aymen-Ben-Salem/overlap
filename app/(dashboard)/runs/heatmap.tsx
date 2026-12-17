"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RiskBadge } from "@/components/risk-badge";
import type { RiskLevel } from "@/lib/analysis";
import { formatPercent } from "@/lib/format";
import { cn } from "@/lib/utils";

/** One submission ↔ submission pair, keyed by the two documents it compares. */
export type HeatmapPair = { id: string; a: string; b: string; score: number; level: RiskLevel };
export type HeatmapDocument = { key: string; label: string };

/** Score → fill: one hue, from the muted ground at 0 to the darkest teal at 100%. */
function fill(score: number): string {
  return `color-mix(in oklab, var(--chart-1) ${Math.round(score * 100)}%, var(--muted))`;
}

/** Above this score a cell's fill is dark enough to need light text (a contrast cutoff, not a Risk Level). */
const LIGHT_TEXT_FROM = 0.5;

/** Up to this many submissions, the cells are big enough to show their number. */
const LABELLED_UP_TO = 16;

/**
 * Submissions against each other, each cell coloured by the pair's Score.
 * Hovering a cell names the pair; clicking it opens the compare view. The
 * same pairs are in the table below, which is the accessible view of this.
 */
export function Heatmap({
  runId,
  documents,
  pairs,
}: {
  runId: string;
  documents: HeatmapDocument[];
  pairs: HeatmapPair[];
}) {
  const router = useRouter();
  const [hover, setHover] = useState<{ row: number; col: number } | null>(null);

  const byPair = new Map<string, HeatmapPair>();
  for (const pair of pairs) {
    byPair.set(`${pair.a}|${pair.b}`, pair);
    byPair.set(`${pair.b}|${pair.a}`, pair);
  }
  const n = documents.length;
  const labelled = n <= LABELLED_UP_TO;
  const hovered = hover && byPair.get(`${documents[hover.row].key}|${documents[hover.col].key}`);

  return (
    <figure className="rounded-xl border bg-card p-5">
      <figcaption className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 className="text-[15px] font-semibold">Submissions compared with each other</h3>
          <p className="mt-0.5 text-[13px] text-muted-foreground">
            Darker means more shared text. Hover a cell for the pair, click it to compare.
          </p>
        </div>
        <div className="flex items-center gap-2 text-[12px] text-muted-foreground" aria-hidden="true">
          0%
          <span
            className="h-2 w-28 rounded-full"
            style={{ background: `linear-gradient(to right, ${fill(0)}, ${fill(0.5)}, ${fill(1)})` }}
          />
          100%
        </div>
      </figcaption>

      <div className="mt-5 flex flex-col gap-5 lg:flex-row lg:items-start">
        <div className="min-w-0 overflow-x-auto" aria-hidden="true" onMouseLeave={() => setHover(null)}>
          <div
            className="relative grid w-fit gap-0.5"
            style={{
              gridTemplateColumns: `minmax(7rem, 11rem) repeat(${n}, ${labelled ? 34 : 18}px)`,
            }}
          >
            {/* Column numbers; row i is numbered i too. */}
            <span />
            {documents.map((doc, col) => (
              <span
                key={doc.key}
                className={cn(
                  "tabular pb-1 text-center font-mono text-[11px] text-muted-foreground transition-colors",
                  hover?.col === col && "font-semibold text-foreground",
                )}
              >
                {col + 1}
              </span>
            ))}

            {documents.map((rowDoc, row) => (
              <div key={rowDoc.key} className="contents">
                <span
                  className={cn(
                    "flex min-w-0 items-center gap-2 pr-2 text-[12px] text-muted-foreground transition-colors",
                    hover?.row === row && "font-medium text-foreground",
                  )}
                >
                  <span className="tabular w-5 shrink-0 text-right font-mono text-[11px]">{row + 1}</span>
                  <span className="truncate">{rowDoc.label}</span>
                </span>
                {documents.map((colDoc, col) => {
                  if (row === col) {
                    return (
                      <span
                        key={colDoc.key}
                        className="aspect-square rounded-[3px] bg-[repeating-linear-gradient(135deg,var(--border)_0_1px,transparent_1px_5px)]"
                      />
                    );
                  }
                  const pair = byPair.get(`${rowDoc.key}|${colDoc.key}`);
                  if (!pair) return <span key={colDoc.key} className="aspect-square rounded-[3px] bg-muted/40" />;
                  const lightText = pair.score > LIGHT_TEXT_FROM;
                  return (
                    <button
                      key={colDoc.key}
                      type="button"
                      tabIndex={-1}
                      onMouseEnter={() => setHover({ row, col })}
                      onClick={() => router.push(`/runs/${runId}/pairs/${pair.id}`)}
                      className={cn(
                        "grid aspect-square place-items-center rounded-[3px] font-mono text-[10px] transition-[transform,box-shadow] duration-100 hover:z-10 hover:scale-110 hover:shadow-[0_0_0_2px_var(--card),0_0_0_3px_var(--foreground)]",
                        lightText ? "text-background" : "text-foreground",
                      )}
                      style={{ background: fill(pair.score) }}
                    >
                      {labelled && pair.level !== "clear" ? Math.round(pair.score * 100) : null}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        <div
          className="flex min-h-24 flex-1 flex-col justify-center gap-2 rounded-lg border border-dashed px-4 py-3 text-[13px] lg:sticky lg:top-6 lg:max-w-72"
          aria-hidden="true"
        >
          {hover && hovered ? (
            <>
              <span className="font-medium">{documents[hover.row].label}</span>
              <span className="-my-1 text-muted-foreground">↔</span>
              <span className="font-medium">{documents[hover.col].label}</span>
              <span className="mt-1 flex items-center gap-2">
                <span className="tabular font-mono text-[18px] font-medium">{formatPercent(hovered.score)}</span>
                <RiskBadge level={hovered.level} />
              </span>
            </>
          ) : (
            <span className="text-muted-foreground">Hover a cell to see the two names and their score.</span>
          )}
        </div>
      </div>
      <p className="sr-only">The same pairs, with their scores, are listed in the table below.</p>
    </figure>
  );
}
