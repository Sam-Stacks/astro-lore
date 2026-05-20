import { describe, expect, it } from "vitest";
import { parseAstroLoreReportFromJson } from "@/lib/lore/parseAstroLoreReport";
import {
  deterministicTransitBreakdownFromSelected,
  normalizeReportBreakdownForSelected,
} from "@/lib/lore/deterministicBreakdown";
import type { AstroLoreReport } from "@/lib/lore/types";
import type { RankedTransit } from "@/lib/astro/types";

function transit(aspect: RankedTransit["aspect"]): RankedTransit {
  return {
    transitPlanet: "Pluto",
    transitSign: "Aquarius",
    transitHouse: 4,
    aspect,
    natalTarget: "Ascendant",
    natalTargetSign: "Gemini",
    natalHouse: 1,
    orbDegrees: 0.8,
    applying: true,
    score: 80,
    scoreReasons: [],
  };
}

const report: AstroLoreReport = {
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
  currentSky: "Pluto is moving through Aquarius.",
  whyThisIsShowingUp: "Pluto is square your natal Ascendant in Gemini.",
  sourceMaterial: "Your Gemini Ascendant describes how quickly you scan the room.",
  astrologyBreakdown: {
    transit: "Pluto in Aquarius",
    natalActivation: "Ascendant in Gemini",
    houseArea: "1st house",
    aspectMeaning: "Conjunction means the two symbols sit together by degree.",
    theme: "identity pressure, fast reads, visible tension",
    coreQuestion: "Is this real pressure, or are you bracing?",
  },
  tags: ["Pluto", "Square", "Ascendant"],
  intensity: 9,
  precisionNote: null,
  isFallback: false,
};

describe("deterministic report breakdown facts", () => {
  it("forces the transit row and aspect meaning to match the selected square", () => {
    const normalized = normalizeReportBreakdownForSelected(report, transit("square"));

    expect(normalized.astrologyBreakdown.transit).toBe("Pluto square natal Ascendant");
    expect(normalized.astrologyBreakdown.aspectMeaning).toContain("A square is");
    expect(normalized.astrologyBreakdown.aspectMeaning).not.toContain("Conjunction means");
  });

  it.each([
    ["conjunction", "Pluto conjunct natal Ascendant", "Conjunction means"],
    ["square", "Pluto square natal Ascendant", "A square is"],
    ["opposition", "Pluto opposite natal Ascendant", "An opposition pulls"],
    ["trine", "Pluto trine natal Ascendant", "A trine is"],
    ["sextile", "Pluto sextile natal Ascendant", "A sextile is"],
  ] as const)("builds deterministic %s breakdown copy", (aspect, transitLine, aspectLead) => {
    const selected = transit(aspect);

    expect(deterministicTransitBreakdownFromSelected(selected)).toBe(transitLine);
    expect(
      normalizeReportBreakdownForSelected(report, selected).astrologyBreakdown.aspectMeaning
    ).toContain(aspectLead);
  });

  it("keeps legacy parsed payloads from overriding the selected aspect", () => {
    const parsed = parseAstroLoreReportFromJson({
      ...report,
      astrologyBreakdown: {
        transit: "Pluto conjunct natal Ascendant",
        natalActivation: "Ascendant in Gemini",
        houseArea: "1st house",
        aspectMeaning:
          "Conjunction means the two symbols sit together by degree. Their meanings show up mixed in the same moment.",
      },
    });

    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    const normalized = normalizeReportBreakdownForSelected(parsed.report, transit("square"));

    expect(normalized.astrologyBreakdown.transit).toBe("Pluto square natal Ascendant");
    expect(normalized.astrologyBreakdown.aspectMeaning).toContain("A square is");
    expect(normalized.astrologyBreakdown.aspectMeaning).not.toContain("Conjunction means");
  });
});
