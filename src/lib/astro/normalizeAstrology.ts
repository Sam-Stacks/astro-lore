// Light normalization helpers used by providers to build a consistent
// AstrologyContext. Right now this is mostly precision-note shaping; the
// real shape work happens inside each provider.

import type {
  AstrologyContext,
  AstrologyContextNatal,
  AstrologyContextCurrentSky,
  BirthFormInput,
  RankedTransit,
} from "@/lib/astro/types";

const PRECISION_NOTE_BIRTH_TIME_UNKNOWN =
  "Birth time was not provided, so rising sign and house placements are not claimed here. " +
  "Sign-to-sign transit reads are still meaningful.";

export function buildPrecision(birthTimeKnown: boolean) {
  return {
    birthTimeKnown,
    housesReliable: birthTimeKnown,
    note: birthTimeKnown ? null : PRECISION_NOTE_BIRTH_TIME_UNKNOWN,
  };
}

/** Strip house data from natal + transits when birth time is unknown. */
export function applyPrecisionToContext(
  natal: AstrologyContextNatal,
  currentSky: AstrologyContextCurrentSky,
  ranked: RankedTransit[],
  birthTimeKnown: boolean
): {
  natal: AstrologyContextNatal;
  currentSky: AstrologyContextCurrentSky;
  rankedTransits: RankedTransit[];
} {
  if (birthTimeKnown) {
    return { natal, currentSky, rankedTransits: ranked };
  }
  return {
    natal: {
      ...natal,
      risingSign: null,
      housesKnown: false,
      planets: natal.planets.map((p) => ({ ...p, house: null })),
    },
    currentSky: {
      ...currentSky,
      transitingPlanets: currentSky.transitingPlanets.map((p) => ({ ...p, house: null })),
    },
    rankedTransits: ranked.map((r) => ({
      ...r,
      transitHouse: null,
      natalHouse: null,
    })),
  };
}

export function buildContext(
  input: BirthFormInput,
  natal: AstrologyContextNatal,
  currentSky: AstrologyContextCurrentSky,
  ranked: RankedTransit[]
): AstrologyContext {
  const birthTimeKnown = !input.birthTimeUnknown;
  const adjusted = applyPrecisionToContext(natal, currentSky, ranked, birthTimeKnown);
  return {
    user: {
      name: input.name,
      birthTimeKnown,
      outputLanguage: input.outputLanguage,
    },
    natal: adjusted.natal,
    currentSky: adjusted.currentSky,
    rankedTransits: adjusted.rankedTransits,
    precision: buildPrecision(birthTimeKnown),
  };
}
