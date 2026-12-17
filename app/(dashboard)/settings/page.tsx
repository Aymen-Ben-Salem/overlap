import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { requireUser } from "@/lib/auth";
import { toPercent } from "@/lib/thresholds";
import { NameForm, PasswordForm } from "./account-forms";
import { ThemeForm } from "./theme-form";
import { ThresholdsForm } from "./thresholds-form";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await requireUser();

  return (
    <>
      <PageHeader title="Settings" description="How strict the flags are, how the dashboard looks, and your account." />
      <div className="divide-y">
        <SettingsSection
          id="thresholds"
          title="Risk thresholds"
          description="A pair's Score decides its Risk Level. Changing these relabels every result straight away, with no need to run the analysis again."
        >
          <ThresholdsForm high={toPercent(user.highThreshold)} suspicious={toPercent(user.suspiciousThreshold)} />
        </SettingsSection>
        <SettingsSection id="appearance" title="Theme" description="Saved to your account, so it follows you to any browser.">
          <ThemeForm theme={user.theme} />
        </SettingsSection>
        <SettingsSection id="profile" title="Profile" description="The name shown in the sidebar.">
          <NameForm name={user.name} email={user.email} />
        </SettingsSection>
        <SettingsSection id="password" title="Password" description="You stay logged in on this browser after changing it.">
          <PasswordForm />
        </SettingsSection>
      </div>
    </>
  );
}

function SettingsSection({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section aria-labelledby={`${id}-title`} className="grid gap-6 py-9 lg:grid-cols-[minmax(0,17rem)_minmax(0,1fr)] lg:gap-12">
      <div>
        <h2 id={`${id}-title`} className="text-[16px] font-semibold">
          {title}
        </h2>
        <p className="mt-1.5 text-[14px] leading-6 text-muted-foreground">{description}</p>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}
