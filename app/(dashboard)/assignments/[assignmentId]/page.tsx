import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, History, Pencil, Play } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { getAssignment } from "@/lib/assignments";
import { requireUser } from "@/lib/auth";
import { getDocument } from "@/lib/documents/store";
import { formatDate, plural, toDateInput } from "@/lib/format";
import { updateAssignmentAction } from "../actions";
import { AssignmentFormDialog } from "../assignment-form-dialog";
import { DeleteAssignment } from "../delete-assignment";
import { AssignmentTabs } from "./assignment-tabs";
import { DocumentViewer } from "./document-dialogs";
import { DocumentsPanel } from "./documents-panel";
import { parseTab } from "./tabs";

const LANGUAGE_NAMES = { en: "English", fr: "French" } as const;

export async function generateMetadata(props: PageProps<"/assignments/[assignmentId]">): Promise<Metadata> {
  const user = await requireUser();
  const assignment = await getAssignment(user.id, (await props.params).assignmentId);
  return { title: assignment?.title ?? "Assignment not found" };
}

export default async function AssignmentPage(props: PageProps<"/assignments/[assignmentId]">) {
  const { assignmentId } = await props.params;
  const searchParams = await props.searchParams;
  const user = await requireUser();
  const assignment = await getAssignment(user.id, assignmentId);
  if (!assignment) notFound();

  const tab = parseTab(searchParams.tab);
  // ?doc= opens one document's text, if it belongs to this assignment.
  const docId = typeof searchParams.doc === "string" ? searchParams.doc : null;
  const viewed = docId ? await getDocument(user.id, docId) : null;
  const shown = viewed?.assignmentId === assignment.id ? viewed : null;

  const counts = {
    id: assignment.id,
    title: assignment.title,
    submissionCount: assignment.submissions.length,
    referenceCount: assignment.references.length,
    runCount: assignment.runCount,
  };
  const enoughToCompare = assignment.submissions.length >= 2;

  return (
    <>
      <PageHeader
        eyebrow={
          <Link
            href={`/courses/${assignment.course.id}`}
            className="inline-flex items-center gap-1 rounded-sm hover:text-foreground"
          >
            <ChevronLeft className="size-3.5" aria-hidden="true" />
            {assignment.course.name}
          </Link>
        }
        title={assignment.title}
        description={
          [assignment.description, assignment.dueDate && `Due ${formatDate(assignment.dueDate, { utc: true })}`]
            .filter(Boolean)
            .join(" · ") || undefined
        }
        actions={
          <>
            <AssignmentFormDialog
              action={updateAssignmentAction.bind(null, assignment.id)}
              assignment={{ ...assignment, dueDate: toDateInput(assignment.dueDate) }}
              trigger={
                <Button variant="outline">
                  <Pencil aria-hidden="true" />
                  Edit
                </Button>
              }
            />
            <DeleteAssignment assignment={counts} />
          </>
        }
      />

      <AssignmentTabs
        initial={tab}
        panels={[
          {
            value: "submissions",
            label: "Submissions",
            count: assignment.submissions.length,
            content: (
              <DocumentsPanel
                assignmentId={assignment.id}
                kind="SUBMISSION"
                tab="submissions"
                documents={assignment.submissions}
              />
            ),
          },
          {
            value: "references",
            label: "References",
            count: assignment.references.length,
            content: (
              <DocumentsPanel
                assignmentId={assignment.id}
                kind="REFERENCE"
                tab="references"
                documents={assignment.references}
              />
            ),
          },
          {
            value: "results",
            label: "Results",
            content: (
              <EmptyState
                icon={Play}
                title="No results yet"
                description={
                  enoughToCompare
                    ? `Running the analysis compares all ${plural(assignment.submissions.length, "submission")} pair by pair, and each one against the references. The ranked pairs and a heatmap appear here.`
                    : "The analysis needs at least 2 submissions to compare. Upload them on the Submissions tab, then the ranked pairs appear here."
                }
              />
            ),
          },
          {
            value: "history",
            label: "History",
            count: assignment.runCount,
            content: (
              <EmptyState
                icon={History}
                title="No runs yet"
                description="Every time you run the analysis it is kept here with its date and summary, so you can see how results changed as submissions came in."
              />
            ),
          },
        ]}
      />

      {docId && !shown && (
        // Unknown, deleted, from another assignment or another teacher's: all just "not found".
        <DocumentViewer
          title="Document not found"
          meta="It may have been deleted. The documents of this assignment are listed in its tabs."
          text=""
        />
      )}
      {shown && (
        <DocumentViewer
          title={shown.label}
          meta={[
            shown.originalFilename ?? "Pasted text",
            plural(shown.wordCount, "word"),
            shown.language && LANGUAGE_NAMES[shown.language],
            `Added ${formatDate(shown.createdAt)}`,
          ]
            .filter(Boolean)
            .join(" · ")}
          text={shown.text}
        />
      )}
    </>
  );
}
