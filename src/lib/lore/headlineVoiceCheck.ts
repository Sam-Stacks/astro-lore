import type { AstroLoreReport } from "@/lib/lore/types";

export type HeadlineVoiceCheck = { ok: true } | { ok: false; reasons: string[] };

/**
 * Lightweight style gate for the top of the report (pass 1).
 * Does not replace bannedPhraseCheck or astrologyFactGuard.
 */
export function headlineVoiceCheck(report: AstroLoreReport): HeadlineVoiceCheck {
  const reasons: string[] = [];
  const title = report.chapterTitle.toLowerCase();
  const summary = report.oneLineSummary.toLowerCase();

  if (title.includes("be like")) {
    reasons.push('chapterTitle must not contain "be like" (no "Planet in Sign be like" headlines).');
  }
  if (title.includes("vibes")) {
    reasons.push('chapterTitle must not contain "vibes".');
  }
  if (summary.includes("be like")) {
    reasons.push('oneLineSummary must not contain "be like".');
  }
  if (summary.includes("things get intense")) {
    reasons.push('oneLineSummary must not contain "things get intense".');
  }
  if (summary.includes("vibes")) {
    reasons.push('oneLineSummary must not contain "vibes".');
  }
  if (summary.includes("who even knows")) {
    reasons.push('oneLineSummary must not contain "who even knows".');
  }

  return reasons.length === 0 ? { ok: true } : { ok: false, reasons };
}

export function formatHeadlineVoiceReminder(reasons: string[]): string {
  const bullets = reasons.map((r) => `- ${r}`).join("\n");
  return (
    `Your previous JSON failed headline/voice rules:\n${bullets}\n\n` +
    `Rewrite chapterTitle as a short chapter name (no "be like", no "vibes"). ` +
    `Rewrite oneLineSummary to lead with the real transit in plain English (e.g. "Neptune conjunct your Moon is …") using the FACTS line, with no vague filler. ` +
    `Tighten currentChapter and astroLore: coherent, at most one slang/metaphor per sentence, state the transit early, no slang collage.`
  );
}
