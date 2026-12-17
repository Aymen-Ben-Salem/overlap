import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookMarked, BookOpen, ChevronRight, FileStack, Play } from "lucide-react";
import { OutdatedBadge } from "@/components/outdated-badge";
import { PageHeader } from "@/components/page-header";
import { RiskBadge } from "@/components/risk-badge";
import { StatRow, StatTile } from "@/components/stat-tile";
import { Button } from "@/components/ui/button";
import { riskLevel } from "@/lib/analysis";
import { requireUser } from "@/lib/auth";
import { formatDateTime, formatPercent, plural } from "@/lib/format";
import { isReferencePair, scoreHistogram } from "@/lib/results";
import { getOverview } from "@/lib/runs";
import { cn } from "@/lib/utils";
import { ScoreHistogram } from "./score-histogram";

export const metadata: Metadata = { title: "Overview" };

const STEPS = [
  {
    icon: BookOpen,
    title: "Create a course",
    body: "A course groups the assignments for one class, like “SPI2 – Software Engineering”.",
  },
  {
    icon: FileStack,
    title: "Upload submissions",
    body: "Drop in up to 40 essays as PDF, DOCX or TXT. Add known sources as references.",
  },
  {
    icon: Play,
    title: "Run the analysis",
    body: "Every pair is compared in about a second. Open a pair to see the copied passages.",
  },
] as const;

/** Before the first run: what the page will show, and the three steps to get there. */
function GettingStarted({ hasCourses }: { hasCourses: boolean }) {
  return (
    <section aria-labelledby="getting-started" className="rounded-xl border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b px-6 py-5">
        <div>
          <h2 id="getting-started" className="text-[17px] font-semibold">
            No analysis yet
          </h2>
          <p className="mt-1 text-[15px] text-muted-foreground">
            The score spread, the most flagged pairs and your recent runs appear here after your first analysis.
          </p>
        </div>
        <Button asChild>
          <Link href="/courses">
            {hasCourses ? "Open your courses" : "Create a course"}
            <ArrowRight data-icon="inline-end" aria-hidden="true" />
          </Link>
        </Button>
      </div>
      <ol className="grid divide-y md:grid-cols-3 md:divide-x md:divide-y-0">
        {STEPS.map(({ icon: Icon, title, body }, i) => (
          <li key={title} className="px-6 py-6">
            <div className="flex items-center gap-3">
              <span className="grid size-8 place-items-center rounded-md border bg-background text-primary">
                <Icon className="size-4" aria-hidden="true" />
              </span>
              <span className="font-mono text-[12px] text-muted-foreground">Step {i + 1}</span>
            </div>
            <h3 className="mt-4 text-[15px] font-semibold">{title}</h3>
            <p className="mt-1 text-[14px] leading-6 text-muted-foreground">{body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Panel({
  title,
  description,
  children,
  className,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("flex min-w-0 flex-col rounded-xl border bg-card", className)}>
      <header className="border-b px-5 py-4">
        <h2 className="text-[15px] font-semibold">{title}</h2>
        {description && <p className="mt-0.5 text-[13px] text-muted-foreground">{description}</p>}
      </header>
      {children}
    </section>
  );
}

export default async function OverviewPage() {
  const user = await requireUser();
  const firstName = user.name.split(/\s+/)[0];
  const overview = await getOverview(user.id, user);
  const hasRuns = overview.recentRuns.length > 0;

  return (
    <>
      <PageHeader title={`Welcome, ${firstName}`} description="Your whole workspace at a glance." />

      <div className="mt-8 grid gap-6">
        <StatRow columns={5}>
          <StatTile label="Courses" value={overview.courseCount} />
          <StatTile label="Assignments" value={overview.assignmentCount} />
          <StatTile label="Submissions" value={overview.submissionCount} />
          <StatTile label="Pairs analyzed" value={overview.pairCount.toLocaleString("en-GB")} detail="In each latest run" />
          <StatTile
            label="High-risk pairs"
            value={overview.highCount}
            tone={overview.highCount > 0 ? "high" : undefined}
            detail={`Score ${formatPercent(user.highThreshold)} or more`}
          />
        </StatRow>

        {!hasRuns ? (
          <GettingStarted hasCourses={overview.courseCount > 0} />
        ) : (
          <>
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
              <Panel title="Score distribution" description="Every pair in each assignment's latest run, by score.">
                <div className="flex flex-1 flex-col px-3 pt-4 pb-3">
                  <ScoreHistogram bins={scoreHistogram(overview.scores)} />
                  <p className="px-2 pt-1 text-center text-[11px] text-muted-foreground">Score (%)</p>
                </div>
              </Panel>

              <Panel
                title="Most flagged pairs"
                description={`High or Suspicious in a latest run (from ${formatPercent(user.suspiciousThreshold)}).`}
              >
                {overview.topPairs.length === 0 ? (
                  <p className="px-5 py-8 text-[14px] text-muted-foreground">
                    Nothing flagged. No pair in your latest runs scores {formatPercent(user.suspiciousThreshold)} or more.
                  </p>
                ) : (
                  <ul className="divide-y">
                    {overview.topPairs.map((pair) => (
                      <li key={pair.id}>
                        <Link
                          href={`/runs/${pair.runId}/pairs/${pair.id}`}
                          className="group flex items-center gap-3 px-5 py-3 transition-colors hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:outline-none"
                        >
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-1.5 truncate text-[14px] font-medium">
                              <span className="truncate">
                                {pair.docALabel} <span className="font-normal text-muted-foreground">↔</span>{" "}
                                {pair.docBLabel}
                              </span>
                              {isReferencePair(pair) && (
                                <BookMarked
                                  className="size-3.5 shrink-0 text-muted-foreground"
                                  aria-label="Against a reference"
                                />
                              )}
                            </span>
                            <span className="block truncate text-[12px] text-muted-foreground">{pair.assignmentTitle}</span>
                          </span>
                          <span className="tabular font-mono text-[14px] font-medium">{formatPercent(pair.score)}</span>
                          <RiskBadge level={riskLevel(pair.score, user)} />
                          <ChevronRight
                            className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                            aria-hidden="true"
                          />
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </Panel>
            </div>

            <Panel title="Recent runs">
              <ul className="divide-y">
                {overview.recentRuns.map((run) => (
                  <li key={run.id}>
                    <Link
                      href={`/runs/${run.id}`}
                      className="group flex flex-wrap items-center gap-x-5 gap-y-1 px-5 py-3 transition-colors hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:outline-none"
                    >
                      <span className="min-w-48 flex-1">
                        <span className="block truncate text-[14px] font-medium">{run.assignment.title}</span>
                        <span className="block text-[12px] text-muted-foreground">
                          {formatDateTime(run.createdAt)} · {plural(run.pairCount, "pair")}
                        </span>
                      </span>
                      {run.outdated && <OutdatedBadge className="h-5" />}
                      <span className="text-[13px] text-muted-foreground">
                        <span className="tabular font-mono text-foreground">{run.highCount}</span> High
                      </span>
                      <span className="text-[13px] text-muted-foreground">
                        Highest <span className="tabular font-mono text-foreground">{formatPercent(run.maxScore)}</span>
                      </span>
                      <ChevronRight
                        className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </Panel>
          </>
        )}
      </div>
    </>
  );
}
