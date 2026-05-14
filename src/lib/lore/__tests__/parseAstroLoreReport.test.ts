import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { parseAstroLoreReportFromJson } from "@/lib/lore/parseAstroLoreReport";

const baseLegacy = {
  chapterTitle: "Do They Hate Me or Am I Spiraling?",
  oneLineSummary:
    "Neptune conjunct your Moon has you questioning if you are actually part of the group.",
  astroLore: "Not you acting normal while secretly scanning the room for proof.",
  currentChapter: "This is the chapter where belonging starts feeling blurry.",
  theMove: "Do not send the paragraph while you are still inside the fog.",
  currentSky: "Neptune is moving through Aries, tinting instincts and reactions.",
  whyThisIsShowingUp:
    "Neptune is conjunct your natal Moon in Libra. Your Moon handles belonging reads.",
  sourceMaterial: "Your natal Moon in Libra is the baseline: you read rooms fast.",
  tags: ["neptune", "moon"],
  intensity: 7,
  precisionNote: null,
  isFallback: false,
};

describe("parseAstroLoreReportFromJson", () => {
  it("accepts new schema with theme and coreQuestion", () => {
    const raw = {
      ...baseLegacy,
      astrologyBreakdown: {
        transit: "Neptune conjunct natal Moon",
        natalActivation: "Moon in Aries",
        houseArea: "11th house",
        theme: "friendship fog, social uncertainty",
        coreQuestion: "Am I included, or am I spiraling?",
      },
    };
    const r = parseAstroLoreReportFromJson(raw);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.report.astrologyBreakdown.theme).toBe("friendship fog, social uncertainty");
    expect(r.report.astrologyBreakdown.coreQuestion).toBe("Am I included, or am I spiraling?");
  });

  it("normalizes legacy aspectMeaning into theme and derives coreQuestion", () => {
    const raw = {
      ...baseLegacy,
      astrologyBreakdown: {
        transit: "Neptune conjunct natal Moon",
        natalActivation: "Moon in Aries",
        houseArea: "11th house",
        aspectMeaning: "Friendship fog and social uncertainty",
      },
    };
    const r = parseAstroLoreReportFromJson(raw);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.report.astrologyBreakdown.theme).toBe("Friendship fog and social uncertainty");
    expect(r.report.astrologyBreakdown.coreQuestion).toBe("Do They Hate Me or Am I Spiraling?");
  });

  it("prefers explicit theme over legacy aspectMeaning when both exist", () => {
    const raw = {
      ...baseLegacy,
      astrologyBreakdown: {
        transit: "Neptune conjunct natal Moon",
        natalActivation: "Moon in Aries",
        houseArea: "11th house",
        theme: "Primary theme row",
        aspectMeaning: "Legacy row that should lose",
        coreQuestion: "Explicit question?",
      },
    };
    const r = parseAstroLoreReportFromJson(raw);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.report.astrologyBreakdown.theme).toBe("Primary theme row");
    expect(r.report.astrologyBreakdown.coreQuestion).toBe("Explicit question?");
  });

  it("ReportView source does not reference aspectMeaning (UI contract)", () => {
    const p = path.join(process.cwd(), "src/components/ReportView.tsx");
    const s = readFileSync(p, "utf8");
    expect(s).not.toContain("aspectMeaning");
  });
});
