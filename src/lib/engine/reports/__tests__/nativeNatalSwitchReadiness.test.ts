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
