import "server-only";
import { analyze, riskLevel, type RiskThresholds } from "@/lib/analysis";
import { db } from "@/lib/db";
import type { Prisma } from "@/lib/generated/prisma/client";
import type { DocumentKind } from "@/lib/generated/prisma/enums";

/**
 * Analysis runs and their pairs. A run is a frozen snapshot: its pairs keep
 * the labels and kinds the documents had when it ran. Ownership goes through
 * run → assignment → course → user; someone else's run is "not found" (null).
 * The Risk Level is never stored: callers work it out from the score and the
 * user's current thresholds.
 */

const ownedBy = (userId: string) => ({ assignment: { course: { userId } } }) satisfies Prisma.AnalysisRunWhereInput;

export const MIN_SUBMISSIONS = 2;

/** The Outdated rule: a run older than the last change to its assignment's documents. */
export function isOutdated(runCreatedAt: Date, documentsChangedAt: Date): boolean {
  return runCreatedAt < documentsChangedAt;
}

export type RunAnalysisResult = { ok: true; runId: string } | { ok: false; message: string };

/**
 * Compare every document of the assignment and save the run with all its
 * pairs in one transaction. Also fills in each document's detected language.
 * Returns null when the assignment isn't the user's.
 */
export async function runAnalysis(userId: string, assignmentId: string): Promise<RunAnalysisResult | null> {
  // Taken before the documents are read: a document changed while the
  // analysis runs is newer than the run, so the run shows up as Outdated.
  const startedAt = new Date();
  const assignment = await db.assignment.findFirst({
    where: { id: assignmentId, course: { userId } },
    select: {
      documents: { select: { id: true, kind: true, label: true, text: true, language: true } },
    },
  });
  if (!assignment) return null;

  // Submissions first, so a submission ↔ reference pair always has the reference as B.
  const documents = [...assignment.documents].sort(
    (x, y) => Number(x.kind === "REFERENCE") - Number(y.kind === "REFERENCE") || x.label.localeCompare(y.label),
  );
  const submissionCount = documents.filter((d) => d.kind === "SUBMISSION").length;
  if (submissionCount < MIN_SUBMISSIONS) {
    return { ok: false, message: `The analysis needs at least ${MIN_SUBMISSIONS} submissions to compare.` };
  }

  const result = analyze(
    documents.map((d) => ({ id: d.id, kind: d.kind === "SUBMISSION" ? "submission" : "reference", text: d.text })),
  );
  const byId = new Map(documents.map((d) => [d.id, d]));

  return db.$transaction(async (tx) => {
    // Gone meanwhile (deleted with its course, say): nothing to save the run under.
    const stillExists = await tx.assignment.findFirst({
      where: { id: assignmentId, course: { userId } },
      select: { id: true },
    });
    if (!stillExists) return null;
    // A document deleted while the analysis ran can't be linked from a pair.
    const remaining = await tx.document.count({ where: { id: { in: [...byId.keys()] } } });
    if (remaining < byId.size) {
      return { ok: false, message: "A document was deleted while the analysis ran. Run it again." };
    }

    // Backfill languages. Not an edit by the teacher, so documentsChangedAt is left alone.
    for (const doc of result.documents) {
      if (byId.get(doc.id)?.language !== doc.language) {
        await tx.document.updateMany({ where: { id: doc.id, assignmentId }, data: { language: doc.language } });
      }
    }

    const run = await tx.analysisRun.create({
      data: {
        assignmentId,
        createdAt: startedAt,
        submissionCount,
        referenceCount: documents.length - submissionCount,
        pairCount: result.pairs.length,
        maxScore: result.pairs.reduce((max, p) => Math.max(max, p.score), 0),
      },
      select: { id: true },
    });
    await tx.pairResult.createMany({
      data: result.pairs.map((pair) => {
        const a = byId.get(pair.aId)!;
        const b = byId.get(pair.bId)!;
        return {
          runId: run.id,
          docAId: a.id,
          docBId: b.id,
          docALabel: a.label,
          docBLabel: b.label,
          docAKind: a.kind,
          docBKind: b.kind,
          containmentAB: pair.containmentAB,
          containmentBA: pair.containmentBA,
          score: pair.score,
          topicSimilarity: pair.topicSimilarity,
        };
      }),
    });
    return { ok: true, runId: run.id };
  });
}

