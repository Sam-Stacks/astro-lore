import { describe, expect, test } from "vitest";
import type { AstrologyContext, RankedTransit } from "@/lib/astro/types";
import type { AstroLoreReport } from "@/lib/lore/types";
import { buildCurrentFullNatalReport } from "@/lib/engine/adapters/currentNatalReportAdapter";
import { buildCurrentFullTransitReport } from "@/lib/engine/adapters/currentTransitReportAdapter";

const selectedTransit: RankedTransit = {
  transitPlanet: "Mars",
  transitSign: "Cancer",
  transitHouse: 10,
  aspect: "conjunction",
  natalTarget: "Sun",
  natalTargetSign: "Scorpio",
  natalHouse: 6,
  orbDegrees: 1.2,
  applying: true,
  score: 82,
  scoreReasons: ["tight orb", "personal planet"],
  timing: {
    orbUsed: 3,
    peakOrbUsed: 1,
    aspectAngle: 0,
    activeFrom: "2026-05-29T00:00:00.000Z",
    activeTo: "2026-06-03T00:00:00.000Z",
    exactHitDates: ["2026-05-31T00:00:00.000Z"],
    peakWindows: [{ start: "2026-05-30T00:00:00.000Z", end: "2026-06-01T00:00:00.000Z" }],
    isLongWave: false,
    timingConfidence: "computed",
  },
};

const shortTransit: RankedTransit = {
  transitPlanet: "Moon",
  transitSign: "Aries",
  transitHouse: 1,
  aspect: "square",
  natalTarget: "Moon",
  natalTargetSign: "Aries",
  natalHouse: 6,
  orbDegrees: 2,
  applying: false,
  score: 50,
  scoreReasons: ["fast mover"],
  timing: null,
};

const longTransit: RankedTransit = {
  transitPlanet: "Pluto",
  transitSign: "Aquarius",
  transitHouse: 8,
  aspect: "square",
  natalTarget: "Ascendant",
  natalTargetSign: "Gemini",
  natalHouse: 1,
  orbDegrees: 3.4,
  applying: true,
  score: 70,
  scoreReasons: ["outer planet"],
  timing: {
    orbUsed: 4,
    peakOrbUsed: 1,
    aspectAngle: 90,
    activeFrom: "2026-01-01T00:00:00.000Z",
    activeTo: "2028-04-20T00:00:00.000Z",
    exactHitDates: ["2027-01-15T00:00:00.000Z"],
    peakWindows: null,
    isLongWave: true,
    timingConfidence: "computed",
  },
};

const knownBirthTimeContext: AstrologyContext = {
  user: {
    name: "Avery",
    birthTimeKnown: true,
    outputLanguage: "en",
  },
  natal: {
    sunSign: "Scorpio",
    moonSign: "Aries",
    risingSign: "Gemini",
    housesKnown: true,
    planets: [
      { planet: "Sun", sign: "Scorpio", house: 6, degreesInSign: 10 },
      { planet: "Moon", sign: "Aries", house: 6, degreesInSign: 18 },
      { planet: "Mercury", sign: "Sagittarius", house: 7, degreesInSign: 2 },
      { planet: "Venus", sign: "Libra", house: 5, degreesInSign: 22 },
      { planet: "Mars", sign: "Scorpio", house: 6, degreesInSign: 3 },
      { planet: "Jupiter", sign: "Virgo", house: 4, degreesInSign: 12 },
      { planet: "Saturn", sign: "Aquarius", house: 9, degreesInSign: 8 },
      { planet: "Uranus", sign: "Capricorn", house: 8, degreesInSign: 17 },
      { planet: "Neptune", sign: "Capricorn", house: 8, degreesInSign: 16 },
      { planet: "Pluto", sign: "Scorpio", house: 6, degreesInSign: 24 },
    ],
  },
  currentSky: {
    dateTimeISO: "2026-05-31T12:00:00.000Z",
    transitingPlanets: [
      { planet: "Mars", sign: "Cancer", house: 10 },
      { planet: "Moon", sign: "Aries", house: 1 },
      { planet: "Pluto", sign: "Aquarius", house: 8 },
    ],
  },
  rankedTransits: [selectedTransit, shortTransit, longTransit],
  precision: {
    birthTimeKnown: true,
    housesReliable: true,
    note: null,
  },
};

const unknownBirthTimeContext: AstrologyContext = {
  ...knownBirthTimeContext,
  user: {
    ...knownBirthTimeContext.user,
    birthTimeKnown: false,
  },
  natal: {
    ...knownBirthTimeContext.natal,
    risingSign: null,
    housesKnown: false,
    planets: knownBirthTimeContext.natal.planets.map((planet) => ({ ...planet, house: null })),
  },
  rankedTransits: [selectedTransit, shortTransit, longTransit].map((transit) => ({
    ...transit,
    transitHouse: null,
    natalHouse: null,
    natalTargetSign: transit.natalTarget === "Ascendant" ? null : transit.natalTargetSign,
  })),
  precision: {
    birthTimeKnown: false,
    housesReliable: false,
    note: "Birth time is unknown. Houses are hidden.",
  },
};

