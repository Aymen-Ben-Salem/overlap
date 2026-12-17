"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { ScoreBin } from "@/lib/results";

function binLabel(bin: ScoreBin): string {
  return `${Math.round(bin.from * 100)}–${Math.round(bin.to * 100)}%`;
}

function HistogramTooltip({ active, payload }: { active?: boolean; payload?: { payload: ScoreBin }[] }) {
  const bin = payload?.[0]?.payload;
  if (!active || !bin) return null;
  return (
    <div className="rounded-md border bg-popover px-3 py-2 text-[12px] shadow-sm">
      <div className="text-muted-foreground">Score {binLabel(bin)}</div>
      <div className="tabular mt-0.5 font-mono text-[14px] font-medium text-popover-foreground">
        {bin.count.toLocaleString("en-GB")} {bin.count === 1 ? "pair" : "pairs"}
      </div>
    </div>
  );
}

/**
 * How the scores of every latest run are spread, in 10-point bins. One
 * series, one colour: the axis and the tooltip carry the numbers.
 */
export function ScoreHistogram({ bins }: { bins: ScoreBin[] }) {
  const data = bins.map((bin) => ({ ...bin, label: `${Math.round(bin.from * 100)}–${Math.round(bin.to * 100)}` }));
  return (
    <div className="h-60 w-full flex-1" role="img" aria-label={`Score distribution: ${bins.map((b) => `${binLabel(b)} ${b.count}`).join(", ")}`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: -12 }} barCategoryGap={2}>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={{ stroke: "var(--border)" }}
            tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
            interval={0}
          />
          <YAxis
            allowDecimals={false}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
            width={40}
          />
          <Tooltip cursor={{ fill: "var(--muted)" }} content={<HistogramTooltip />} isAnimationActive={false} />
          <Bar dataKey="count" fill="var(--chart-2)" radius={[4, 4, 0, 0]} minPointSize={0} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
