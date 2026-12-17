import { describe, expect, it } from "vitest";
import { analyze, detectLanguage } from "./index";
import { FRENCH_ESSAY, PHONES_ESSAY, VOLCANO_ESSAY } from "./fixtures";

function sub(id: string, text: string) {
  return { id, kind: "submission" as const, text };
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

describe("analyze: short documents", () => {
  it("does not throw on documents too short to make a shingle, and scores them 0", () => {
    const { pairs } = analyze([sub("short", "Too short."), sub("empty", ""), sub("essay", PHONES_ESSAY)]);

    expect(pairs).toHaveLength(3);
    for (const pair of pairs) {
      expect(pair).toMatchObject({ containmentAB: 0, containmentBA: 0, score: 0 });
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
