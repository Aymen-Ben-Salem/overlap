"use client";

import { useEffect, useRef, useState } from "react";
import { BookMarked } from "lucide-react";
import { plural } from "@/lib/format";
import type { Segment } from "@/lib/results";
import { cn } from "@/lib/utils";

type Side = "a" | "b";

export type CompareDocument = {
  label: string;
  isReference: boolean;
  text: string;
  wordCount: number;
  segments: Segment[];
  /** How much of this document is found in the other one. */
  contained: string;
};

export type ComparePassage = { wordCount: number; excerpt: string };

const FLASH_MS = 1400;

/**
 * Both texts side by side with the shared passages highlighted. Clicking a
 * highlight scrolls the other text to its counterpart and flashes it;
 * hovering one lights up its counterpart too. The passage list on the side
 * jumps both texts to a passage.
 */
export function CompareView({
  a,
  b,
  passages,
}: {
  a: CompareDocument;
  b: CompareDocument;
  passages: ComparePassage[];
}) {
  const panes = { a: useRef<HTMLDivElement>(null), b: useRef<HTMLDivElement>(null) };
  // The matches under the pointer: a merged B highlight stands for several.
  const [hovered, setHovered] = useState<number[]>([]);
  const [flash, setFlash] = useState<{ sides: Side[]; match: number; at: number } | null>(null);
  const [current, setCurrent] = useState<number | null>(null);
  // A B highlight can stand for several A passages: repeated clicks walk through them.
  const cycle = useRef(new Map<number, number>());
  // Each flash gets a new number, so flashing the same passage twice restarts its animation.
  const flashCount = useRef(0);

  useEffect(() => {
    if (!flash) return;
    const timer = setTimeout(() => setFlash(null), FLASH_MS);
    return () => clearTimeout(timer);
  }, [flash]);

  /** Scroll a pane (not the page) so the match sits in its upper third. */
  function scrollTo(side: Side, match: number) {
    const pane = panes[side].current;
    const mark = pane?.querySelector<HTMLElement>(`[data-matches~="${match}"]`);
    if (!pane || !mark) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    pane.scrollTo({ top: Math.max(0, mark.offsetTop - pane.clientHeight / 3), behavior: reduce ? "auto" : "smooth" });
  }

  function openFrom(side: Side, segment: Segment, segmentIndex: number) {
    const other: Side = side === "a" ? "b" : "a";
    let match = segment.matches[0];
    if (segment.matches.length > 1) {
      const step = cycle.current.get(segmentIndex) ?? 0;
      match = segment.matches[step % segment.matches.length];
      cycle.current.set(segmentIndex, step + 1);
    }
    setCurrent(match);
    scrollTo(other, match);
    setFlash({ sides: [other], match, at: ++flashCount.current });
  }

  function openPassage(match: number) {
    setCurrent(match);
    const section = panes.a.current?.closest("section");
    if (section) {
      const rect = section.getBoundingClientRect();
      if (rect.top < 0 || rect.top > window.innerHeight / 2) section.scrollIntoView({ block: "start", behavior: "smooth" });
    }
    scrollTo("a", match);
    scrollTo("b", match);
    setFlash({ sides: ["a", "b"], match, at: ++flashCount.current });
  }

  function renderPane(side: Side, doc: CompareDocument) {
    return (
      <div className="flex min-w-0 flex-col rounded-xl border bg-card">
        <header className="flex items-start justify-between gap-3 border-b px-5 py-3.5">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="grid size-5 shrink-0 place-items-center rounded-sm bg-foreground font-mono text-[11px] font-semibold text-background">
                {side.toUpperCase()}
              </span>
              <h2 className="truncate text-[15px] font-semibold">{doc.label}</h2>
              {doc.isReference && (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-sm border px-1.5 py-px text-[11px] font-medium text-muted-foreground">
                  <BookMarked className="size-3" aria-hidden="true" />
                  Reference
                </span>
              )}
            </div>
            <p className="mt-1 text-[12px] text-muted-foreground">{plural(doc.wordCount, "word")}</p>
          </div>
          <p className="shrink-0 text-right text-[12px] leading-tight text-muted-foreground">
            <span className="tabular block font-mono text-[17px] font-medium text-foreground">{doc.contained}</span>
            found in {side === "a" ? "B" : "A"}
          </p>
        </header>
        <div
          ref={panes[side]}
          className="relative h-[62vh] min-h-80 overflow-y-auto overscroll-contain px-5 py-4 text-[15px] leading-[1.75] whitespace-pre-wrap [scrollbar-gutter:stable]"
          tabIndex={0}
          aria-label={`Text of ${doc.label}`}
        >
          {doc.segments.map((segment, index) => {
            const text = doc.text.slice(segment.start, segment.end);
            if (segment.matches.length === 0) return <span key={index}>{text}</span>;
            const lit = segment.matches.some((m) => hovered.includes(m));
            const flashing = !!flash && flash.sides.includes(side) && segment.matches.includes(flash.match);
            const selected = current !== null && segment.matches.includes(current);
            return (
              <mark
                key={flashing ? `${index}-${flash!.at}` : index}
                data-matches={segment.matches.join(" ")}
                role="button"
                tabIndex={0}
                aria-label={`Shared passage ${segment.matches.map((m) => m + 1).join(", ")}. Show it in ${side === "a" ? b.label : a.label}'s text.`}
                onClick={() => openFrom(side, segment, index)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    openFrom(side, segment, index);
                  }
                }}
                onMouseEnter={() => setHovered(segment.matches)}
                onMouseLeave={() => setHovered([])}
                className={cn(
                  "cursor-pointer rounded-[3px] bg-primary/12 text-foreground shadow-[inset_0_-2px_0_color-mix(in_oklab,var(--primary)_45%,transparent)] transition-[background-color,box-shadow] duration-150 [box-decoration-break:clone] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  (lit || selected) && "bg-primary/22 shadow-[inset_0_-2px_0_var(--primary)]",
                  flashing && "animate-[compare-flash_1.4s_ease-out]",
                )}
              >
                {text}
              </mark>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_15rem]" aria-label="The two texts">
      {renderPane("a", a)}
      {renderPane("b", b)}

      <aside className="flex min-w-0 flex-col rounded-xl border bg-card xl:h-[calc(62vh+4.5rem)] xl:min-h-[25rem]">
        <header className="border-b px-4 py-3.5">
          <h2 className="text-[15px] font-semibold">Shared passages</h2>
          <p className="mt-0.5 text-[12px] text-muted-foreground">
            {passages.length ? `${passages.length} in reading order of A` : "None found"}
          </p>
        </header>
        {passages.length === 0 ? (
          <p className="px-4 py-6 text-[13px] text-muted-foreground">
            These texts share no passage of five or more words in a row. Any similarity is in vocabulary only.
          </p>
        ) : (
          <ol className="flex-1 overflow-y-auto p-2">
            {passages.map((passage, match) => (
              <li key={match}>
                <button
                  type="button"
                  onClick={() => openPassage(match)}
                  className={cn(
                    "group flex w-full gap-3 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    current === match && "bg-accent",
                  )}
                  onMouseEnter={() => setHovered([match])}
                  onMouseLeave={() => setHovered([])}
                >
                  <span className="tabular w-5 shrink-0 pt-px font-mono text-[12px] text-muted-foreground">{match + 1}</span>
                  <span className="min-w-0">
                    <span className="line-clamp-2 text-[13px] leading-snug">{passage.excerpt}</span>
                    <span className="tabular mt-0.5 block font-mono text-[11px] text-muted-foreground">
                      {plural(passage.wordCount, "word")}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
        )}
      </aside>
    </section>
  );
}
