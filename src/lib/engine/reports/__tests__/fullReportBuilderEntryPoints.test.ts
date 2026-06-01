import { describe, expect, test, vi } from "vitest";
import {
  getCurrentAdapterFixture,
  getCurrentAdapterFixtures,
  type CurrentAdapterFixture,
} from "@/fixtures/engine/current-adapter/currentAdapterFixtures";
import type { AstrologyContext } from "@/lib/astro/types";
import { evaluateSampleReport } from "@/lib/engine/eval/evaluateSampleReport";
import { getEngineEvalRubric, summarizeEvalResult } from "@/lib/engine/eval/rubric";
import { buildFullNatalReport } from "@/lib/engine/reports/buildFullNatalReport";
import { buildFullTransitReport } from "@/lib/engine/reports/buildFullTransitReport";
import type { FullNatalReport, FullTransitReport } from "@/lib/engine/types";

const knownFixture = getCurrentAdapterFixture("known-birth-time");
const unknownFixture = getCurrentAdapterFixture("unknown-birth-time");
const chartFactsHash = "b".repeat(64);
const explicitChartFactsId = "explicit-chart-facts-id";

describe("full report builder entrypoints", () => {
  test("buildFullNatalReport returns a stable FullNatalReport contract shape", () => {
    const report = buildFullNatalReport({
      context: knownFixture.context,
      chartFactsId: knownFixture.chartFactsId,
      generatedAtISO: knownFixture.generatedAtISO,
    });

    expect(report.reportType).toBe("natal");
    expect(report.meta).toEqual(
      expect.objectContaining({
        contractVersion: "1",
        producedBy: "astro-engine",
        chartFactsId: knownFixture.chartFactsId,
        generatedAtISO: knownFixture.generatedAtISO,
      })
    );
    expect(report.identitySynthesis).toEqual(expect.any(String));
    expect(report.bigThreeSynthesis).toEqual(expect.any(String));
    expect(report.sunRead).toEqual(expect.objectContaining({ placementType: "sun" }));
    expect(report.moonRead).toEqual(expect.objectContaining({ placementType: "moon" }));
    expect(report.risingRead).toEqual(expect.objectContaining({ placementType: "rising" }));
    expect(totalPlacementReads(report)).toBeGreaterThan(0);
    expect(report.shareLines.length).toBeGreaterThan(0);
    expect(report.safetyFlags).toEqual(
      expect.objectContaining({
        birthTimeKnown: true,
        privateBirthDataExcluded: true,
        shareSafe: true,
      })
    );
    expect(report.technicalSourceNotes.length).toBeGreaterThan(0);
  });

  test("buildFullTransitReport returns a stable FullTransitReport contract shape", () => {
    const report = buildFullTransitReport(knownFixture);

    expect(report.reportType).toBe("transit");
    expect(report.meta).toEqual(
      expect.objectContaining({
        contractVersion: "1",
        producedBy: "astro-engine",
        chartFactsId: knownFixture.chartFactsId,
        generatedAtISO: knownFixture.generatedAtISO,
      })
    );
    expect(report.dailyGuide).toEqual(expect.any(String));
    expect(report.verbHeadline).toEqual(expect.any(String));
    expect(report.featuredInfluence).toEqual(
      expect.objectContaining({
        id: expect.any(String),
        plainLanguageLabel: expect.any(String),
        feltTiming: expect.any(String),
      })
    );
    expect(report.shortTermInfluences.length).toBeGreaterThan(0);
    expect(report.longTermInfluences.length).toBeGreaterThan(0);
    expect(report.shareLines.length).toBeGreaterThan(0);
    expect(report.safetyFlags).toEqual(
      expect.objectContaining({
        birthTimeKnown: true,
        privateBirthDataExcluded: true,
        shareSafe: true,
      })
    );
    expect(report.technicalSourceNotes.length).toBeGreaterThan(0);
  });

  test("builders preserve context meta chartFactsHash as chartFactsId when explicit id is absent", () => {
    const context = withMetaHash(knownFixture.context);
    const { chartFactsId: _fixtureChartFactsId, ...transitArgs } = knownFixture;

    const natal = buildFullNatalReport({ context });
    const transit = buildFullTransitReport({
      ...transitArgs,
      context,
    });

    expect(natal.meta.chartFactsId).toBe(chartFactsHash);
    expect(transit.meta.chartFactsId).toBe(chartFactsHash);
  });

  test("builders preserve explicit chartFactsId over context meta chartFactsHash", () => {
    const context = withMetaHash(knownFixture.context);

    const natal = buildFullNatalReport({ context, chartFactsId: explicitChartFactsId });
    const transit = buildFullTransitReport({
      ...knownFixture,
      context,
      chartFactsId: explicitChartFactsId,
    });

    expect(natal.meta.chartFactsId).toBe(explicitChartFactsId);
    expect(transit.meta.chartFactsId).toBe(explicitChartFactsId);
  });

  test("builders omit Rising and house details when birth time is unknown", () => {
    const natal = buildFullNatalReport({
      context: unknownFixture.context,
      chartFactsId: unknownFixture.chartFactsId,
    });
    const transit = buildFullTransitReport(unknownFixture);
    const allTransitInfluences = [
      transit.featuredInfluence,
      ...transit.shortTermInfluences,
      ...transit.longTermInfluences,
    ];

    expect(natal.safetyFlags).toEqual(
      expect.objectContaining({
        birthTimeKnown: false,
        housesKnown: false,
        housesVisible: false,
        risingVisible: false,
      })
    );
    expect(natal.risingRead).toBeNull();
    expect(natal.loudHouseReads).toEqual([]);
    expect(transit.safetyFlags).toEqual(
      expect.objectContaining({
        birthTimeKnown: false,
        housesKnown: false,
        housesVisible: false,
        risingVisible: false,
      })
    );
    expect(allTransitInfluences.every((influence) => influence.transitHouse === null)).toBe(true);
    expect(allTransitInfluences.every((influence) => influence.natalHouse === null)).toBe(true);
  });

  test("builders do not add private birth input fields or values", () => {
    const reports = buildReports(knownFixture);
    const serialized = JSON.stringify(reports);

    expectNoPrivateBirthLeak(serialized);
  });

  test("builder outputs remain compatible with the deterministic evaluator", () => {
    for (const fixture of getCurrentAdapterFixtures()) {
      const reports = buildReports(fixture);
      expectPassingEval(`${fixture.label} natal`, reports.natal);
      expectPassingEval(`${fixture.label} transit`, reports.transit);
    }
  });

  test("builders do not mutate input fixtures", () => {
    for (const fixture of getCurrentAdapterFixtures()) {
      const before = JSON.stringify(fixture);

      buildReports(fixture);

      expect(JSON.stringify(fixture)).toBe(before);
    }
  });

  test("builders do not call fetch, routes, or external services", () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    try {
      for (const fixture of getCurrentAdapterFixtures()) {
        buildReports(fixture);
      }

      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      fetchSpy.mockRestore();
    }
  });
});

function buildReports(fixture: CurrentAdapterFixture) {
  return {
    natal: buildFullNatalReport({
      context: fixture.context,
      chartFactsId: fixture.chartFactsId,
      generatedAtISO: fixture.generatedAtISO,
    }),
    transit: buildFullTransitReport(fixture),
  };
}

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

function totalPlacementReads(report: FullNatalReport) {
  return [
    report.sunRead,
    report.moonRead,
    report.risingRead,
    ...report.personalPlanetReads,
    ...report.outerPlanetReads,
    ...report.loudHouseReads,
    ...report.chartPatterns,
    ...report.chartTensions,
  ].filter(Boolean).length;
}

function expectPassingEval(label: string, report: FullNatalReport | FullTransitReport) {
  const result = evaluateSampleReport(report);
  const summary = summarizeEvalResult(result);

  expect(result.findings.map((finding) => finding.dimension)).toEqual(
    getEngineEvalRubric().dimensions.map((dimension) => dimension.id)
  );
  expect(summary.passing, label).toBe(true);
  expect(summary.failingDimensions, label).toEqual([]);
  expect(summary.requiredFailures, label).toEqual([]);
}

function expectNoPrivateBirthLeak(serialized: string) {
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
