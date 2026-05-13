import { describe, it, expect } from "vitest";
import { longitudeToSign, wholeSignHouseFromAscendant } from "@/lib/astro/skyfield/zodiac";
import { angleDistance, classifyAspect } from "@/lib/astro/skyfield/aspects";
import { normalizeSkyfieldContext } from "@/lib/astro/skyfield/normalizeSkyfieldContext";
import type { BirthFormInput } from "@/lib/astro/types";

describe("skyfield zodiac", () => {
  it("longitudeToSign maps 0° to Aries", () => {
    expect(longitudeToSign(0)).toEqual({ sign: "Aries", degreesInSign: 0 });
  });

  it("longitudeToSign maps 95° to Cancer", () => {
    expect(longitudeToSign(95).sign).toBe("Cancer");
  });

  it("wholeSignHouseFromAscendant: Leo rising, planet in Libra → house 3", () => {
    const asc = 120; // Leo start ~120
    const planet = 180; // Libra
    expect(wholeSignHouseFromAscendant(planet, asc)).toBe(3);
  });
});

describe("skyfield aspects", () => {
  it("angleDistance is symmetric and ≤180", () => {
    expect(angleDistance(10, 350)).toBeCloseTo(20, 5);
    expect(angleDistance(0, 180)).toBe(180);
  });

  it("classifyAspect finds conjunction within orb", () => {
    const c = classifyAspect(100, 103);
    expect(c?.aspect).toBe("conjunction");
  });
});

describe("normalizeSkyfieldContext", () => {
  const input: BirthFormInput = {
    name: "T",
    birthDate: "2000-01-01",
    birthTime: "12:00",
    birthTimeUnknown: false,
    birthPlace: "X",
    outputLanguage: "en",
  };

  const mockPython: Parameters<typeof normalizeSkyfieldContext>[0] = {
    version: 1,
    birthTimeKnown: true,
    natal: {
      placements: [
        {
          planet: "Sun",
          longitude: 220,
          sign: "Scorpio",
          degreesInSign: 10,
          retrograde: false,
          house: 4,
        },
        {
          planet: "Moon",
          longitude: 200,
          sign: "Libra",
          degreesInSign: 20,
          retrograde: false,
          house: 1,
        },
      ],
      ascendantLongitude: 120,
      risingSign: "Leo",
    },
    transit: {
      placements: [
        {
          planet: "Mars",
          longitude: 100,
          sign: "Cancer",
          degreesInSign: 10,
          retrograde: false,
          house: 12,
        },
      ],
      timeUtc: "2026-01-01T00:00:00+00:00",
    },
    candidates: [
      {
        transitPlanet: "Mars",
        natalTarget: "Sun",
        aspect: "trine",
        orb: 2,
        transitHouse: 12,
        natalHouse: 4,
        applying: null,
      },
    ],
  };

  it("maps mocked Python output to AstrologyContext with houses", () => {
    const ctx = normalizeSkyfieldContext(mockPython, input);
    expect(ctx.natal.housesKnown).toBe(true);
    expect(ctx.natal.risingSign).toBe("Leo");
    expect(ctx.rankedTransits.length).toBeGreaterThanOrEqual(1);
    expect(ctx.rankedTransits[0].transitPlanet).toBe("Mars");
  });

  it("unknown birth time: Python birthTimeKnown false yields stripped houses after buildContext", () => {
    const unknownInput: BirthFormInput = { ...input, birthTimeUnknown: true, birthTime: null };
    const py = {
      ...mockPython,
      birthTimeKnown: false,
      natal: {
        ...mockPython.natal,
        risingSign: null,
        placements: mockPython.natal.placements.map((p) => ({ ...p, house: null })),
      },
      transit: {
        ...mockPython.transit,
        placements: mockPython.transit.placements.map((p) => ({ ...p, house: null })),
      },
      candidates: mockPython.candidates.map((c) => ({
        ...c,
        transitHouse: null,
        natalHouse: null,
      })),
    };
    const ctx = normalizeSkyfieldContext(py, unknownInput);
    expect(ctx.user.birthTimeKnown).toBe(false);
    expect(ctx.natal.housesKnown).toBe(false);
    expect(ctx.natal.risingSign).toBeNull();
    expect(ctx.rankedTransits[0].transitHouse).toBeNull();
    expect(ctx.rankedTransits[0].natalHouse).toBeNull();
    expect(ctx.precision.note).toBeTruthy();
  });
});
