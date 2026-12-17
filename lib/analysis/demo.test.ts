import { describe, expect, it } from "vitest";
import { REFERENCE, SUBMISSIONS } from "../../prisma/demo/essays";
import { analyze, riskLevel } from "./index";

/** The seeded demo assignment, run through the engine with the default thresholds. */
const DEFAULT_THRESHOLDS = { highThreshold: 0.5, suspiciousThreshold: 0.25 };

const documents = [
  ...SUBMISSIONS.map((s) => ({ id: s.label, kind: "submission" as const, text: s.text })),
  { id: REFERENCE.title, kind: "reference" as const, text: REFERENCE.text },
];
const { pairs } = analyze(documents);

function levelOf(x: string, y: string) {
  const pair = pairs.find((p) => (p.aId === x && p.bId === y) || (p.aId === y && p.bId === x));
  if (!pair) throw new Error(`No pair ${x} ↔ ${y}`);
  return riskLevel(pair.score, DEFAULT_THRESHOLDS);
}

/** The copies planted in the demo (see prisma/demo/essays.ts). */
const PLANTED: [string, string][] = [
  ["Amira Haddad", "Lucas Martin"],
  ["Amira Haddad", "Sofia Rossi"],
  ["Lucas Martin", "Sofia Rossi"],
  ["Noah Fischer", "Yanis Belkacem"],
  ["Emma Wilson", REFERENCE.title],
  ["Chloé Dubois", "Hugo Lefèvre"],
];

describe("the seeded demo assignment", () => {
  it("flags every planted copy as High or Suspicious", () => {
    for (const [x, y] of PLANTED) {
      expect([x, y, levelOf(x, y)]).toEqual([x, y, expect.stringMatching(/^(high|suspicious)$/)]);
    }
  });

  it("flags the verbatim and sentence-shuffled copies as High", () => {
    expect(levelOf("Amira Haddad", "Lucas Martin")).toBe("high");
    expect(levelOf("Noah Fischer", "Yanis Belkacem")).toBe("high");
  });

  it("leaves every other pair, the clean essays included, Clear", () => {
    const planted = new Set(PLANTED.map(([x, y]) => [x, y].sort().join("|")));
    const others = pairs.filter((p) => !planted.has([p.aId, p.bId].sort().join("|")));
    expect(others.length).toBeGreaterThan(50);
    for (const pair of others) {
      expect([pair.aId, pair.bId, riskLevel(pair.score, DEFAULT_THRESHOLDS)]).toEqual([pair.aId, pair.bId, "clear"]);
    }
  });
});
