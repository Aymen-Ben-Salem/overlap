import { describe, expect, it } from "vitest";
import { FRENCH_ESSAY, PHONES_ESSAY } from "@/lib/analysis/fixtures";
import { checkText, extractText, nameFromFilename } from "./extract";
import { makeDocx, makePdf } from "./test-files";

/** The first `count` words of a real essay. */
function words(count: number): string {
  return PHONES_ESSAY.split(/\s+/).slice(0, count).join(" ");
}

describe("checkText", () => {
  it("rejects a text under 50 words as too short", () => {
    expect(checkText(words(30))).toEqual({ ok: false, rejection: "too-short" });
  });

  it("rejects blank text as having no text at all", () => {
    expect(checkText("  \n\t \r\n ")).toEqual({ ok: false, rejection: "no-text" });
  });

  it("accepts a real essay with its word count and language, whitespace tidied but paragraphs kept", () => {
    const messy = `\r\n  ${words(40)}   \t more\r\n\r\n\r\n\r\n${words(20)}  \r\n`;
    const result = checkText(messy);
    expect(result).toEqual({
      ok: true,
      text: `${words(40)} more\n\n${words(20)}`,
      wordCount: 61,
      language: "en",
    });
  });
});

describe("extractText", () => {
  it("reads a UTF-8 text file", async () => {
    const file = new File([`﻿${PHONES_ESSAY}\r\n`], "john_doe.txt", { type: "text/plain" });
    const result = await extractText(file);
    expect(result).toMatchObject({ ok: true, text: PHONES_ESSAY, language: "en" });
  });

  it("reads a French text file saved as Windows-1252, accents intact", async () => {
    const latin1 = Uint8Array.from(FRENCH_ESSAY, (char) => char.charCodeAt(0));
    expect(latin1.every((byte) => byte < 256)).toBe(true);
    const result = await extractText(new File([latin1], "chloe.txt"));
    expect(result).toMatchObject({ ok: true, text: FRENCH_ESSAY, language: "fr" });
  });

  it("rejects a binary file named .txt as unreadable", async () => {
    const binary = Uint8Array.from({ length: 4000 }, (_, i) => (i * 37) % 256);
    expect(await extractText(new File([binary], "notes.txt"))).toEqual({ ok: false, rejection: "unreadable" });
  });

  it("reads a Word document, one paragraph per line", async () => {
    const paragraphs = PHONES_ESSAY.split("\n\n");
    const result = await extractText(await makeDocx(paragraphs));
    expect(result).toMatchObject({ ok: true, text: paragraphs.join("\n\n"), language: "en" });
  });

  it("rejects a corrupt Word document as unreadable", async () => {
    const corrupt = new File([PHONES_ESSAY], "essay.docx");
    expect(await extractText(corrupt)).toEqual({ ok: false, rejection: "unreadable" });
  });

  it("reads the text of a PDF", async () => {
    const firstParagraph = PHONES_ESSAY.split("\n\n")[0]; // 57 words, counted by hand
    const result = await extractText(makePdf(firstParagraph));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    // A PDF has lines, not paragraphs: compare the words, not the line breaks.
    expect(result.text.replace(/\s+/g, " ")).toBe(firstParagraph);
    expect(result.wordCount).toBe(57);
  });

  it("rejects a PDF with no text layer, like a scan, as having no text", async () => {
    expect(await extractText(makePdf(""))).toEqual({ ok: false, rejection: "no-text" });
  });

  it("rejects a corrupt PDF as unreadable", async () => {
    const corrupt = new File(["%PDF-1.4 this is not really a PDF"], "essay.pdf");
    expect(await extractText(corrupt)).toEqual({ ok: false, rejection: "unreadable" });
  });

  it("rejects file types it can't read, even when they hold text", async () => {
    for (const name of ["essay.doc", "essay.odt", "photo.png", "no-extension"]) {
      expect(await extractText(new File([PHONES_ESSAY], name))).toEqual({ ok: false, rejection: "unsupported-type" });
    }
  });

  it("rejects a file over 5 MB before reading it", async () => {
    const big = new File([PHONES_ESSAY.repeat(4000)], "big.txt", { type: "text/plain" });
    expect(big.size).toBeGreaterThan(5 * 1024 * 1024);
    expect(await extractText(big)).toEqual({ ok: false, rejection: "too-large" });
  });
});

describe("nameFromFilename", () => {
  it("turns underscores into spaces and Title Cases the name", () => {
    expect(nameFromFilename("john_doe.pdf")).toBe("John Doe");
  });

  it("treats dashes and dots as spaces and calms down capitals", () => {
    expect(nameFromFilename("JEAN-pierre.dupont.docx")).toBe("Jean Pierre Dupont");
    expect(nameFromFilename("  amira__haddad .txt")).toBe("Amira Haddad");
  });
});
