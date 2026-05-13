// Output-layer types. The LLM returns AstroLoreReport; the API route returns
// { report, context } so the UI can render the raw astrology basis.

import type { AstrologyContext, RankedTransit } from "@/lib/astro/types";

export type AstrologyBreakdown = {
  transit: string;
  natalActivation: string;
  /** Null when birth time is unknown (no reliable house). */
  houseArea: string | null;
  aspectMeaning: string;
};

export type AstroLoreReport = {
  chapterTitle: string;
  oneLineSummary: string;
  sourceMaterial: string;
  currentSky: string;
  currentChapter: string;
  astroLore: string;
  whyThisIsShowingUp: string;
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
