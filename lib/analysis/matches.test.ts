import { describe, expect, it } from "vitest";
import { findMatches } from "./index";
import { BEES_REFERENCE, FRENCH_ESSAY, PHONES_ESSAY, PRINTING_REFERENCE, VOLCANO_ESSAY } from "./fixtures";

const PASSAGE = PHONES_ESSAY.split(/\n\s*\n/)[1];

function words(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

describe("findMatches", () => {
  it("returns ranges that, sliced from the original texts, contain the copied passage", () => {
    const copier = [VOLCANO_ESSAY, PASSAGE, BEES_REFERENCE].join("\n\n");

    const matches = findMatches(copier, PHONES_ESSAY);

    expect(matches).toHaveLength(1);
    const [m] = matches;
    const inCopier = copier.slice(m.aStart, m.aEnd);
    const inSource = PHONES_ESSAY.slice(m.bStart, m.bEnd);
    expect(inCopier).toBe(inSource);
    // The whole passage, from its first word to its last (only the final full stop is outside a word).
    expect(inCopier).toBe(PASSAGE.replace(/\.$/, ""));
    expect(m.wordCount).toBe(words(PASSAGE));
  });

  it("highlights every copy when the same passage was pasted twice", () => {
    const copier = [PASSAGE, VOLCANO_ESSAY, PASSAGE].join("\n\n");

    const matches = findMatches(copier, PHONES_ESSAY);

    expect(matches).toHaveLength(2);
    expect(matches[0].aEnd).toBeLessThan(matches[1].aStart);
    expect(matches[0].bStart).toBe(matches[1].bStart);
  });

  it("merges neighbouring fragments into one range when a word in the middle was changed", () => {
    const edited = PASSAGE.replace("historical date", "historical year");

    const matches = findMatches(edited, PASSAGE);

    expect(matches).toHaveLength(1);
    expect(edited.slice(matches[0].aStart, matches[0].aEnd)).toContain("historical year");
    expect(PASSAGE.slice(matches[0].bStart, matches[0].bEnd)).toContain("historical date");
  });

  it("maps ranges onto each text's own characters when the copy changed case and punctuation", () => {
    const disguised = "My answer is this. " + PASSAGE.toUpperCase().replace(/,/g, " ;");

    const [m] = findMatches(PASSAGE, disguised);

    const original = PASSAGE.slice(m.aStart, m.aEnd);
    const copy = disguised.slice(m.bStart, m.bEnd);
    expect(original.startsWith("Supporters")).toBe(true);
    expect(copy.startsWith("SUPPORTERS")).toBe(true);
    expect(copy.replace(/ ;/g, ",").toLowerCase()).toBe(original.toLowerCase());
  });

  it("returns separate passages, in the order of the first text, when copied sentences were reordered", () => {
    const [first, , third] = PHONES_ESSAY.split(/\n\s*\n/);
    const reordered = [third, VOLCANO_ESSAY, first].join("\n\n");

    const matches = findMatches(reordered, PHONES_ESSAY);

    expect(matches).toHaveLength(2);
    expect(matches[0].aStart).toBeLessThan(matches[1].aStart);
    expect(PHONES_ESSAY.slice(matches[0].bStart, matches[0].bEnd)).toBe(reordered.slice(matches[0].aStart, matches[0].aEnd));
    expect(third.includes(reordered.slice(matches[0].aStart, matches[0].aEnd))).toBe(true);
    expect(first.includes(reordered.slice(matches[1].aStart, matches[1].aEnd))).toBe(true);
  });

  it("returns no matches for unrelated or too-short texts", () => {
    expect(findMatches(PHONES_ESSAY, VOLCANO_ESSAY)).toEqual([]);
    expect(findMatches("Too short.", PHONES_ESSAY)).toEqual([]);
    expect(findMatches("", "")).toEqual([]);
  });

  it("highlights an English passage pasted into a French essay", () => {
    const passage = PRINTING_REFERENCE.split(/\n\s*\n/)[0];
    const mixed = [FRENCH_ESSAY, passage].join("\n\n");

    const matches = findMatches(mixed, PRINTING_REFERENCE);

    expect(matches).toHaveLength(1);
    expect(mixed.slice(matches[0].aStart, matches[0].aEnd)).toBe(passage.replace(/\.$/, ""));
  });
});
