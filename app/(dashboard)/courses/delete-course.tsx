import { ConfirmDelete } from "@/components/confirm-delete";
import type { CourseSummary } from "@/lib/courses";
import { plural } from "@/lib/format";
import { deleteCourseAction } from "./actions";

/** What goes with a course, spelled out: "its 2 assignments, 31 submissions, ...". */
export function DeleteCourse({ course, iconOnly = false }: { course: CourseSummary; iconOnly?: boolean }) {
  const parts = [
    plural(course.assignmentCount, "assignment"),
    plural(course.submissionCount, "submission"),
    plural(course.referenceCount, "reference"),
    plural(course.runCount, "analysis run"),
  ];
  const description =
    course.assignmentCount === 0
      ? `“${course.name}” has no assignments, so nothing else goes with it.`
      : `This also deletes its ${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}. This can't be undone.`;
  return (
    <ConfirmDelete
      title={`Delete ${course.name}?`}
      description={description}
      action={deleteCourseAction.bind(null, course.id)}
      doneMessage="Course deleted."
      label={iconOnly ? `Delete ${course.name}` : "Delete course"}
      iconOnly={iconOnly}
    />
  );
}
