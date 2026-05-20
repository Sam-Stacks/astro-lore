import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { buildShareText, ShareChapterCard } from "@/components/ShareChapterCard";
import type { AstroLoreReport } from "@/lib/lore/types";
import type { RankedTransit } from "@/lib/astro/types";

const report: AstroLoreReport = {
  chapterTitle: "The Friendship Fog Chapter",
  oneLineSummary:
    "Neptune conjunct your Moon is making belonging, emotional safety, and group dynamics harder to read.",
  astroLore: "A scene.",
  currentChapter: "Current chapter.",
  howLongThisLasts: "This is a longer chapter.",
  discernmentGuide: { spiralingIf: [], trustIntuitionIf: [] },
  theMove: "Ask one clean question.",
  currentSky: "Current sky.",
  whyThisIsShowingUp: "Why.",
  sourceMaterial: "Source.",
  astrologyBreakdown: {
    transit: "Neptune conjunct natal Moon",
    natalActivation: "Moon in Aries",
    houseArea: "4th house",
    aspectMeaning: "Conjunction stacks the symbols together.",
    theme: "Belonging fog.",
    coreQuestion: "Is this signal or static?",
  },
  tags: ["Neptune", "Conjunction", "Moon"],
  intensity: 8,
  precisionNote: null,
  isFallback: false,
};

const transit: RankedTransit = {
  transitPlanet: "Neptune",
  transitSign: "Aries",
  transitHouse: 11,
  aspect: "conjunction",
  natalTarget: "Moon",
  natalTargetSign: "Aries",
  natalHouse: 4,
  orbDegrees: 1,
  applying: true,
  score: 64,
  scoreReasons: [],
  timing: {
    orbUsed: 6,
    peakOrbUsed: 1,
    aspectAngle: 0,
    activeFrom: "2026-01-30T12:00:00Z",
    activeTo: "2026-08-24T12:00:00Z",
    exactHitDates: [],
    peakWindows: null,
    isLongWave: true,
    timingConfidence: "computed",
  },
};

describe("ShareChapterCard", () => {
  it("builds public-safe share text without birth data or raw chart details", () => {
    const text = buildShareText({ report, selectedTransit: transit });

    expect(text).toContain("Astro Lore: The Friendship Fog Chapter");
    expect(text).toContain("Transit: Neptune conjunct Moon");
    expect(text).toContain("Intensity: 8/10");
    expect(text).toContain("astro-lore.onrender.com");
    expect(text).not.toMatch(/birth date|birth time|birth place|Rahway|1991|17:29|40\.608|-74\.277/i);
    expect(text).not.toContain("Moon in Aries");
    expect(text).not.toContain("4th house");
  });

  it("renders a compact screenshot-friendly card with a copy action", () => {
    const html = renderToStaticMarkup(
      <ShareChapterCard report={report} selectedTransit={transit} />
    );

    expect(html).toContain("Share this chapter");
    expect(html).toContain("The Friendship Fog Chapter");
    expect(html).toContain("Neptune conjunct Moon");
    expect(html).toContain("Intensity 8/10");
    expect(html).toContain("Copy share text");
    expect(html).not.toMatch(/birth date|birth time|birth place|Rahway|1991|17:29|40\.608|-74\.277/i);
  });
});
