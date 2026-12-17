import { describe, expect, it } from "vitest";
import { analyze, detectLanguage, riskLevel } from "./index";
import {
  BEES_REFERENCE,
  FRENCH_ESSAY,
  PHONES_ESSAY,
  PHONES_ESSAY_INDEPENDENT,
  PRINTING_REFERENCE,
  VOLCANO_ESSAY,
} from "./fixtures";

const DEFAULT_THRESHOLDS = { highThreshold: 0.5, suspiciousThreshold: 0.25 };

function sub(id: string, text: string) {
  return { id, kind: "submission" as const, text };
}

function ref(id: string, text: string) {
  return { id, kind: "reference" as const, text };
}

function paragraphs(text: string): string[] {
  return text.split(/\n\s*\n/);
}

function sentences(text: string): string[] {
  return text.match(/[^.!?]+[.!?]/g)!.map((s) => s.trim());
}

describe("analyze: containment", () => {
  it("scores identical documents 1.0 both ways", () => {
    const { pairs } = analyze([sub("a", PHONES_ESSAY), sub("b", PHONES_ESSAY)]);

    expect(pairs).toHaveLength(1);
    expect(pairs[0]).toMatchObject({ aId: "a", bId: "b", containmentAB: 1, containmentBA: 1, score: 1 });
  });

  it("scores unrelated documents close to 0", () => {
    const { pairs } = analyze([sub("phones", PHONES_ESSAY), sub("volcano", VOLCANO_ESSAY)]);

    expect(pairs[0].score).toBeLessThan(0.02);
  });

  it("still scores 1.0 when capitalization, punctuation and accents are changed", () => {
    const disguised = FRENCH_ESSAY.toUpperCase()
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .replace(/[,:.;]/g, " ")
      .replace(/'/g, "’");

    const { pairs } = analyze([sub("original", FRENCH_ESSAY), sub("disguised", disguised)]);

    expect(pairs[0].containmentAB).toBe(1);
    expect(pairs[0].containmentBA).toBe(1);
  });

  it("barely changes the score when a few stop-words are swapped or removed", () => {
    const edited = PHONES_ESSAY.replace("as quickly as the", "so quickly as a")
      .replace("put their devices away", "put the devices away")
      .replace("In this view, banning", "In that view banning")
      .replace("The most sensible policy", "A most sensible policy")
      .replace("on their own", "on its own");

    const { pairs } = analyze([sub("original", PHONES_ESSAY), sub("edited", edited)]);

    expect(pairs[0].score).toBeGreaterThan(0.95);
  });
});

describe("analyze: disguised and partial copies", () => {
  it("still scores High when the sentences of a copied text are shuffled", () => {
    const all = sentences(PHONES_ESSAY);
    // Deterministic shuffle: odd sentences first, then even ones, each group reversed.
    const shuffled = [...all.filter((_, i) => i % 2), ...all.filter((_, i) => i % 2 === 0)].reverse().join(" ");

    const { pairs } = analyze([sub("original", PHONES_ESSAY), sub("shuffled", shuffled)]);

    expect(riskLevel(pairs[0].score, DEFAULT_THRESHOLDS)).toBe("high");
  });

  it("gives short→long containment of about 1.0 when a short text is pasted whole into a long one", () => {
    const short = paragraphs(PHONES_ESSAY)[1];
    const long = [VOLCANO_ESSAY, short, PRINTING_REFERENCE].join("\n\n");

    const { pairs } = analyze([sub("short", short), sub("long", long)]);

    expect(pairs[0].containmentAB).toBeGreaterThan(0.95);
    expect(pairs[0].containmentBA).toBeLessThan(0.3);
    expect(riskLevel(pairs[0].score, DEFAULT_THRESHOLDS)).toBe("high");
  });

  it("scores a partial copy in proportion to how much was copied", () => {
    // One paragraph from the phones essay plus three original paragraphs.
    const copied = paragraphs(PHONES_ESSAY)[2];
    const mixed = [...paragraphs(PHONES_ESSAY_INDEPENDENT).slice(0, 3), copied].join("\n\n");

    const { pairs } = analyze([sub("original", PHONES_ESSAY), sub("mixed", mixed)]);

    // About a quarter of each essay is shared.
    expect(pairs[0].containmentAB).toBeGreaterThan(0.15);
    expect(pairs[0].containmentAB).toBeLessThan(0.35);
    expect(pairs[0].containmentBA).toBeGreaterThan(0.15);
    expect(pairs[0].containmentBA).toBeLessThan(0.4);
  });
});

describe("analyze: mixed languages", () => {
  it("still finds an English passage pasted into a French essay", () => {
    const passage = paragraphs(PRINTING_REFERENCE)[0];
    const mixed = [FRENCH_ESSAY, passage].join("\n\n");
    // The two texts are tagged with different languages...
    expect(detectLanguage(mixed)).toBe("fr");
    expect(detectLanguage(passage)).toBe("en");

    const { pairs } = analyze([sub("mixed", mixed), sub("passage", passage)]);

    // ...yet the whole passage is still found in the essay.
    expect(pairs[0].containmentBA).toBe(1);
    expect(riskLevel(pairs[0].score, DEFAULT_THRESHOLDS)).toBe("high");
  });
});

describe("analyze: topic similarity", () => {
  it("scores two same-topic essays with no shared passages Clear, but with a noticeable topic similarity", () => {
    const { pairs } = analyze([
      sub("a", PHONES_ESSAY),
      sub("b", PHONES_ESSAY_INDEPENDENT),
      sub("c", VOLCANO_ESSAY),
    ]);
    const sameTopic = pairs.find((p) => p.aId === "a" && p.bId === "b")!;
    const unrelated = pairs.find((p) => p.aId === "a" && p.bId === "c")!;

    expect(riskLevel(sameTopic.score, DEFAULT_THRESHOLDS)).toBe("clear");
    expect(sameTopic.topicSimilarity).toBeGreaterThan(0.1);
    expect(sameTopic.topicSimilarity).toBeGreaterThan(unrelated.topicSimilarity * 3);
  });

  it("gives identical documents a topic similarity of 1 and unrelated ones close to 0", () => {
    const { pairs } = analyze([sub("a", PHONES_ESSAY), sub("b", PHONES_ESSAY), sub("c", VOLCANO_ESSAY)]);

    expect(pairs[0].topicSimilarity).toBeCloseTo(1, 6);
    expect(pairs[1].topicSimilarity).toBeLessThan(0.05);
  });
});

describe("analyze: which pairs are compared", () => {
  it("compares submissions with each other and with references, never references with each other", () => {
    const { pairs } = analyze([
      ref("r1", PRINTING_REFERENCE),
      sub("s1", PHONES_ESSAY),
      ref("r2", BEES_REFERENCE),
      sub("s2", VOLCANO_ESSAY),
    ]);

    const keys = pairs.map((p) => [p.aId, p.bId].sort().join("+")).sort();
    expect(keys).toEqual(["r1+s1", "r1+s2", "r2+s1", "r2+s2", "s1+s2"]);
  });

  it("detects a submission that copied a paragraph from a reference", () => {
    const copied = paragraphs(PRINTING_REFERENCE)[0];
    const essay = [paragraphs(PHONES_ESSAY)[0], copied].join("\n\n");

    const { pairs } = analyze([sub("s1", essay), ref("r1", PRINTING_REFERENCE)]);

    expect(pairs[0].score).toBeGreaterThan(0.4);
  });
});

describe("analyze: short documents", () => {
  it("does not throw on documents too short to make a shingle, and scores them 0", () => {
    const { pairs } = analyze([sub("short", "Too short."), sub("empty", ""), sub("essay", PHONES_ESSAY)]);

    expect(pairs).toHaveLength(3);
    for (const pair of pairs) {
      expect(pair).toMatchObject({ containmentAB: 0, containmentBA: 0, score: 0 });
      expect(Number.isFinite(pair.topicSimilarity)).toBe(true);
    }
  });
});

describe("language detection", () => {
  it("detects French texts as fr and English texts as en", () => {
    expect(detectLanguage(FRENCH_ESSAY)).toBe("fr");
    expect(detectLanguage(PHONES_ESSAY)).toBe("en");
    expect(detectLanguage(VOLCANO_ESSAY)).toBe("en");
  });

  it("still detects French when the accents have been stripped", () => {
    expect(detectLanguage(FRENCH_ESSAY.normalize("NFD").replace(/\p{M}/gu, ""))).toBe("fr");
  });

  it("reports each document's language and word count", () => {
    const { documents } = analyze([sub("fr", FRENCH_ESSAY), sub("en", "One two three four five six seven.")]);

    expect(documents).toEqual([
      { id: "fr", language: "fr", wordCount: expect.any(Number) },
      { id: "en", language: "en", wordCount: 7 },
    ]);
    expect(documents[0].wordCount).toBeGreaterThan(100);
  });
});

describe("riskLevel", () => {
  const thresholds = { highThreshold: 0.5, suspiciousThreshold: 0.25 };

  it("puts a score exactly on a threshold into the higher level", () => {
    expect(riskLevel(0.5, thresholds)).toBe("high");
    expect(riskLevel(0.25, thresholds)).toBe("suspicious");
  });

  it("labels scores between and below the thresholds", () => {
    expect(riskLevel(1, thresholds)).toBe("high");
    expect(riskLevel(0.4999, thresholds)).toBe("suspicious");
    expect(riskLevel(0.2499, thresholds)).toBe("clear");
    expect(riskLevel(0, thresholds)).toBe("clear");
  });
});
