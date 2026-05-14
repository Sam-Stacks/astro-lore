/**
 * Parse and normalize AstroLoreReport JSON from OpenAI or persisted clients.
 * Legacy responses may use astrologyBreakdown.aspectMeaning instead of theme/coreQuestion,
 * or omit howLongThisLasts / discernmentGuide.
 */

import { z } from "zod";
import type { AstroLoreReport, AstrologyBreakdown, DiscernmentGuide } from "@/lib/lore/types";
import { astroLoreReportSchema } from "@/lib/lore/schemas";
import {
  defaultAspectMeaningForAspect,
  inferAspectFromTransitBreakdown,
} from "@/lib/lore/breakdownAspectMeaning";

/** Breakdown as returned by older API versions (aspectMeaning only). */
const astrologyBreakdownLooseSchema = z
  .object({
    transit: z.string().min(1),
    natalActivation: z.string().min(1),
    houseArea: z.string().nullable(),
    theme: z.string().min(1).optional(),
    coreQuestion: z.string().min(1).optional(),
    aspectMeaning: z.string().min(1).optional(),
  })
  .refine(
    (b) => Boolean(b.theme?.trim()) || Boolean(b.aspectMeaning?.trim()),
    { message: "breakdown needs theme and/or legacy aspectMeaning row" }
  );

const discernmentGuideLooseSchema = z
  .object({
    spiralingIf: z.array(z.string()).optional(),
    trustIntuitionIf: z.array(z.string()).optional(),
  })
  .optional();

const astroLoreReportLooseSchema = z.object({
  chapterTitle: z.string().min(1),
  oneLineSummary: z.string().min(1),
  astroLore: z.string().min(1),
  currentChapter: z.string().min(1),
  howLongThisLasts: z.string().optional(),
  discernmentGuide: discernmentGuideLooseSchema,
  theMove: z.string().min(1),
  currentSky: z.string().min(1),
  whyThisIsShowingUp: z.string().min(1),
  sourceMaterial: z.string().min(1),
  astrologyBreakdown: astrologyBreakdownLooseSchema,
  tags: z.array(z.string()).min(1).max(8),
  intensity: z.number().int().min(1).max(10),
  precisionNote: z.string().nullable(),
  isFallback: z.boolean(),
});

const LEGACY_HOW_LONG =
  "This saved read did not store a timeline. Inner-planet contacts often move in days to weeks; outer planets can echo for months and revisit in waves when the sky comes back to the same degree story.";

const SPIRAL_PAD = [
  "You keep upgrading a soft worry into a full verdict without new receipts.",
  "Silence gets filed as evidence even when nothing new happened.",
  "You feel worse after stalking details, not clearer.",
] as const;

const TRUST_PAD = [
  "The same issue shows up with receipts, not guesses.",
  "Saying it out loud still tracks the next day.",
  "Someone else names the pattern without you feeding them lines.",
] as const;

function padDiscernment(g: z.infer<typeof discernmentGuideLooseSchema>): DiscernmentGuide {
  const s = [...(g?.spiralingIf ?? [])].map((x) => x.trim()).filter(Boolean);
  const t = [...(g?.trustIntuitionIf ?? [])].map((x) => x.trim()).filter(Boolean);
  let i = 0;
  while (s.length < 4) {
    s.push(SPIRAL_PAD[i % SPIRAL_PAD.length]!);
    i += 1;
  }
  i = 0;
  while (t.length < 4) {
    t.push(TRUST_PAD[i % TRUST_PAD.length]!);
    i += 1;
  }
  return {
    spiralingIf: s.slice(0, 8),
    trustIntuitionIf: t.slice(0, 8),
  };
}

function deriveCoreQuestion(
  chapterTitle: string,
  oneLineSummary: string,
  theme: string
): string {
  const title = chapterTitle.replace(/\s+/g, " ").trim();
  if (title.includes("?") && title.length >= 8 && title.length <= 120) {
    return title;
  }
  const hook = oneLineSummary.trim();
  const first = hook.split(/[.!?]/)[0]?.trim() ?? "";
  if (first.length >= 24 && first.length <= 140) {
    const clipped = first.length > 100 ? `${first.slice(0, 97)}…` : first;
    return `Is "${clipped.replace(/"/g, "'")}" the whole story, or is your brain filling in scenes?`;
  }
  const th = theme.trim();
  if (th.length > 0 && th.length <= 120) {
    return `What is the real question behind: ${th}?`;
  }
  return "Are you reading this right, or is your brain doing improv again?";
}

function looksLikeStructuredAspectDefinition(s: string): boolean {
  const t = s.trim();
  return /^(Conjunction means|A square is|An opposition pulls|A trine is|A sextile is)/i.test(t);
}

function normalizeBreakdown(
  b: z.infer<typeof astrologyBreakdownLooseSchema>,
  chapterTitle: string,
  oneLineSummary: string
): AstrologyBreakdown {
  const aspectGuess = inferAspectFromTransitBreakdown(b.transit) ?? "conjunction";
  const th0 = b.theme?.trim();
  const am0 = b.aspectMeaning?.trim();

  const theme =
    th0 ||
    (am0 && !looksLikeStructuredAspectDefinition(am0) ? am0 : "") ||
    "Headline transit emphasis (legacy row normalized).";

  const aspectMeaning =
    am0 && looksLikeStructuredAspectDefinition(am0)
      ? am0
      : defaultAspectMeaningForAspect(aspectGuess);

  const coreQuestion =
    (b.coreQuestion?.trim() || "").trim() ||
    deriveCoreQuestion(chapterTitle, oneLineSummary, theme);
  return {
    transit: b.transit.trim(),
    natalActivation: b.natalActivation.trim(),
    houseArea: b.houseArea,
    aspectMeaning,
    theme,
    coreQuestion,
  };
}

/**
 * Accepts current or legacy-shaped report objects and returns a canonical AstroLoreReport.
 */
export function parseAstroLoreReportFromJson(
  parsed: unknown
): { ok: true; report: AstroLoreReport } | { ok: false; error: string } {
  const loose = astroLoreReportLooseSchema.safeParse(parsed);
  if (!loose.success) {
    return { ok: false, error: loose.error.message };
  }
  const v = loose.data;
  const howLongThisLasts = (v.howLongThisLasts?.trim() || LEGACY_HOW_LONG).trim();
  const discernmentGuide = padDiscernment(v.discernmentGuide);
  const normalized: AstroLoreReport = {
    chapterTitle: v.chapterTitle.trim(),
    oneLineSummary: v.oneLineSummary.trim(),
    astroLore: v.astroLore.trim(),
    currentChapter: v.currentChapter.trim(),
    howLongThisLasts,
    discernmentGuide,
    theMove: v.theMove.trim(),
    currentSky: v.currentSky.trim(),
    whyThisIsShowingUp: v.whyThisIsShowingUp.trim(),
    sourceMaterial: v.sourceMaterial.trim(),
    astrologyBreakdown: normalizeBreakdown(
      v.astrologyBreakdown,
      v.chapterTitle,
      v.oneLineSummary
    ),
    tags: v.tags,
    intensity: v.intensity,
    precisionNote: v.precisionNote,
    isFallback: v.isFallback,
  };
  const strict = astroLoreReportSchema.safeParse(normalized);
  if (!strict.success) {
    return { ok: false, error: strict.error.message };
  }
  return { ok: true, report: strict.data };
}
