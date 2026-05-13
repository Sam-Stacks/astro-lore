import type { PlanetName, ZodiacSign } from "@/lib/astro/types";

const SIGNS: readonly ZodiacSign[] = [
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

/** Tropical ecliptic longitude 0..360 → sign + degree within sign 0..30 */
export function longitudeToSign(longitudeDeg: number): { sign: ZodiacSign; degreesInSign: number } {
  const lon = ((longitudeDeg % 360) + 360) % 360;
  const idx = Math.floor(lon / 30) % 12;
  return { sign: SIGNS[idx]!, degreesInSign: lon % 30 };
}

export function signIndex(sign: ZodiacSign): number {
  return SIGNS.indexOf(sign);
}

/** Whole Sign: house 1 = Ascendant's sign; each zodiac sign is one house (1..12). */
export function wholeSignHouseFromAscendant(
  planetLongitudeDeg: number,
  ascendantLongitudeDeg: number
): number {
  const p = longitudeToSign(planetLongitudeDeg).sign;
  const a = longitudeToSign(ascendantLongitudeDeg).sign;
  return (signIndex(p) - signIndex(a) + 12) % 12 + 1;
}

export const SKYFIELD_PLANETS: readonly PlanetName[] = [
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

export function isPlanetName(s: string): s is PlanetName {
  return (SKYFIELD_PLANETS as readonly string[]).includes(s);
}
