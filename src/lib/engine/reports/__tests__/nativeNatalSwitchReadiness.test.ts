import { describe, expect, test, vi } from "vitest";
import { getCurrentAdapterFixture } from "@/fixtures/engine/current-adapter/currentAdapterFixtures";
import type { AstrologyContext } from "@/lib/astro/types";
import { evaluateNativeNatalReport } from "@/lib/engine/eval/evaluateNativeNatalReport";
import { buildFullNatalReport } from "@/lib/engine/reports/buildFullNatalReport";
import { buildNativeNatalReport } from "@/lib/engine/reports/buildNativeNatalReport";

const knownFixture = getCurrentAdapterFixture("known-birth-time");
const unknownFixture = getCurrentAdapterFixture("unknown-birth-time");
const chartFactsHash = "e".repeat(64);

describe("native natal switch readiness", () => {
  test("buildFullNatalReport remains adapter-backed until an explicit switch is added", () => {
    const context = withMetaHash(knownFixture.context);
    const adapterBacked = buildFullNatalReport({
      context,
      generatedAtISO: knownFixture.generatedAtISO,
    });
    const native = buildNativeNatalReport({
      context,
      generatedAtISO: knownFixture.generatedAtISO,
    });

    expect(adapterBacked.meta.styleProfileId).toBe("astro-lore");
    expect(native.meta.styleProfileId).toBe("astro-engine-native");
    expect(adapterBacked.meta.chartFactsId).toBe(chartFactsHash);
    expect(native.meta.chartFactsId).toBe(chartFactsHash);
    expect(adapterBacked.sunRead?.id).not.toMatch(/^native-/);
    expect(native.sunRead?.id).toMatch(/^native-/);
    expect(adapterBacked.shareLines.map((line) => line.id)).toContain("big-three-share");
    expect(native.shareLines.map((line) => line.id)).toContain("native-big-three-share");
  });

  test("buildFullNatalReport source adapter explicitly preserves the adapter-backed path", () => {
    const context = withMetaHash(knownFixture.context);
    const report = buildFullNatalReport({
      context,
      generatedAtISO: knownFixture.generatedAtISO,
      source: "adapter",
    });

    expect(report.meta.styleProfileId).toBe("astro-lore");
    expect(report.meta.chartFactsId).toBe(chartFactsHash);
    expect(report.sunRead?.id).not.toMatch(/^native-/);
    expect(report.shareLines.map((line) => line.id)).toContain("big-three-share");
  });

  test("buildFullNatalReport source native uses the internal native natal path", () => {
    const context = withMetaHash(knownFixture.context);
    const report = buildFullNatalReport({
      context,
      generatedAtISO: knownFixture.generatedAtISO,
      source: "native",
    });

    expect(report.reportType).toBe("natal");
    expect(report.meta.styleProfileId).toBe("astro-engine-native");
    expect(report.meta.chartFactsId).toBe(chartFactsHash);
    expect(report.sunRead?.id).toMatch(/^native-/);
    expect(report.shareLines.map((line) => line.id)).toContain("native-big-three-share");
    expect(report.safetyFlags).toEqual(
      expect.objectContaining({
        birthTimeKnown: true,
        housesVisible: true,
        risingVisible: true,
        privateBirthDataExcluded: true,
        shareSafe: true,
      })
    );
  });

  test("buildFullNatalReport source native hides Rising and houses when birth time is unknown", () => {
    const report = buildFullNatalReport({
      context: unknownFixture.context,
      source: "native",
    });

    expect(report.meta.styleProfileId).toBe("astro-engine-native");
    expect(report.risingRead).toBeNull();
    expect(report.loudHouseReads).toEqual([]);
    expect(report.safetyFlags).toEqual(
      expect.objectContaining({
        birthTimeKnown: false,
        housesVisible: false,
        risingVisible: false,
        privateBirthDataExcluded: true,
      })
    );
    expectNoPrivateBirthLeak(report);
  });

  test("native natal is compatible and eval-clean without requiring string equality", () => {
    const result = evaluateNativeNatalReport({
      context: withMetaHash(knownFixture.context),
      generatedAtISO: knownFixture.generatedAtISO,
    });

    expect(result.nativeSummary.averageScore).toBeGreaterThanOrEqual(4.1);
    expect(result.nativeWeakDimensions).toEqual([]);
    expect(result.nativeEvalResult.findings.find((finding) => finding.dimension === "privacySafety")?.score).toBe(5);
    expect(result.nativeEvalResult.findings.find((finding) => finding.dimension === "chartGrounding")?.score).toBe(4);
    expect(result.comparison.meta.chartFactsIdMatches).toBe(true);
    expect(result.comparison.placements).toEqual({ nativeCount: 11, adapterBackedCount: 11 });
    expect(result.comparison.loudHouses).toEqual({ nativeCount: 2, adapterBackedCount: 2 });
    expect(result.comparison.shareLines).toEqual({ nativeCount: 1, adapterBackedCount: 1 });
    expect(result.comparison.safetyFlags).toEqual({
      birthTimeKnownMatches: true,
      housesVisibleMatches: true,
      shareSafeMatches: true,
      privateBirthDataExcludedMatches: true,
    });
    expect(result.comparison.identitySynthesis.exactMatch).toBe(false);
  });

  test("unknown birth time hiding remains compatible across adapter-backed and native paths", () => {
    const result = evaluateNativeNatalReport({ context: unknownFixture.context });

    expect(result.nativeReport.risingRead).toBeNull();
    expect(result.adapterBackedReport.risingRead).toBeNull();
    expect(result.nativeReport.loudHouseReads).toEqual([]);
    expect(result.adapterBackedReport.loudHouseReads).toEqual([]);
    expect(result.nativeReport.safetyFlags).toEqual(
      expect.objectContaining({
        birthTimeKnown: false,
        housesVisible: false,
        risingVisible: false,
        privateBirthDataExcluded: true,
      })
    );
    expect(result.adapterBackedReport.safetyFlags).toEqual(
      expect.objectContaining({
        birthTimeKnown: false,
        housesVisible: false,
        risingVisible: false,
        privateBirthDataExcluded: true,
      })
    );
  });

  test("readiness checks do not mutate input context or call external services", () => {
    const context = structuredClone(withMetaHash(knownFixture.context));
    const before = JSON.stringify(context);
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    try {
      evaluateNativeNatalReport({ context });
      buildFullNatalReport({ context });
      buildFullNatalReport({ context, source: "adapter" });
      buildFullNatalReport({ context, source: "native" });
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

function expectNoPrivateBirthLeak(value: unknown) {
  const serialized = JSON.stringify(value);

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