/** A pair as the results table, the heatmap and the CSV read it. */
export type PairRow = {
  id: string;
  docAId: string | null;
  docBId: string | null;
  docALabel: string;
  docBLabel: string;
  docAKind: DocumentKind;
  docBKind: DocumentKind;
  containmentAB: number;
  containmentBA: number;
  score: number;
  topicSimilarity: number;
};

const PAIR_SELECT = {
  id: true,
  docAId: true,
  docBId: true,
  docALabel: true,
  docBLabel: true,
  docAKind: true,
  docBKind: true,
  containmentAB: true,
  containmentBA: true,
  score: true,
  topicSimilarity: true,
} satisfies Prisma.PairResultSelect;

export type RunSummary = {
  id: string;
  createdAt: Date;
  submissionCount: number;
  referenceCount: number;
  pairCount: number;
  maxScore: number;
};

export type RunDetail = RunSummary & {
  /** Documents changed after this run, so its results may no longer match them. */
  outdated: boolean;
  /** Whether this is the assignment's newest run. */
  latest: boolean;
  assignment: { id: string; title: string; course: { id: string; name: string } };
  /** Highest score first. */
  pairs: PairRow[];
};

const SUMMARY_SELECT = {
  id: true,
  createdAt: true,
  submissionCount: true,
  referenceCount: true,
  pairCount: true,
  maxScore: true,
} satisfies Prisma.AnalysisRunSelect;

/** One run with all its pairs, or null when it isn't the user's. */
export async function getRun(userId: string, runId: string): Promise<RunDetail | null> {
  const run = await db.analysisRun.findFirst({
    where: { ...ownedBy(userId), id: runId },
    select: {
      ...SUMMARY_SELECT,
      assignment: {
        select: {
          id: true,
          title: true,
          documentsChangedAt: true,
          course: { select: { id: true, name: true } },
          runs: { orderBy: { createdAt: "desc" }, take: 1, select: { id: true } },
        },
      },
      pairs: { orderBy: [{ score: "desc" }, { topicSimilarity: "desc" }], select: PAIR_SELECT },
    },
  });
  if (!run) return null;
  const { documentsChangedAt, runs, ...assignment } = run.assignment;
  return {
    ...run,
    assignment,
    outdated: isOutdated(run.createdAt, documentsChangedAt),
    latest: runs[0]?.id === run.id,
  };
}

export type RunListItem = RunSummary & { highCount: number; suspiciousCount: number; outdated: boolean };

/**
 * Count each run's pairs at or above a score. "At or above" is riskLevel's
 * boundary rule: a score exactly on a threshold falls into the higher level.
 */
async function countAtLeast(runIds: string[], score: number): Promise<Map<string, number>> {
  const rows = await db.pairResult.groupBy({
    by: ["runId"],
    where: { runId: { in: runIds }, score: { gte: score } },
    _count: { _all: true },
  });
  return new Map(rows.map((row) => [row.runId, row._count._all]));
}

/** High and Suspicious counts per run, under the current thresholds. */
async function riskCounts(runIds: string[], thresholds: RiskThresholds) {
  const [high, flagged] = await Promise.all([
    countAtLeast(runIds, thresholds.highThreshold),
    countAtLeast(runIds, thresholds.suspiciousThreshold),
  ]);
  return (runId: string) => {
    const highCount = high.get(runId) ?? 0;
    return { highCount, suspiciousCount: (flagged.get(runId) ?? 0) - highCount };
  };
}

/** An assignment's runs, newest first, with their summary numbers. */
export async function listRuns(
  userId: string,
  assignmentId: string,
  thresholds: RiskThresholds,
): Promise<RunListItem[]> {
  const runs = await db.analysisRun.findMany({
    where: { ...ownedBy(userId), assignmentId },
    orderBy: { createdAt: "desc" },
    select: { ...SUMMARY_SELECT, assignment: { select: { documentsChangedAt: true } } },
  });
  const counts = await riskCounts(
    runs.map((r) => r.id),
    thresholds,
  );
  return runs.map(({ assignment, ...run }) => ({
    ...run,
    ...counts(run.id),
    outdated: isOutdated(run.createdAt, assignment.documentsChangedAt),
  }));
}

