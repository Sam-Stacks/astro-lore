// Style guard. Scans the report's text fields for any banned phrase and
// returns a list of violations. The route uses violations[] to build a
// targeted retry reminder ("do not write: 'lean into'").

import type { AstroLoreReport } from "@/lib/lore/types";
import { hardBannedPhraseStrings } from "@/lib/lore/voiceArtifactRules";

export type BannedPhraseCheck =
  | { ok: true }
  | {
      ok: false;
      /** Every field/phrase hit (same phrase may repeat per field). */
      violations: BannedPhraseViolation[];
      /** Unique banned substrings that matched (stable sort). */
      matchedPhrases: string[];
    };

export type BannedPhraseViolation = {
  field: string;
  phrase: string;
  /** Short safe context for logs and retry reminders. */
  excerpt: string;
};

function uniqueMatchedPhrases(violations: Array<{ field: string; phrase: string }>): string[] {
  return Array.from(new Set(violations.map((v) => v.phrase))).sort((a, b) => a.localeCompare(b));
}

/** Word-boundary match for single-token bans; substring for multi-word phrases. */
function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function bannedPhraseMatch(
  text: string,
  textLower: string,
  phraseLower: string
): { index: number; length: number } | null {
  if (!phraseLower.includes(" ")) {
    const match = new RegExp(`\\b${escapeRegExp(phraseLower)}\\b`).exec(textLower);
    return match ? { index: match.index, length: match[0]?.length ?? phraseLower.length } : null;
  }
  const index = textLower.indexOf(phraseLower);
  if (index < 0) return null;
  return { index, length: Math.min(text.length - index, phraseLower.length) };
}

function excerptAround(text: string, index: number, length: number): string {
  const start = Math.max(0, index - 42);
  const end = Math.min(text.length, index + length + 42);
  const prefix = start > 0 ? "..." : "";
  const suffix = end < text.length ? "..." : "";
  const before = text.slice(start, index);
  const match = text.slice(index, index + length);
  const after = text.slice(index + length, end);
  return `${prefix}${before}[${match}]${after}${suffix}`.replace(/\s+/g, " ").trim();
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
  const violations: BannedPhraseViolation[] = [];
  const phrases = hardBannedPhraseStrings.map((p) => p.toLowerCase());
  for (const [field, text] of fieldsToScan(report)) {
    const lower = text.toLowerCase();
    for (const phrase of phrases) {
      const match = bannedPhraseMatch(text, lower, phrase);
      if (match) {
        violations.push({
          field,
          phrase,
          excerpt: excerptAround(text, match.index, match.length),
        });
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
  const excerpts = violations
    .filter((v): v is BannedPhraseViolation => "excerpt" in v && typeof v.excerpt === "string")
    .slice(0, 4)
    .map((v) => `${v.field}: ${v.excerpt}`)
    .join(" | ");
  return (
    `Your previous response used banned phrase(s): ${quoted}. ` +
    `They appeared in these JSON fields: ${fields}. ` +
    (excerpts ? `Violating excerpts: ${excerpts}. ` : "") +
    `Rewrite the entire report without those exact words or close variants (same cliché with punctuation splits, extra spaces, or obvious synonyms like "energies" for "energy"). ` +
    `Do not use any banned phrase verbatim anywhere in any JSON string value (including tags). ` +
    `Stay specific and behavior-based.`
  );
}
