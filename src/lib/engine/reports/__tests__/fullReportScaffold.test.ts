import { describe, expect, test, vi } from "vitest";
import { getCurrentAdapterFixture } from "@/fixtures/engine/current-adapter/currentAdapterFixtures";
import { buildFullNatalReport } from "@/lib/engine/reports/buildFullNatalReport";
import { buildFullTransitReport } from "@/lib/engine/reports/buildFullTransitReport";
import type { AstrologyContext } from "@/lib/astro/types";

const knownFixture = getCurrentAdapterFixture("known-birth-time");
const unknownFixture = getCurrentAdapterFixture("unknown-birth-time");
const chartFactsHash = "a".repeat(64);

describe("full report builder scaffold", () => {
  test("buildFullNatalReport returns the FullNatalReport shape", () => {
    const result = buildFullNatalReport({ context: knownFixture.context });

    expect(result.reportType).toBe("natal");
    expect(result.meta.producedBy).toBe("astro-engine");
    expect(result.meta.contractVersion).toBe("1");
    expect(result.sunRead?.title).toBe("Sun in Scorpio");
    expect(result.moonRead?.title).toBe("Moon in Aries");
    expect(result.shareLines.length).toBeGreaterThan(0);
  });

  test("buildFullTransitReport returns the FullTransitReport shape", () => {
    const result = buildFullTransitReport(knownFixture);

    expect(result.reportType).toBe("transit");
    expect(result.meta.producedBy).toBe("astro-engine");
    expect(result.meta.contractVersion).toBe("1");
    expect(result.featuredInfluence.plainLanguageLabel).toBe("Mars meets your Sun");
    expect(result.dailyGuide).toMatch(/one clean question/i);
    expect(result.shortTermInfluences.length).toBeGreaterThan(0);
    expect(result.longTermInfluences.length).toBeGreaterThan(0);
  });

  test("builders preserve chartFactsHash as chartFactsId when available", () => {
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

  test("builders preserve safety flags and unknown birth time hiding", () => {
    const natal = buildFullNatalReport({ context: unknownFixture.context });
    const transit = buildFullTransitReport(unknownFixture);

    expect(natal.safetyFlags.birthTimeKnown).toBe(false);
    expect(natal.safetyFlags.risingVisible).toBe(false);
    expect(natal.risingRead).toBeNull();
    expect(natal.loudHouseReads).toEqual([]);
    expect(transit.safetyFlags.housesVisible).toBe(false);
    expect(transit.featuredInfluence.transitHouse).toBeNull();
    expect(transit.featuredInfluence.natalHouse).toBeNull();
  });

  test("builders do not add private birth fields or values", () => {
    const natal = buildFullNatalReport({ context: knownFixture.context });
    const transit = buildFullTransitReport(knownFixture);
    const serialized = JSON.stringify({ natal, transit });

    expect(serialized).not.toContain("birthDate");
    expect(serialized).not.toContain('"birthTime":');
    expect(serialized).not.toContain("birthPlace");
    expect(serialized).not.toContain("coordinates");
    expect(serialized).not.toContain("1990");
    expect(serialized).not.toContain("12:34");
    expect(serialized).not.toContain("Miami");
    expect(serialized).not.toContain("25.7617");
    expect(serialized).not.toContain("-80.1918");
  });

  test("builders do not call fetch, routes, or OpenAI", () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    buildFullNatalReport({ context: knownFixture.context });
    buildFullTransitReport(knownFixture);

    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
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
