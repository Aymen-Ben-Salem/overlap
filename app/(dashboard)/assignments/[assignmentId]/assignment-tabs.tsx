"use client";

import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { TabName } from "./tabs";

/**
 * The assignment's four tabs. The panels are rendered on the server; this
 * only switches between them and keeps ?tab= in the URL, so a reload, the
 * back button or a link to a document lands on the same tab.
 */
export function AssignmentTabs({
  initial,
  panels,
}: {
  initial: TabName;
  panels: { value: TabName; label: string; count?: number; content: React.ReactNode }[];
}) {
  const [tab, setTab] = useState<string>(initial);

  function select(value: string) {
    setTab(value);
    const url = new URL(window.location.href);
    url.searchParams.set("tab", value);
    url.searchParams.delete("doc");
    window.history.replaceState(null, "", url);
  }

  return (
    <Tabs value={tab} onValueChange={select} className="mt-6 gap-6">
      <TabsList variant="line" className="h-auto w-full justify-start gap-4 border-b pb-0 sm:gap-6">
        {panels.map(({ value, label, count }) => (
          <TabsTrigger key={value} value={value} className="flex-none px-0.5 pb-2.5 text-[14px]">
            {label}
            {count !== undefined && (
              <span className="font-mono text-[12px] tabular-nums text-muted-foreground">{count}</span>
            )}
          </TabsTrigger>
        ))}
      </TabsList>
      {panels.map(({ value, content }) => (
        <TabsContent key={value} value={value}>
          {content}
        </TabsContent>
      ))}
    </Tabs>
  );
}
