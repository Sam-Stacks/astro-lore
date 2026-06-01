import { describe, expect, test, vi } from "vitest";
import { getCurrentAdapterFixture } from "@/fixtures/engine/current-adapter/currentAdapterFixtures";
import type { AstrologyContext } from "@/lib/astro/types";
import { getEngineEvalRubric } from "@/lib/engine/eval/rubric";
import { evaluateNativeNatalReport } from "@/lib/engine/eval/evaluateNativeNatalReport";
import type { FullNatalReport } from "@/lib/engine/types";

const knownFixture = getCurrentAdapterFixture("known-birth-time");
const unknownFixture = getCurrentAdapterFixture("unknown-birth-time");
const chartFactsHash = "d".repeat(64);

describe("native natal report eval", () => {
  test("evaluates native natal output directly with all required eval dimensions", () => {
    const result = evaluateNativeNatalReport({
      context: withMetaHash(knownFixture.context),
      generatedAtISO: knownFixture.generatedAtISO,
    });
    const requiredDimensions = getEngineEvalRubric()
      .dimensions.filter((dimension) => dimension.required)
      .map((dimension) => dimension.id);

    expect(result.nativeReport.reportType).toBe("natal");
    expect(result.nativeEvalResult.rubricVersion).toBe("1");
    expect(result.nativeEvalResult.findings.map((finding) => finding.dimension)).toEqual(
      getEngineEvalRubric().dimensions.map((dimension) => dimension.id)
    );
    expect(result.nativeEvalResult.findings.map((finding) => finding.dimension)).toEqual(
      expect.arrayContaining(requiredDimensions)
    );
    expect(result.nativeSummary.passing).toBe(true);
    expect(result.nativeWeakDimensions).toEqual([]);
    expect(result.nativeEvalResult.findings.find((finding) => finding.dimension === "privacySafety")?.score).toBe(5);
    expect(
      result.nativeEvalResult.findings.find((finding) => finding.dimension === "chartGrounding")?.score
    ).toBeGreaterThanOrEqual(3);
  });

  test("compares native and adapter-backed natal reports without requiring string equality", () => {
    const result = evaluateNativeNatalReport({
      context: withMetaHash(knownFixture.context),
      generatedAtISO: knownFixture.generatedAtISO,
    });

    expect(result.adapterBackedReport.reportType).toBe("natal");
    expect(result.adapterBackedReport.meta.styleProfileId).toBe("astro-lore");
    expect(result.nativeReport.meta.styleProfileId).toBe("astro-engine-native");
    expect(result.comparison.identitySynthesis).toEqual(
      expect.objectContaining({
        nativePresent: true,
        adapterBackedPresent: true,
      })
    );
    expect(result.comparison.bigThreeSynthesis).toEqual(
      expect.objectContaining({
        nativePresent: true,
        adapterBackedPresent: true,
      })
    );
    expect(result.comparison.bigThree.native).toEqual({ sun: true, moon: true, rising: true });
    expect(result.comparison.bigThree.adapterBacked).toEqual({ sun: true, moon: true, rising: true });
    expect(result.comparison.placements.nativeCount).toBeGreaterThan(0);
    expect(result.comparison.placements.adapterBackedCount).toBeGreaterThan(0);
    expect(result.comparison.loudHouses.nativeCount).toBeGreaterThan(0);
    expect(result.comparison.loudHouses.adapterBackedCount).toBeGreaterThan(0);
    expect(result.comparison.shareLines.nativeCount).toBeGreaterThan(0);
    expect(result.comparison.shareLines.adapterBackedCount).toBeGreaterThan(0);
    expect(result.comparison.safetyFlags).toEqual({
      birthTimeKnownMatches: true,
      housesVisibleMatches: true,
      shareSafeMatches: true,
      privateBirthDataExcludedMatches: true,
    });
    expect(result.comparison.meta).toEqual(
      expect.objectContaining({
        nativeChartFactsId: chartFactsHash,
        adapterBackedChartFactsId: chartFactsHash,
        chartFactsIdMatches: true,
      })
    );
  });

  test("keeps unknown birth time native and adapter-backed reports private-safe", () => {
    const result = evaluateNativeNatalReport({ context: unknownFixture.context });

    expect(result.nativeReport.risingRead).toBeNull();
    expect(result.nativeReport.loudHouseReads).toEqual([]);
    expect(result.adapterBackedReport.risingRead).toBeNull();
    expect(result.adapterBackedReport.loudHouseReads).toEqual([]);
    expect(result.comparison.bigThree.native).toEqual({ sun: true, moon: true, rising: false });
    expect(result.comparison.bigThree.adapterBacked).toEqual({ sun: true, moon: true, rising: false });
    expect(result.nativeReport.safetyFlags.housesVisible).toBe(false);
    expect(result.adapterBackedReport.safetyFlags.housesVisible).toBe(false);
    expect(result.nativeSummary.passing).toBe(true);
    expect(result.nativeWeakDimensions).toEqual([]);
  });

  test("preserves chartFactsHash as chartFactsId in native and adapter-backed reports", () => {
    const result = evaluateNativeNatalReport({ context: withMetaHash(knownFixture.context) });

    expect(result.nativeReport.meta.chartFactsId).toBe(chartFactsHash);
    expect(result.adapterBackedReport.meta.chartFactsId).toBe(chartFactsHash);
    expect(result.comparison.meta.chartFactsIdMatches).toBe(true);
  });

  test("keeps native report share lines public-safe and excludes private birth data", () => {
    const result = evaluateNativeNatalReport({ context: withMetaHash(knownFixture.context) });

    expect(result.nativeReport.shareLines.length).toBeGreaterThan(0);
    expect(result.nativeReport.shareLines.every((line) => line.isPublicSafe)).toBe(true);
    expectNoPrivateBirthLeak(result.nativeReport);
  });

  test("does not mutate input context or call fetch/network/OpenAI", () => {
    const context = structuredClone(withMetaHash(knownFixture.context));
    const before = JSON.stringify(context);
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    try {
      evaluateNativeNatalReport({ context });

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

function expectNoPrivateBirthLeak(report: FullNatalReport) {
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
}
