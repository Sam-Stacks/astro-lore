import type { AstroLoreReport } from "@/lib/lore/types";
import type { RankedTransit } from "@/lib/astro/types";

export type RepetitionCheck = { ok: true } | { ok: false; reasons: string[] };

function prefixNorm(s: string, max = 72): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9\s]/gi, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

const ABSTRACT_PHRASES = [
  "emotional landscape",
  "blurred reality",
  "heightened sensitivity",
] as const;

const WHY_EMOTIONAL_MARKERS = [
  "not you ",
  "not you,",
  "your brain is",
  "group chat",
  "side character",
  "spiraling",
] as const;

/**
 * Lightweight anti-copy-paste guard: different sections must not open the same
 * or recycle the same abstract filler / transit lead across narrative slots.
 */
export function repetitionCheck(
  report: AstroLoreReport,
  transitLeadIn: string
): RepetitionCheck {
  const reasons: string[] = [];

  const dg = report.discernmentGuide;
  const discernmentBlob = [...dg.spiralingIf, ...dg.trustIntuitionIf].join(" ");
  const narrative: [string, string][] = [
    ["astroLore", report.astroLore],
    ["currentChapter", report.currentChapter],
    ["howLongThisLasts", report.howLongThisLasts],
    ["discernmentGuide", discernmentBlob],
    ["theMove", report.theMove],
    ["currentSky", report.currentSky],
    ["whyThisIsShowingUp", report.whyThisIsShowingUp],
  ];

  for (let i = 0; i < narrative.length; i += 1) {
    for (let j = i + 1; j < narrative.length; j += 1) {
      const [aName, aText] = narrative[i]!;
      const [bName, bText] = narrative[j]!;
      const pa = prefixNorm(aText);
      const pb = prefixNorm(bText);
      if (pa.length >= 36 && pb.length >= 36 && pa === pb) {
        reasons.push(
          `${aName} and ${bName} open with the same structure — rewrite so each section has a distinct job.`
        );
      }
    }
  }

  const lead = transitLeadIn.trim();
  if (lead.length >= 12) {
    const low = lead.toLowerCase();
    const inAstro = report.astroLore.toLowerCase().includes(low);
    const inChapter = report.currentChapter.toLowerCase().includes(low);
    if (inAstro && inChapter) {
      reasons.push(
        "Do not paste the same transit lead into both astroLore and currentChapter — keep the hook in oneLineSummary; deepen elsewhere."
      );
    }
  }

  for (const phrase of ABSTRACT_PHRASES) {
    const hits = narrative.filter(([, t]) => t.toLowerCase().includes(phrase));
    if (hits.length >= 2) {
      reasons.push(
        `Abstract phrase "${phrase}" appears in multiple sections (${hits.map(([n]) => n).join(", ")}) — ground once in a lived scene or drop the echo.`
      );
    }
  }

  if (report.currentSky.length > 380) {
    reasons.push(
      "currentSky is too long — keep it short: transit-in-sign + one plain sentence of context."
    );
  }

  const why = report.whyThisIsShowingUp;
  const whyLow = why.toLowerCase();
  const markerHits = WHY_EMOTIONAL_MARKERS.filter((m) => whyLow.includes(m)).length;
  if (why.length > 420 && markerHits >= 3) {
    reasons.push(
      "whyThisIsShowingUp reads like emotional body copy — keep mechanics plain (transit + aspect + natal + house), not a second astroLore."
    );
  }

  return reasons.length === 0 ? { ok: true } : { ok: false, reasons };
}

export function formatRepetitionReminder(reasons: string[]): string {
  const bullets = reasons.map((r) => `- ${r}`).join("\n");
  return (
    `Your previous JSON failed SECTION DISTINCTNESS checks:\n${bullets}\n\n` +
    `Each section must perform a different job:\n` +
    `- astroLore: inner monologue, concrete social/emotional details.\n` +
    `- currentChapter: lived emotional pattern / what this era is asking.\n` +
    `- howLongThisLasts: honest time-scale / waves — not a second chapter essay.\n` +
    `- discernmentGuide: spiraling vs evidence lists — not generic advice paragraphs.\n` +
    `- theMove: one short action boundary (validate feeling, split feelings from facts).\n` +
    `- currentSky: short transit-in-sign context only.\n` +
    `- whyThisIsShowingUp: astrology mechanics in plain words (no emotional recap of astroLore).\n` +
    `Rewrite the overlapping fields only; do not repeat the same opening or the same abstract phrase across boxes.`
  );
}

export function transitLeadInFromSelected(selected: RankedTransit): string {
  const spoken =
    selected.aspect === "conjunction"
      ? "conjunct"
      : selected.aspect === "opposition"
        ? "opposite"
        : selected.aspect;
  return `${selected.transitPlanet} ${spoken} your ${selected.natalTarget}`;
}
