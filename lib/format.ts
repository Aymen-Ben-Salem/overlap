/** How numbers and dates read across the dashboard. One locale, so pages agree. */

const LOCALE = "en-GB";

/** "1 assignment", "3 assignments". */
export function plural(count: number, one: string, many = `${one}s`): string {
  return `${count.toLocaleString(LOCALE)} ${count === 1 ? one : many}`;
}

/** "17 Dec 2026". Due dates are stored at midnight UTC, so they are shown in UTC. */
export function formatDate(date: Date, options: { utc?: boolean } = {}): string {
  return date.toLocaleDateString(LOCALE, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: options.utc ? "UTC" : undefined,
  });
}

/** "17 Dec 2026, 14:05". */
export function formatDateTime(date: Date): string {
  return date.toLocaleString(LOCALE, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** A due date as the <input type="date"> value, "2026-12-17". */
export function toDateInput(date: Date | null): string {
  return date ? date.toISOString().slice(0, 10) : "";
}

export function formatPercent(fraction: number): string {
  return `${Math.round(fraction * 100)}%`;
}
