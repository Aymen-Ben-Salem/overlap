import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, FileStack, Pencil, Plus } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { RiskBadge } from "@/components/risk-badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { riskLevel } from "@/lib/analysis";
import { listAssignments } from "@/lib/assignments";
import { requireUser } from "@/lib/auth";
import { getCourse } from "@/lib/courses";
import { formatDate, toDateInput } from "@/lib/format";
import { MAX_DOCUMENTS } from "@/lib/limits";
import { createAssignmentAction, updateAssignmentAction } from "../../assignments/actions";
import { AssignmentFormDialog } from "../../assignments/assignment-form-dialog";
import { DeleteAssignment } from "../../assignments/delete-assignment";
import { updateCourseAction } from "../actions";
import { CourseFormDialog } from "../course-form-dialog";
import { DeleteCourse } from "../delete-course";

export async function generateMetadata(props: PageProps<"/courses/[courseId]">): Promise<Metadata> {
  const user = await requireUser();
  const course = await getCourse(user.id, (await props.params).courseId);
  return { title: course?.name ?? "Course not found" };
}

export default async function CoursePage(props: PageProps<"/courses/[courseId]">) {
  const { courseId } = await props.params;
  const user = await requireUser();
  const [course, assignments] = await Promise.all([getCourse(user.id, courseId), listAssignments(user.id, courseId)]);
  if (!course) notFound();

  const newAssignment = (
    <AssignmentFormDialog
      action={createAssignmentAction.bind(null, course.id)}
      trigger={
        <Button>
          <Plus aria-hidden="true" />
          New assignment
        </Button>
      }
    />
  );

  return (
    <>
      <PageHeader
        eyebrow={
          <Link href="/courses" className="inline-flex items-center gap-1 rounded-sm hover:text-foreground">
            <ChevronLeft className="size-3.5" aria-hidden="true" />
            Courses
          </Link>
        }
        title={
          <>
            {course.name}
            {course.code && <span className="ml-3 font-mono text-[15px] font-normal text-muted-foreground">{course.code}</span>}
          </>
        }
        description={course.description ?? undefined}
        actions={
          <>
            <CourseFormDialog
              action={updateCourseAction.bind(null, course.id)}
              course={course}
              trigger={
                <Button variant="outline">
                  <Pencil aria-hidden="true" />
                  Edit
                </Button>
              }
            />
            <DeleteCourse course={course} />
            {assignments.length > 0 && newAssignment}
          </>
        }
      />

      {assignments.length === 0 ? (
        <EmptyState
          className="mt-8"
          icon={FileStack}
          title="No assignments yet"
          description={`An assignment is one piece of coursework. Add one, then upload up to ${MAX_DOCUMENTS.SUBMISSION} submissions to compare.`}
          action={newAssignment}
        />
      ) : (
        <div className="mt-8 rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-5">Assignment</TableHead>
                <TableHead className="text-right">Submissions</TableHead>
                <TableHead>Last analysis</TableHead>
                <TableHead>Highest risk</TableHead>
                <TableHead className="w-24 pr-5">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {assignments.map((assignment) => (
                <TableRow key={assignment.id}>
                  <TableCell className="w-full max-w-0 py-3.5 pl-5 whitespace-normal">
                    <Link
                      href={`/assignments/${assignment.id}`}
                      className="rounded-sm text-[15px] font-medium underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {assignment.title}
                    </Link>
                    {assignment.dueDate && (
                      <p className="mt-0.5 text-[13px] text-muted-foreground">
                        Due {formatDate(assignment.dueDate, { utc: true })}
                      </p>
                    )}
                  </TableCell>
                  <TableCell className="text-right font-mono tabular-nums">{assignment.submissionCount}</TableCell>
                  <TableCell className="text-[13px]">
                    {assignment.latestRun ? (
                      <span className="flex flex-wrap items-center gap-2">
                        {formatDate(assignment.latestRun.createdAt)}
                        {assignment.latestRun.outdated && (
                          <span className="rounded-full border px-2 py-0.5 text-[12px] text-muted-foreground">Outdated</span>
                        )}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">Not run yet</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {assignment.latestRun ? (
                      <RiskBadge level={riskLevel(assignment.latestRun.maxScore, user)} />
                    ) : (
                      <span className="text-[13px] text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell className="pr-5">
                    <div className="flex justify-end gap-0.5">
                      <AssignmentFormDialog
                        action={updateAssignmentAction.bind(null, assignment.id)}
                        assignment={{ ...assignment, dueDate: toDateInput(assignment.dueDate) }}
                        trigger={
                          <Button variant="ghost" size="icon-sm" aria-label={`Edit ${assignment.title}`} title="Edit">
                            <Pencil aria-hidden="true" />
                          </Button>
                        }
                      />
                      <DeleteAssignment assignment={assignment} iconOnly />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </>
  );
}