const report: AstroLoreReport = {
  chapterTitle: "Mars meets your Sun",
  oneLineSummary: "Ask one clear question before you decide what it means.",
  astroLore: "The room is loud, but you do not have to answer every signal at once.",
  currentChapter: "Use today to check the signal before making a final verdict.",
  howLongThisLasts: "This is building now and should feel clearer by the weekend.",
  discernmentGuide: {
    spiralingIf: [
      "You make one reply mean the whole relationship.",
      "You decide urgency is the same thing as clarity.",
      "You react before checking the facts.",
      "You turn pressure into proof.",
    ],
    trustIntuitionIf: [
      "The same pattern repeats twice.",
      "Your body reacts before your brain has words.",
      "The facts still hold after you slow down.",
      "Direct questions make the room calmer.",
    ],
  },
  theMove: "Ask one clear question before you decide what it means.",
  currentSky: "Mars conjunct Sun is active in the current sky.",
  whyThisIsShowingUp: "Mars is pressing on your natal Sun pattern.",
  sourceMaterial: "Your Sun in Scorpio notices what people reveal by accident.",
  astrologyBreakdown: {
    transit: "Mars conjunct Sun",
    natalActivation: "Sun in Scorpio",
    houseArea: "6th house",
    aspectMeaning: "two energies merge and amplify",
    theme: "pressure, identity, and clean action",
    coreQuestion: "Am I seeing the signal, or reacting to pressure?",
  },
  tags: ["mars", "sun", "identity"],
  intensity: 8,
  precisionNote: null,
  isFallback: false,
};

describe("current output adapters", () => {
  test("maps current natal output into a FullNatalReport shape", () => {
    const result = buildCurrentFullNatalReport({ context: knownBirthTimeContext });

    expect(result.reportType).toBe("natal");
    expect(result.meta.producedBy).toBe("astro-engine");
    expect(result.sunRead?.title).toBe("Sun in Scorpio");
    expect(result.moonRead?.title).toBe("Moon in Aries");
    expect(result.risingRead?.title).toBe("Gemini Rising");
    expect(result.bigThreeSynthesis).toMatch(/lead/i);
    expect(result.loudHouseReads.some((read) => read.house === 6)).toBe(true);
    expect(result.shareLines.length).toBeGreaterThan(0);
    expect(result.shareLines.every((line) => typeof line.isPublicSafe === "boolean")).toBe(true);
    expect(result.safetyFlags.privateBirthDataExcluded).toBe(true);
  });

  test("keeps unknown birth time Rising and houses out of natal report output", () => {
    const result = buildCurrentFullNatalReport({ context: unknownBirthTimeContext });

    expect(result.risingRead).toBeNull();
    expect(result.loudHouseReads).toEqual([]);
    expect(result.safetyFlags.risingVisible).toBe(false);
    expect(result.safetyFlags.housesVisible).toBe(false);
    expect(JSON.stringify(result)).not.toContain("Rising");
    expect(JSON.stringify(result)).not.toContain("6th house");
  });

  test("maps current Today output into a FullTransitReport shape", () => {
    const result = buildCurrentFullTransitReport({
      report,
      context: knownBirthTimeContext,
      selectedTransit,
    });

    expect(result.reportType).toBe("transit");
    expect(result.dailyGuide).toMatch(/one clean question/i);
    expect(result.verbHeadline).toMatch(/ask/i);
    expect(result.coreQuestion).toBe(report.astrologyBreakdown.coreQuestion);
    expect(result.featuredInfluence.plainLanguageLabel).toBe("Mars meets your Sun");
    expect(result.shortTermInfluences.map((read) => read.transitPlanet)).toContain("Moon");
    expect(result.longTermInfluences.map((read) => read.transitPlanet)).toContain("Pluto");
    expect(result.shortTermInfluences.map((read) => read.id)).not.toContain(result.featuredInfluence.id);
    expect(result.longTermInfluences.map((read) => read.id)).not.toContain(result.featuredInfluence.id);
    expect(result.shareLines.every((line) => line.isPublicSafe)).toBe(true);
  });

  test("keeps unknown birth time house details out of transit report output", () => {
    const unknownSelectedTransit = unknownBirthTimeContext.rankedTransits[0];
    const result = buildCurrentFullTransitReport({
      report: { ...report, precisionNote: "Birth time is unknown. Houses are hidden." },
      context: unknownBirthTimeContext,
      selectedTransit: unknownSelectedTransit,
    });

    expect(result.safetyFlags.risingVisible).toBe(false);
    expect(result.safetyFlags.housesVisible).toBe(false);
    expect(result.featuredInfluence.transitHouse).toBeNull();
    expect(result.featuredInfluence.natalHouse).toBeNull();
    expect(result.astrologyNote?.facts.join(" ")).not.toContain("6th house");
  });

  test("does not mutate current context or report inputs", () => {
    const contextBefore = JSON.stringify(knownBirthTimeContext);
    const reportBefore = JSON.stringify(report);
    const transitBefore = JSON.stringify(selectedTransit);

    buildCurrentFullNatalReport({ context: knownBirthTimeContext });
    buildCurrentFullTransitReport({ report, context: knownBirthTimeContext, selectedTransit });

    expect(JSON.stringify(knownBirthTimeContext)).toBe(contextBefore);
    expect(JSON.stringify(report)).toBe(reportBefore);
    expect(JSON.stringify(selectedTransit)).toBe(transitBefore);
  });

  test("does not add private birth data fields to adapted outputs", () => {
    const natal = buildCurrentFullNatalReport({ context: knownBirthTimeContext });
    const transit = buildCurrentFullTransitReport({
      report,
      context: knownBirthTimeContext,
      selectedTransit,
    });
    const serialized = JSON.stringify({ natal, transit });

    expect(serialized).not.toContain("birthDate");
    expect(serialized).not.toContain('"birthTime":');
    expect(serialized).not.toContain("birthPlace");
    expect(serialized).not.toContain("coordinates");
    expect(serialized).not.toContain("1990");
    expect(serialized).not.toContain("12:34");
    expect(serialized).not.toContain("Miami");
    expect(serialized).not.toContain("25.7617");
    expect(serialized).not.toContain("-80.1918");
  });
});
