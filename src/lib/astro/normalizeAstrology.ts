// Light normalization helpers used by providers to build a consistent
// AstrologyContext. Right now this is mostly precision-note shaping; the
// real shape work happens inside each provider.

import type {
  AstrologyContext,
  AstrologyContextPrecision,
  AstrologyContextNatal,
  AstrologyContextCurrentSky,
  BirthFormInput,
  ChartFactsMeta,
  RankedTransit,
} from "@/lib/astro/types";
import { hashCanonicalChartFacts } from "@/lib/astro/chartFactsCanonical";

const PRECISION_NOTE_BIRTH_TIME_UNKNOWN =
  "Birth time was not provided, so rising sign and house placements are not claimed here. " +
  "Sign-to-sign transit reads are still meaningful.";

type BuildContextOptions = {
  provider?: string;
  computedAtIso?: string;
  ephemerisKernel?: string | null;
  ephemerisKernelSha256?: string | null;
  skyfieldVersion?: string | null;
};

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
  ranked: RankedTransit[],
  options: BuildContextOptions = {}
): AstrologyContext {
  const birthTimeKnown = !input.birthTimeUnknown;
  const adjusted = applyPrecisionToContext(natal, currentSky, ranked, birthTimeKnown);
  const precision = buildPrecision(birthTimeKnown);
  return {
    user: {
      name: input.name,
      birthTimeKnown,
      outputLanguage: input.outputLanguage,
    },
    natal: adjusted.natal,
    currentSky: adjusted.currentSky,
    rankedTransits: adjusted.rankedTransits,
    precision,
    meta: buildChartFactsMeta({
      provider: options.provider ?? "unknown",
      computedAtIso: options.computedAtIso ?? new Date().toISOString(),
      natal: adjusted.natal,
      currentSky: adjusted.currentSky,
      rankedTransits: adjusted.rankedTransits,
      precision,
      ephemerisKernel: options.ephemerisKernel,
      ephemerisKernelSha256: options.ephemerisKernelSha256,
      skyfieldVersion: options.skyfieldVersion,
    }),
  };
}

export function hashAstrologyContextChartFacts(
  context: Pick<AstrologyContext, "natal" | "currentSky" | "rankedTransits"> & {
    precision: Pick<AstrologyContextPrecision, "birthTimeKnown" | "housesReliable">;
  }
) {
  return hashCanonicalChartFacts({
    schemaVersion: 1,
    natal: context.natal,
    currentSky: context.currentSky,
    rankedTransits: context.rankedTransits,
    precision: {
      birthTimeKnown: context.precision.birthTimeKnown,
      housesReliable: context.precision.housesReliable,
    },
  });
}

function buildChartFactsMeta({
  provider,
  computedAtIso,
  natal,
  currentSky,
  rankedTransits,
  precision,
  ephemerisKernel,
  ephemerisKernelSha256,
  skyfieldVersion,
}: {
  provider: string;
  computedAtIso: string;
  natal: AstrologyContextNatal;
  currentSky: AstrologyContextCurrentSky;
  rankedTransits: RankedTransit[];
  precision: ReturnType<typeof buildPrecision>;
  ephemerisKernel?: string | null;
  ephemerisKernelSha256?: string | null;
  skyfieldVersion?: string | null;
}): ChartFactsMeta {
  return {
    schemaVersion: 1,
    provider,
    computedAtIso,
    chartFactsHash: hashAstrologyContextChartFacts({
      natal,
      currentSky,
      rankedTransits,
      precision: {
        birthTimeKnown: precision.birthTimeKnown,
        housesReliable: precision.housesReliable,
      },
    }),
    birthTimeKnown: precision.birthTimeKnown,
    housesReliable: precision.housesReliable,
    ...(ephemerisKernel === undefined ? {} : { ephemerisKernel }),
    ...(ephemerisKernelSha256 === undefined ? {} : { ephemerisKernelSha256 }),
    ...(skyfieldVersion === undefined ? {} : { skyfieldVersion }),
  };
}
