// Output-layer types. The LLM returns AstroLoreReport; the API route returns
// { report, context } so the UI can render the raw astrology basis.

import type { AstrologyContext, RankedTransit } from "@/lib/astro/types";

export type AstrologyBreakdown = {
  transit: string;
  natalActivation: string;
  /** Null when birth time is unknown (no reliable house). */
  houseArea: string | null;
  /** What the aspect means in plain English (not workbook shorthand). */
  aspectMeaning: string;
  /** Short fact row: life-areas / emotional flavor of this transit (no essay). */
  theme: string;
  /** One punchy question in quotes or plain text — the chapter's core doubt. */
  coreQuestion: string;
};

export type DiscernmentGuide = {
  spiralingIf: string[];
  trustIntuitionIf: string[];
};

export type AstroLoreReport = {
  chapterTitle: string;
  /** Hook under the title: name the transit early, then the behavioral sting. */
  oneLineSummary: string;
  /** Emotional theme / chapter vibe — collage, inner monologue, pattern (before “live chapter”). */
  astroLore: string;
  /** What they are living through right now: scene, stakes, named tension. */
  currentChapter: string;
  /** Plain-language duration / waves — only use timing facts supplied in the brief. */
  howLongThisLasts: string;
  /** Spiraling vs intuition — behavioral bullets, not generic “trust your gut.” */
  discernmentGuide: DiscernmentGuide;
  /** Short action line (discernmentGuide carries the heavier framing). */
  theMove: string;
  /** Transit-in-sign sky line; supporting context after the emotional stack. */
  currentSky: string;
  whyThisIsShowingUp: string;
  /** Natal baseline only (second person); keep after mechanics in the UI. */
  sourceMaterial: string;
  astrologyBreakdown: AstrologyBreakdown;
  tags: string[];
  /** 1..10 drama score. */
  intensity: number;
  /** Set when birth time is unknown, otherwise null. */
  precisionNote: string | null;
  isFallback: boolean;
};

/** The workbook's native AstroTweets atom — lives inside the report's currentChapter / astroLore voice. */
export type AstroTweetAtom = {
  title: string;
  hook: string;
  behavior: string;
  truth: string;
  tags: string[];
  intensity: number;
  is_fallback: boolean;
};

export type GenerateReportResponse = {
  report: AstroLoreReport;
  context: AstrologyContext;
  /** The ranked transit chosen as the main Current Chapter. */
  selectedTransit: RankedTransit;
};

export type GenerateChartResponse = {
  context: AstrologyContext;
  selectedTransit: RankedTransit;
  chartSignature: string;
  chartFactsHash: string;
};
