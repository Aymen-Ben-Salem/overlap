import Link from "next/link";
import { Wordmark } from "@/components/brand";
import { SidebarNav } from "@/components/shell/sidebar-nav";
import { ThemeToggle } from "@/components/shell/theme-toggle";
import { UserMenu } from "@/components/shell/user-menu";
import { requireUser } from "@/lib/auth";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();

  return (
    <div className="min-h-svh md:grid md:grid-cols-[240px_minmax(0,1fr)]">
      <aside className="sticky top-0 z-20 flex items-center gap-3 border-b bg-sidebar px-3 py-2 md:h-svh md:flex-col md:items-stretch md:gap-0 md:border-r md:border-b-0 md:px-3 md:py-4">
        <Link
          href="/"
          className="rounded-md px-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring md:mb-6 md:py-1"
        >
          <Wordmark />
        </Link>
        <div className="flex-1 md:flex-none">
          <SidebarNav />
        </div>
        <div className="flex items-center gap-1 md:mt-auto md:border-t md:pt-3">
          <UserMenu name={user.name} email={user.email} />
          <ThemeToggle theme={user.theme} />
        </div>
      </aside>
      <main className="min-w-0 px-5 py-8 sm:px-8 lg:px-12 lg:py-10">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
