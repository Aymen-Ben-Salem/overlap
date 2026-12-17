"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { deleteRun, runAnalysis } from "@/lib/runs";

const ASSIGNMENT_GONE = "This assignment no longer exists. Reload the page.";
const RUN_GONE = "This run no longer exists. Reload the page.";

/** Run the analysis on an assignment and save the run. Every page with run data is refreshed. */
export async function runAnalysisAction(assignmentId: string): Promise<{ runId: string } | { error: string }> {
  const user = await requireUser();
  const result = await runAnalysis(user.id, String(assignmentId));
  if (!result) return { error: ASSIGNMENT_GONE };
  if (!result.ok) return { error: result.message };
  // The overview, the course's assignment list and the assignment all show runs.
  revalidatePath("/", "layout");
  return { runId: result.runId };
}

/**
 * Delete a run. From the run's own page (`leavePage`), go back to the
 * assignment's history, since the page no longer exists.
 */
export async function deleteRunAction(runId: string, leavePage: boolean): Promise<{ error: string } | void> {
  const user = await requireUser();
  const assignmentId = await deleteRun(user.id, String(runId));
  if (!assignmentId) return { error: RUN_GONE };
  revalidatePath("/", "layout");
  if (leavePage) redirect(`/assignments/${assignmentId}?tab=history`);
}
