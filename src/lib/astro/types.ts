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

export type AstrologyContext = {
  user: AstrologyContextUser;
  natal: AstrologyContextNatal;
  currentSky: AstrologyContextCurrentSky;
  /** Top 1..3 transits, sorted by score desc. rankedTransits[0] drives the Current Chapter. */
  rankedTransits: RankedTransit[];
  precision: AstrologyContextPrecision;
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
};
