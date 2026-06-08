import { describe, expect, test, vi } from "vitest";
import { getCurrentAdapterFixture } from "@/fixtures/engine/current-adapter/currentAdapterFixtures";
import type { AstrologyContext } from "@/lib/astro/types";
import { transitSelectionKey } from "@/lib/astro/transitSelectionKey";
import { evaluateSampleReport } from "@/lib/engine/eval/evaluateSampleReport";
import { getEngineEvalRubric, summarizeEvalResult } from "@/lib/engine/eval/rubric";
import { buildFullTransitReport } from "@/lib/engine/reports/buildFullTransitReport";
import { buildNativeTransitReport } from "@/lib/engine/reports/buildNativeTransitReport";
import type { FullTransitReport, TransitInfluenceRead } from "@/lib/engine/types";

const knownFixture = getCurrentAdapterFixture("known-birth-time");
const unknownFixture = getCurrentAdapterFixture("unknown-birth-time");
const longTermFixture = getCurrentAdapterFixture("long-term-transit");
const chartFactsHash = "d".repeat(64);
const explicitSelectedTransitKey = "fixture-selected-transit-key";

describe("buildNativeTransitReport", () => {
  test("builds a deterministic FullTransitReport directly from chart facts and selected transit data", () => {
    const report = buildNativeTransitReport({
      context: knownFixture.context,
      selectedTransit: knownFixture.selectedTransit,
      chartFactsId: knownFixture.chartFactsId,
      generatedAtISO: knownFixture.generatedAtISO,
    });

    expect(report.reportType).toBe("transit");
    expect(report.meta).toEqual(
      expect.objectContaining({
        contractVersion: "1",
        producedBy: "astro-engine",
        styleProfileId: "astro-engine-native",
        chartFactsId: knownFixture.chartFactsId,
        generatedAtISO: knownFixture.generatedAtISO,
      })
    );
    expect(report.dailyGuide).toEqual(expect.any(String));
    expect(report.verbHeadline).toEqual(expect.any(String));
    expect(report.coreQuestion).toEqual(expect.any(String));
    expect(report.do.length).toBeGreaterThan(0);
    expect(report.dont.length).toBeGreaterThan(0);
    expect(report.watchFor.length).toBeGreaterThan(0);
    expect(report.featuredInfluence).toEqual(
      expect.objectContaining({
        id: transitSelectionKey(knownFixture.selectedTransit),
        plainLanguageLabel: "Mars meets your Sun",
        feltTiming: "building now",
      })
    );
    expect(report.whyThisIsHappening).toContain("Mars meets your Sun");
    expect(report.astrologyNote).toEqual(expect.objectContaining({ title: "Astrology note" }));
    expect(report.technicalSourceNotes.length).toBeGreaterThan(0);
    expect(report.safetyFlags).toEqual(
      expect.objectContaining({
        birthTimeKnown: true,
        housesKnown: true,
        housesVisible: true,
        privateBirthDataExcluded: true,
        shareSafe: true,
      })
    );
  });

  test("preserves chartFactsHash as chartFactsId when explicit chartFactsId is absent", () => {
    const report = buildNativeTransitReport({
      context: withMetaHash(knownFixture.context),
      selectedTransit: knownFixture.selectedTransit,
    });

    expect(report.meta.chartFactsId).toBe(chartFactsHash);
  });

  test("preserves explicit selectedTransitKey on the featured influence", () => {
    const report = buildNativeTransitReport({
      context: knownFixture.context,
      selectedTransit: knownFixture.selectedTransit,
      selectedTransitKey: explicitSelectedTransitKey,
    });

    expect(report.featuredInfluence.id).toBe(explicitSelectedTransitKey);
    expect(report.astrologyNote?.facts).toContain(`Selected transit key: ${explicitSelectedTransitKey}`);
  });

  test("separates short-term and long-term influences without duplicating the selected transit", () => {
    const report = buildNativeTransitReport({
      context: knownFixture.context,
      selectedTransit: knownFixture.selectedTransit,
    });
    const listedIds = [...report.shortTermInfluences, ...report.longTermInfluences].map((influence) => influence.id);

    expect(report.shortTermInfluences.map((influence) => influence.transitPlanet)).toEqual(["Moon"]);
    expect(report.longTermInfluences.map((influence) => influence.transitPlanet)).toEqual(["Pluto"]);
    expect(listedIds).not.toContain(report.featuredInfluence.id);
  });

  test("supports a long-wave selected transit", () => {
    const report = buildNativeTransitReport({
      context: longTermFixture.context,
      selectedTransit: longTermFixture.selectedTransit,
      chartFactsId: longTermFixture.chartFactsId,
    });

    expect(report.featuredInfluence.transitPlanet).toBe("Pluto");
    expect(report.featuredInfluence.feltTiming).toBe("long arc");
    expect(report.feltTiming).toBe("long arc");
    expect(report.longTermInfluences.every((influence) => influence.id !== report.featuredInfluence.id)).toBe(true);
  });

  test("hides unreliable house claims when birth time is unknown", () => {
    const report = buildNativeTransitReport({
      context: unknownFixture.context,
      selectedTransit: unknownFixture.selectedTransit,
    });
    const influences = allInfluences(report);

    expect(report.safetyFlags).toEqual(
      expect.objectContaining({
        birthTimeKnown: false,
        housesKnown: false,
        housesVisible: false,
        risingVisible: false,
        privateBirthDataExcluded: true,
        shareSafe: true,
      })
    );
    expect(influences.every((influence) => influence.transitHouse === null)).toBe(true);
    expect(influences.every((influence) => influence.natalHouse === null)).toBe(true);
    expect(report.meta.warnings).toContain("Birth time is unknown. Houses are hidden.");
  });

  test("keeps technical terms out of main user-facing transit fields", () => {
    const report = buildNativeTransitReport({
      context: knownFixture.context,
      selectedTransit: knownFixture.selectedTransit,
    });
    const userFacingText = collectTransitUserFacingText(report).join("\n");
    const technicalText = JSON.stringify(report.technicalSourceNotes);

    expect(userFacingText).not.toMatch(/\b(conjunction|square|opposition|trine|sextile|orb|score|activation)\b/i);
    expect(technicalText).toMatch(/\bconjunction\b/i);
    expect(technicalText).toMatch(/\bScore:\s*82\b/i);
  });

  test("uses transit-specific guidance instead of repeated stock phrases", () => {
    const report = buildNativeTransitReport({
      context: knownFixture.context,
      selectedTransit: knownFixture.selectedTransit,
    });
    const mainText = [
      report.dailyGuide,
      report.verbHeadline,
      report.coreQuestion,
      ...report.do,
      ...report.dont,
      ...report.watchFor,
      report.whyThisIsHappening,
      report.featuredInfluence.read,
    ].join(" ");

    expect(mainText).toMatch(/Mars/i);
    expect(mainText).toMatch(/Sun/i);
    expect(mainText).toMatch(/routines|work habits|work/i);
    expect(mainText).not.toMatch(/Move once, then wait/i);
    expect(mainText).not.toMatch(/one clean move/i);
    expect(mainText).not.toMatch(/separate signal from urgency/i);
    expect(mainText).not.toMatch(/turn pressure into proof/i);
  });

  test("fills influence-level action fields with chart-grounded behavior", () => {
    const report = buildNativeTransitReport({
      context: knownFixture.context,
      selectedTransit: knownFixture.selectedTransit,
    });
    const influences = allInfluences(report);

    expect(influences.every((influence) => influence.do.length > 0)).toBe(true);
    expect(influences.every((influence) => influence.dont.length > 0)).toBe(true);
    expect(influences.every((influence) => influence.watchFor.length > 0)).toBe(true);
    expect(report.featuredInfluence.do.join(" ")).toMatch(/direct/i);
    expect(report.featuredInfluence.dont.join(" ")).toMatch(/urgency/i);
    expect(report.featuredInfluence.watchFor.join(" ")).toMatch(/repeated behavior/i);
  });

  test("keeps unknown birth-time guidance free of unreliable house wording", () => {
    const report = buildNativeTransitReport({
      context: unknownFixture.context,
      selectedTransit: unknownFixture.selectedTransit,
    });
    const userFacingText = collectTransitUserFacingText(report).join("\n");

    expect(userFacingText).not.toMatch(/\bhouse\b/i);
    expect(userFacingText).not.toMatch(/\broutine(s)?\b/i);
    expect(userFacingText).not.toMatch(/\bwork habits\b/i);
  });

  test("generates public-safe share lines", () => {
    const report = buildNativeTransitReport({
      context: knownFixture.context,
      selectedTransit: knownFixture.selectedTransit,
    });
    const influenceShareLines = allInfluences(report).flatMap((influence) => influence.shareLines);

    expect(report.shareLines.length).toBeGreaterThan(0);
    expect(report.shareLines.every((line) => line.isPublicSafe)).toBe(true);
    expect(influenceShareLines.every((line) => line.isPublicSafe)).toBe(true);
  });

  test("omits private birth input fields and values", () => {
    const report = buildNativeTransitReport({
      context: knownFixture.context,
      selectedTransit: knownFixture.selectedTransit,
    });
    const serialized = JSON.stringify(report);

    expectNoPrivateBirthLeak(serialized);
  });

  test("passes deterministic eval compatibility without weak dimensions", () => {
    const report = buildNativeTransitReport({
      context: withMetaHash(knownFixture.context),
      selectedTransit: knownFixture.selectedTransit,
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

  test("remains separate from the adapter-backed buildFullTransitReport path", () => {
    const native = buildNativeTransitReport({
      context: knownFixture.context,
      selectedTransit: knownFixture.selectedTransit,
      chartFactsId: knownFixture.chartFactsId,
    });
    const adapterBacked = buildFullTransitReport(knownFixture);

    expect(native.meta.styleProfileId).toBe("astro-engine-native");
    expect(adapterBacked.meta.styleProfileId).toBe("astro-lore");
    expect(adapterBacked.featuredInfluence.intensityScore).toBe(knownFixture.selectedTransit.score);
    expect(native.featuredInfluence.intensityScore).toBeNull();
  });

  test("does not mutate inputs or call external services", () => {
    const context = structuredClone(knownFixture.context);
    const selectedTransit = structuredClone(knownFixture.selectedTransit);
    const beforeContext = JSON.stringify(context);
    const beforeTransit = JSON.stringify(selectedTransit);
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    try {
      buildNativeTransitReport({ context, selectedTransit });

      expect(JSON.stringify(context)).toBe(beforeContext);
      expect(JSON.stringify(selectedTransit)).toBe(beforeTransit);
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      fetchSpy.mockRestore();
    }
  });
});

function allInfluences(report: FullTransitReport): TransitInfluenceRead[] {
  return [report.featuredInfluence, ...report.shortTermInfluences, ...report.longTermInfluences];
}

function collectTransitUserFacingText(report: FullTransitReport) {
  return [
    report.dailyGuide,
    report.verbHeadline,
    report.coreQuestion,
    ...report.do,
    ...report.dont,
    ...report.watchFor,
    report.feltTiming,
    report.whyThisIsHappening,
    ...allInfluences(report).flatMap((influence) => [
      influence.title,
      influence.plainLanguageLabel,
      influence.intensityLabel,
      influence.feltTiming,
      influence.read,
      ...influence.do,
      ...influence.dont,
      ...influence.watchFor,
      ...influence.shareLines.map((line) => line.text),
    ]),
    ...report.shareLines.map((line) => line.text),
  ].filter((line): line is string => Boolean(line));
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
