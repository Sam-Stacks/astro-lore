import type { AstroLoreReport } from "@/lib/lore/types";

export type BodyVoiceCheck = { ok: true } | { ok: false; reasons: string[] };

function hasVibesFiller(text: string): boolean {
  return /\bvibes\b/i.test(text);
}

/**
 * Pass 2: filler and hype in body fields (after headline checks).
 */
export function bodyVoiceCheck(report: AstroLoreReport): BodyVoiceCheck {
  const reasons: string[] = [];
  const fields: [string, string][] = [
    ["currentChapter", report.currentChapter],
    ["astroLore", report.astroLore],
    ["whyThisIsShowingUp", report.whyThisIsShowingUp],
    ["aspectMeaning", report.astrologyBreakdown.aspectMeaning],
  ];

  for (const [name, text] of fields) {
    const low = text.toLowerCase();
    if (low.includes("things get intense")) {
      reasons.push(`${name}: remove vague phrase "things get intense".`);
    }
    if (low.includes("who even knows")) {
      reasons.push(`${name}: remove "who even knows".`);
    }
    if (hasVibesFiller(text)) {
      reasons.push(`${name}: do not use "vibes" as empty filler.`);
    }
  }

  return reasons.length === 0 ? { ok: true } : { ok: false, reasons };
}

export function formatBodyVoiceReminder(reasons: string[]): string {
  const bullets = reasons.map((r) => `- ${r}`).join("\n");
  return (
    `Your previous JSON failed BODY copy rules (currentChapter, astroLore, whyThisIsShowingUp, aspectMeaning):\n${bullets}\n\n` +
    `Rewrite those fields only:\n` +
    `- currentChapter: immediate situation and stakes — new layer vs oneLineSummary, not a paraphrase.\n` +
    `- astroLore: behaviors, reactions, inner pattern — must not repeat currentChapter's core sentence; add new detail.\n` +
    `- whyThisIsShowingUp: plain English — name transit planet + aspect + natal target, then one clear life sentence (see system GOOD EXAMPLE).\n` +
    `- aspectMeaning: explain the aspect mechanic in plain English, then at most one vivid clause (see system GOOD EXAMPLE).\n` +
    `Use at most one slang/metaphor per paragraph across these fields. No "things get intense", "who even knows", or empty "vibes".`
  );
}
