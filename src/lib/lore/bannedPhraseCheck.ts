// Style guard. Scans the report's text fields for any banned phrase and
// returns a list of violations. The route uses violations[] to build a
// targeted retry reminder ("do not write: 'lean into'").

import type { AstroLoreReport } from "@/lib/lore/types";
import { allBannedPhraseStrings } from "@/lib/lore/voiceArtifactRules";

export type BannedPhraseCheck =
  | { ok: true }
  | {
      ok: false;
      /** Every field/phrase hit (same phrase may repeat per field). */
      violations: Array<{ field: string; phrase: string }>;
      /** Unique banned substrings that matched (stable sort). */
      matchedPhrases: string[];
    };

function uniqueMatchedPhrases(violations: Array<{ field: string; phrase: string }>): string[] {
  return Array.from(new Set(violations.map((v) => v.phrase))).sort((a, b) => a.localeCompare(b));
}

/** Word-boundary match for single-token bans; substring for multi-word phrases. */
function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function textContainsBannedPhrase(textLower: string, phraseLower: string): boolean {
  if (!phraseLower.includes(" ")) {
    return new RegExp(`\\b${escapeRegExp(phraseLower)}\\b`).test(textLower);
  }
  return textLower.includes(phraseLower);
}

function fieldsToScan(report: AstroLoreReport): Array<[string, string]> {
  const b = report.astrologyBreakdown;
  const dg = report.discernmentGuide;
  return [
    ["chapterTitle", report.chapterTitle],
    ["oneLineSummary", report.oneLineSummary],
    ["sourceMaterial", report.sourceMaterial],
    ["currentSky", report.currentSky],
    ["currentChapter", report.currentChapter],
    ["astroLore", report.astroLore],
    ["howLongThisLasts", report.howLongThisLasts],
    ...dg.spiralingIf.map((t, i) => [`discernmentGuide.spiralingIf[${i}]`, t] as [string, string]),
    ...dg.trustIntuitionIf.map((t, i) => [`discernmentGuide.trustIntuitionIf[${i}]`, t] as [string, string]),
    ["theMove", report.theMove],
    ["whyThisIsShowingUp", report.whyThisIsShowingUp],
    ["astrologyBreakdown.transit", b.transit],
    ["astrologyBreakdown.natalActivation", b.natalActivation],
    ["astrologyBreakdown.theme", b.theme],
    ["astrologyBreakdown.aspectMeaning", b.aspectMeaning],
    ["astrologyBreakdown.coreQuestion", b.coreQuestion],
    ...(b.houseArea ? [["astrologyBreakdown.houseArea", b.houseArea] as [string, string]] : []),
  ];
}

export function bannedPhraseCheck(report: AstroLoreReport): BannedPhraseCheck {
  const violations: Array<{ field: string; phrase: string }> = [];
  const phrases = allBannedPhraseStrings.map((p) => p.toLowerCase());
  for (const [field, text] of fieldsToScan(report)) {
    const lower = text.toLowerCase();
    for (const phrase of phrases) {
      if (textContainsBannedPhrase(lower, phrase)) {
        violations.push({ field, phrase });
      }
    }
  }
  return violations.length === 0
    ? { ok: true }
    : { ok: false, violations, matchedPhrases: uniqueMatchedPhrases(violations) };
}

export function formatBannedPhraseReminder(
  violations: Array<{ field: string; phrase: string }>
): string {
  const phrases = uniqueMatchedPhrases(violations);
  const quoted = phrases.map((p) => `"${p}"`).join(", ");
  const fields = Array.from(new Set(violations.map((v) => v.field))).join(", ");
  return (
    `Your previous response used banned phrase(s): ${quoted}. ` +
    `They appeared in these JSON fields: ${fields}. ` +
    `Rewrite the entire report without those exact words or close variants (same cliché with punctuation splits, extra spaces, or obvious synonyms like "energies" for "energy"). ` +
    `Do not use any banned phrase verbatim anywhere in any JSON string value (including tags). ` +
    `Stay specific and behavior-based.`
  );
}
