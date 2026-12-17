import { redirect } from "next/navigation";
import { Wordmark } from "@/components/brand";
import { getCurrentUser } from "@/lib/auth";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  // Already logged in: the auth pages have nothing to offer.
  if (await getCurrentUser()) redirect("/");

  return (
    <div className="grid min-h-svh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <main className="flex flex-col px-6 py-8 sm:px-10">
        <Wordmark />
        <div className="flex flex-1 items-center justify-center py-12">
          <div className="w-full max-w-sm">{children}</div>
        </div>
        <p className="text-[13px] text-muted-foreground">
          Runs on this machine. Student work never leaves it.
        </p>
      </main>
      <AuthAside />
    </div>
  );
}

/**
 * The right-hand panel: a still specimen of what Overlap does, two passages
 * with the shared text marked. Decorative, so hidden from screen readers.
 */
function AuthAside() {
  return (
    <aside
      aria-hidden="true"
      className="relative hidden overflow-hidden border-l bg-sidebar lg:flex lg:flex-col lg:justify-center lg:px-14 xl:px-20"
    >
      <p className="mb-8 font-mono text-[12px] uppercase tracking-[0.14em] text-muted-foreground">
        Pair 1 of 435 · Score 72%
      </p>
      <div className="grid max-w-xl gap-5">
        <Specimen
          name="Student A"
          before="The French Revolution began in 1789, and "
          shared="its causes were as much economic as they were political, rooted in a fiscal crisis the monarchy could not solve"
          after=" without the support of the nobility."
        />
        <Specimen
          name="Student B"
          before="Historians still argue about the origins, but "
          shared="its causes were as much economic as they were political, rooted in a fiscal crisis the monarchy could not solve"
          after=", which pushed Louis XVI to call the Estates-General."
          offset
        />
      </div>
    </aside>
  );
}

function Specimen({
  name,
  before,
  shared,
  after,
  offset,
}: {
  name: string;
  before: string;
  shared: string;
  after: string;
  offset?: boolean;
}) {
  return (
    <figure className={`rounded-lg border bg-card p-6 shadow-[0_1px_0_rgba(16,41,45,0.04)] ${offset ? "ml-10" : "mr-10"}`}>
      <figcaption className="mb-3 text-[13px] font-medium text-muted-foreground">{name}</figcaption>
      <p className="text-[15px] leading-7 text-foreground/85">
        {before}
        <mark className="rounded-[3px] bg-primary/10 px-0.5 text-foreground shadow-[inset_0_-2px_0_var(--primary)]">
          {shared}
        </mark>
        {after}
      </p>
    </figure>
  );
}
