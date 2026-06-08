import { describe, expect, test, vi } from "vitest";
import { getCurrentAdapterFixture } from "@/fixtures/engine/current-adapter/currentAdapterFixtures";
import type { AstrologyContext } from "@/lib/astro/types";
import { evaluateSampleReport } from "@/lib/engine/eval/evaluateSampleReport";
import { getEngineEvalRubric, summarizeEvalResult } from "@/lib/engine/eval/rubric";
import { buildNativeNatalReport } from "@/lib/engine/reports/buildNativeNatalReport";

const knownFixture = getCurrentAdapterFixture("known-birth-time");
const unknownFixture = getCurrentAdapterFixture("unknown-birth-time");
const chartFactsHash = "c".repeat(64);

describe("buildNativeNatalReport", () => {
  test("builds a deterministic FullNatalReport directly from chart facts", () => {
    const report = buildNativeNatalReport({
      context: knownFixture.context,
      generatedAtISO: knownFixture.generatedAtISO,
    });

    expect(report.reportType).toBe("natal");
    expect(report.meta).toEqual(
      expect.objectContaining({
        contractVersion: "1",
        producedBy: "astro-engine",
        styleProfileId: "astro-engine-native",
        generatedAtISO: knownFixture.generatedAtISO,
      })
    );
    expect(report.identitySynthesis).toContain("You");
    expect(report.bigThreeSynthesis).toContain("You");
    expect(report.sunRead).toEqual(
      expect.objectContaining({
        placementType: "sun",
        title: "Sun in Scorpio",
        hook: "You clock subtext before people finish the sentence.",
      })
    );
    expect(report.moonRead).toEqual(
      expect.objectContaining({
        placementType: "moon",
        title: "Moon in Aries",
        hook: "Fast feelings. Zero patience for weird mixed signals.",
      })
    );
    expect(report.risingRead).toEqual(
      expect.objectContaining({
        placementType: "rising",
        title: "Gemini Rising",
        hook: "People meet the quick version first.",
      })
    );
    expect(report.personalPlanetReads.map((read) => read.planet)).toEqual(["Mercury", "Venus", "Mars"]);
    expect(report.outerPlanetReads.map((read) => read.planet)).toEqual([
      "Jupiter",
      "Saturn",
      "Uranus",
      "Neptune",
      "Pluto",
    ]);
    expect(report.loudHouseReads.length).toBeGreaterThan(0);
    expect(report.technicalSourceNotes.length).toBeGreaterThan(0);
  });

  test("cleans duplicated subject grammar in native natal synthesis", () => {
    const report = buildNativeNatalReport({
      context: withMoonSign(knownFixture.context, "Cancer"),
    });

    expect(report.identitySynthesis).toEqual(expect.any(String));
    expect(report.bigThreeSynthesis).toEqual(expect.any(String));
    expect(report.identitySynthesis).not.toMatch(/lead with you/i);
    expect(report.identitySynthesis).not.toMatch(/feel through you/i);
    expect(report.identitySynthesis).not.toMatch(/you lead with you/i);
    expect(report.identitySynthesis).not.toMatch(/you feel through you/i);
  });

  test("preserves non-subject hook fragments without forced gerunds", () => {
    const report = buildNativeNatalReport({ context: knownFixture.context });

    expect(report.identitySynthesis).not.toMatch(/fasting feelings/i);
    expect(report.identitySynthesis).toMatch(/fast feelings/i);
    expect(report.identitySynthesis).toMatch(/fast feelings and zero patience/i);
    expect(report.identitySynthesis).toMatch(/meet people through the quick version first/i);
  });

  test("preserves chartFactsHash as chartFactsId when explicit chartFactsId is absent", () => {
    const report = buildNativeNatalReport({
      context: withMetaHash(knownFixture.context),
    });

    expect(report.meta.chartFactsId).toBe(chartFactsHash);
  });

  test("preserves explicit chartFactsId over context meta chartFactsHash", () => {
    const report = buildNativeNatalReport({
      context: withMetaHash(knownFixture.context),
      chartFactsId: "explicit-native-chart-id",
    });

    expect(report.meta.chartFactsId).toBe("explicit-native-chart-id");
  });

  test("hides Rising and house reads when birth time is unknown", () => {
    const report = buildNativeNatalReport({ context: unknownFixture.context });

    expect(report.safetyFlags).toEqual(
      expect.objectContaining({
        birthTimeKnown: false,
        housesKnown: false,
        risingVisible: false,
        housesVisible: false,
        privateBirthDataExcluded: true,
        shareSafe: true,
      })
    );
    expect(report.risingRead).toBeNull();
    expect(report.loudHouseReads).toEqual([]);
    expect(report.meta.warnings).toContain("Birth time is unknown. Houses are hidden.");
    expect(JSON.stringify(report)).not.toMatch(/Gemini Rising|Loud \d/i);
  });

  test("omits private birth input fields and values", () => {
    const report = buildNativeNatalReport({ context: knownFixture.context });
    const serialized = JSON.stringify(report);

    expect(serialized).not.toContain("birthDate");
    expect(serialized).not.toContain('"birthTime":');
    expect(serialized).not.toContain("birthPlace");
    expect(serialized).not.toContain("coordinates");
    expect(serialized).not.toContain("latitude");
    expect(serialized).not.toContain("longitude");
    expect(serialized).not.toContain("rawInput");
    expect(serialized).not.toContain("1990");
    expect(serialized).not.toContain("12:34");
    expect(serialized).not.toContain("Miami");
    expect(serialized).not.toContain("25.7617");
    expect(serialized).not.toContain("-80.1918");
  });

  test("generates public-safe share lines and safety/meta fields", () => {
    const report = buildNativeNatalReport({ context: knownFixture.context });

    expect(report.shareLines.length).toBeGreaterThan(0);
    expect(report.shareLines.every((line) => line.isPublicSafe)).toBe(true);
    expect(report.shareLines.map((line) => line.text).join(" ")).toContain("Sun in Scorpio");
    expect(report.safetyFlags.shareSafe).toBe(true);
    expect(report.safetyFlags.privateBirthDataExcluded).toBe(true);
    expect(report.meta.model).toBeNull();
    expect(report.meta.warnings).toEqual([]);
  });

  test("passes deterministic eval compatibility without weak dimensions", () => {
    const report = buildNativeNatalReport({
      context: withMetaHash(knownFixture.context),
      generatedAtISO: knownFixture.generatedAtISO,
    });
    const result = evaluateSampleReport(report);
    const summary = summarizeEvalResult(result);

    expect(result.findings.map((finding) => finding.dimension)).toEqual(
      getEngineEvalRubric().dimensions.map((dimension) => dimension.id)
    );
    expect(summary.passing).toBe(true);
    expect(summary.failingDimensions).toEqual([]);
    expect(summary.requiredFailures).toEqual([]);
  });

  test("does not mutate context or call external services", () => {
    const context = structuredClone(knownFixture.context);
    const before = JSON.stringify(context);
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    try {
      buildNativeNatalReport({ context });

      expect(JSON.stringify(context)).toBe(before);
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      fetchSpy.mockRestore();
    }
  });
});

function withMetaHash(context: AstrologyContext): AstrologyContext {
  return {
    ...context,
    meta: {
      schemaVersion: 1,
      provider: "fixture",
      computedAtIso: "2026-05-31T12:00:00.000Z",
      chartFactsHash,
      birthTimeKnown: context.precision.birthTimeKnown,
      housesReliable: context.precision.housesReliable,
    },
  };
}

function withMoonSign(context: AstrologyContext, sign: NonNullable<AstrologyContext["natal"]["moonSign"]>): AstrologyContext {
  return {
    ...context,
    natal: {
      ...context.natal,
      moonSign: sign,
      planets: context.natal.planets.map((planet) => (planet.planet === "Moon" ? { ...planet, sign } : planet)),
    },
  };
}
