import { describe, expect, test, vi } from "vitest";
import { getCurrentAdapterFixture } from "@/fixtures/engine/current-adapter/currentAdapterFixtures";
import { transitSelectionKey } from "@/lib/astro/transitSelectionKey";
import type { AstrologyContext } from "@/lib/astro/types";
import { evaluateSampleReport } from "@/lib/engine/eval/evaluateSampleReport";
import { summarizeEvalResult } from "@/lib/engine/eval/rubric";
import { buildFullTransitReport } from "@/lib/engine/reports/buildFullTransitReport";

const knownFixture = getCurrentAdapterFixture("known-birth-time");
const unknownFixture = getCurrentAdapterFixture("unknown-birth-time");
const chartFactsHash = "f".repeat(64);
const explicitSelectedTransitKey = "fixture-native-selected-transit";

describe("native transit internal switch", () => {
  test("buildFullTransitReport default path remains adapter-backed", () => {
    const report = buildFullTransitReport(knownFixture);

    expect(report.reportType).toBe("transit");
    expect(report.meta.styleProfileId).toBe("astro-lore");
    expect(report.featuredInfluence.id).toBe(transitSelectionKey(knownFixture.selectedTransit));
    expect(report.featuredInfluence.intensityScore).toBe(knownFixture.selectedTransit.score);
    expect(report.shareLines.map((line) => line.id)).toContain("daily-guide-share");
  });

  test("buildFullTransitReport source adapter explicitly preserves the adapter-backed path", () => {
    const report = buildFullTransitReport({
      ...knownFixture,
      source: "adapter",
    });

    expect(report.meta.styleProfileId).toBe("astro-lore");
    expect(report.featuredInfluence.id).toBe(transitSelectionKey(knownFixture.selectedTransit));
    expect(report.featuredInfluence.intensityScore).toBe(knownFixture.selectedTransit.score);
    expect(report.shareLines.map((line) => line.id)).toContain("daily-guide-share");
  });

  test("buildFullTransitReport source native uses the internal native transit path", () => {
    const report = buildFullTransitReport({
      ...knownFixture,
      source: "native",
    });

    expect(report.reportType).toBe("transit");
    expect(report.meta.styleProfileId).toBe("astro-engine-native");
    expect(report.meta.chartFactsId).toBe(knownFixture.chartFactsId);
    expect(report.featuredInfluence.id).toBe(transitSelectionKey(knownFixture.selectedTransit));
    expect(report.featuredInfluence.plainLanguageLabel).toBe("Mars meets your Sun");
    expect(report.featuredInfluence.intensityScore).toBeNull();
    expect(report.shortTermInfluences).toHaveLength(1);
    expect(report.longTermInfluences).toHaveLength(1);
    expect(report.shareLines.map((line) => line.id)).toContain("native-daily-guide-share");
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

  test("buildFullTransitReport source native preserves context chartFactsHash fallback", () => {
    const { chartFactsId: _chartFactsId, ...args } = knownFixture;
    const report = buildFullTransitReport({
      ...args,
      context: withMetaHash(knownFixture.context),
      source: "native",
    });

    expect(report.meta.chartFactsId).toBe(chartFactsHash);
  });

  test("buildFullTransitReport source native preserves explicit selectedTransitKey", () => {
    const report = buildFullTransitReport({
      ...knownFixture,
      selectedTransitKey: explicitSelectedTransitKey,
      source: "native",
    });

    expect(report.featuredInfluence.id).toBe(explicitSelectedTransitKey);
    expect(report.astrologyNote?.facts).toContain(`Selected transit key: ${explicitSelectedTransitKey}`);
  });

  test("buildFullTransitReport source native hides unreliable house claims when birth time is unknown", () => {
    const report = buildFullTransitReport({
      ...unknownFixture,
      source: "native",
    });
    const influences = [
      report.featuredInfluence,
      ...report.shortTermInfluences,
      ...report.longTermInfluences,
    ];

    expect(report.safetyFlags).toEqual(
      expect.objectContaining({
        birthTimeKnown: false,
        housesVisible: false,
        risingVisible: false,
        privateBirthDataExcluded: true,
      })
    );
    expect(influences.every((influence) => influence.transitHouse === null)).toBe(true);
    expect(influences.every((influence) => influence.natalHouse === null)).toBe(true);
    expectNoPrivateBirthLeak(report);
  });

  test("buildFullTransitReport source native remains deterministic-eval compatible", () => {
    const report = buildFullTransitReport({
      ...knownFixture,
      source: "native",
    });
    const summary = summarizeEvalResult(evaluateSampleReport(report));

    expect(summary.passing).toBe(true);
    expect(summary.averageScore).toBeGreaterThanOrEqual(4.1);
    expect(summary.failingDimensions).toEqual([]);
    expect(summary.requiredFailures).toEqual([]);
  });

  test("native transit switch does not mutate inputs or call external services", () => {
    const fixture = structuredClone(knownFixture);
    const before = JSON.stringify(fixture);
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    try {
      buildFullTransitReport(fixture);
      buildFullTransitReport({ ...fixture, source: "adapter" });
      buildFullTransitReport({ ...fixture, source: "native" });

      expect(JSON.stringify(fixture)).toBe(before);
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
