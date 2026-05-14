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
    ["astroLore", report.astroLore],
    ["currentChapter", report.currentChapter],
    ["theMove", report.theMove],
    ["whyThisIsShowingUp", report.whyThisIsShowingUp],
    ["theme", report.astrologyBreakdown.theme],
    ["coreQuestion", report.astrologyBreakdown.coreQuestion],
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
    `Your previous JSON failed BODY copy rules (astroLore, currentChapter, theMove, whyThisIsShowingUp, astrologyBreakdown.theme, astrologyBreakdown.coreQuestion):\n${bullets}\n\n` +
    `Rewrite those fields only:\n` +
    `- astroLore: messy inner monologue — new layer vs the hook; no textbook astrology.\n` +
    `- currentChapter: the life chapter / emotional pattern — new layer vs astroLore.\n` +
    `- theMove: one grounded directive — validate feeling, split feelings from facts; 2–3 tight sentences max.\n` +
    `- whyThisIsShowingUp: plain mechanics (transit + aspect + natal + house if allowed) — no emotional recap of astroLore.\n` +
    `- astrologyBreakdown.theme / coreQuestion: short fact-row labels only (no mini-essays).\n` +
    `Use at most one slang/metaphor per paragraph in astroLore/currentChapter/theMove. No "things get intense", "who even knows", or empty "vibes".`
  );
}
