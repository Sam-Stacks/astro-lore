// Anti-hallucination validator. Structured Outputs enforces shape, not facts;
// this guard enforces facts.
//
// What it checks (heuristic but practical):
//   1. Transit planet — astrologyBreakdown.transit must reference the active
//      transit planet, and must NOT reference a different planet as the
//      transit-actor.
//   1b. Main fields + sourceMaterial must not reference other ranked transits.
//   1c. sourceMaterial must be substantive (natal baseline), not placeholders.
//   2. Aspect — must appear in astrologyBreakdown.transit and/or whyThisIsShowingUp.
//   3. Natal target — astrologyBreakdown.natalActivation must reference the
//      active natal target (Sun, Moon, Venus, etc).
//   4. When birth time is unknown — no field may say "rising", "ascendant",
//      "1st house" .. "12th house".
//   5. When birth time is known — any "Nth house" mention must match either
//      transitHouse or natalHouse from the context.
//   6. Any "<Planet> in <Sign>" claim must match a natal placement in the
//      context (so the model can't say "your Mercury in Aquarius" when the
//      natal chart actually has Mercury in Libra).

import type { AstroLoreReport } from "@/lib/lore/types";
import type { AstrologyContext, RankedTransit } from "@/lib/astro/types";
import { aspectDramaByName, type AspectName } from "@/lib/data/aspectDrama";

const ASPECT_SYNONYMS: Record<AspectName, readonly string[]> = {
  conjunction: ["conjunction", "conjunct", "conjoin"],
  square: ["square"],
  opposition: ["opposition", "opposite"],
  trine: ["trine"],
  sextile: ["sextile"],
};

function aspectMentioned(field: string, aspect: AspectName): boolean {
  if (ASPECT_SYNONYMS[aspect].some((w) => find(field, w))) return true;
  const aspectLabel = aspectDramaByName[aspect]?.genZLabel ?? "";
  if (!aspectLabel) return false;
  const firstPhrase = aspectLabel.split(",")[0].trim();
  return firstPhrase.length > 0 && find(field, firstPhrase);
}

const PLANET_NAMES = [
  "Sun",
  "Moon",
  "Mercury",
  "Venus",
  "Mars",
  "Jupiter",
  "Saturn",
  "Uranus",
  "Neptune",
  "Pluto",
] as const;
type Planet = (typeof PLANET_NAMES)[number];

const ZODIAC_SIGNS = [
  "Aries",
  "Taurus",
  "Gemini",
  "Cancer",
  "Leo",
  "Virgo",
  "Libra",
  "Scorpio",
  "Sagittarius",
  "Capricorn",
  "Aquarius",
  "Pisces",
] as const;

export type FactGuardCheck =
  | { ok: true }
  | { ok: false; violations: string[] };

function find(text: string, term: string): boolean {
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`\\b${escaped}\\b`, "i").test(text);
}

function findPlanets(text: string): Planet[] {
  return PLANET_NAMES.filter((p) => find(text, p));
}

function findHouses(text: string): number[] {
  const re = /\b(\d{1,2})(?:st|nd|rd|th)\s+house\b/gi;
  const out: number[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const n = parseInt(m[1], 10);
    if (n >= 1 && n <= 12) out.push(n);
  }
  return out;
}

function findPlanetInSignClaims(
  text: string
): Array<{ planet: Planet; sign: (typeof ZODIAC_SIGNS)[number] }> {
  const re = new RegExp(
    `\\b(${PLANET_NAMES.join("|")})\\s+in\\s+(${ZODIAC_SIGNS.join("|")})\\b`,
    "gi"
  );
  const out: Array<{ planet: Planet; sign: (typeof ZODIAC_SIGNS)[number] }> = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const planet = PLANET_NAMES.find(
      (p) => p.toLowerCase() === m![1].toLowerCase()
    );
    const sign = ZODIAC_SIGNS.find((s) => s.toLowerCase() === m![2].toLowerCase());
    if (planet && sign) out.push({ planet, sign });
  }
  return out;
}

function allReportText(report: AstroLoreReport): Array<[string, string]> {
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
    ["astrologyBreakdown.houseArea", b.houseArea ?? ""],
  ];
}

/** Main narrative + breakdown fields that must reference only the selected ranked transit. */
function mainTransitFocusFields(report: AstroLoreReport): Array<[string, string]> {
  const b = report.astrologyBreakdown;
  const dg = report.discernmentGuide;
  return [
    ["chapterTitle", report.chapterTitle],
    ["oneLineSummary", report.oneLineSummary],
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
    ["astrologyBreakdown.houseArea", b.houseArea ?? ""],
    ["astrologyBreakdown.theme", b.theme],
    ["astrologyBreakdown.aspectMeaning", b.aspectMeaning],
    ["astrologyBreakdown.coreQuestion", b.coreQuestion],
  ];
}

