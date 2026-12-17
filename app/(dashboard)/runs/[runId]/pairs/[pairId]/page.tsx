import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, FileX2 } from "lucide-react";
import { RiskBadge } from "@/components/risk-badge";
import { findMatches, riskLevel } from "@/lib/analysis";
import { requireUser } from "@/lib/auth";
import { formatDateTime, formatPercent } from "@/lib/format";
import { pairSegments } from "@/lib/results";
import { getPair } from "@/lib/runs";
import { cn } from "@/lib/utils";
import { type ComparePassage, CompareView } from "./compare-view";

export async function generateMetadata(props: PageProps<"/runs/[runId]/pairs/[pairId]">): Promise<Metadata> {
  const { runId, pairId } = await props.params;
  const user = await requireUser();
  const pair = await getPair(user.id, runId, pairId);
  return { title: pair ? `${pair.docALabel} ↔ ${pair.docBLabel}` : "Pair not found" };
}

/** The first words of a passage, for the list beside the texts. */
function excerpt(text: string, words = 14): string {
  const all = text.trim().split(/\s+/);
  return all.length > words ? `${all.slice(0, words).join(" ")}…` : all.join(" ");
}

function Figure({ label, value, hint, emphasis }: { label: string; value: string; hint: string; emphasis?: boolean }) {
  return (
    <div className="min-w-0" title={hint}>
      <dt className="text-[12px] text-muted-foreground">{label}</dt>
      <dd className={cn("tabular mt-0.5 font-mono font-medium", emphasis ? "text-[30px] leading-none" : "text-[18px]")}>
        {value}
      </dd>
    </div>
  );
}

/**
 * Two documents of a run side by side with their shared passages. The scores
 * are the run's; the passages are found again from the documents' current text.
 */
export default async function ComparePage(props: PageProps<"/runs/[runId]/pairs/[pairId]">) {
  const { runId, pairId } = await props.params;
  const user = await requireUser();
  const pair = await getPair(user.id, runId, pairId);
  if (!pair) notFound();

  const level = riskLevel(pair.score, user);
  const missing = [pair.textA === null && pair.docALabel, pair.textB === null && pair.docBLabel].filter(
    (label): label is string => Boolean(label),
  );

  let view: React.ReactNode;
  if (pair.textA !== null && pair.textB !== null) {
    const matches = findMatches(pair.textA, pair.textB);
    const segments = pairSegments(pair.textA, pair.textB, matches);
    const passages: ComparePassage[] = matches.map((m) => ({
      wordCount: m.wordCount,
      excerpt: excerpt(pair.textA!.slice(m.aStart, m.aEnd)),
    }));
    const words = (text: string) => text.split(/\s+/).filter(Boolean).length;
    view = (
      <CompareView
        a={{
          label: pair.docALabel,
          isReference: pair.docAKind === "REFERENCE",
          text: pair.textA,
          wordCount: words(pair.textA),
          segments: segments.a,
          contained: formatPercent(pair.containmentAB),
        }}
        b={{
          label: pair.docBLabel,
          isReference: pair.docBKind === "REFERENCE",
          text: pair.textB,
          wordCount: words(pair.textB),
          segments: segments.b,
          contained: formatPercent(pair.containmentBA),
        }}
        passages={passages}
      />
    );
  } else {
    view = (
      <section className="flex flex-col items-center rounded-xl border border-dashed bg-card/60 px-6 py-14 text-center">
        <div className="grid size-11 place-items-center rounded-lg border bg-background text-muted-foreground">
          <FileX2 className="size-5" aria-hidden="true" />
        </div>
        <h2 className="mt-5 text-[17px] font-semibold">
          {missing.length === 2 ? "Both documents are" : "A document is"} no longer available
        </h2>
        <p className="mt-1.5 max-w-md text-[15px] text-muted-foreground">
          {missing.join(" and ")} {missing.length === 2 ? "were" : "was"} deleted after this run, so the shared passages
          can’t be shown. The scores above are the ones the run saved.
        </p>
      </section>
    );
  }

  return (
    <>
      <header className="border-b pb-6">
        <Link
          href={`/runs/${pair.run.id}`}
          className="inline-flex items-center gap-1 rounded-sm text-[13px] text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="size-3.5" aria-hidden="true" />
          {pair.run.assignment.title} · run of {formatDateTime(pair.run.createdAt)}
        </Link>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
          <div className="min-w-0">
            <h1 className="flex flex-wrap items-baseline gap-x-3 text-[26px] leading-tight font-semibold">
              <span>{pair.docALabel}</span>
              <span className="font-normal text-muted-foreground" aria-label="and">
                ↔
              </span>
              <span>{pair.docBLabel}</span>
            </h1>
            <div className="mt-2.5 flex items-center gap-2">
              <RiskBadge level={level} />
              <span className="text-[13px] text-muted-foreground">
                at your thresholds of {formatPercent(user.suspiciousThreshold)} and {formatPercent(user.highThreshold)}
              </span>
            </div>
          </div>
          <dl className="flex flex-wrap items-end gap-x-8 gap-y-3">
            <Figure
              label="Score"
              value={formatPercent(pair.score)}
              hint="The higher of the two containments: the headline number."
              emphasis
            />
            <Figure label="A in B" value={formatPercent(pair.containmentAB)} hint={`How much of ${pair.docALabel} is found in ${pair.docBLabel}.`} />
            <Figure label="B in A" value={formatPercent(pair.containmentBA)} hint={`How much of ${pair.docBLabel} is found in ${pair.docALabel}.`} />
            <Figure
              label="Topic similarity"
              value={formatPercent(pair.topicSimilarity)}
              hint="Shared vocabulary (TF-IDF). For information only: it never decides the Risk Level."
            />
          </dl>
        </div>
      </header>
      <div className="mt-6">{view}</div>
    </>
  );
}
