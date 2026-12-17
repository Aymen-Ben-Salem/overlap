import { describe, expect, it } from "vitest";
import { analyze } from "./index";
import { BEES_REFERENCE, PHONES_ESSAY, PRINTING_REFERENCE, VOLCANO_ESSAY } from "./fixtures";

// Small seeded PRNG so the corpus is the same on every run.
function mulberry32(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const VOCABULARY = [PHONES_ESSAY, VOLCANO_ESSAY, PRINTING_REFERENCE, BEES_REFERENCE].join(" ").split(/\s+/);

function essay(random: () => number, words: number): string[] {
  return Array.from({ length: words }, () => VOCABULARY[Math.floor(random() * VOCABULARY.length)]);
}

describe("analyze: performance", () => {
  it("analyzes 40 documents of about 1,000 words in under one second", () => {
    const random = mulberry32(42);
    const texts = Array.from({ length: 40 }, () => essay(random, 1000));
    // Every document also copies 150 words from the previous one, so pairs share shingles.
    for (let i = 1; i < texts.length; i++) texts[i].splice(400, 150, ...texts[i - 1].slice(100, 250));
    const documents = texts.map((words, i) => ({ id: `s${i}`, kind: "submission" as const, text: words.join(" ") }));

    const started = performance.now();
    const { pairs } = analyze(documents);
    const elapsed = performance.now() - started;

    expect(pairs).toHaveLength((40 * 39) / 2);
    expect(pairs.some((p) => p.score > 0.1)).toBe(true);
    expect(elapsed).toBeLessThan(1000);
  });
});
