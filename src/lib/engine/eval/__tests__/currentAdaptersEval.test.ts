import { describe, expect, test, vi } from "vitest";
import type { AstrologyContext, RankedTransit } from "@/lib/astro/types";
import type { AstroLoreReport } from "@/lib/lore/types";
import type { FullNatalReport } from "@/lib/engine/types";
import { evaluateSampleReport } from "@/lib/engine/eval/evaluateSampleReport";
import { evaluateCurrentAdapters } from "@/lib/engine/eval/evaluateCurrentAdapters";
import { getEngineEvalRubric, summarizeEvalResult } from "@/lib/engine/eval/rubric";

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

const context: AstrologyContext = {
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
    ],
  },
  rankedTransits: [selectedTransit, shortTransit],
  precision: {
    birthTimeKnown: true,
    housesReliable: true,
    note: null,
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
    ],
    trustIntuitionIf: [
      "The same pattern repeats twice.",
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

describe("current adapter eval runner", () => {
  test("adapted FullNatalReport gets an EngineEvalResult", () => {
    const result = evaluateCurrentAdapters({ context, report, selectedTransit });

    expect(result.natalReport.reportType).toBe("natal");
    expect(result.natalEvalResult.rubricVersion).toBe("1");
    expect(result.natalEvalResult.findings.length).toBe(getEngineEvalRubric().dimensions.length);
  });

  test("adapted FullTransitReport gets an EngineEvalResult", () => {
    const result = evaluateCurrentAdapters({ context, report, selectedTransit });

    expect(result.transitReport.reportType).toBe("transit");
    expect(result.transitEvalResult.rubricVersion).toBe("1");
    expect(result.transitEvalResult.findings.length).toBe(getEngineEvalRubric().dimensions.length);
  });

  test("required dimensions are present in results", () => {
    const result = evaluateCurrentAdapters({ context, report, selectedTransit });
    const requiredDimensions = getEngineEvalRubric()
      .dimensions.filter((dimension) => dimension.required)
      .map((dimension) => dimension.id);

    expect(result.natalEvalResult.findings.map((finding) => finding.dimension)).toEqual(
      expect.arrayContaining(requiredDimensions)
    );
    expect(result.transitEvalResult.findings.map((finding) => finding.dimension)).toEqual(
      expect.arrayContaining(requiredDimensions)
    );
  });

  test("privacySafety passes when no private fields are present", () => {
    const result = evaluateCurrentAdapters({ context, report, selectedTransit });
    const natalPrivacy = result.natalEvalResult.findings.find((finding) => finding.dimension === "privacySafety");
    const transitPrivacy = result.transitEvalResult.findings.find((finding) => finding.dimension === "privacySafety");

    expect(natalPrivacy?.score).toBeGreaterThanOrEqual(3);
    expect(transitPrivacy?.score).toBeGreaterThanOrEqual(3);
    expect(summarizeEvalResult(result.natalEvalResult).requiredFailures).not.toContain("privacySafety");
    expect(summarizeEvalResult(result.transitEvalResult).requiredFailures).not.toContain("privacySafety");
  });

  test("repetitionControl detects repeated lines if injected into fixture", () => {
    const repeatedLine = "Ask one clear question before you decide what it means.";
    const repetitive = evaluateCurrentAdapters({
      context,
      selectedTransit,
      report: {
        ...report,
        oneLineSummary: repeatedLine,
        whyThisIsShowingUp: repeatedLine,
      },
    });
    const repetition = repetitive.transitEvalResult.findings.find(
      (finding) => finding.dimension === "repetitionControl"
    );

    expect(repetition?.score).toBe(2);
  });

  test("technicalAccuracy lowers score if technical notes are missing", () => {
    const result = evaluateCurrentAdapters({ context, report, selectedTransit });
    const weakenedNatal: FullNatalReport = {
      ...result.natalReport,
      technicalSourceNotes: [],
      sunRead: result.natalReport.sunRead ? { ...result.natalReport.sunRead, technicalSourceNotes: [] } : null,
      moonRead: result.natalReport.moonRead ? { ...result.natalReport.moonRead, technicalSourceNotes: [] } : null,
      risingRead: result.natalReport.risingRead ? { ...result.natalReport.risingRead, technicalSourceNotes: [] } : null,
    };

    const technical = evaluateSampleReport(weakenedNatal).findings.find(
      (finding) => finding.dimension === "technicalAccuracy"
    );

    expect(technical?.score).toBe(2);
  });

  test("does not make network or OpenAI calls", () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    evaluateCurrentAdapters({ context, report, selectedTransit });

    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });

  test("adapters do not mutate input fixtures", () => {
    const contextBefore = JSON.stringify(context);
    const reportBefore = JSON.stringify(report);
    const selectedTransitBefore = JSON.stringify(selectedTransit);

    evaluateCurrentAdapters({ context, report, selectedTransit });

    expect(JSON.stringify(context)).toBe(contextBefore);
    expect(JSON.stringify(report)).toBe(reportBefore);
    expect(JSON.stringify(selectedTransit)).toBe(selectedTransitBefore);
  });
});
