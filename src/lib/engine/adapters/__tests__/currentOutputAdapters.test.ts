import { describe, expect, test } from "vitest";
import {
  getCurrentAdapterFixture,
  getCurrentAdapterFixtures,
} from "@/fixtures/engine/current-adapter/currentAdapterFixtures";
import type { FullNatalReport, FullTransitReport, NatalPlacementRead, TransitInfluenceRead } from "@/lib/engine/types";
import { buildCurrentFullNatalReport } from "@/lib/engine/adapters/currentNatalReportAdapter";
import { buildCurrentFullTransitReport } from "@/lib/engine/adapters/currentTransitReportAdapter";

const knownFixture = getCurrentAdapterFixture("known-birth-time");
const unknownFixture = getCurrentAdapterFixture("unknown-birth-time");
const longTermFixture = getCurrentAdapterFixture("long-term-transit");

describe("current output adapters", () => {
  test("maps current natal output into a FullNatalReport shape", () => {
    const result = buildCurrentFullNatalReport({ context: knownFixture.context });

    expect(result.reportType).toBe("natal");
    expect(result.meta.producedBy).toBe("astro-engine");
    expect(result.sunRead?.title).toBe("Sun in Scorpio");
    expect(result.moonRead?.title).toBe("Moon in Aries");
    expect(result.risingRead?.title).toBe("Gemini Rising");
    expect(result.bigThreeSynthesis).toMatch(/lead/i);
    expect(result.loudHouseReads.some((read) => read.house === 6)).toBe(true);
    expect(result.shareLines.length).toBeGreaterThan(0);
    expect(result.shareLines.every((line) => typeof line.isPublicSafe === "boolean")).toBe(true);
    expect(result.safetyFlags.privateBirthDataExcluded).toBe(true);
  });

  test("keeps unknown birth time Rising and houses out of natal report output", () => {
    const result = buildCurrentFullNatalReport({ context: unknownFixture.context });

    expect(result.risingRead).toBeNull();
    expect(result.loudHouseReads).toEqual([]);
    expect(result.safetyFlags.risingVisible).toBe(false);
    expect(result.safetyFlags.housesVisible).toBe(false);
    expect(JSON.stringify(result)).not.toContain("Rising");
    expect(JSON.stringify(result)).not.toContain("6th house");
  });

  test("maps current Today output into a FullTransitReport shape", () => {
    const result = buildCurrentFullTransitReport(knownFixture);

    expect(result.reportType).toBe("transit");
    expect(result.dailyGuide).toMatch(/one clean question/i);
    expect(result.verbHeadline).toMatch(/ask/i);
    expect(result.coreQuestion).toBe(knownFixture.report.astrologyBreakdown.coreQuestion);
    expect(result.featuredInfluence.plainLanguageLabel).toBe("Mars meets your Sun");
    expect(result.shortTermInfluences.map((read) => read.transitPlanet)).toContain("Moon");
    expect(result.longTermInfluences.map((read) => read.transitPlanet)).toContain("Pluto");
    expect(result.shortTermInfluences.map((read) => read.id)).not.toContain(result.featuredInfluence.id);
    expect(result.longTermInfluences.map((read) => read.id)).not.toContain(result.featuredInfluence.id);
    expect(result.shareLines.every((line) => line.isPublicSafe)).toBe(true);
  });

  test("keeps unknown birth time house details out of transit report output", () => {
    const result = buildCurrentFullTransitReport(unknownFixture);

    expect(result.safetyFlags.risingVisible).toBe(false);
    expect(result.safetyFlags.housesVisible).toBe(false);
    expect(result.featuredInfluence.transitHouse).toBeNull();
    expect(result.featuredInfluence.natalHouse).toBeNull();
    expect(result.astrologyNote?.facts.join(" ")).not.toContain("6th house");
  });

  test("maps long-term selected transit timing into a long arc report", () => {
    const result = buildCurrentFullTransitReport(longTermFixture);

    expect(result.featuredInfluence.plainLanguageLabel).toBe("Pluto pushes against your Ascendant");
    expect(result.featuredInfluence.feltTiming).toBe("long arc");
    expect(result.feltTiming).toBe("long arc");
  });

  test("does not mutate current context or report inputs", () => {
    const contextBefore = JSON.stringify(knownFixture.context);
    const reportBefore = JSON.stringify(knownFixture.report);
    const transitBefore = JSON.stringify(knownFixture.selectedTransit);

    buildCurrentFullNatalReport({ context: knownFixture.context });
    buildCurrentFullTransitReport(knownFixture);

    expect(JSON.stringify(knownFixture.context)).toBe(contextBefore);
    expect(JSON.stringify(knownFixture.report)).toBe(reportBefore);
    expect(JSON.stringify(knownFixture.selectedTransit)).toBe(transitBefore);
  });

  test("does not add private birth data fields to adapted outputs", () => {
    const natal = buildCurrentFullNatalReport({ context: knownFixture.context });
    const transit = buildCurrentFullTransitReport(knownFixture);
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

  test("keeps technical jargon out of normal user-facing adapted fields", () => {
    const forbidden = /\b(conjunct|conjunction|opposition|square|trine|sextile|orb|score|activation|natal|transit)\b/i;

    for (const fixture of getCurrentAdapterFixtures()) {
      const natal = buildCurrentFullNatalReport({ context: fixture.context });
      const transit = buildCurrentFullTransitReport(fixture);

      expect(collectUserFacingLines(natal, transit), fixture.label).not.toEqual(
        expect.arrayContaining([expect.stringMatching(forbidden)])
      );
    }
  });

  test("keeps technical labels available in technical notes", () => {
    const transit = buildCurrentFullTransitReport(knownFixture);
    const technicalText = JSON.stringify(transit.technicalSourceNotes);

    expect(technicalText).toMatch(/Mars conjunct Sun/);
    expect(technicalText).toMatch(/Score: 82/);
  });
});

function collectUserFacingLines(natal: FullNatalReport, transit: FullTransitReport) {
  return [
    natal.identitySynthesis,
    natal.bigThreeSynthesis,
    ...collectPlacementLines(natal.sunRead),
    ...collectPlacementLines(natal.moonRead),
    ...collectPlacementLines(natal.risingRead),
    ...natal.personalPlanetReads.flatMap(collectPlacementLines),
    ...natal.outerPlanetReads.flatMap(collectPlacementLines),
    ...natal.loudHouseReads.flatMap(collectPlacementLines),
    ...natal.shareLines.map((line) => line.text),
    transit.dailyGuide,
    transit.verbHeadline,
    transit.coreQuestion,
    ...transit.do,
    ...transit.dont,
    ...transit.watchFor,
    transit.feltTiming,
    transit.whyThisIsHappening,
    ...collectInfluenceLines(transit.featuredInfluence),
    ...transit.shortTermInfluences.flatMap(collectInfluenceLines),
    ...transit.longTermInfluences.flatMap(collectInfluenceLines),
    ...transit.shareLines.map((line) => line.text),
  ].filter((line): line is string => Boolean(line));
}

function collectPlacementLines(read: NatalPlacementRead | null) {
  if (!read) return [];
  return [read.title, read.hook, read.read, ...read.keywords, ...read.shareLines.map((line) => line.text)];
}

function collectInfluenceLines(read: TransitInfluenceRead) {
  return [
    read.title,
    read.plainLanguageLabel,
    read.intensityLabel,
    read.feltTiming,
    read.read,
    ...read.do,
    ...read.dont,
    ...read.watchFor,
    ...read.shareLines.map((line) => line.text),
  ];
}
