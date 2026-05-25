import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { LoreBoard } from "@/components/LoreBoard";
import type { AstrologyContext, RankedTransit } from "@/lib/astro/types";
import type { AstroLoreReport, GenerateReportResponse } from "@/lib/lore/types";

const report: AstroLoreReport = {
  chapterTitle: "Do They Even See Me?",
  oneLineSummary: "One group-chat detail has you checking the same clue twice.",
  astroLore: "You close the app, reopen it, and check who liked it.",
  currentChapter: "This page is about one small social cue getting too loud.",
  howLongThisLasts: "This is a longer chapter that comes in waves.",
  discernmentGuide: {
    spiralingIf: ["You build a story from one late reply."],
    trustIntuitionIf: ["The same exclusion repeats after you ask directly."],
  },
  theMove: "Ask one clear question before you decide what it means.",
  currentSky: "Right now, Neptune is moving through Aries and your 11th house.",
  whyThisIsShowingUp: "Neptune is conjunct your natal Moon in Aries.",
  sourceMaterial: "Your natal Moon in Aries reacts fast.",
  astrologyBreakdown: {
    transit: "Neptune conjunct natal Moon",
    natalActivation: "Moon in Aries",
    houseArea: "11th house — friends, groups, belonging",
    aspectMeaning: "Conjunction stacks the two symbols together.",
    theme: "belonging blur",
    coreQuestion: "Am I included?",
  },
  tags: ["Neptune", "Conjunction", "Moon"],
  intensity: 3,
  precisionNote: null,
  isFallback: false,
};

const selectedTransit: RankedTransit = {
  transitPlanet: "Neptune",
  transitSign: "Aries",
  transitHouse: 11,
  aspect: "conjunction",
  natalTarget: "Moon",
  natalTargetSign: "Aries",
  natalHouse: 11,
  orbDegrees: 0.4,
  applying: true,
  score: 77,
  scoreReasons: [],
  timing: {
    orbUsed: 6,
    peakOrbUsed: 1,
    aspectAngle: 0,
    activeFrom: "2025-01-10T12:00:00Z",
    activeTo: "2029-04-21T12:00:00Z",
    exactHitDates: ["2026-05-07T12:00:00Z"],
    peakWindows: [{ start: "2026-04-12T12:00:00Z", end: "2026-06-01T12:00:00Z" }],
    isLongWave: true,
    timingConfidence: "computed",
  },
};

function baseData(overrides: Partial<AstrologyContext> = {}): GenerateReportResponse {
  const context: AstrologyContext = {
    user: { name: "T", birthTimeKnown: true, outputLanguage: "English" },
    natal: {
      sunSign: "Scorpio",
      moonSign: "Aries",
      risingSign: "Gemini",
      housesKnown: true,
      planets: [
        { planet: "Sun", sign: "Scorpio", house: 6, degreesInSign: 24 },
        { planet: "Moon", sign: "Aries", house: 11, degreesInSign: 3 },
      ],
    },
    currentSky: {
      dateTimeISO: "2026-05-24T12:00:00Z",
      transitingPlanets: [{ planet: "Neptune", sign: "Aries", house: 11 }],
    },
    rankedTransits: [
      selectedTransit,
      {
        ...selectedTransit,
        transitPlanet: "Saturn",
        aspect: "opposition",
        natalTarget: "Venus",
        natalTargetSign: "Libra",
        score: 66,
      },
    ],
    precision: { birthTimeKnown: true, housesReliable: true, note: null },
    ...overrides,
  };
  return { report, context, selectedTransit };
}

describe("LoreBoard", () => {
  it("renders the report as a compact evidence board with expandable pins", () => {
    const html = renderToStaticMarkup(<LoreBoard data={baseData()} />);

    expect(html).toContain("Astro Lore");
    expect(html).toContain("today’s board");
    expect(html).toContain("Current chapter");
    expect(html).toContain("Today’s active chapter");
    expect(html).toContain("The thing you noticed");
    expect(html).toContain("The pattern is not one text");
    expect(html).toContain("Proof check");
    expect(html).toContain("When it gets loud");
    expect(html).toContain("This is the receipt");
    expect(html).toContain("Source material");
    expect(html).toContain("Share-safe card");
    expect(html).toContain("<details");
    expect(html).toContain("grid-cols-2");
    expect(html).toContain("max-w-[520px]");
    expect(html).toContain("Open file");
    expect(html).toContain("Copy share text");
    expect(html).toContain("Neptune conjunct Moon");
  });

  it("renders distinct visual artifact treatments on closed pins", () => {
    const html = renderToStaticMarkup(<LoreBoard data={baseData()} />);

    expect(html).toContain('data-visual-variant="phone"');
    expect(html).toContain('data-visual-variant="timeline"');
    expect(html).toContain('data-visual-variant="receipt"');
    expect(html).toContain('data-visual-variant="source"');
    expect(html).toContain('data-visual-variant="split"');
    expect(html).toContain('data-visual-variant="sticky"');
    expect(html).toContain('aria-label="Mini timing timeline"');
    expect(html).toContain("seen at");
    expect(html).toContain("proof slip");
    expect(html).toContain("source stack");
  });

  it("keeps unknown birth time from showing rising or house facts", () => {
    const unknownData = baseData({
      user: { name: "T", birthTimeKnown: false, outputLanguage: "English" },
      natal: {
        sunSign: "Scorpio",
        moonSign: "Aries",
        risingSign: null,
        housesKnown: false,
        planets: [{ planet: "Sun", sign: "Scorpio", house: null, degreesInSign: 24 }],
      },
      precision: {
        birthTimeKnown: false,
        housesReliable: false,
        note: "Birth time is unknown.",
      },
    });

    const html = renderToStaticMarkup(<LoreBoard data={unknownData} />);

    expect(html).not.toContain("Rising");
    expect(html).not.toContain("Transit house");
    expect(html).not.toContain("Natal target house");
    expect(html).toContain("Birth time is unknown.");
  });
});
