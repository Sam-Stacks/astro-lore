import { describe, expect, test } from "vitest";
import { buildContext } from "@/lib/astro/normalizeAstrology";
import { sanitizeAstrologyContext } from "@/lib/lore/chartContextSignature";
import type {
  AstrologyContextCurrentSky,
  AstrologyContextNatal,
  BirthFormInput,
  RankedTransit,
} from "@/lib/astro/types";

const computedAtIso = "2026-06-01T16:00:00.000Z";

function birthInput(overrides: Partial<BirthFormInput> = {}): BirthFormInput {
  return {
    name: "Private Person",
    birthDate: "1990-01-02",
    birthTime: "03:04",
    birthTimeUnknown: false,
    birthPlace: "Miami, FL",
    outputLanguage: "English",
    latitude: 25.7617,
    longitude: -80.1918,
    birthTimezone: "America/New_York",
    ...overrides,
  };
}

function natal(overrides: Partial<AstrologyContextNatal> = {}): AstrologyContextNatal {
  return {
    sunSign: "Scorpio",
    moonSign: "Aries",
    risingSign: "Gemini",
    housesKnown: true,
    planets: [
      { planet: "Sun", sign: "Scorpio", house: 6, degreesInSign: 10 },
      { planet: "Moon", sign: "Aries", house: 11, degreesInSign: 4 },
    ],
    ...overrides,
  };
}

function currentSky(): AstrologyContextCurrentSky {
  return {
    dateTimeISO: "2026-06-01T12:00:00.000Z",
    transitingPlanets: [{ planet: "Mars", sign: "Taurus", house: 12 }],
  };
}

function rankedTransit(overrides: Partial<RankedTransit> = {}): RankedTransit {
  return {
    transitPlanet: "Mars",
    transitSign: "Taurus",
    transitHouse: 12,
    aspect: "conjunction",
    natalTarget: "Sun",
    natalTargetSign: "Scorpio",
    natalHouse: 6,
    orbDegrees: 1.23456789,
    applying: true,
    score: 88,
    scoreReasons: ["tight orb"],
    ...overrides,
  };
}

describe("ChartFactsMeta", () => {
  test("buildContext attaches v1 chart facts metadata", () => {
    const context = buildContext(birthInput(), natal(), currentSky(), [rankedTransit()], {
      provider: "skyfield",
      computedAtIso,
      ephemerisKernel: "de440s.bsp",
      ephemerisKernelSha256: "abc123",
      skyfieldVersion: "1.49",
    });

    expect(context.meta).toEqual({
      schemaVersion: 1,
      provider: "skyfield",
      computedAtIso,
      chartFactsHash: expect.stringMatching(/^[a-f0-9]{64}$/),
      birthTimeKnown: true,
      housesReliable: true,
      ephemerisKernel: "de440s.bsp",
      ephemerisKernelSha256: "abc123",
      skyfieldVersion: "1.49",
    });
  });

  test("chartFactsHash is stable for the same sanitized chart facts", () => {
    const first = buildContext(birthInput(), natal(), currentSky(), [rankedTransit()], {
      provider: "skyfield",
      computedAtIso,
    });
    const second = buildContext(birthInput(), natal(), currentSky(), [rankedTransit()], {
      provider: "skyfield",
      computedAtIso: "2026-06-01T17:00:00.000Z",
    });

    expect(first.meta?.chartFactsHash).toBe(second.meta?.chartFactsHash);
  });

  test("chartFactsHash changes when meaningful chart facts change", () => {
    const first = buildContext(birthInput(), natal(), currentSky(), [rankedTransit()], {
      provider: "skyfield",
      computedAtIso,
    });
    const second = buildContext(
      birthInput(),
      natal({ sunSign: "Sagittarius", planets: [{ planet: "Sun", sign: "Sagittarius", house: 6 }] }),
      currentSky(),
      [rankedTransit({ natalTargetSign: "Sagittarius" })],
      { provider: "skyfield", computedAtIso }
    );

    expect(first.meta?.chartFactsHash).not.toBe(second.meta?.chartFactsHash);
  });

  test("private birth input does not affect the chartFactsHash when chart facts are unchanged", () => {
    const first = buildContext(birthInput(), natal(), currentSky(), [rankedTransit()], {
      provider: "skyfield",
      computedAtIso,
    });
    const second = buildContext(
      birthInput({
        name: "Different Private Person",
        birthDate: "1988-09-10",
        birthTime: "22:45",
        birthPlace: "Private City",
        latitude: 12.345,
        longitude: -67.89,
        outputLanguage: "Spanish",
      }),
      natal(),
      currentSky(),
      [rankedTransit()],
      { provider: "skyfield", computedAtIso }
    );

    expect(first.meta?.chartFactsHash).toBe(second.meta?.chartFactsHash);
  });

  test("unknown birth time metadata follows existing precision behavior", () => {
    const context = buildContext(
      birthInput({ birthTimeUnknown: true, birthTime: null }),
      natal(),
      currentSky(),
      [rankedTransit()],
      { provider: "mock", computedAtIso }
    );

    expect(context.meta?.birthTimeKnown).toBe(false);
    expect(context.meta?.housesReliable).toBe(false);
    expect(context.natal.risingSign).toBeNull();
    expect(context.rankedTransits[0].natalHouse).toBeNull();
  });

  test("sanitized chart context does not expose meta yet", () => {
    const context = buildContext(birthInput(), natal(), currentSky(), [rankedTransit()], {
      provider: "skyfield",
      computedAtIso,
    });

    expect(context.meta).toBeDefined();
    expect(sanitizeAstrologyContext(context).meta).toBeUndefined();
  });
});
