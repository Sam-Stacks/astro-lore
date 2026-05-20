import { describe, expect, it } from "vitest";
import { astrologyFactGuard } from "@/lib/lore/astrologyFactGuard";
import type { AstrologyContext, RankedTransit } from "@/lib/astro/types";
import type { AstroLoreReport } from "@/lib/lore/types";

const selected: RankedTransit = {
  transitPlanet: "Pluto",
  transitSign: "Aquarius",
  transitHouse: 4,
  aspect: "square",
  natalTarget: "Ascendant",
  natalTargetSign: "Gemini",
  natalHouse: 1,
  orbDegrees: 0.8,
  applying: true,
  score: 80,
  scoreReasons: [],
};

const context: AstrologyContext = {
  user: { name: "Smoke", birthTimeKnown: true, outputLanguage: "English" },
  natal: {
    sunSign: "Scorpio",
    moonSign: "Aries",
    risingSign: "Gemini",
    housesKnown: true,
    planets: [],
  },
  currentSky: {
    dateTimeISO: "2026-05-20T12:00:00.000Z",
    transitingPlanets: [{ planet: "Pluto", sign: "Aquarius", house: 4 }],
  },
  rankedTransits: [selected],
  precision: { birthTimeKnown: true, housesReliable: true, note: null },
};

function report(aspectMeaning: string): AstroLoreReport {
  return {
    chapterTitle: "Why Does This Feel Like a Test?",
    oneLineSummary: "Pluto square your Ascendant is making small signals feel high-stakes.",
    astroLore: "You read the room twice and still do not trust the first answer.",
    currentChapter: "This chapter keeps putting pressure on your first read.",
    howLongThisLasts: "This is a longer Pluto chapter, not one weird day.",
    discernmentGuide: {
      spiralingIf: ["a", "b", "c", "d"],
      trustIntuitionIf: ["e", "f", "g", "h"],
    },
    theMove: "Ask the clean question before you build the whole case.",
    currentSky: "Pluto is moving through Aquarius and your 4th house.",
    whyThisIsShowingUp: "Pluto is square your natal Ascendant in Gemini.",
    sourceMaterial: "Your Gemini Ascendant describes how quickly you scan the room.",
    astrologyBreakdown: {
      transit: "Pluto square natal Ascendant",
      natalActivation: "Ascendant in Gemini",
      houseArea: "1st house",
      aspectMeaning,
      theme: "identity pressure, fast reads, visible tension",
      coreQuestion: "Is this real pressure, or are you bracing?",
    },
    tags: ["Pluto", "Square", "Ascendant"],
    intensity: 9,
    precisionNote: null,
    isFallback: false,
  };
}

describe("astrologyFactGuard aspectMeaning consistency", () => {
  it("rejects an aspectMeaning row that describes a different aspect", () => {
    const result = astrologyFactGuard(
      report("Conjunction means the two symbols sit together by degree."),
      context,
      selected
    );

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.violations.join("\n")).toContain("astrologyBreakdown.aspectMeaning");
    expect(result.violations.join("\n")).toContain("square");
  });
});
