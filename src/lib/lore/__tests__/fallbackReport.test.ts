import { describe, it, expect } from "vitest";
import { fallbackReport } from "@/lib/lore/fallbackReport";
import type { AstrologyContext, RankedTransit } from "@/lib/astro/types";

function minimalCtx(overrides: Partial<AstrologyContext> = {}): AstrologyContext {
  const birthTimeKnown = overrides.user?.birthTimeKnown ?? true;
  const housesKnown =
    overrides.natal?.housesKnown ?? (birthTimeKnown ? true : false);
  return {
    user: {
      name: "T",
      birthTimeKnown,
      outputLanguage: "en",
      ...overrides.user,
    },
    natal: {
      sunSign: "Scorpio",
      moonSign: "Libra",
      risingSign: birthTimeKnown ? "Leo" : null,
      housesKnown,
      planets: [],
      ...overrides.natal,
    },
    currentSky: {
      dateTimeISO: "2026-01-01T00:00:00Z",
      transitingPlanets: [],
      ...overrides.currentSky,
    },
    precision: {
      birthTimeKnown,
      housesReliable: housesKnown,
      note: birthTimeKnown ? null : "Birth time is unknown.",
      ...overrides.precision,
    },
    rankedTransits: overrides.rankedTransits ?? [],
  };
}

const neptuneMoonConjunction: RankedTransit = {
  transitPlanet: "Neptune",
  transitSign: "Aries",
  transitHouse: 11,
  aspect: "conjunction",
  natalTarget: "Moon",
  natalTargetSign: "Libra",
  natalHouse: 4,
  orbDegrees: 1,
  applying: true,
  score: 64,
  scoreReasons: [],
};

function reportBlob(r: ReturnType<typeof fallbackReport>): string {
  return [
    r.chapterTitle,
    r.oneLineSummary,
    r.sourceMaterial,
    r.currentSky,
    r.currentChapter,
    r.astroLore,
    r.theMove,
    r.whyThisIsShowingUp,
    r.astrologyBreakdown.transit,
    r.astrologyBreakdown.natalActivation,
    r.astrologyBreakdown.houseArea ?? "",
    r.astrologyBreakdown.theme,
    r.astrologyBreakdown.coreQuestion,
  ].join(" ");
}

describe("fallbackReport", () => {
  it("meets basic voice rules for a typical conjunction", () => {
    const r = fallbackReport(minimalCtx(), neptuneMoonConjunction);
    const blob = reportBlob(r).toLowerCase();

    expect(r.isFallback).toBe(true);
    expect(blob).not.toContain("be like");
    expect(blob).not.toContain("things get intense");
    expect(blob).not.toContain("the user");
    expect(blob).not.toMatch(/conjunction your/);
    expect(r.chapterTitle.toLowerCase()).not.toContain("vibes");

    const words = r.chapterTitle.trim().split(/\s+/).filter(Boolean);
    expect(words.length).toBeGreaterThanOrEqual(3);
    expect(words.length).toBeLessThanOrEqual(8);

    expect(r.whyThisIsShowingUp.toLowerCase()).toContain("is conjunct your natal moon");
    expect(r.oneLineSummary.toLowerCase()).toContain("neptune conjunct your moon");
  });

  it("unknown birth time: does not mention houses, rising, or ascendant", () => {
    const selected: RankedTransit = {
      ...neptuneMoonConjunction,
      transitHouse: null,
      natalHouse: null,
    };
    const r = fallbackReport(
      minimalCtx({
        user: { name: "T", birthTimeKnown: false, outputLanguage: "en" },
        natal: {
          sunSign: "Scorpio",
          moonSign: "Libra",
          risingSign: null,
          housesKnown: false,
          planets: [],
        },
        precision: {
          birthTimeKnown: false,
          housesReliable: false,
          note: "Birth time is unknown.",
        },
      }),
      selected
    );
    const blob = reportBlob(r).toLowerCase();
    expect(blob).not.toMatch(/\brising\b/);
    expect(blob).not.toMatch(/\bascendant\b/);
    expect(blob).not.toMatch(/\d+th house/);
    expect(r.astrologyBreakdown.houseArea).toBeNull();
  });

  it("uses spoken aspect wording for opposition", () => {
    const selected: RankedTransit = {
      ...neptuneMoonConjunction,
      aspect: "opposition",
    };
    const r = fallbackReport(minimalCtx(), selected);
    expect(r.whyThisIsShowingUp.toLowerCase()).toContain("is opposite your natal moon");
    expect(reportBlob(r).toLowerCase()).not.toMatch(/conjunction your/);
  });
});
