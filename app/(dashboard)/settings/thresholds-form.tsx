"use client";

import { useActionState, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FieldError } from "@/components/forms/field-error";
import { SubmitButton } from "@/components/forms/submit-button";
import { checkThresholdPercents } from "@/lib/thresholds";
import { cn } from "@/lib/utils";
import { saveThresholdsAction } from "./actions";
import { useSavedToast } from "@/components/forms/use-saved-toast";

export function ThresholdsForm({ high, suspicious }: { high: number; suspicious: number }) {
  const [state, action] = useActionState(saveThresholdsAction, null);
  const [highValue, setHighValue] = useState(String(high));
  const [suspiciousValue, setSuspiciousValue] = useState(String(suspicious));
  useSavedToast(state?.savedAt, "Thresholds saved. Results now use the new levels.");

  return (
    <form action={action} className="grid gap-6" noValidate>
      <div className="grid gap-5 sm:grid-cols-2">
        <PercentField
          name="highPercent"
          label="High from"
          tone="high"
          value={highValue}
          onChange={setHighValue}
          error={state?.errors.highPercent}
        />
        <PercentField
          name="suspiciousPercent"
          label="Suspicious from"
          tone="suspicious"
          value={suspiciousValue}
          onChange={setSuspiciousValue}
          error={state?.errors.suspiciousPercent}
        />
      </div>
      <BandPreview high={Number(highValue)} suspicious={Number(suspiciousValue)} />
      <div>
        <SubmitButton pendingLabel="Saving…">Save thresholds</SubmitButton>
      </div>
    </form>
  );
}

function PercentField({
  name,
  label,
  tone,
  value,
  onChange,
  error,
}: {
  name: string;
  label: string;
  tone: "high" | "suspicious";
  value: string;
  onChange: (value: string) => void;
  error?: string;
}) {
  return (
    <div className="grid content-start gap-1.5">
      <Label htmlFor={name} className="gap-2">
        <span
          aria-hidden="true"
          className={cn("size-2 rounded-full", tone === "high" ? "bg-risk-high" : "bg-risk-suspicious")}
        />
        {label}
      </Label>
      <div className="relative">
        <Input
          id={name}
          name={name}
          type="number"
          inputMode="numeric"
          min={1}
          max={99}
          step={1}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${name}-error` : undefined}
          className="tabular pr-8"
        />
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-[14px] text-muted-foreground">
          %
        </span>
      </div>
      {error && <FieldError id={`${name}-error`}>{error}</FieldError>}
    </div>
  );
}

/** A 0–100% bar split into the three Risk Levels, updated as the teacher types. */
function BandPreview({ high, suspicious }: { high: number; suspicious: number }) {
  const errors = checkThresholdPercents(high, suspicious);
  if (errors.highPercent || errors.suspiciousPercent) {
    return (
      <p className="rounded-md border border-dashed px-4 py-3 text-[14px] text-muted-foreground">
        The preview shows once High is above Suspicious.
      </p>
    );
  }
  const bands = [
    { label: "Clear", range: `0–${suspicious - 1}%`, width: suspicious, className: "bg-risk-clear-soft text-risk-clear" },
    {
      label: "Suspicious",
      range: `${suspicious}–${high - 1}%`,
      width: high - suspicious,
      className: "bg-risk-suspicious-soft text-risk-suspicious",
    },
    { label: "High", range: `${high}–100%`, width: 100 - high, className: "bg-risk-high-soft text-risk-high" },
  ];
  return (
    <div>
      <p className="mb-2 text-[13px] text-muted-foreground">How a pair&apos;s Score is labelled</p>
      <div className="flex h-14 overflow-hidden rounded-md border" role="img" aria-label={bands.map((b) => `${b.label} ${b.range}`).join(", ")}>
        {bands.map((b) => (
          <div
            key={b.label}
            style={{ width: `${b.width}%` }}
            className={cn("flex min-w-0 flex-col justify-center px-3 transition-[width] duration-300", b.className)}
          >
            <span className="truncate text-[13px] font-semibold">{b.label}</span>
            <span className="tabular truncate font-mono text-[11px] opacity-80">{b.range}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
