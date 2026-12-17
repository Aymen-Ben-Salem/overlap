import Link from "next/link";
import { SearchX } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";

/**
 * Shown for a course, assignment or document that doesn't exist, and for one
 * that belongs to another teacher: the two are deliberately indistinguishable.
 */
export default function NotFound() {
  return (
    <EmptyState
      icon={SearchX}
      title="Not found"
      description="This page doesn't exist, or it was deleted. Your courses are all listed on the Courses page."
      action={
        <Button asChild>
          <Link href="/courses">Go to courses</Link>
        </Button>
      }
    />
  );
}