/** Delete a run with its pairs. Returns its assignment id, or null when it isn't the user's. */
export async function deleteRun(userId: string, runId: string): Promise<string | null> {
  const run = await db.analysisRun.findFirst({ where: { ...ownedBy(userId), id: runId }, select: { assignmentId: true } });
  if (!run) return null;
  await db.analysisRun.deleteMany({ where: { id: runId } });
  return run.assignmentId;
}

export type PairDetail = PairRow & {
  run: { id: string; createdAt: Date; assignment: { id: string; title: string } };
  /** The documents' current text and word count, or null for one deleted since the run. */
  docA: { text: string; wordCount: number } | null;
  docB: { text: string; wordCount: number } | null;
};

/** One pair of a run with both documents' text, or null when it isn't the user's. */
export async function getPair(userId: string, runId: string, pairId: string): Promise<PairDetail | null> {
  const pair = await db.pairResult.findFirst({
    where: { id: pairId, runId, run: ownedBy(userId) },
    select: {
      ...PAIR_SELECT,
      docA: { select: { text: true, wordCount: true } },
      docB: { select: { text: true, wordCount: true } },
      run: { select: { id: true, createdAt: true, assignment: { select: { id: true, title: true } } } },
    },
  });
  if (!pair) return null;
  return pair;
}

export type FlaggedPair = PairRow & { runId: string; assignmentTitle: string };
export type RecentRun = RunSummary & { assignment: { id: string; title: string }; highCount: number; outdated: boolean };

export type Overview = {
  courseCount: number;
  assignmentCount: number;
  submissionCount: number;
  /** Pairs in each assignment's latest run. */
  pairCount: number;
  highCount: number;
  /** Every pair's score, across each assignment's latest run. */
  scores: number[];
  /** Highest scores first, at or above the Suspicious threshold. */
  topPairs: FlaggedPair[];
  recentRuns: RecentRun[];
};

const TOP_PAIRS = 8;
const RECENT_RUNS = 6;

/** The whole workspace at a glance, for the Overview page. */
export async function getOverview(userId: string, thresholds: RiskThresholds): Promise<Overview> {
  const [courseCount, assignments, submissionCount, recent] = await Promise.all([
    db.course.count({ where: { userId } }),
    db.assignment.findMany({
      where: { course: { userId } },
      select: { runs: { orderBy: { createdAt: "desc" }, take: 1, select: { id: true } } },
    }),
    db.document.count({ where: { kind: "SUBMISSION", assignment: { course: { userId } } } }),
    db.analysisRun.findMany({
      where: ownedBy(userId),
      orderBy: { createdAt: "desc" },
      take: RECENT_RUNS,
      select: {
        ...SUMMARY_SELECT,
        assignment: { select: { id: true, title: true, documentsChangedAt: true } },
      },
    }),
  ]);

  const latestIds = assignments.flatMap((a) => a.runs.map((r) => r.id));
  const [scores, topPairs, counts] = await Promise.all([
    db.pairResult.findMany({ where: { runId: { in: latestIds } }, select: { score: true } }),
    db.pairResult.findMany({
      where: { runId: { in: latestIds }, score: { gte: thresholds.suspiciousThreshold } },
      orderBy: [{ score: "desc" }, { topicSimilarity: "desc" }],
      take: TOP_PAIRS,
      select: { ...PAIR_SELECT, runId: true, run: { select: { assignment: { select: { title: true } } } } },
    }),
    riskCounts(
      recent.map((r) => r.id),
      thresholds,
    ),
  ]);

  return {
    courseCount,
    assignmentCount: assignments.length,
    submissionCount,
    pairCount: scores.length,
    highCount: scores.filter((s) => riskLevel(s.score, thresholds) === "high").length,
    scores: scores.map((s) => s.score),
    topPairs: topPairs.map(({ run, ...pair }) => ({ ...pair, assignmentTitle: run.assignment.title })),
    recentRuns: recent.map(({ assignment, ...run }) => ({
      ...run,
      assignment: { id: assignment.id, title: assignment.title },
      highCount: counts(run.id).highCount,
      outdated: isOutdated(run.createdAt, assignment.documentsChangedAt),
    })),
  };
}
