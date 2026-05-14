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
  howLongThisLasts: "Slow outer-planet contact: expect waves, not one clean scene.",
  discernmentGuide: {
    spiralingIf: [
      "You upgrade a soft worry into a full verdict without new receipts.",
      "Silence gets filed as evidence even when nothing new happened.",
      "You feel worse after stalking details, not clearer.",
      "You treat one ambiguous tone like a locked case file.",
    ],
    trustIntuitionIf: [
      "The same issue shows up with receipts, not guesses.",
      "Saying it out loud still tracks the next day.",
      "Someone else names the pattern without you feeding them lines.",
      "You feel steadier after naming the issue, not more confused.",
    ],
  },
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
        aspectMeaning:
          "Conjunction means the two symbols sit together by degree. Their meanings show up mixed in the same moment, so clean separation is harder until you slow the read down.",
      },
    };
    const r = parseAstroLoreReportFromJson(raw);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.report.astrologyBreakdown.theme).toBe("friendship fog, social uncertainty");
    expect(r.report.astrologyBreakdown.coreQuestion).toBe("Am I included, or am I spiraling?");
  });

  it("fills howLongThisLasts and discernmentGuide when omitted (legacy payloads)", () => {
    const raw = {
      chapterTitle: "Do They Hate Me or Am I Spiraling?",
      oneLineSummary: "Neptune conjunct your Moon has you questioning the group.",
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
      astrologyBreakdown: {
        transit: "Neptune conjunct natal Moon",
        natalActivation: "Moon in Aries",
        houseArea: "11th house",
        theme: "friendship fog, social uncertainty",
        coreQuestion: "Am I included, or am I spiraling?",
        aspectMeaning:
          "Conjunction means the two symbols sit together by degree. Their meanings show up mixed in the same moment, so clean separation is harder until you slow the read down.",
      },
    };
    const r = parseAstroLoreReportFromJson(raw);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.report.howLongThisLasts).toContain("saved read");
    expect(r.report.discernmentGuide.spiralingIf.length).toBeGreaterThanOrEqual(4);
    expect(r.report.discernmentGuide.trustIntuitionIf.length).toBeGreaterThanOrEqual(4);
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
    expect(r.report.astrologyBreakdown.aspectMeaning.toLowerCase()).toContain("conjunction means");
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
    expect(r.report.astrologyBreakdown.aspectMeaning.toLowerCase()).toContain("conjunction means");
    expect(r.report.astrologyBreakdown.aspectMeaning).not.toContain("Legacy row");
  });

  it("ReportView renders an Aspect meaning breakdown row", () => {
    const p = path.join(process.cwd(), "src/components/ReportView.tsx");
    const s = readFileSync(p, "utf8");
    expect(s).toContain("Aspect meaning");
    expect(s).toContain("aspectMeaning");
  });
});
