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

const saturnTransit: RankedTransit = {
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
      saturnTransit,
    ],
    precision: { birthTimeKnown: true, housesReliable: true, note: null },
    ...overrides,
  };
  return { report, context, selectedTransit };
}

describe("LoreBoard", () => {
  it("renders Today as one compressed morning guide from the selected transit", () => {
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
    expect(html).not.toContain("Daily guide");
    expect(html).toContain("Ask once, then wait.");
    expect(html).toContain("Use today for one clean question, not a final verdict.");
    expect(html).toContain('data-guide-row="do"');
    expect(html).toContain('data-guide-row="dont"');
    expect(html).toContain('data-guide-row="watch"');
    expect(html).not.toContain("Good for");
    expect(html).not.toContain("Avoid forcing");
    expect(html).not.toContain("Today’s stance");
    expect(html).not.toContain("Active energy");
    expect(html).toContain("Current sky");
    expect(html).not.toContain('class="lumen-kicker">details</p>');
    expect(html).toContain("building now");
    expect(html).toContain("Watch for");
    expect(html).toContain("Astrology note");
    expect(html).not.toContain("Timing window");
    expect(html).not.toContain("Chart base");
    expect(html).toContain("Short-term");
    expect(html).toContain("Long-term");
    expect(html).not.toContain('class="lumen-kicker">long arc</p>');
    expect(html).toContain("<details");
    expect(html).toContain("comet-path-grid");
    expect(html).toContain("Copy share text");
    expect(html).toContain("Mercury flows with your Mars");
    expect(html).toContain("Neptune pushes against your Moon");
    expect(html).toContain("Saturn pulls against your Venus");
    expect(html).toContain("Neptune conjunct natal Moon");
    expect(html.split("Astrology note")[0]).not.toMatch(/\bscore\s+\d+\b|° orb/i);
    expect(html).not.toMatch(/Today’s active chapter|Current chapter|Open file|private file|live file|proof|receipt|evidence|chapter arc/i);
  });

  it("uses Current sky as an overview instead of a featured-transit stat grid", () => {
    const html = renderToStaticMarkup(<LoreBoard data={baseData()} />);
    const currentSkyStart = html.indexOf('data-today-priority="current-sky-overview"');
    const currentSkyEnd = html.indexOf("Short-term", currentSkyStart);
    const currentSky = html.slice(currentSkyStart, currentSkyEnd);

    expect(currentSkyStart).toBeGreaterThan(-1);
    expect(currentSky).toContain("Current sky");
    expect(currentSky).toContain("4 active influences");
    expect(currentSky).toContain("1 loud");
    expect(currentSky).toContain("3 background");
    expect(currentSky).toContain("The current sky has 4 active influences in the mix.");
    expect(currentSky).not.toContain("energy");
    expect(currentSky).not.toContain("intensity");
    expect(currentSky).not.toContain("timing");
    expect(currentSky).not.toContain("Mars meets your Sun");
    expect(currentSky).not.toMatch(/\bscore\b|° orb/i);
  });

  it("opens Today with a guide headline and action rows before metadata", () => {
    const html = renderToStaticMarkup(<LoreBoard data={baseData()} />);
    const guideIndex = html.indexOf('data-today-priority="guide"');
    const headlineIndex = html.indexOf("Ask once, then wait.");
    const doIndex = html.indexOf('data-guide-row="do"');
    const dontIndex = html.indexOf('data-guide-row="dont"');
    const watchIndex = html.indexOf('data-guide-row="watch"');
    const metadataIndex = html.indexOf('data-today-priority="current-sky-overview"');
    const firstActiveCount = html.indexOf("4 active influences");
    const stanceTextIndex = html.indexOf("Use today for one clean question, not a final verdict.");
    const activeEnergyLabel = html.indexOf("Active energy");
    const beforeMetadata = metadataIndex > -1 ? html.slice(0, metadataIndex) : html;

    expect(guideIndex).toBeGreaterThan(-1);
    expect(headlineIndex).toBeGreaterThan(guideIndex);
    expect(stanceTextIndex).toBeGreaterThan(guideIndex);
    expect(doIndex).toBeGreaterThan(stanceTextIndex);
    expect(dontIndex).toBeGreaterThan(doIndex);
    expect(watchIndex).toBeGreaterThan(dontIndex);
    expect(metadataIndex).toBeGreaterThan(watchIndex);
    expect(firstActiveCount).toBeGreaterThan(metadataIndex);
    expect(activeEnergyLabel).toBe(-1);
    expect(beforeMetadata).not.toContain("3/10");
    expect(beforeMetadata).not.toMatch(/[A-Z][a-z]{2} \\d{1,2}, 20\\d{2} → [A-Z][a-z]{2}/);
  });

  it("keeps the guide action rows distinct from the Daily guide sentence", () => {
    const html = renderToStaticMarkup(
      <LoreBoard
        data={{
          ...baseData(),
          report: {
            ...report,
            theMove: "Move directly, but do not turn pressure into proof.",
          },
        }}
      />
    );

    const beforeMetadata = html.split('data-today-priority="current-sky-overview"')[0] ?? html;

    expect(beforeMetadata).toContain("Move directly, but keep the verdict open.");
    expect(beforeMetadata.match(/Move directly, but keep the verdict open/g)).toHaveLength(1);
    expect(html).toContain('data-guide-row="do"');
    expect(html).toContain("planning the next small move");
  });

  it("hides an empty Short-term section instead of showing a zero state", () => {
    const html = renderToStaticMarkup(
      <LoreBoard
        data={{
          ...baseData({ rankedTransits: [longTermTransit, saturnTransit] }),
          selectedTransit: longTermTransit,
        }}
      />
    );

    const longTermList = html.slice(html.indexOf("Long-term"), html.indexOf("Astrology note"));

    expect(html).not.toContain("Short-term");
    expect(html).not.toContain("No fast-moving activations are ranked right now.");
    expect(html).toContain("Long-term");
    expect(longTermList).not.toContain("Neptune pushes against your Moon");
    expect(longTermList).toContain("Saturn pulls against your Venus");
  });

  it("uses the visible guide in the share card without score or raw date range", () => {
    const html = renderToStaticMarkup(<LoreBoard data={baseData()} />);
    const shareSection = html.slice(html.lastIndexOf("lumen-share-module"));

    expect(shareSection).toContain("lumen-share-preview-readable");
    expect(shareSection).toContain("lumen-share-chip");
    expect(shareSection).toContain("Use today for one clean question, not a final verdict.");
    expect(shareSection.match(/Astro Lore/g)).toHaveLength(1);
    expect(shareSection).not.toMatch(/Intensity\s+\d+\/10/i);
    expect(shareSection).not.toMatch(/[A-Z][a-z]{2} \\d{1,2}, 20\\d{2}\s*-\s*[A-Z][a-z]{2}/);
  });

  it("splits active transits into short-term and long-term sections without main-ui aspect jargon", () => {
    const html = renderToStaticMarkup(<LoreBoard data={baseData()} />);
    const beforeAstrologyNote = html.split("Astrology note")[0] ?? html;

    expect(html).toContain("Short-term");
    expect(html).toContain("Long-term");
    expect(beforeAstrologyNote).not.toContain("Mars meets your Sun");
    expect(beforeAstrologyNote).toContain("Mercury flows with your Mars");
    expect(beforeAstrologyNote).toContain("Neptune pushes against your Moon");
    expect(beforeAstrologyNote).toContain("Saturn pulls against your Venus");
    expect(beforeAstrologyNote).not.toMatch(/\bconjunct(?:ion)?\b/i);
    expect(html).toContain("Neptune conjunct natal Moon");
  });

  it("does not repeat the selected transit as a normal transit-list item", () => {
    const html = renderToStaticMarkup(<LoreBoard data={baseData()} />);
    const transitLists = html.slice(html.indexOf("Short-term"), html.indexOf("Astrology note"));

    expect(transitLists).not.toContain("Mars meets your Sun");
    expect(transitLists).toContain("Mercury flows with your Mars");
    expect(transitLists).toContain("Neptune pushes against your Moon");
    expect(transitLists).toContain("Saturn pulls against your Venus");
  });

  it("cleans story and book language from visible Today guidance", () => {
    const html = renderToStaticMarkup(<LoreBoard data={baseData()} />);

    expect(html).toContain("Use today for one clean question, not a final verdict.");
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
