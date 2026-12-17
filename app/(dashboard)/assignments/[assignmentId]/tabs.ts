/** The assignment page's tabs, in order. The URL's ?tab= picks one. */
export const TABS = ["submissions", "references", "results", "history"] as const;
export type TabName = (typeof TABS)[number];

export function parseTab(value: unknown): TabName {
  return TABS.find((tab) => tab === value) ?? "submissions";
}
