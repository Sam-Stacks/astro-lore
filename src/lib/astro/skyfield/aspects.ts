import type { AspectName } from "@/lib/data/aspectDrama";

/** Smallest angle between two ecliptic longitudes (0..180). */
export function angleDistance(aDeg: number, bDeg: number): number {
  let d = ((aDeg - bDeg) % 360) + 360;
  d %= 360;
  if (d > 180) d = 360 - d;
  return d;
}

/** Major aspects and max orbs (degrees), aligned with scripts/skyfield-context.py */
export const SKYFIELD_ASPECTS: ReadonlyArray<{
  aspect: AspectName;
  angle: number;
  maxOrb: number;
}> = [
  { aspect: "conjunction", angle: 0, maxOrb: 6 },
  { aspect: "sextile", angle: 60, maxOrb: 4 },
  { aspect: "square", angle: 90, maxOrb: 5 },
  { aspect: "trine", angle: 120, maxOrb: 5 },
  { aspect: "opposition", angle: 180, maxOrb: 6 },
];

/** Best matching aspect between two longitudes, or null if outside all orbs. */
export function classifyAspect(
  lon1: number,
  lon2: number
): { aspect: AspectName; orb: number } | null {
  const dist = angleDistance(lon1, lon2);
  let best: { aspect: AspectName; orb: number } | null = null;
  for (const row of SKYFIELD_ASPECTS) {
    const sep = Math.abs(dist - row.angle);
    if (sep <= row.maxOrb && (best === null || sep < best.orb)) {
      best = { aspect: row.aspect, orb: sep };
    }
  }
  return best;
}
