import { describe, expect, test, vi } from "vitest";
import { getCurrentAdapterFixture } from "@/fixtures/engine/current-adapter/currentAdapterFixtures";
import { transitSelectionKey } from "@/lib/astro/transitSelectionKey";
import {
  evaluateNativeTransitReport,
  nativeTransitReportKey,
} from "@/lib/engine/eval/evaluateNativeTransitReport";

const knownFixture = getCurrentAdapterFixture("known-birth-time");
const unknownFixture = getCurrentAdapterFixture("unknown-birth-time");

describe("evaluateNativeTransitReport", () => {
  test("evaluates native transit output and exposes the key transit identity", () => {
    const result = evaluateNativeTransitReport({
      context: knownFixture.context,
      report: knownFixture.report,
      selectedTransit: knownFixture.selectedTransit,
      chartFactsId: knownFixture.chartFactsId,
      generatedAtISO: knownFixture.generatedAtISO,
    });

    expect(result.nativeReport.reportType).toBe("transit");
    expect(result.nativeReport.meta.chartFactsId).toBe(knownFixture.chartFactsId);
    expect(result.selectedTransitKey).toBe(transitSelectionKey(knownFixture.selectedTransit));
    expect(result.keyTransitIdentity).toBe("Mars meets your Sun");
    expect(result.nativeSummary.averageScore).toBe(4.1);
    expect(result.nativeSummary.passing).toBe(true);
    expect(result.nativeWeakDimensions).toEqual([]);
    expect(dimensionScore(result.nativeEvalResult, "privacySafety")).toBe(5);
    expect(dimensionScore(result.nativeEvalResult, "chartGrounding")).toBe(4);
    expect(result.adapterBackedReport.reportType).toBe("transit");
    expect(result.adapterBackedSummary.passing).toBe(true);
    expect(result.comparison.meta.chartFactsIdMatches).toBe(true);
    expect(result.comparison.selectedTransitKey.matches).toBe(true);
    expect(result.comparison.featuredInfluence.labelMatches).toBe(true);
    expect(result.comparison.shortTermInfluences).toEqual({
      nativeCount: 1,
      adapterBackedCount: 1,
    });
    expect(result.comparison.longTermInfluences).toEqual({
      nativeCount: 1,
      adapterBackedCount: 1,
    });
    expect(result.comparison.shareLines).toEqual({
      nativeCount: 1,
      adapterBackedCount: 1,
    });
    expect(result.comparison.safetyFlags.shareSafeMatches).toBe(true);
  });

  test("keeps unknown birth-time transit output private and house-safe", () => {
    const result = evaluateNativeTransitReport({
      context: unknownFixture.context,
      report: unknownFixture.report,
      selectedTransit: unknownFixture.selectedTransit,
      chartFactsId: unknownFixture.chartFactsId,
      generatedAtISO: unknownFixture.generatedAtISO,
    });
    const influences = [
      result.nativeReport.featuredInfluence,
      ...result.nativeReport.shortTermInfluences,
      ...result.nativeReport.longTermInfluences,
    ];

    expect(result.nativeSummary.passing).toBe(true);
    expect(result.nativeReport.safetyFlags.housesVisible).toBe(false);
    expect(influences.every((influence) => influence.transitHouse === null)).toBe(true);
    expect(influences.every((influence) => influence.natalHouse === null)).toBe(true);
    expect(JSON.stringify(result.nativeReport)).not.toContain("birthDate");
    expect(JSON.stringify(result.nativeReport)).not.toContain('"birthTime":');
    expect(JSON.stringify(result.nativeReport)).not.toContain("birthPlace");
    expect(JSON.stringify(result.nativeReport)).not.toContain("coordinates");
  });

  test("derives a stable key transit identity from the native report", () => {
    const result = evaluateNativeTransitReport({
      context: knownFixture.context,
      report: knownFixture.report,
      selectedTransit: knownFixture.selectedTransit,
    });

    expect(nativeTransitReportKey(result.nativeReport)).toEqual({
      selectedTransitKey: transitSelectionKey(knownFixture.selectedTransit),
      keyTransitIdentity: "Mars meets your Sun",
    });
  });

  test("does not mutate input fixtures or call external services", () => {
    const context = structuredClone(knownFixture.context);
    const selectedTransit = structuredClone(knownFixture.selectedTransit);
    const beforeContext = JSON.stringify(context);
    const beforeTransit = JSON.stringify(selectedTransit);
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    try {
      evaluateNativeTransitReport({ context, report: knownFixture.report, selectedTransit });

      expect(JSON.stringify(context)).toBe(beforeContext);
      expect(JSON.stringify(selectedTransit)).toBe(beforeTransit);
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      fetchSpy.mockRestore();
    }
  });
});

function dimensionScore(result: ReturnType<typeof evaluateNativeTransitReport>["nativeEvalResult"], dimension: string) {
  return result.findings.find((finding) => finding.dimension === dimension)?.score;
}
