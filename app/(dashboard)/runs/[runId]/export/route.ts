import { requireUser } from "@/lib/auth";
import { resultsCsv } from "@/lib/results";
import { getRun } from "@/lib/runs";

/** "Essay 3 – Phones in the classroom" → "essay-3-phones-in-the-classroom". */
function slug(text: string): string {
  return (
    text
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 60) || "results"
  );
}

/** A run's pairs as a CSV file, with Risk Levels from the current thresholds. */
export async function GET(_request: Request, ctx: RouteContext<"/runs/[runId]/export">) {
  const { runId } = await ctx.params;
  const user = await requireUser();
  const run = await getRun(user.id, runId);
  if (!run) return new Response("Run not found.", { status: 404 });

  // The server's local date, "2026-12-18", as the teacher sees it in the dashboard.
  const date = run.createdAt.toLocaleDateString("en-CA");
  const filename = `overlap-${slug(run.assignment.title)}-${date}.csv`;
  // The byte-order mark makes Excel read the file as UTF-8 (accents, arrows).
  return new Response(`\uFEFF${resultsCsv(run.pairs, user)}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
