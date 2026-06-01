import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AstrologyContext, RankedTransit } from "@/lib/astro/types";

const mocks = vi.hoisted(() => ({
  getAstrologyContext: vi.fn(),
  generateAstroLoreReport: vi.fn(),
}));

vi.mock("@/lib/astro/getAstrologyContext", () => ({
  getAstrologyContext: mocks.getAstrologyContext,
}));

vi.mock("@/lib/lore/generateAstroLoreReport", () => ({
  generateAstroLoreReport: mocks.generateAstroLoreReport,
}));

const privateValues =
  /Example Person|2001-04-05|03:14|Exampleville|12\.345|-67\.89|"birthDate"|"birthTime"|"birthPlace"|"latitude"|"longitude"|"coordinates"/i;

function selectedTransit(): RankedTransit {
  return {
    transitPlanet: "Pluto",
    transitSign: "Aquarius",
    transitHouse: 7,
    aspect: "conjunction",
    natalTarget: "Mars",
    natalTargetSign: "Aquarius",
    natalHouse: 7,
    orbDegrees: 1,
    applying: true,
    score: 80,
    scoreReasons: [],
  };
}

function context(overrides: Partial<AstrologyContext> = {}): AstrologyContext {
  const selected = selectedTransit();
  return {
    user: { name: "Example Person", birthTimeKnown: true, outputLanguage: "English" },
    natal: {
      sunSign: "Pisces",
      moonSign: "Libra",
      risingSign: "Leo",
      housesKnown: true,
      planets: [{ planet: "Mars", sign: "Aquarius", house: 7, degreesInSign: 10 }],
    },
    currentSky: {
      dateTimeISO: "2026-05-20T12:00:00.000Z",
      transitingPlanets: [{ planet: "Pluto", sign: "Aquarius", house: 7 }],
    },
    rankedTransits: [selected],
    precision: { birthTimeKnown: true, housesReliable: true, note: null },
    ...overrides,
  };
}

function request(body: Record<string, unknown> = {}) {
  return new Request("https://astro-lore.test/api/generate-chart", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      name: "Example Person",
      birthDate: "2001-04-05",
      birthTime: "03:14",
      birthTimeUnknown: false,
      birthPlace: "Exampleville, EX",
      outputLanguage: "English",
      latitude: 12.345,
      longitude: -67.89,
      birthTimezone: "America/New_York",
      ...body,
    }),
  });
}

