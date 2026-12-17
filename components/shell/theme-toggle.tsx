"use client";

import { useOptimistic, useTransition } from "react";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { setThemeAction } from "@/app/(dashboard)/actions";

/**
 * Flips the class on <html> at once, then saves the choice to the account.
 * The saved value is what the server renders on the next page load.
 */
export function ThemeToggle({ theme }: { theme: "light" | "dark" }) {
  const [optimisticTheme, setOptimisticTheme] = useOptimistic(theme);
  const [, startTransition] = useTransition();
  const next = optimisticTheme === "dark" ? "light" : "dark";
  const label = next === "dark" ? "Switch to dark theme" : "Switch to light theme";

  function toggle() {
    document.documentElement.classList.toggle("dark", next === "dark");
    startTransition(async () => {
      setOptimisticTheme(next);
      await setThemeAction(next);
    });
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="ghost" size="icon" onClick={toggle} aria-label={label}>
          {optimisticTheme === "dark" ? <Sun /> : <Moon />}
        </Button>
      </TooltipTrigger>
      <TooltipContent side="top">{label}</TooltipContent>
    </Tooltip>
  );
}
