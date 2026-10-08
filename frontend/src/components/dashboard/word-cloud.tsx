"use client";

import { useMemo } from "react";
import { cn } from "@/lib/utils";

export interface Keyword {
  word: string;
  count: number;
}

/** Five weight steps — size and colour both carry frequency, so it stays readable in greyscale. */
const STEPS = [
  { text: "text-xs", color: "text-muted-foreground", weight: "font-medium" },
  { text: "text-sm", color: "text-foreground/70", weight: "font-medium" },
  { text: "text-base", color: "text-on-indigo/80", weight: "font-semibold" },
  { text: "text-xl", color: "text-primary", weight: "font-bold" },
  { text: "text-2xl sm:text-3xl", color: "text-on-indigo", weight: "font-bold" },
];

/**
 * Size-weighted tag cloud of what applicants write about.
 *
 * Deliberately a flex-wrapped cloud rather than a spiral-packed one: a true
 * d3-cloud layout would mean a new dependency, and CLAUDE.md says to ask first.
 * Say the word and I'll swap in the packed version.
 */
export function WordCloud({ keywords, className }: { keywords: Keyword[]; className?: string }) {
  const sized = useMemo(() => {
    if (keywords.length === 0) return [];
    const max = Math.max(...keywords.map((k) => k.count));
    const min = Math.min(...keywords.map((k) => k.count));
    const span = Math.max(1, max - min);
    return keywords.map((k) => ({
      ...k,
      step: Math.min(STEPS.length - 1, Math.floor(((k.count - min) / span) * STEPS.length)),
    }));
  }, [keywords]);

  if (sized.length === 0) {
    return <p className="py-10 text-center text-sm text-muted-foreground">No motivations written yet.</p>;
  }

  return (
    <div className={cn("flex flex-wrap items-baseline gap-x-3 gap-y-2", className)}>
      {sized.map((k) => {
        const s = STEPS[k.step];
        return (
          <span
            key={k.word}
            title={`${k.word} — ${k.count} application${k.count === 1 ? "" : "s"}`}
            className={cn("leading-none transition-colors hover:text-secondary", s.text, s.color, s.weight)}
          >
            {k.word}
          </span>
        );
      })}
    </div>
  );
}