describe("POST /api/generate-chart", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    process.env.ASTROLOGY_PROVIDER = "skyfield";
    process.env.CHART_CONTEXT_SECRET = "test-chart-secret";
    mocks.getAstrologyContext.mockResolvedValue(context());
  });

  it("returns a signed sanitized chart context without calling OpenAI", async () => {
    const { POST } = await import("../route");

    const res = await POST(request());
    const body = await res.json();
    const serialized = JSON.stringify(body);

    expect(res.status).toBe(200);
    expect(mocks.getAstrologyContext).toHaveBeenCalledTimes(1);
    expect(mocks.generateAstroLoreReport).not.toHaveBeenCalled();
    expect(body.context.user.name).toBe("Reader");
    expect(body.context.natal.risingSign).toBe("Leo");
    expect(body.selectedTransit.transitPlanet).toBe("Pluto");
    expect(body.chartFactsHash).toEqual(expect.stringMatching(/^[a-f0-9]{64}$/));
    expect(body.context.meta).toBeUndefined();
    expect(body.chartSignature).toEqual(expect.any(String));
    expect(serialized).not.toMatch(privateValues);
    expect(res.headers.get("x-astro-lore-astrology-provider")).toBe("skyfield");
    expect(res.headers.get("x-astro-lore-chart-total-ms")).toMatch(/^\d+$/);
    expect(res.headers.get("x-astro-lore-provider-ms")).toMatch(/^\d+$/);
  });

  it("exposes only private-safe numeric provider timing headers", async () => {
    mocks.getAstrologyContext.mockImplementation(async (_input, options) => {
      options?.onTiming?.({
        status: "ok",
        locationMs: 1.2,
        pythonMs: 50.8,
        nodeWrapperMs: 2,
        pythonInnerMs: 44.4,
        pythonStartupImportMs: 6,
        skyfieldImportMs: 3,
        timescaleLoadMs: 4,
        ephemerisLoadMs: 5,
        natalLongitudeMs: 6,
        transitLongitudeMs: 7,
        retrogradeMs: 8,
        candidateScanMs: 9,
        timingAttachMs: 10,
        timingAttachCandidateCount: 5,
        timingAttachSampleCount: 1234,
        timingAttachCoarseSampleCount: 900,
        timingAttachRefinedSampleCount: 334,
        jsonDumpMs: 2,
        privateEcho: "Example Person 2001-04-05 03:14 Exampleville 12.345 -67.89",
      });
      return context();
    });
    const { POST } = await import("../route");

    const res = await POST(request());
    const body = await res.json();
    const serializedHeaders = JSON.stringify(Object.fromEntries(res.headers.entries()));

    expect(res.status).toBe(200);
    expect(JSON.stringify(body)).not.toMatch(privateValues);
    expect(serializedHeaders).not.toMatch(privateValues);
    expect(res.headers.get("x-astro-lore-provider-location-ms")).toBe("1");
    expect(res.headers.get("x-astro-lore-provider-python-ms")).toBe("51");
    expect(res.headers.get("x-astro-lore-provider-node-wrapper-ms")).toBe("2");
    expect(res.headers.get("x-astro-lore-provider-python-inner-ms")).toBe("44");
    expect(res.headers.get("x-astro-lore-provider-python-startup-import-ms")).toBe("6");
    expect(res.headers.get("x-astro-lore-provider-skyfield-import-ms")).toBe("3");
    expect(res.headers.get("x-astro-lore-provider-timescale-ms")).toBe("4");
    expect(res.headers.get("x-astro-lore-provider-ephemeris-ms")).toBe("5");
    expect(res.headers.get("x-astro-lore-provider-natal-ms")).toBe("6");
    expect(res.headers.get("x-astro-lore-provider-transits-ms")).toBe("7");
    expect(res.headers.get("x-astro-lore-provider-retrograde-ms")).toBe("8");
    expect(res.headers.get("x-astro-lore-provider-candidates-ms")).toBe("9");
    expect(res.headers.get("x-astro-lore-provider-candidate-scan-ms")).toBe("9");
    expect(res.headers.get("x-astro-lore-provider-timing-attach-ms")).toBe("10");
    expect(res.headers.get("x-astro-lore-provider-timing-attach-candidate-count")).toBe("5");
    expect(res.headers.get("x-astro-lore-provider-timing-attach-sample-count")).toBe("1234");
    expect(res.headers.get("x-astro-lore-provider-timing-attach-coarse-sample-count")).toBe(
      "900"
    );
    expect(res.headers.get("x-astro-lore-provider-timing-attach-refined-sample-count")).toBe(
      "334"
    );
    expect(res.headers.get("x-astro-lore-provider-serialize-ms")).toBe("2");
    expect(res.headers.get("x-astro-lore-provider-private-echo")).toBeNull();
  });

  it("preserves unknown-birth-time hiding in the sanitized chart response", async () => {
    mocks.getAstrologyContext.mockResolvedValue(
      context({
        user: { name: "Example Person", birthTimeKnown: false, outputLanguage: "English" },
        natal: {
          sunSign: "Pisces",
          moonSign: "Libra",
          risingSign: null,
          housesKnown: false,
          planets: [{ planet: "Mars", sign: "Aquarius", house: null, degreesInSign: 10 }],
        },
        currentSky: {
          dateTimeISO: "2026-05-20T12:00:00.000Z",
          transitingPlanets: [{ planet: "Pluto", sign: "Aquarius", house: null }],
        },
        rankedTransits: [
          {
            ...selectedTransit(),
            transitHouse: null,
            natalHouse: null,
          },
        ],
        precision: {
          birthTimeKnown: false,
          housesReliable: false,
          note: "Birth time was not provided.",
        },
      })
    );
    const { POST } = await import("../route");

    const res = await POST(request({ birthTime: null, birthTimeUnknown: true }));
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.context.natal.risingSign).toBeNull();
    expect(body.context.natal.housesKnown).toBe(false);
    expect(body.context.natal.planets[0].house).toBeNull();
    expect(body.context.currentSky.transitingPlanets[0].house).toBeNull();
    expect(body.context.rankedTransits[0].transitHouse).toBeNull();
    expect(body.context.rankedTransits[0].natalHouse).toBeNull();
    expect(JSON.stringify(body)).not.toMatch(privateValues);
  });
});