/** Same one-transit isolation as main fields, plus sourceMaterial (natal baseline must not leak other transits). */
function transitIsolationFields(report: AstroLoreReport): Array<[string, string]> {
  return [...mainTransitFocusFields(report), ["sourceMaterial", report.sourceMaterial]];
}

const GENERIC_SOURCE_MATERIAL = new Set([
  "astrology facts",
  "natal chart",
  "source material",
  "the natal chart",
  "your natal chart",
  "horoscope",
]);

/** Transit planets from non-headline ranked transits (unique). Omits same-planet rows (combo guard) and the selected natal target when it is another transit's actor (e.g. Mars→Sun headline vs Venus→Sun). */
function secondaryTransitActorPlanets(
  ctx: AstrologyContext,
  selected: RankedTransit
): Planet[] {
  const seen = new Set<Planet>();
  const out: Planet[] = [];
  for (const t of ctx.rankedTransits.slice(1)) {
    if (t.transitPlanet === selected.transitPlanet) continue;
    if (t.transitPlanet === selected.natalTarget) continue;
    const p = t.transitPlanet as Planet;
    if (!seen.has(p)) {
      seen.add(p);
      out.push(p);
    }
  }
  return out;
}

function mentionsSecondaryRankedTransit(text: string, t: RankedTransit): boolean {
  if (!find(text, t.transitPlanet)) return false;
  if (!aspectMentioned(text, t.aspect)) return false;
  if (t.natalTarget === "Ascendant") {
    return /\b(ascendant|rising)\b/i.test(text);
  }
  return find(text, t.natalTarget);
}

