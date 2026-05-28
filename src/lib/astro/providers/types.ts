import type { AstrologyContext, BirthFormInput } from "@/lib/astro/types";

/**
 * Every astrology provider implements this. The dispatcher in
 * src/lib/astro/getAstrologyContext.ts picks one based on env.
 *
 * The provider returns a fully-shaped AstrologyContext including
 * rankedTransits[0] (the headline transit). Internally a provider may use
 * src/lib/astro/rankTransits.ts; the mock provider does.
 */
export interface AstrologyProvider {
  readonly name: string;
  fetchContext(input: BirthFormInput, options?: AstrologyProviderFetchOptions): Promise<AstrologyContext>;
}

export type ProviderTimingValue = string | number | boolean | null;

export type ProviderTimingDiagnostics = Record<string, ProviderTimingValue>;

export type AstrologyProviderFetchOptions = {
  onTiming?: (timings: ProviderTimingDiagnostics) => void;
};

/** Raw candidate transit a provider produces before ranking. */
export type CandidateTransit = {
  transitPlanet: import("@/lib/astro/types").PlanetName;
  transitSign: import("@/lib/astro/types").ZodiacSign;
  transitHouse: number | null;
  aspect: import("@/lib/data/aspectDrama").AspectName;
  natalTarget: import("@/lib/astro/types").PlanetName | "Ascendant";
  natalTargetSign: import("@/lib/astro/types").ZodiacSign | null;
  natalHouse: number | null;
  orbDegrees: number | null;
  applying: boolean | null;
  activeWindowLabel?: import("@/lib/astro/types").TransitActiveWindowLabel | null;
  /** Ephemeris-derived window (optional; Skyfield attaches when computed). */
  timing?: import("@/lib/astro/types").RankedTransitTiming | null;
};
