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
  transitPlanet: "Mars",
  transitSign: "Aries",
  transitHouse: 6,
  aspect: "conjunction",
  natalTarget: "Sun",
  natalTargetSign: "Scorpio",
  natalHouse: 6,
  orbDegrees: 0.4,
  applying: true,
  score: 77,
  scoreReasons: [],
  timing: {
    orbUsed: 6,
    peakOrbUsed: 1,
    aspectAngle: 0,
    activeFrom: "2026-05-28T12:00:00Z",
    activeTo: "2026-06-01T12:00:00Z",
    exactHitDates: ["2026-05-07T12:00:00Z"],
    peakWindows: [{ start: "2026-04-12T12:00:00Z", end: "2026-06-01T12:00:00Z" }],
    isLongWave: false,
    timingConfidence: "computed",
  },
};

const longTermTransit: RankedTransit = {
  transitPlanet: "Neptune",
  transitSign: "Aries",
  transitHouse: 11,
  aspect: "square",
  natalTarget: "Moon",
  natalTargetSign: "Aries",
  natalHouse: 11,
  orbDegrees: 1.2,
  applying: false,
  score: 69,
  scoreReasons: [],
  timing: {
    orbUsed: 6,
    peakOrbUsed: 1,
    aspectAngle: 90,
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
        transitPlanet: "Mercury",
        aspect: "trine",
        natalTarget: "Mars",
        natalTargetSign: "Scorpio",
        transitHouse: 7,
        natalHouse: 6,
        score: 58,
        timing: null,
      },
      longTermTransit,
      {
        transitPlanet: "Saturn",
        aspect: "opposition",
        transitSign: "Aquarius",
        transitHouse: 9,
        natalTarget: "Venus",
        natalTargetSign: "Libra",
        natalHouse: 5,
        score: 66,
        scoreReasons: [],
        orbDegrees: 2.1,
        applying: true,
        timing: null,
      },
    ],
    precision: { birthTimeKnown: true, housesReliable: true, note: null },
    ...overrides,
  };
  return { report, context, selectedTransit };
}

describe("LoreBoard", () => {
  it("renders Today as a daily path from the selected transit", () => {
    const html = renderToStaticMarkup(<LoreBoard data={baseData()} />);

    expect(html).toContain("Astro Lore");
    expect(html).toContain('data-comet-screen="today"');
    expect(html).toContain("comet-today-dashboard");
    expect(html).toContain("comet-today-hero");
    expect(html).toContain("comet-path-module");
    expect(html).toContain("comet-chip");
    expect(html).toContain("comet-starburst");
    expect(html).toContain("lumen-read-control");
    expect(html).toContain("Today");
    expect(html).toContain("Today’s stance");
    expect(html).toContain("Ask");
    expect(html).toContain("Ask one clear question before you decide what it means.");
    expect(html).toContain("Current sky");
    expect(html).toContain("background hum");
    expect(html).toContain("building now");
    expect(html).toContain("Active energy");
    expect(html).toContain("Mars meets your Sun");
    expect(html).toContain("Supported today");
    expect(html).toContain("Do");
    expect(html).toContain("Don’t force");
    expect(html).toContain("Watch for");
    expect(html).toContain("Timing window");
    expect(html).toContain("Astrology note");
    expect(html).toContain("Chart base");
    expect(html).toContain("Short-term");
    expect(html).toContain("Long-term");
    expect(html).toContain("<details");
    expect(html).toContain("comet-path-grid");
    expect(html).toContain("Copy share text");
    expect(html).toContain("Mercury flows with your Mars");
    expect(html).toContain("Neptune pushes against your Moon");
    expect(html).toContain("Saturn pulls against your Venus");
    expect(html).toContain("Neptune conjunct natal Moon");
    expect(html).not.toMatch(/Today’s active chapter|Current chapter|Open file|private file|live file|proof|receipt|evidence|chapter arc/i);
  });

  it("opens Today with stance and actions before metadata", () => {
    const html = renderToStaticMarkup(<LoreBoard data={baseData()} />);
    const stanceIndex = html.indexOf('data-today-priority="stance"');
    const doIndex = html.indexOf('data-today-priority="do"');
    const dontForceIndex = html.indexOf('data-today-priority="dont-force"');
    const watchIndex = html.indexOf('data-today-priority="watch-for"');
    const metadataIndex = html.indexOf('data-today-priority="metadata"');
    const firstActiveCount = html.indexOf("4 active transits");
    const beforeMetadata = metadataIndex > -1 ? html.slice(0, metadataIndex) : html;

    expect(stanceIndex).toBeGreaterThan(-1);
    expect(doIndex).toBeGreaterThan(stanceIndex);
    expect(dontForceIndex).toBeGreaterThan(doIndex);
    expect(watchIndex).toBeGreaterThan(dontForceIndex);
    expect(metadataIndex).toBeGreaterThan(watchIndex);
    expect(firstActiveCount).toBeGreaterThan(metadataIndex);
    expect(beforeMetadata).not.toContain("3/10");
    expect(beforeMetadata).not.toMatch(/[A-Z][a-z]{2} \\d{1,2}, 20\\d{2} → [A-Z][a-z]{2}/);
  });

  it("splits active transits into short-term and long-term sections without main-ui aspect jargon", () => {
    const html = renderToStaticMarkup(<LoreBoard data={baseData()} />);
    const beforeAstrologyNote = html.split("Astrology note")[0] ?? html;

    expect(html).toContain("Short-term");
    expect(html).toContain("Long-term");
    expect(beforeAstrologyNote).toContain("Mars meets your Sun");
    expect(beforeAstrologyNote).toContain("Mercury flows with your Mars");
    expect(beforeAstrologyNote).toContain("Neptune pushes against your Moon");
    expect(beforeAstrologyNote).toContain("Saturn pulls against your Venus");
    expect(beforeAstrologyNote).not.toMatch(/\bconjunct(?:ion)?\b/i);
    expect(html).toContain("Neptune conjunct natal Moon");
  });

  it("cleans story and book language from visible Today guidance", () => {
    const html = renderToStaticMarkup(<LoreBoard data={baseData()} />);

    expect(html).toContain("This read is about one small social cue getting too loud");
    expect(html).toContain("You build a pattern from one late reply");
    expect(html).not.toMatch(/\bstory\b|\bchapter\b|\bfile\b|\bproof\b|\breceipt\b|\bevidence\b/i);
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
    expect(html).not.toContain("6th house");
    expect(html).not.toContain("11th house");
    expect(html).toContain("Birth time is unknown.");
  });
});
