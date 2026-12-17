import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, FileStack, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/page-header";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Overview" };

const STEPS = [
  {
    icon: BookOpen,
    title: "Create a course",
    body: "A course groups the assignments for one class, like “SPI2 – Software Engineering”.",
  },
  {
    icon: FileStack,
    title: "Upload submissions",
    body: "Drop in up to 40 essays as PDF, DOCX or TXT. Add known sources as references.",
  },
  {
    icon: Play,
    title: "Run the analysis",
    body: "Every pair is compared in about a second. Open a pair to see the copied passages.",
  },
] as const;

export default async function OverviewPage() {
  const user = await requireUser();
  const firstName = user.name.split(/\s+/)[0];

  return (
    <>
      <PageHeader title={`Welcome, ${firstName}`} description="Your whole workspace at a glance." />

      <section aria-labelledby="getting-started" className="mt-8 rounded-xl border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b px-6 py-5">
          <div>
            <h2 id="getting-started" className="text-[17px] font-semibold">
              Nothing to show yet
            </h2>
            <p className="mt-1 text-[15px] text-muted-foreground">
              Totals, score spread and the most flagged pairs appear here after your first analysis.
            </p>
          </div>
          <Button asChild>
            <Link href="/courses">
              Go to courses
              <ArrowRight data-icon="inline-end" aria-hidden="true" />
            </Link>
          </Button>
        </div>
        <ol className="grid divide-y md:grid-cols-3 md:divide-x md:divide-y-0">
          {STEPS.map(({ icon: Icon, title, body }, i) => (
            <li key={title} className="px-6 py-6">
              <div className="flex items-center gap-3">
                <span className="grid size-8 place-items-center rounded-md border bg-background text-primary">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <span className="font-mono text-[12px] text-muted-foreground">Step {i + 1}</span>
              </div>
              <h3 className="mt-4 text-[15px] font-semibold">{title}</h3>
              <p className="mt-1 text-[14px] leading-6 text-muted-foreground">{body}</p>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
