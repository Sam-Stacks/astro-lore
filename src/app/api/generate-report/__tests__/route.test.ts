import { beforeEach, describe, expect, it, vi } from "vitest";
import { createHmac } from "crypto";
import type { AstrologyContext, RankedTransit } from "@/lib/astro/types";
import type { AstroLoreReport } from "@/lib/lore/types";

const mocks = vi.hoisted(() => ({
  getAstrologyContext: vi.fn(),
  generateAstroLoreReport: vi.fn(),
  headlineVoiceCheck: vi.fn(),
  bodyVoiceCheck: vi.fn(),
  contentQualityCheck: vi.fn(),
  bannedPhraseCheck: vi.fn(),
  repetitionCheck: vi.fn(),
  astrologyFactGuard: vi.fn(),
  fallbackReport: vi.fn(),
}));

vi.mock("@/lib/astro/getAstrologyContext", () => ({
  getAstrologyContext: mocks.getAstrologyContext,
}));

vi.mock("@/lib/lore/generateAstroLoreReport", () => ({
  generateAstroLoreReport: mocks.generateAstroLoreReport,
}));

vi.mock("@/lib/lore/headlineVoiceCheck", () => ({
  headlineVoiceCheck: mocks.headlineVoiceCheck,
  formatHeadlineVoiceReminder: (reasons: string[]) => `headline: ${reasons.join(", ")}`,
}));

vi.mock("@/lib/lore/bodyVoiceCheck", () => ({
  bodyVoiceCheck: mocks.bodyVoiceCheck,
  formatBodyVoiceReminder: (reasons: string[]) => `body: ${reasons.join(", ")}`,
}));

vi.mock("@/lib/lore/contentQualityCheck", () => ({
  contentQualityCheck: mocks.contentQualityCheck,
  formatContentQualityReminder: (reasons: string[]) => `content: ${reasons.join(", ")}`,
}));

vi.mock("@/lib/lore/bannedPhraseCheck", () => ({
  bannedPhraseCheck: mocks.bannedPhraseCheck,
  formatBannedPhraseReminder: (violations: Array<{ field: string; phrase: string }>) =>
    `banned: ${violations.map((v) => v.phrase).join(", ")}`,
}));

vi.mock("@/lib/lore/repetitionCheck", () => ({
  repetitionCheck: mocks.repetitionCheck,
  formatRepetitionReminder: (reasons: string[]) => `repetition: ${reasons.join(", ")}`,
  transitLeadInFromSelected: () => "Pluto conjunction Mars",
}));

vi.mock("@/lib/lore/astrologyFactGuard", () => ({
  astrologyFactGuard: mocks.astrologyFactGuard,
  formatFactGuardReminder: () => "fact",
}));

vi.mock("@/lib/lore/fallbackReport", () => ({
  fallbackReport: mocks.fallbackReport,
}));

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

function context(selected = selectedTransit()): AstrologyContext {
  return {
    user: { name: "Smoke", birthTimeKnown: true, outputLanguage: "English" },
    natal: {
      sunSign: "Pisces",
      moonSign: "Libra",
      risingSign: "Leo",
      housesKnown: true,
      planets: [{ planet: "Mars", sign: "Aquarius", house: 7 }],
    },
    currentSky: {
      dateTimeISO: "2026-05-20T12:00:00.000Z",
      transitingPlanets: [{ planet: "Pluto", sign: "Aquarius", house: 7 }],
    },
    rankedTransits: [selected],
    precision: { birthTimeKnown: true, housesReliable: true, note: null },
  };
}

function report(overrides: Partial<AstroLoreReport> = {}): AstroLoreReport {
  return {
    chapterTitle: "The test at the door",
    oneLineSummary: "Pluto is pressing on Mars, so the old fight script gets loud.",
    astroLore: "You typed the reply, deleted it, and stared at the read receipt.",
    currentChapter: "Someone's tone is making the room feel smaller.",
    howLongThisLasts: "This is a long Pluto chapter, not a two-day mood.",
    discernmentGuide: {
      spiralingIf: ["a", "b", "c", "d"],
      trustIntuitionIf: ["e", "f", "g", "h"],
    },
    theMove: "Wait before you answer the bait.",
    currentSky: "Pluto is in Aquarius.",
    whyThisIsShowingUp: "Pluto conjuncts your natal Mars in the 7th house.",
    sourceMaterial: "Your natal Mars in Aquarius is direct and relational.",
    astrologyBreakdown: {
      transit: "Pluto in Aquarius",
      natalActivation: "Mars in Aquarius",
      houseArea: "7th house",
      aspectMeaning: "Conjunction means the two symbols sit together by degree.",
      theme: "power and reaction",
      coreQuestion: "Do I need to fight to stay real?",
    },
    tags: ["pluto", "mars"],
    intensity: 8,
    precisionNote: null,
    isFallback: false,
    ...overrides,
  };
}

