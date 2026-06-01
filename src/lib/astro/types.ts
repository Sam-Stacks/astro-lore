// Core astrology types shared across the provider, ranking, and lore layers.
// The LLM never touches anything outside this file's shape; it only receives
// an AstrologyContext and returns an AstroLoreReport (defined in src/lib/lore/types.ts).

import type { AspectName } from "@/lib/data/aspectDrama";

export type PlanetName =
  | "Sun"
  | "Moon"
  | "Mercury"
  | "Venus"
  | "Mars"
  | "Jupiter"
  | "Saturn"
  | "Uranus"
  | "Neptune"
  | "Pluto";

export type ZodiacSign =
  | "Aries"
  | "Taurus"
  | "Gemini"
  | "Cancer"
  | "Leo"
  | "Virgo"
  | "Libra"
  | "Scorpio"
  | "Sagittarius"
  | "Capricorn"
  | "Pisces"
  | "Aquarius";

export type NatalPlanet = {
  planet: PlanetName;
  sign: ZodiacSign;
  /** 1..12. Null when birth time is unknown. */
  house: number | null;
  /** Whole-degree longitude inside the sign, 0..29. Optional for the mock provider. */
  degreesInSign?: number | null;
  /** Retrograde flag, optional. */
  retrograde?: boolean | null;
};

export type TransitPlanet = {
  planet: PlanetName;
  sign: ZodiacSign;
  /** Transit house relative to the natal chart. Null when birth time is unknown. */
  house: number | null;
  retrograde?: boolean | null;
};

/** When the facts layer labels a short active window (rare; outer planets usually omit this). */
export type TransitActiveWindowLabel = "quick_hit";

/** Ephemeris-derived aspect window (Skyfield / future providers). LLM must not invent dates outside this. */
export type TransitTimingConfidence = "computed" | "partial";

export type RankedTransitTiming = {
  /** Max orb degrees used for in/out of aspect (matches aspect rules in engine). */
  orbUsed: number;
  /** Tighter orb used for “peak intensity” framing vs the broad active chapter (facts-only). */
  peakOrbUsed: number;
  aspectAngle: number;
  activeFrom: string;
  activeTo: string | null;
  exactHitDates: string[];
  peakWindows: Array<{ start: string; end: string; label?: string }> | null;
  isLongWave: boolean;
  timingConfidence: TransitTimingConfidence;
};

export type RankedTransit = {
  transitPlanet: PlanetName;
  transitSign: ZodiacSign;
  /** Null when birth time is unknown. */
  transitHouse: number | null;
  aspect: AspectName;
  natalTarget: PlanetName | "Ascendant";
  natalTargetSign: ZodiacSign | null;
  /** Null when birth time is unknown. */
  natalHouse: number | null;
  /** Orb in degrees (0..6). Null when the provider does not supply it. */
  orbDegrees: number | null;
  /** True if the aspect is tightening, false if separating, null if unknown. */
  applying: boolean | null;
  /** Optional facts-only hint for howLongThisLasts when the provider supplies peak/window labels. */
  activeWindowLabel?: TransitActiveWindowLabel | null;
  /** Optional ephemeris window for this aspect (same triple as candidate). */
  timing?: RankedTransitTiming | null;
  score: number;
  scoreReasons: string[];
};

export type AstrologyContextUser = {
  name: string;
  birthTimeKnown: boolean;
  outputLanguage: string;
};

export type AstrologyContextNatal = {
  sunSign: ZodiacSign | null;
  moonSign: ZodiacSign | null;
  risingSign: ZodiacSign | null;
  housesKnown: boolean;
  planets: NatalPlanet[];
};

export type AstrologyContextCurrentSky = {
  dateTimeISO: string;
  transitingPlanets: TransitPlanet[];
};

export type AstrologyContextPrecision = {
  birthTimeKnown: boolean;
  housesReliable: boolean;
  note: string | null;
};

export type ChartFactsMeta = {
  schemaVersion: 1;
  provider: string;
  computedAtIso: string;
  chartFactsHash: string;
  birthTimeKnown: boolean;
  housesReliable: boolean;
  ephemerisKernel?: string | null;
  ephemerisKernelSha256?: string | null;
  skyfieldVersion?: string | null;
};

export type AstrologyContext = {
  user: AstrologyContextUser;
  natal: AstrologyContextNatal;
  currentSky: AstrologyContextCurrentSky;
  /** Top transits, sorted by score desc. Default headline is rankedTransits[0]; the API may select another via selectedTransitKey. */
  rankedTransits: RankedTransit[];
  precision: AstrologyContextPrecision;
  /** Internal v1 calculation-contract metadata. Omitted from signed public chart contexts for now. */
  meta?: ChartFactsMeta;
};

export type BirthFormInput = {
  name: string;
  /** ISO date string YYYY-MM-DD. */
  birthDate: string;
  /** HH:mm in 24h. Optional when birthTimeUnknown is true. */
  birthTime?: string | null;
  birthTimeUnknown: boolean;
  birthPlace: string;
  outputLanguage: string;
  /**
   * When both latitude and longitude are set, Skyfield skips Geoapify.
   * Prefer also setting {@link birthTimezone} (IANA) so timezone lookup does not require Google API keys.
   */
  latitude?: number | null;
  longitude?: number | null;
  /** IANA zone (e.g. America/New_York). When set, Skyfield skips Google Time Zone API. */
  birthTimezone?: string | null;
  /**
   * When set, the report uses this ranked transit instead of the top score.
   * Must match `transitSelectionKey(t)` for some `t` in `context.rankedTransits`
   * (see `src/lib/astro/transitSelectionKey.ts`).
   */
  selectedTransitKey?: string | null;
};
