import type { RankedTransit } from "@/lib/astro/types";

/**
 * Stable id for picking a ranked transit from the client (must match server list).
 * Includes planet, aspect, natal target, both houses, and orb (rounded) to limit collisions.
 */
export function transitSelectionKey(t: RankedTransit): string {
  const orb =
    t.orbDegrees === null || t.orbDegrees === undefined
      ? "null"
      : (Math.round(t.orbDegrees * 10) / 10).toFixed(1);
  const th = t.transitHouse === null || t.transitHouse === undefined ? "null" : String(t.transitHouse);
  const nh = t.natalHouse === null || t.natalHouse === undefined ? "null" : String(t.natalHouse);
  return `${t.transitPlanet}|${t.aspect}|${t.natalTarget}|${th}|${nh}|${orb}`;
}

/** Match without orb — used when a new context recompute shifts orb by a floating tick. */
export function transitIdentityKey(t: RankedTransit): string {
  const th = t.transitHouse === null || t.transitHouse === undefined ? "null" : String(t.transitHouse);
  const nh = t.natalHouse === null || t.natalHouse === undefined ? "null" : String(t.natalHouse);
  return `${t.transitPlanet}|${t.aspect}|${t.natalTarget}|${th}|${nh}`;
}

export function findRankedTransitBySelectionKey(
  ranked: RankedTransit[],
  key: string
): RankedTransit | undefined {
  const want = key.trim();
  if (!want) return undefined;
  const exact = ranked.find((t) => transitSelectionKey(t) === want);
  if (exact) return exact;

  const parts = want.split("|");
  if (parts.length < 5) return undefined;
  const [tp, asp, nt, ths, nhs] = parts;
  if (tp === "" || asp === "" || nt === "") return undefined;
  if (ths !== "null" && Number.isNaN(Number.parseInt(ths, 10))) return undefined;
  if (nhs !== "null" && Number.isNaN(Number.parseInt(nhs, 10))) return undefined;

  const identityFromKey = `${tp}|${asp}|${nt}|${ths}|${nhs}`;
  const loose = ranked.filter((t) => transitIdentityKey(t) === identityFromKey);
  if (loose.length === 1) return loose[0]!;
  return undefined;
}
