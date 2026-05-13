// Style guard. Scans the report's text fields for any banned phrase and
// returns a list of violations. The route uses violations[] to build a
// targeted retry reminder ("do not write: 'lean into'").

import type { AstroLoreReport } from "@/lib/lore/types";
import { bannedPhraseStrings } from "@/lib/data/bannedPhrases";

export type BannedPhraseCheck =
  | { ok: true }
  | { ok: false; violations: Array<{ field: string; phrase: string }> };

function fieldsToScan(report: AstroLoreReport): Array<[string, string]> {
  const b = report.astrologyBreakdown;
  return [
    ["chapterTitle", report.chapterTitle],
    ["oneLineSummary", report.oneLineSummary],
    ["sourceMaterial", report.sourceMaterial],
    ["currentSky", report.currentSky],
    ["currentChapter", report.currentChapter],
    ["astroLore", report.astroLore],
    ["whyThisIsShowingUp", report.whyThisIsShowingUp],
    ["astrologyBreakdown.transit", b.transit],
    ["astrologyBreakdown.natalActivation", b.natalActivation],
    ["astrologyBreakdown.aspectMeaning", b.aspectMeaning],
    ...(b.houseArea ? [["astrologyBreakdown.houseArea", b.houseArea] as [string, string]] : []),
  ];
}

export function bannedPhraseCheck(report: AstroLoreReport): BannedPhraseCheck {
  const violations: Array<{ field: string; phrase: string }> = [];
  const phrases = bannedPhraseStrings.map((p) => p.toLowerCase());
  for (const [field, text] of fieldsToScan(report)) {
    const lower = text.toLowerCase();
    for (const phrase of phrases) {
      if (lower.includes(phrase)) {
        violations.push({ field, phrase });
      }
    }
  }
  return violations.length === 0 ? { ok: true } : { ok: false, violations };
}

export function formatBannedPhraseReminder(
  violations: Array<{ field: string; phrase: string }>
): string {
  const unique = Array.from(new Set(violations.map((v) => `"${v.phrase}"`))).join(", ");
  return `Your previous output contained banned phrases (${unique}). Rewrite WITHOUT these phrases. Stay specific and behavior-based.`;
}
