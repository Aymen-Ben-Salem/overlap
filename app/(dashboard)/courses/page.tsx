import type { Metadata } from "next";
import { BookOpen } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Courses" };

export default async function CoursesPage() {
  await requireUser();

  return (
    <>
      <PageHeader title="Courses" description="Each course holds the assignments you check for one class." />
      <EmptyState
        className="mt-8"
        icon={BookOpen}
        title="No courses yet"
        description="Each class you teach gets a course. Its assignments, submissions and results live inside it, with their counts shown here."
      />
    </>
  );
}
