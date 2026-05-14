/**
 * Parse and normalize AstroLoreReport JSON from OpenAI or persisted clients.
 * Legacy responses may use astrologyBreakdown.aspectMeaning instead of theme/coreQuestion.
 */

import { z } from "zod";
import type { AstroLoreReport, AstrologyBreakdown } from "@/lib/lore/types";
import { astroLoreReportSchema } from "@/lib/lore/schemas";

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
    { message: "breakdown needs theme and/or legacy aspectMeaning" }
  );

const astroLoreReportLooseSchema = z.object({
  chapterTitle: z.string().min(1),
  oneLineSummary: z.string().min(1),
  astroLore: z.string().min(1),
  currentChapter: z.string().min(1),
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
  const t = theme.trim();
  if (t.length > 0 && t.length <= 120) {
    return `What is the real question behind: ${t}?`;
  }
  return "Are you reading this right, or is your brain doing improv again?";
}

function normalizeBreakdown(
  b: z.infer<typeof astrologyBreakdownLooseSchema>,
  chapterTitle: string,
  oneLineSummary: string
): AstrologyBreakdown {
  const theme =
    (b.theme?.trim() || b.aspectMeaning?.trim() || "").trim() ||
    "Transit emphasis on this headline contact (legacy row normalized).";
  const coreQuestion =
    (b.coreQuestion?.trim() || "").trim() ||
    deriveCoreQuestion(chapterTitle, oneLineSummary, theme);
  return {
    transit: b.transit.trim(),
    natalActivation: b.natalActivation.trim(),
    houseArea: b.houseArea,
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
  const normalized: AstroLoreReport = {
    chapterTitle: v.chapterTitle.trim(),
    oneLineSummary: v.oneLineSummary.trim(),
    astroLore: v.astroLore.trim(),
    currentChapter: v.currentChapter.trim(),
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
