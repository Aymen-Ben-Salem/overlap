import { ConfirmDelete } from "@/components/confirm-delete";
import { plural } from "@/lib/format";
import { deleteAssignmentAction } from "./actions";

/** Delete an assignment, naming the documents and runs that go with it. */
export function DeleteAssignment({
  assignment,
  iconOnly = false,
}: {
  assignment: { id: string; title: string; submissionCount: number; referenceCount: number; runCount: number };
  iconOnly?: boolean;
}) {
  const { submissionCount, referenceCount, runCount } = assignment;
  const description =
    submissionCount + referenceCount + runCount === 0
      ? `“${assignment.title}” is empty, so nothing else goes with it.`
      : `This also deletes its ${plural(submissionCount, "submission")}, ${plural(referenceCount, "reference")} and ${plural(runCount, "analysis run")}. This can't be undone.`;
  return (
    <ConfirmDelete
      title={`Delete ${assignment.title}?`}
      description={description}
      action={deleteAssignmentAction.bind(null, assignment.id)}
      doneMessage="Assignment deleted."
      label={iconOnly ? `Delete ${assignment.title}` : "Delete assignment"}
      iconOnly={iconOnly}
    />
  );
}
