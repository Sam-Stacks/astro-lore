import { beforeEach, describe, expect, it } from "vitest";
import type { AstrologyContext } from "@/lib/astro/types";
import {
  sanitizeAstrologyContext,
  signChartContext,
  verifyChartSignature,
} from "@/lib/lore/chartContextSignature";

function context(): AstrologyContext {
  return {
    user: { name: "Private Person", birthTimeKnown: true, outputLanguage: "English" },
    natal: {
      sunSign: "Scorpio",
      moonSign: "Aries",
      risingSign: "Gemini",
      housesKnown: true,
      planets: [{ planet: "Sun", sign: "Scorpio", house: 6 }],
    },
    currentSky: {
      dateTimeISO: "2026-05-28T12:00:00.000Z",
      transitingPlanets: [{ planet: "Mars", sign: "Taurus", house: 12 }],
    },
    rankedTransits: [
      {
        transitPlanet: "Mars",
        transitSign: "Taurus",
        transitHouse: 12,
        aspect: "conjunction",
        natalTarget: "Sun",
        natalTargetSign: "Scorpio",
        natalHouse: 6,
        orbDegrees: 1.2,
        applying: true,
        score: 88,
        scoreReasons: ["tight orb"],
      },
    ],
    precision: { birthTimeKnown: true, housesReliable: true, note: null },
  };
}

describe("chart context signatures", () => {
  beforeEach(() => {
    process.env.CHART_CONTEXT_SECRET = "test-chart-secret";
  });

  it("round trips only sanitized chart context", () => {
    const token = signChartContext(context(), 1_000);
    const verified = verifyChartSignature(token, 2_000);

    expect(verified).toEqual(sanitizeAstrologyContext(context()));
    expect(verified?.user.name).toBe("Reader");
  });

  it("rejects expired tokens", () => {
    const token = signChartContext(context(), 1_000);

    expect(verifyChartSignature(token, 1_000 + 16 * 60 * 1000)).toBeNull();
  });
});
