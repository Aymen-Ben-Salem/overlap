import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { ConfirmDelete } from "@/components/confirm-delete";
import { PageHeader } from "@/components/page-header";
import { requireUser } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
import { getRun } from "@/lib/runs";
import { deleteRunAction } from "../actions";
import { RunResults } from "../run-results";

export async function generateMetadata(props: PageProps<"/runs/[runId]">): Promise<Metadata> {
  const user = await requireUser();
  const run = await getRun(user.id, (await props.params).runId);
  return { title: run ? `Run of ${formatDateTime(run.createdAt)}` : "Run not found" };
}

/** One run, exactly as it was saved: its pairs keep the names they had then. */
export default async function RunPage(props: PageProps<"/runs/[runId]">) {
  const { runId } = await props.params;
  const user = await requireUser();
  const run = await getRun(user.id, runId);
  if (!run) notFound();

  return (
    <>
      <PageHeader
        eyebrow={
          <Link
            href={`/assignments/${run.assignment.id}?tab=history`}
            className="inline-flex items-center gap-1 rounded-sm hover:text-foreground"
          >
            <ChevronLeft className="size-3.5" aria-hidden="true" />
            {run.assignment.title}
          </Link>
        }
        title={run.latest ? "Latest run" : "Past run"}
        description={
          run.latest
            ? "The assignment's most recent analysis."
            : "Results exactly as they were when this run was made. Newer runs are in the assignment's history."
        }
        actions={
          <ConfirmDelete
            title={`Delete the run of ${formatDateTime(run.createdAt)}?`}
            description="Its results and scores go for good. The documents stay, and you can run the analysis again at any time."
            action={deleteRunAction.bind(null, run.id, true)}
            doneMessage="Run deleted."
            label="Delete run"
          />
        }
      />
      <div className="mt-6">
        <RunResults run={run} thresholds={user} />
      </div>
    </>
  );
}
