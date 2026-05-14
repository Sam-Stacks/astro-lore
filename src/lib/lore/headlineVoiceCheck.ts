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
  if (/\bthis transit indicates\b/i.test(summary)) {
    reasons.push('oneLineSummary must not use "this transit indicates".');
  }
  if (/\byou may experience\b/i.test(summary)) {
    reasons.push('oneLineSummary must not use "you may experience".');
  }
  if (/\byou are likely to\b/i.test(summary)) {
    reasons.push('oneLineSummary must not use "you are likely to".');
  }
  if (
    /\b(neptune|mars|venus|mercury|jupiter|saturn|uranus|pluto|sun|moon)\s+represents\b/i.test(
      summary
    )
  ) {
    reasons.push('oneLineSummary must not use textbook "Planet represents…" phrasing.');
  }

  return reasons.length === 0 ? { ok: true } : { ok: false, reasons };
}

export function formatHeadlineVoiceReminder(reasons: string[]): string {
  const bullets = reasons.map((r) => `- ${r}`).join("\n");
  return (
    `Your previous JSON failed headline/voice rules:\n${bullets}\n\n` +
    `Rewrite chapterTitle as a messy emotional question or TikTok-y chapter name (no "be like", no "vibes"). ` +
    `Rewrite oneLineSummary as ONE sharp hook: weave the real transit in naturally (not a lecture lead), no Co-Star template lines ("this transit indicates", "you may experience", "Planet represents").`
  );
}
