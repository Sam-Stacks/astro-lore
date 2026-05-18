// Score candidate transits and return the top 1..3.
//
// Heuristic (kept simple and explainable; every score returns a scoreReasons list):
//   - Outer planets (Pluto/Neptune/Uranus/Saturn/Jupiter) score higher than fast Moon transits.
//   - conjunction / opposition / square > trine > sextile.
//   - Tighter orb is better (linear within 0..6 degrees).
//   - Personal natal targets (Sun, Moon, Ascendant, Venus, Mars, Mercury) get a bonus.
//   - Applying aspects get a small bonus.
//   - Known house data gets a small bonus.

import type { PlanetName, RankedTransit } from "@/lib/astro/types";
import type { CandidateTransit } from "@/lib/astro/providers/types";

const TRANSIT_PLANET_WEIGHT: Record<PlanetName, number> = {
  Pluto: 30,
  Neptune: 28,
  Uranus: 26,
  Saturn: 24,
  Jupiter: 22,
  Mars: 16,
  Venus: 14,
  Mercury: 12,
  Sun: 12,
  Moon: 6,
};

const ASPECT_WEIGHT = {
  conjunction: 24,
  opposition: 22,
  square: 20,
  trine: 14,
  sextile: 10,
} as const;

const PERSONAL_TARGET_BONUS: Record<string, number> = {
  Sun: 10,
  Moon: 10,
  Ascendant: 10,
  Venus: 8,
  Mars: 8,
  Mercury: 6,
};

const MAX_ORB_DEGREES = 6;

function score(c: CandidateTransit): { score: number; reasons: string[] } {
  const reasons: string[] = [];
  let total = 0;

  const tw = TRANSIT_PLANET_WEIGHT[c.transitPlanet] ?? 8;
  total += tw;
  reasons.push(`transit ${c.transitPlanet} +${tw}`);

  const aw = ASPECT_WEIGHT[c.aspect];
  total += aw;
  reasons.push(`aspect ${c.aspect} +${aw}`);

  const personalBonus = PERSONAL_TARGET_BONUS[c.natalTarget] ?? 0;
  if (personalBonus > 0) {
    total += personalBonus;
    reasons.push(`personal target ${c.natalTarget} +${personalBonus}`);
  }

  if (typeof c.orbDegrees === "number") {
    const clamped = Math.max(0, Math.min(MAX_ORB_DEGREES, c.orbDegrees));
    const orbBonus = Math.round(((MAX_ORB_DEGREES - clamped) / MAX_ORB_DEGREES) * 12);
    total += orbBonus;
    reasons.push(`orb ${clamped.toFixed(1)}deg +${orbBonus}`);
  }

  if (c.applying === true) {
    total += 4;
    reasons.push("applying +4");
  }

  if (typeof c.transitHouse === "number") {
    total += 2;
    reasons.push("transit house known +2");
  }
  if (typeof c.natalHouse === "number") {
    total += 2;
    reasons.push("natal house known +2");
  }

  return { score: total, reasons };
}

export function rankTransits(
  candidates: readonly CandidateTransit[],
  limit = 3
): RankedTransit[] {
  const scored = candidates.map((c) => {
    const s = score(c);
    return {
      transitPlanet: c.transitPlanet,
      transitSign: c.transitSign,
      transitHouse: c.transitHouse,
      aspect: c.aspect,
      natalTarget: c.natalTarget,
      natalTargetSign: c.natalTargetSign,
      natalHouse: c.natalHouse,
      orbDegrees: c.orbDegrees,
      applying: c.applying,
      activeWindowLabel: c.activeWindowLabel ?? null,
      timing: c.timing ?? null,
      score: s.score,
      scoreReasons: s.reasons,
    } satisfies RankedTransit;
  });
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, Math.max(1, Math.min(limit, scored.length)));
}