function request() {
  return new Request("https://astro-lore.test/api/generate-report", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      name: "Smoke",
      birthDate: "1990-03-15",
      birthTime: "14:30",
      birthTimeUnknown: false,
      birthPlace: "Brooklyn, NY, USA",
      outputLanguage: "English",
      latitude: 40.6782,
      longitude: -73.9442,
      birthTimezone: "America/New_York",
    }),
  });
}

function expectTimingHeaders(res: Response) {
  for (const header of [
    "x-astro-lore-total-ms",
    "x-astro-lore-provider-ms",
    "x-astro-lore-openai-ms",
    "x-astro-lore-guard-ms",
    "x-astro-lore-attempt-count",
  ]) {
    const value = res.headers.get(header);
    expect(value, header).toMatch(/^\d+$/);
  }
}

describe("POST /api/generate-report guard routing", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    process.env.OPENAI_API_KEY = "sk-test";
    process.env.OPENAI_MODEL = "gpt-4o-mini";
    process.env.ASTROLOGY_PROVIDER = "skyfield";
    process.env.CHART_CONTEXT_SECRET = "test-chart-secret";

    const selected = selectedTransit();
    mocks.getAstrologyContext.mockResolvedValue(context(selected));
    mocks.generateAstroLoreReport.mockResolvedValue({
      report: report(),
      selectedTransit: selected,
    });
    mocks.headlineVoiceCheck.mockReturnValue({ ok: true });
    mocks.bodyVoiceCheck.mockReturnValue({ ok: true });
    mocks.contentQualityCheck.mockReturnValue({ ok: true });
    mocks.bannedPhraseCheck.mockReturnValue({ ok: true });
    mocks.repetitionCheck.mockReturnValue({ ok: true });
    mocks.astrologyFactGuard.mockReturnValue({ ok: true });
    mocks.fallbackReport.mockReturnValue(report({ chapterTitle: "Fallback", isFallback: true }));
  });

  it("returns thin but otherwise safe OpenAI copy after one content-quality retry", async () => {
    mocks.contentQualityCheck.mockReturnValue({
      ok: false,
      reasons: ["astroLore scene is too thin"],
    });
    const { POST } = await import("../route");

    const res = await POST(request());
    const body = await res.json();

    expect(mocks.generateAstroLoreReport).toHaveBeenCalledTimes(2);
    expect(body.report.isFallback).toBe(false);
    expect(res.headers.get("x-astro-lore-fallback-reason")).toBe("none");
    expect(res.headers.get("x-astro-lore-pipeline")).toBe("openai_ok");
    expect(res.headers.get("x-astro-lore-content-quality-warning")).toBe("1");
    expect(res.headers.get("x-astro-lore-attempt-count")).toBe("2");
    expectTimingHeaders(res);
  });

  it("still falls back when banned phrases fail after retry", async () => {
    const selected: RankedTransit = {
      ...selectedTransit(),
      transitPlanet: "Saturn",
      transitSign: "Aries",
      transitHouse: 12,
      aspect: "square",
      natalTarget: "Sun",
      natalTargetSign: "Capricorn",
      natalHouse: 9,
    };
    mocks.getAstrologyContext.mockResolvedValue(context(selected));
    mocks.bannedPhraseCheck.mockReturnValue({
      ok: false,
      matchedPhrases: ["lean into"],
      violations: [
        {
          field: "sourceMaterial",
          phrase: "lean into",
          excerpt: "Your natal Sun wants you to [lean into] confidence.",
        },
      ],
    });
    const { POST } = await import("../route");

    const res = await POST(request());
    const body = await res.json();

    expect(mocks.generateAstroLoreReport).toHaveBeenCalledTimes(2);
    expect(body.report.isFallback).toBe(true);
    expect(res.headers.get("x-astro-lore-fallback-reason")).toBe("guard_checks_exhausted");
    expect(res.headers.get("x-astro-lore-last-guard")).toBe("banned");
    expect(res.headers.get("x-astro-lore-banned-phrases")).toBe("lean into");
    expect(res.headers.get("x-astro-lore-banned-fields")).toBe("sourceMaterial");
    expect(res.headers.get("x-astro-lore-content-quality-warning")).toBeNull();
    expect(res.headers.get("x-astro-lore-attempt-count")).toBe("2");
    expectTimingHeaders(res);
  });

  it("still falls back when astrology facts fail after retry", async () => {
    mocks.astrologyFactGuard.mockReturnValue({
      ok: false,
      violations: [{ field: "whyThisIsShowingUp", reason: "wrong house" }],
    });
    const { POST } = await import("../route");

    const res = await POST(request());
    const body = await res.json();

    expect(mocks.generateAstroLoreReport).toHaveBeenCalledTimes(2);
    expect(body.report.isFallback).toBe(true);
    expect(res.headers.get("x-astro-lore-fallback-reason")).toBe("guard_checks_exhausted");
    expect(res.headers.get("x-astro-lore-last-guard")).toBe("fact");
    expect(res.headers.get("x-astro-lore-content-quality-warning")).toBeNull();
    expectTimingHeaders(res);
  });

  it("normalizes technical breakdown facts before returning OpenAI copy", async () => {
    const selected: RankedTransit = {
      ...selectedTransit(),
      aspect: "square",
      natalTarget: "Ascendant",
      natalTargetSign: "Gemini",
      natalHouse: 1,
    };
    mocks.getAstrologyContext.mockResolvedValue(context(selected));
    mocks.generateAstroLoreReport.mockResolvedValue({
      report: report({
        astrologyBreakdown: {
          ...report().astrologyBreakdown,
          transit: "Pluto in Aquarius",
          natalActivation: "Ascendant in Gemini",
          houseArea: "1st house",
          aspectMeaning: "Conjunction means the two symbols sit together by degree.",
        },
      }),
      selectedTransit: selected,
    });
    const { POST } = await import("../route");

    const res = await POST(request());
    const body = await res.json();

    expect(body.report.astrologyBreakdown.transit).toBe("Pluto square natal Ascendant");
    expect(body.report.astrologyBreakdown.aspectMeaning).toContain("A square is");
    expect(body.report.astrologyBreakdown.aspectMeaning).not.toContain("Conjunction means");
    expect(res.headers.get("x-astro-lore-attempt-count")).toBe("1");
    expectTimingHeaders(res);
    expect(mocks.astrologyFactGuard).toHaveBeenCalledWith(
      expect.objectContaining({
        astrologyBreakdown: expect.objectContaining({
          transit: "Pluto square natal Ascendant",
          aspectMeaning: expect.stringContaining("A square is"),
        }),
      }),
      expect.anything(),
      selected
    );
  });

  it("uses a valid signed chart context without running the provider again", async () => {
    const selected = selectedTransit();
    const ctx = context(selected);
    mocks.getAstrologyContext.mockResolvedValue(ctx);
    const { POST: postChart } = await import("../../generate-chart/route");
    const chartRes = await postChart(request());
    const chartBody = await chartRes.json();
    expect(chartBody.chartFactsHash).toEqual(expect.stringMatching(/^[a-f0-9]{64}$/));
    mocks.getAstrologyContext.mockClear();
    const { POST } = await import("../route");

    const res = await POST(
      new Request("https://astro-lore.test/api/generate-report", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ chartSignature: chartBody.chartSignature }),
      })
    );
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(mocks.getAstrologyContext).not.toHaveBeenCalled();
    expect(mocks.generateAstroLoreReport).toHaveBeenCalledWith(
      expect.objectContaining({
        user: expect.objectContaining({ name: "Reader" }),
        natal: ctx.natal,
        rankedTransits: ctx.rankedTransits,
      }),
      expect.objectContaining({ selectedTransit: expect.objectContaining({ transitPlanet: "Pluto" }) })
    );
    expect(body.report.isFallback).toBe(false);
    expect(body.context.user.name).toBe("Reader");
    expect(body.selectedTransit.transitPlanet).toBe("Pluto");
    expect(res.headers.get("x-astro-lore-provider-ms")).toBe("0");
    expect(res.headers.get("x-astro-lore-fallback-reason")).toBe("none");
    expect(res.headers.get("x-astro-lore-pipeline")).toBe("openai_ok");
  });

  it("rejects a signed context when the signed chartFactsHash is inconsistent", async () => {
    const { POST: postChart } = await import("../../generate-chart/route");
    const chartRes = await postChart(request());
    const chartBody = await chartRes.json();
    mocks.getAstrologyContext.mockClear();
    const { POST } = await import("../route");

    const res = await POST(
      new Request("https://astro-lore.test/api/generate-report", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          chartSignature: resignChartSignatureWithHash(
            chartBody.chartSignature,
            "f".repeat(64)
          ),
        }),
      })
    );
    const body = await res.json();

    expect(res.status).toBe(400);
    expect(body).toEqual({ error: "Invalid chart context" });
    expect(mocks.getAstrologyContext).not.toHaveBeenCalled();
    expect(mocks.generateAstroLoreReport).not.toHaveBeenCalled();
  });

  it("rejects an invalid signed chart context without leaking signature details", async () => {
    const { POST } = await import("../route");

    const res = await POST(
      new Request("https://astro-lore.test/api/generate-report", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ chartSignature: "not-a-real-signature" }),
      })
    );
    const body = await res.json();

    expect(res.status).toBe(400);
    expect(body).toEqual({ error: "Invalid chart context" });
    expect(mocks.getAstrologyContext).not.toHaveBeenCalled();
    expect(mocks.generateAstroLoreReport).not.toHaveBeenCalled();
  });
});

function resignChartSignatureWithHash(token: string, chartFactsHash: string) {
  const [encodedPayload] = token.split(".");
  if (!encodedPayload) throw new Error("Missing encoded payload");
  const payload = JSON.parse(Buffer.from(encodedPayload, "base64url").toString("utf8"));
  const nextPayload = Buffer.from(
    JSON.stringify({ ...payload, chartFactsHash }),
    "utf8"
  ).toString("base64url");
  const signature = createHmac("sha256", "test-chart-secret")
    .update(nextPayload)
    .digest("base64url");
  return `${nextPayload}.${signature}`;
}
