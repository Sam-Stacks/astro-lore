import { describe, it, expect, beforeEach, afterEach } from "vitest";
import type { BirthFormInput } from "@/lib/astro/types";
import type { PlanetName } from "@/lib/astro/types";
import { normalizeAstroApiCloudBundle } from "@/lib/astro/providers/astroApiCloudNormalize";
import {
  externalApiProvider,
  ExternalAstrologyError,
} from "@/lib/astro/providers/externalApiProvider";

function pt(
  sign: string,
  house: number,
  longitude: number
): { sign: string; houseNumber: number; longitude: number; degreesInSign: number; retrograde: boolean } {
  return { sign, houseNumber: house, longitude, degreesInSign: 5, retrograde: false };
}

const PLANETS: PlanetName[] = [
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
];

function natalPointsAtBirth(): Record<string, ReturnType<typeof pt>> {
  const signs = [
    "Cancer",
    "Scorpio",
    "Cancer",
    "Leo",
    "Gemini",
    "Libra",
    "Aquarius",
    "Sagittarius",
    "Capricorn",
    "Scorpio",
  ];
  const out: Record<string, ReturnType<typeof pt>> = {};
  PLANETS.forEach((p, i) => {
    out[p.toLowerCase()] = pt(signs[i] ?? "Aries", ((i % 12) + 1) as number, 30 * i + 5);
  });
  return out;
}

function natalPointsNow(): Record<string, ReturnType<typeof pt>> {
  const birth = natalPointsAtBirth();
  return {
    ...birth,
    mars: pt("Aries", 7, 15),
    jupiter: pt("Cancer", 4, 95),
  };
}

function wrapData(inner: Record<string, unknown>) {
  return { data: inner };
}

describe("normalizeAstroApiCloudBundle", () => {
  const input: BirthFormInput = {
    name: "Fixture",
    birthDate: "1990-06-15",
    birthTime: "14:30",
    birthTimeUnknown: false,
    birthPlace: "New York, NY",
    outputLanguage: "en",
  };

  it("maps a successful AstroAPI-shaped bundle into ranked transits", () => {
    const natalBirth = wrapData({
      points: natalPointsAtBirth(),
      houses: {
        cusps: [],
        ascmc: [{ sign: "Leo", longitude: 120 }],
      },
    });
    const natalNow = wrapData({ points: natalPointsNow() });
    const transit = wrapData({
      aspects: [
        {
          pointA: "Mars",
          pointB: "Sun",
          aspect: "conjunction",
          angle: 0,
          orb: 1.2,
          applying: true,
        },
        {
          pointA: "Saturn",
          pointB: "Moon",
          aspect: "trine",
          angle: 120,
          orb: 2,
          applying: false,
        },
      ],
    });

    const ctx = normalizeAstroApiCloudBundle(
      {
        natalBirth,
        natalNow,
        transit,
        birthTimeKnown: true,
        currentSkyIso: "2026-05-13T12:00:00.000Z",
      },
      input
    );

    expect(ctx.rankedTransits.length).toBeGreaterThanOrEqual(1);
    expect(ctx.natal.sunSign).toBe("Cancer");
    expect(ctx.natal.moonSign).toBe("Scorpio");
    expect(ctx.natal.housesKnown).toBe(true);
    expect(ctx.natal.risingSign).toBe("Leo");
    expect(ctx.currentSky.transitingPlanets.find((p) => p.planet === "Mars")?.sign).toBe("Aries");
    const top = ctx.rankedTransits[0];
    expect(top.transitPlanet).toBeDefined();
    expect(top.natalTarget).toBeDefined();
  });

  it("strips houses and rising when birthTimeKnown is false", () => {
    const natalBirth = wrapData({
      points: natalPointsAtBirth(),
      houses: {
        cusps: [],
        ascmc: [{ sign: "Leo", longitude: 120 }],
      },
    });
    const natalNow = wrapData({ points: natalPointsNow() });
    const transit = wrapData({
      aspects: [
        {
          pointA: "Jupiter",
          pointB: "Pluto",
          aspect: "trine",
          angle: 120,
          orb: 1.5,
          applying: true,
        },
      ],
    });

    const unknownInput: BirthFormInput = { ...input, birthTimeUnknown: true, birthTime: null };

    const ctx = normalizeAstroApiCloudBundle(
      {
        natalBirth,
        natalNow,
        transit,
        birthTimeKnown: false,
        currentSkyIso: "2026-05-13T12:00:00.000Z",
      },
      unknownInput
    );

    expect(ctx.user.birthTimeKnown).toBe(false);
    expect(ctx.natal.housesKnown).toBe(false);
    expect(ctx.natal.risingSign).toBeNull();
    expect(ctx.natal.planets.every((p) => p.house === null)).toBe(true);
    expect(ctx.rankedTransits[0].transitHouse).toBeNull();
    expect(ctx.rankedTransits[0].natalHouse).toBeNull();
    expect(ctx.currentSky.transitingPlanets.every((p) => p.house === null)).toBe(true);
  });
});

describe("externalApiProvider.fetchContext", () => {
  let prev: NodeJS.ProcessEnv;

  beforeEach(() => {
    prev = { ...process.env };
  });

  afterEach(() => {
    process.env = prev;
  });

  const input: BirthFormInput = {
    name: "Test",
    birthDate: "2000-01-01",
    birthTime: "12:00",
    birthTimeUnknown: false,
    birthPlace: "Paris, France",
    outputLanguage: "en",
  };

  it("throws MISSING_ASTROLOGY_API_KEY when unset", async () => {
    process.env.ASTROLOGY_API_BASE_URL = "https://api.astroapi.cloud";
    delete process.env.ASTROLOGY_API_KEY;

    try {
      await externalApiProvider.fetchContext(input);
      expect.fail("expected throw");
    } catch (e) {
      expect(e).toBeInstanceOf(ExternalAstrologyError);
      expect((e as ExternalAstrologyError).code).toBe("MISSING_ASTROLOGY_API_KEY");
    }
  });

  it("throws MISSING_ASTROLOGY_API_BASE_URL when unset", async () => {
    process.env.ASTROLOGY_API_KEY = "fake-key-for-test";
    delete process.env.ASTROLOGY_API_BASE_URL;

    try {
      await externalApiProvider.fetchContext(input);
      expect.fail("expected throw");
    } catch (e) {
      expect(e).toBeInstanceOf(ExternalAstrologyError);
      expect((e as ExternalAstrologyError).code).toBe("MISSING_ASTROLOGY_API_BASE_URL");
    }
  });
});
