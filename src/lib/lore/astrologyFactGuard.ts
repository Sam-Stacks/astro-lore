// Anti-hallucination validator. Structured Outputs enforces shape, not facts;
// this guard enforces facts.
//
// What it checks (heuristic but practical):
//   1. Transit planet — astrologyBreakdown.transit must reference the active
//      transit planet, and must NOT reference a different planet as the
//      transit-actor.
//   2. Aspect — astrologyBreakdown.aspectMeaning must reference the active
//      aspect (or its workbook label).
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
    ["astrologyBreakdown.houseArea", b.houseArea ?? ""],
  ];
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
  const skyPlanets = new Set(
    ctx.currentSky.transitingPlanets.map((t) => t.planet as string)
  );
  const otherPlanetsInTransitField = findPlanets(transitField).filter(
    (p) =>
      p !== selected.transitPlanet &&
      // The natal target can legitimately appear here too (e.g. "Mars conjunct your Sun").
      p !== selected.natalTarget &&
      // Other planets named in the breakdown are OK if they are actually in the
      // current-sky list we passed to the model (not invented).
      !skyPlanets.has(p)
  );
  if (otherPlanetsInTransitField.length > 0) {
    violations.push(
      `astrologyBreakdown.transit names a planet that is not the active transit: ${otherPlanetsInTransitField.join(", ")}.`
    );
  }

  // 2. Aspect mention in astrologyBreakdown.aspectMeaning
  const aspectField = report.astrologyBreakdown.aspectMeaning;
  const aspectOk = aspectMentioned(aspectField, selected.aspect);
  if (!aspectOk) {
    violations.push(
      `astrologyBreakdown.aspectMeaning does not reference the active aspect "${selected.aspect}".`
    );
  }
  // Do not ban other aspect *words* here — models often contrast ("not a trine, a
  // conjunction") which would false-positive. The aspectOk check above already
  // requires the real aspect to appear.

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
  for (const [field, text] of allReportText(report)) {
    const claims = findPlanetInSignClaims(text);
    for (const { planet, sign } of claims) {
      const actual = natalBySigns.get(planet);
      if (!actual) continue;
      // Allow if the model is naming a TRANSIT placement (e.g. "Jupiter in Cancer" for current sky).
      // We check transitingPlanets too.
      const transitMatch = ctx.currentSky.transitingPlanets.find(
        (t) => t.planet === planet && t.sign === sign
      );
      if (actual !== sign && !transitMatch) {
        violations.push(
          `${field} claims "${planet} in ${sign}" but the natal chart has ${planet} in ${actual} and no current transit matches.`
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
  ].join("\n");
}
