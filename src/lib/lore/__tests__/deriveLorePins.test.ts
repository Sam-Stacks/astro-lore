import { describe, expect, it } from "vitest";
import { deriveLorePins } from "@/lib/lore/deriveLorePins";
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
  currentSky: "Right now, Neptune is moving through Aries.",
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

function baseContext(overrides: Partial<AstrologyContext> = {}): AstrologyContext {
  return {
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
}

function response(overrides: Partial<AstrologyContext> = {}): GenerateReportResponse {
  const context = baseContext(overrides);
  return { report, context, selectedTransit };
}

describe("deriveLorePins", () => {
  it("creates a daily path order from existing report data", () => {
    const pins = deriveLorePins(response());

    expect(pins.map((p) => p.id)).toEqual([
      "chapter",
      "scene",
      "pattern",
      "spiral-signal",
      "timing",
      "move",
      "astrology-receipt",
      "natal-source",
      "read-next",
      "share",
    ]);
    expect(pins[0]).toMatchObject({
      type: "chapter",
      title: "Active energy",
      shortText: "Do They Even See Me?",
      importance: "hero",
    });
    expect(pins[0]?.tags).toContain("Neptune conjunct Moon");
    expect(pins.find((p) => p.id === "timing")?.shortText).toContain("Jan 10, 2025");
    expect(pins.find((p) => p.id === "timing")?.tags).toContain("timing window");
    expect(pins.find((p) => p.id === "astrology-receipt")?.title).toBe("Astrology note");
    expect(pins.find((p) => p.id === "natal-source")?.title).toBe("Chart base");
    expect(pins.find((p) => p.id === "share")?.locked).toBe(true);
  });

  it("assigns visual artifact variants to each pin type", () => {
    const pins = deriveLorePins(response());

    expect(Object.fromEntries(pins.map((pin) => [pin.id, pin.visualVariant]))).toMatchObject({
      chapter: "hero",
      scene: "phone",
      "spiral-signal": "split",
      timing: "timeline",
      "astrology-receipt": "receipt",
      "natal-source": "source",
      move: "sticky",
      "read-next": "queue",
      share: "share",
    });
    expect(new Set(pins.map((pin) => pin.visualVariant)).size).toBeGreaterThanOrEqual(5);
  });

  it("does not put private birth data into share-safe pin summaries", () => {
    const text = deriveLorePins(response())
      .map((pin) => [pin.title, pin.shortText, pin.detailText, ...(pin.tags ?? [])].join(" "))
      .join(" ");

    expect(text).not.toMatch(/birth date|birth time|birth place|coordinates|latitude|longitude/i);
    expect(text).not.toMatch(/2001|03:14|Exampleville|12\.345|-67\.89/i);
  });

  it("hides rising and house tags when birth time is unknown", () => {
    const pins = deriveLorePins(
      response({
        user: { name: "T", birthTimeKnown: false, outputLanguage: "English" },
        natal: {
          sunSign: "Scorpio",
          moonSign: "Aries",
          risingSign: null,
          housesKnown: false,
          planets: [{ planet: "Sun", sign: "Scorpio", house: null }],
        },
        precision: {
          birthTimeKnown: false,
          housesReliable: false,
          note: "Birth time is unknown.",
        },
      })
    );

    expect(pins[0]?.tags?.join(" ")).not.toMatch(/house/i);
    expect(pins.find((p) => p.id === "natal-source")?.shortText).toBe("Sun Scorpio · Moon Aries");
  });
});