export function astrologyFactGuard(
  report: AstroLoreReport,
  ctx: AstrologyContext,
  selected: RankedTransit
): FactGuardCheck {
  const violations: string[] = [];

  // 1. Transit planet in astrologyBreakdown.transit
  const transitField = report.astrologyBreakdown.transit;
  if (!find(transitField, selected.transitPlanet)) {
    violations.push(
      `astrologyBreakdown.transit does not name the active transit planet "${selected.transitPlanet}".`
    );
  }
  const otherPlanetsInTransitField = findPlanets(transitField).filter(
    (p) =>
      p !== selected.transitPlanet &&
      // Natal target of the selected aspect (e.g. "Mars conjunct your Sun").
      p !== selected.natalTarget
  );
  if (otherPlanetsInTransitField.length > 0) {
    violations.push(
      `astrologyBreakdown.transit names a planet that is not part of the selected transit: ${otherPlanetsInTransitField.join(", ")}.`
    );
  }

  // 1b. Main report + sourceMaterial must not discuss other ranked transits (one transit at a time).
  const secondaryActors = secondaryTransitActorPlanets(ctx, selected);
  const secondaryRanked = ctx.rankedTransits.slice(1);
  for (const [field, text] of transitIsolationFields(report)) {
    for (const planet of secondaryActors) {
      if (find(text, planet)) {
        violations.push(
          `${field} mentions "${planet}", a transit actor from a non-selected ranked transit — ` +
            (field === "sourceMaterial"
              ? "keep sourceMaterial on the activated natal baseline only; do not discuss other transits."
              : "only the selected transit may appear in this field.")
        );
      }
    }
    for (const t of secondaryRanked) {
      if (mentionsSecondaryRankedTransit(text, t)) {
        violations.push(
          `${field} describes another ranked transit (${t.transitPlanet} ${t.aspect} natal ${t.natalTarget}) instead of staying on the selected transit only.`
        );
      }
    }
  }

  // 1c. sourceMaterial must describe the activated natal baseline (not placeholders).
  const sm = report.sourceMaterial.trim();
  if (sm.length < 20) {
    violations.push(
      "sourceMaterial is too short — write at least a full sentence naming the natal target and what it represents in plain language."
    );
  }
  if (GENERIC_SOURCE_MATERIAL.has(sm.toLowerCase())) {
    violations.push(
      `sourceMaterial is a generic placeholder — replace it with a concrete you/your description of natal ${selected.natalTarget}.`
    );
  }
  if (selected.natalTarget === "Ascendant") {
    if (!/\b(ascendant|rising)\b/i.test(sm)) {
      violations.push(
        'sourceMaterial must name the activated point (e.g. "rising" or "ascendant") when the natal target is the Ascendant.'
      );
    }
  } else if (!find(sm, selected.natalTarget)) {
    violations.push(
      `sourceMaterial must name the natal target "${selected.natalTarget}" (the point this transit is lighting up).`
    );
  }
  if (selected.natalTargetSign && !find(sm, selected.natalTargetSign)) {
    violations.push(
      `sourceMaterial must include the natal target's sign "${selected.natalTargetSign}" when that sign is in the astrology context.`
    );
  }

  // 2. Aspect must appear clearly in breakdown.transit and/or whyThisIsShowingUp
  const whyField = report.whyThisIsShowingUp;
  const aspectOk =
    aspectMentioned(transitField, selected.aspect) ||
    aspectMentioned(whyField, selected.aspect);
  if (!aspectOk) {
    violations.push(
      `Active aspect "${selected.aspect}" must appear in astrologyBreakdown.transit and/or whyThisIsShowingUp (e.g. conjunct, square, opposite).`
    );
  }
  const aspectMeaningField = report.astrologyBreakdown.aspectMeaning;
  if (!aspectMentioned(aspectMeaningField, selected.aspect)) {
    violations.push(
      `astrologyBreakdown.aspectMeaning must explain the active aspect "${selected.aspect}".`
    );
  }
  for (const aspect of Object.keys(ASPECT_SYNONYMS) as AspectName[]) {
    if (aspect !== selected.aspect && aspectMentioned(aspectMeaningField, aspect)) {
      violations.push(
        `astrologyBreakdown.aspectMeaning describes "${aspect}" but the active aspect is "${selected.aspect}".`
      );
    }
  }

  // 3. Natal target in astrologyBreakdown.natalActivation
  const natalField = report.astrologyBreakdown.natalActivation;
  if (selected.natalTarget !== "Ascendant") {
    if (!find(natalField, selected.natalTarget)) {
      violations.push(
        `astrologyBreakdown.natalActivation does not name the active natal target "${selected.natalTarget}".`
      );
    }
  }

  // 4 + 5. House and rising rules
  const houseTerms = /\b(rising|ascendant)\b/i;
  /** When birth time is known, only the breakdown fields are held to strict house-number matching — narrative sections often reference other life areas. */
  const strictHouseFields: Array<[string, string]> = [
    ["astrologyBreakdown.transit", report.astrologyBreakdown.transit],
    ["astrologyBreakdown.natalActivation", report.astrologyBreakdown.natalActivation],
    ["astrologyBreakdown.theme", report.astrologyBreakdown.theme],
    ["astrologyBreakdown.aspectMeaning", report.astrologyBreakdown.aspectMeaning],
    ["astrologyBreakdown.houseArea", report.astrologyBreakdown.houseArea ?? ""],
  ];
  for (const [field, text] of allReportText(report)) {
    if (!ctx.precision.birthTimeKnown) {
      if (houseTerms.test(text)) {
        violations.push(
          `${field} mentions rising/ascendant but birth time is unknown.`
        );
      }
      const houses = findHouses(text);
      if (houses.length > 0) {
        violations.push(
          `${field} mentions house ${houses.join(", ")} but birth time is unknown.`
        );
      }
    }
  }
  if (ctx.precision.birthTimeKnown) {
    const allowed = new Set<number>();
    if (typeof selected.transitHouse === "number") allowed.add(selected.transitHouse);
    if (typeof selected.natalHouse === "number") allowed.add(selected.natalHouse);
    for (const [field, text] of strictHouseFields) {
      const houses = findHouses(text);
      const wrong = houses.filter((h) => !allowed.has(h));
      if (wrong.length > 0) {
        violations.push(
          `${field} mentions house ${wrong.join(", ")} but only houses [${[...allowed].join(", ") || "none"}] are in the active transit context.`
        );
      }
    }
  }

  // 6. "Planet in Sign" claims must match the natal chart.
  const natalBySigns = new Map<string, string>();
  for (const p of ctx.natal.planets) {
    natalBySigns.set(p.planet, p.sign);
  }
  const strictTransitSkyFieldNames = new Set(
    transitIsolationFields(report).map(([name]) => name)
  );
  for (const [field, text] of allReportText(report)) {
    const claims = findPlanetInSignClaims(text);
    for (const { planet, sign } of claims) {
      const actual = natalBySigns.get(planet);
      if (!actual) continue;
      const transitMatch = ctx.currentSky.transitingPlanets.find(
        (t) => t.planet === planet && t.sign === sign
      );
      const strictTransitSky = strictTransitSkyFieldNames.has(field);
      const transitOk =
        transitMatch &&
        (!strictTransitSky || transitMatch.planet === selected.transitPlanet);
      if (actual !== sign && !transitOk) {
        violations.push(
          `${field} claims "${planet} in ${sign}" but the natal chart has ${planet} in ${actual} and no allowed transit match for this field.`
        );
      }
    }
  }

  return violations.length === 0 ? { ok: true } : { ok: false, violations };
}

export function formatFactGuardReminder(violations: string[]): string {
  return [
    "Your previous output contained factual drift. Fix every issue below before regenerating:",
    ...violations.map((v) => `  - ${v}`),
    "Use only the facts already provided in the brief. Do not substitute planets, aspects, signs, or houses.",
    "Write only about the selected headline transit in chapterTitle, oneLineSummary, currentSky, currentChapter, astroLore, howLongThisLasts, discernmentGuide, theMove, whyThisIsShowingUp, and astrologyBreakdown — do not name other ranked transits or other transiting planets.",
    "Make sourceMaterial a concrete natal-baseline paragraph about the activated natal target (you/your), not a section title.",
  ].join("\n");
}
