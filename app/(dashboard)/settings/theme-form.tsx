"use client";

import { useOptimistic, useTransition } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { setThemeAction } from "../actions";

const OPTIONS = [
  { value: "light", label: "Light", swatch: ["#f7f9f8", "#fcfdfd", "#06525c"] },
  { value: "dark", label: "Dark", swatch: ["#0b1416", "#101c1e", "#6cc1c8"] },
] as const;

/** Saved the moment it is picked, like the toggle in the sidebar. */
export function ThemeForm({ theme }: { theme: "light" | "dark" }) {
  const [current, setCurrent] = useOptimistic(theme);
  const [, startTransition] = useTransition();

  function pick(value: "light" | "dark") {
    if (value === current) return;
    document.documentElement.classList.toggle("dark", value === "dark");
    startTransition(async () => {
      setCurrent(value);
      await setThemeAction(value);
    });
  }

  return (
    <fieldset>
      <legend className="sr-only">Theme</legend>
      <div className="grid max-w-md grid-cols-2 gap-3">
        {OPTIONS.map(({ value, label, swatch }) => {
          const checked = current === value;
          return (
            <label
              key={value}
              className={cn(
                "group relative cursor-pointer rounded-lg border bg-card p-2 transition-colors hover:border-ring/60",
                "has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
                checked && "border-primary ring-1 ring-primary",
              )}
            >
              <input
                type="radio"
                name="theme"
                value={value}
                checked={checked}
                onChange={() => pick(value)}
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className="flex h-20 gap-1.5 overflow-hidden rounded-md p-2"
                style={{ background: swatch[0] }}
              >
                <span className="w-1/4 rounded-sm" style={{ background: swatch[1] }} />
                <span className="flex flex-1 flex-col gap-1.5 rounded-sm p-2" style={{ background: swatch[1] }}>
                  <span className="h-1.5 w-2/3 rounded-full" style={{ background: swatch[2] }} />
                  <span className="h-1.5 w-1/2 rounded-full opacity-40" style={{ background: swatch[2] }} />
                </span>
              </span>
              <span className="flex items-center justify-between px-1 pt-2 text-[14px] font-medium">
                {label}
                {checked && <Check className="size-4 text-primary" aria-hidden="true" />}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
