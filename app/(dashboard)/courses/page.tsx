import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, Pencil, Plus } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireUser } from "@/lib/auth";
import { listCourses } from "@/lib/courses";
import { createCourseAction, updateCourseAction } from "./actions";
import { CourseFormDialog } from "./course-form-dialog";
import { DeleteCourse } from "./delete-course";

export const metadata: Metadata = { title: "Courses" };

export default async function CoursesPage() {
  const user = await requireUser();
  const courses = await listCourses(user.id);

  const newCourse = (
    <CourseFormDialog
      action={createCourseAction}
      trigger={
        <Button>
          <Plus aria-hidden="true" />
          New course
        </Button>
      }
    />
  );

  return (
    <>
      <PageHeader
        title="Courses"
        description="Each course holds the assignments you check for one class."
        actions={courses.length > 0 && newCourse}
      />
      {courses.length === 0 ? (
        <EmptyState
          className="mt-8"
          icon={BookOpen}
          title="No courses yet"
          description="Each class you teach gets a course. Its assignments, submissions and results live inside it, with their counts shown here."
          action={newCourse}
        />
      ) : (
        <div className="mt-8 rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-5">Course</TableHead>
                <TableHead className="text-right">Assignments</TableHead>
                <TableHead className="text-right">Submissions</TableHead>
                <TableHead className="w-24 pr-5">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {courses.map((course) => (
                <TableRow key={course.id}>
                  <TableCell className="w-full max-w-0 py-3.5 pl-5 whitespace-normal">
                    <Link
                      href={`/courses/${course.id}`}
                      className="rounded-sm text-[15px] font-medium underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {course.name}
                    </Link>
                    {(course.code || course.description) && (
                      <p className="mt-0.5 truncate text-[13px] text-muted-foreground">
                        {[course.code, course.description].filter(Boolean).join(" · ")}
                      </p>
                    )}
                  </TableCell>
                  <TableCell className="text-right font-mono tabular-nums">{course.assignmentCount}</TableCell>
                  <TableCell className="text-right font-mono tabular-nums">{course.submissionCount}</TableCell>
                  <TableCell className="pr-5">
                    <div className="flex justify-end gap-0.5">
                      <CourseFormDialog
                        action={updateCourseAction.bind(null, course.id)}
                        course={course}
                        trigger={
                          <Button variant="ghost" size="icon-sm" aria-label={`Edit ${course.name}`} title="Edit">
                            <Pencil aria-hidden="true" />
                          </Button>
                        }
                      />
                      <DeleteCourse course={course} iconOnly />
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
