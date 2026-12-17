/**
 * Risk thresholds. The database stores fractions (0.50); the teacher types
 * whole percentages (50). A score on a threshold falls into the higher level.
 */

import type { RiskThresholds } from "@/lib/analysis";

/** The engine's threshold shape: fractions, as stored on the User. */
export type Thresholds = RiskThresholds;
export type ThresholdField = "highPercent" | "suspiciousPercent";

export const DEFAULT_THRESHOLDS: Thresholds = { highThreshold: 0.5, suspiciousThreshold: 0.25 };

export function toPercent(fraction: number): number {
  return Math.round(fraction * 100);
}

function parsePercent(raw: string, label: string): { value: number } | { error: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { error: `Enter a ${label} threshold.` };
  if (!/^\d+$/.test(trimmed)) return { error: "Use a whole number from 1 to 99." };
  const value = Number(trimmed);
  if (value < 1 || value > 99) return { error: "Use a whole number from 1 to 99." };
  return { value };
}

export function parseThresholds(input: {
  highPercent: string;
  suspiciousPercent: string;
}):
  | { ok: true; thresholds: Thresholds }
  | { ok: false; errors: Partial<Record<ThresholdField, string>> } {
  const high = parsePercent(input.highPercent, "High");
  const suspicious = parsePercent(input.suspiciousPercent, "Suspicious");

  const errors: Partial<Record<ThresholdField, string>> = {};
  if ("error" in high) errors.highPercent = high.error;
  if ("error" in suspicious) errors.suspiciousPercent = suspicious.error;
  if ("value" in high && "value" in suspicious && high.value <= suspicious.value) {
    errors.highPercent = `High must be above Suspicious (${suspicious.value}%).`;
  }
  if (errors.highPercent || errors.suspiciousPercent) return { ok: false, errors };

  return {
    ok: true,
    thresholds: {
      highThreshold: (high as { value: number }).value / 100,
      suspiciousThreshold: (suspicious as { value: number }).value / 100,
    },
  };
}
