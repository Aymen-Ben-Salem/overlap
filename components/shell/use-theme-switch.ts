"use client";

import { useOptimistic, useTransition } from "react";
import type { Theme } from "@/lib/generated/prisma/enums";
import { setThemeAction } from "@/app/(dashboard)/actions";

/**
 * The one way the UI changes the theme. It flips the class on <html> at once,
 * then saves the choice to the account; the saved value is what the server
 * renders on the next page load. Used by the sidebar toggle and Settings.
 */
export function useThemeSwitch(saved: Theme): [Theme, (next: Theme) => void] {
  const [current, setCurrent] = useOptimistic(saved);
  const [, startTransition] = useTransition();

  function switchTo(next: Theme) {
    if (next === current) return;
    document.documentElement.classList.toggle("dark", next === "dark");
    startTransition(async () => {
      setCurrent(next);
      await setThemeAction(next);
    });
  }

  return [current, switchTo];
}
