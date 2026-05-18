import { describe, it, expect } from "vitest";
import {
  transitSelectionKey,
  findRankedTransitBySelectionKey,
} from "@/lib/astro/transitSelectionKey";
import type { RankedTransit } from "@/lib/astro/types";

const neptuneMoon: RankedTransit = {
  transitPlanet: "Neptune",
  transitSign: "Aries",
  transitHouse: 11,
  aspect: "conjunction",
  natalTarget: "Moon",
  natalTargetSign: "Libra",
  natalHouse: 4,
  orbDegrees: 1,
  applying: true,
  score: 78,
  scoreReasons: [],
};

const saturnVenus: RankedTransit = {
  transitPlanet: "Saturn",
  transitSign: "Pisces",
  transitHouse: 3,
  aspect: "opposition",
  natalTarget: "Venus",
  natalTargetSign: "Virgo",
  natalHouse: 9,
  orbDegrees: 1.1,
  applying: true,
  score: 67,
  scoreReasons: [],
};

describe("transitSelectionKey", () => {
  it("differs when orb or houses differ", () => {
    expect(transitSelectionKey(neptuneMoon)).not.toBe(transitSelectionKey(saturnVenus));
  });

  it("findRankedTransitBySelectionKey returns the matching row", () => {
    const list = [neptuneMoon, saturnVenus];
    const k = transitSelectionKey(saturnVenus);
    expect(findRankedTransitBySelectionKey(list, k)).toEqual(saturnVenus);
    expect(findRankedTransitBySelectionKey(list, "nope")).toBeUndefined();
  });

  it("findRankedTransitBySelectionKey still resolves when orb ticks between requests", () => {
    const serverRow: RankedTransit = { ...saturnVenus, orbDegrees: 1.05 };
    const list = [neptuneMoon, serverRow];
    const keyFromUi = transitSelectionKey({ ...saturnVenus, orbDegrees: 1.0 });
    expect(findRankedTransitBySelectionKey(list, keyFromUi)).toEqual(serverRow);
  });
});
