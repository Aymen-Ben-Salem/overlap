"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Play } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { runAnalysisAction } from "./actions";

/**
 * Runs the analysis, then shows the new results. Disabled, saying why, until
 * the assignment has the 2 submissions it needs.
 */
export function RunAnalysisButton({
  assignmentId,
  submissionCount,
  minimum,
}: {
  assignmentId: string;
  submissionCount: number;
  minimum: number;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function run() {
    startTransition(async () => {
      const result = await runAnalysisAction(assignmentId);
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      toast.success("Analysis complete.");
      router.push(`/assignments/${assignmentId}?tab=results`, { scroll: false });
    });
  }

  if (submissionCount < minimum) {
    const missing = minimum - submissionCount;
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          {/* A disabled button gets no pointer or focus events, so the span carries the tooltip. */}
          <span tabIndex={0} className="rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <Button disabled>
              <Play aria-hidden="true" />
              Run analysis
            </Button>
          </span>
        </TooltipTrigger>
        <TooltipContent>
          Needs at least {minimum} submissions to compare. Add {missing} more.
        </TooltipContent>
      </Tooltip>
    );
  }

  return (
    <Button onClick={run} disabled={pending}>
      {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Play aria-hidden="true" />}
      {pending ? "Analyzing…" : "Run analysis"}
    </Button>
  );
}
