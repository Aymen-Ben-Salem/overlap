/**
 * Risk thresholds. The database stores fractions (0.50); the teacher types
 * whole percentages (50). A score on a threshold falls into the higher level.
 */

import type { RiskThresholds } from "@/lib/analysis";
import type { FieldErrors, FormResult } from "@/lib/forms";

export type ThresholdField = "highPercent" | "suspiciousPercent";

export function toPercent(fraction: number): number {
  return Math.round(fraction * 100);
}

const RANGE_ERROR = "Use a whole number from 1 to 99.";

function isPercent(value: number): boolean {
  return Number.isInteger(value) && value >= 1 && value <= 99;
}

/**
 * The rule for a pair of whole percentages: each from 1 to 99, and High above
 * Suspicious. Shared by the server (saving) and the form's live preview.
 */
export function checkThresholdPercents(high: number, suspicious: number): FieldErrors<ThresholdField> {
  const errors: FieldErrors<ThresholdField> = {};
  if (!isPercent(high)) errors.highPercent = RANGE_ERROR;
  if (!isPercent(suspicious)) errors.suspiciousPercent = RANGE_ERROR;
  if (!errors.highPercent && !errors.suspiciousPercent && high <= suspicious) {
    errors.highPercent = `High must be above Suspicious (${suspicious}%).`;
  }
  return errors;
}

function toNumber(raw: string): number {
  const trimmed = raw.trim();
  return /^\d+$/.test(trimmed) ? Number(trimmed) : NaN;
}

export function parseThresholds(input: {
  highPercent: string;
  suspiciousPercent: string;
}): (FormResult<ThresholdField> & { ok: false }) | { ok: true; thresholds: RiskThresholds } {
  if (!input.highPercent.trim()) return { ok: false, errors: { highPercent: "Enter a High threshold." } };
  if (!input.suspiciousPercent.trim()) {
    return { ok: false, errors: { suspiciousPercent: "Enter a Suspicious threshold." } };
  }

  const high = toNumber(input.highPercent);
  const suspicious = toNumber(input.suspiciousPercent);
  const errors = checkThresholdPercents(high, suspicious);
  if (errors.highPercent || errors.suspiciousPercent) return { ok: false, errors };

  return { ok: true, thresholds: { highThreshold: high / 100, suspiciousThreshold: suspicious / 100 } };
}
