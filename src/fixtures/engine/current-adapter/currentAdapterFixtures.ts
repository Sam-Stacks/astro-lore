import type { AstrologyContext, RankedTransit } from "@/lib/astro/types";
import type { AstroLoreReport } from "@/lib/lore/types";
import type { EvaluateCurrentAdaptersArgs } from "@/lib/engine/eval/evaluateCurrentAdapters";

export type CurrentAdapterFixtureId = "known-birth-time" | "unknown-birth-time" | "long-term-transit";

export type CurrentAdapterFixture = EvaluateCurrentAdaptersArgs & {
  id: CurrentAdapterFixtureId;
  label: string;
};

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
  rankedTransits: knownBirthTimeContext.rankedTransits.map((transit) => ({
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

const longTermReport: AstroLoreReport = {
  ...report,
  chapterTitle: "Pluto pushes against your Ascendant",
  oneLineSummary: "Let the shape change slowly before you name it.",
  astroLore: "This is not a quick reaction; it is a long pressure on how visible you feel.",
  currentChapter: "Use today to notice what keeps asking for a slower identity edit.",
  howLongThisLasts: "This is slow background weather that unfolds over a long arc.",
  theMove: "Let the signal repeat before you act on it.",
  currentSky: "Pluto square Ascendant is part of the slower current sky.",
  whyThisIsShowingUp: "Pluto is pressing on your Rising pattern and public threshold.",
  sourceMaterial: "Gemini Rising meets the room quickly, then learns which version can stay.",
  astrologyBreakdown: {
    transit: "Pluto square Ascendant",
    natalActivation: "Gemini Rising",
    houseArea: "1st house",
    aspectMeaning: "one pattern pushes against another until the shape has to change",
    theme: "visibility, identity pressure, and slow rebuilding",
    coreQuestion: "Which version of me is still useful, and which one is just familiar?",
  },
  tags: ["pluto", "ascendant", "identity"],
  intensity: 7,
};

export const currentAdapterFixtures: readonly CurrentAdapterFixture[] = [
  {
    id: "known-birth-time",
    label: "Known birth time",
    context: knownBirthTimeContext,
    report,
    selectedTransit,
    chartFactsId: "fixture-known-birth-time",
    generatedAtISO: "2026-05-31T12:00:00.000Z",
  },
  {
    id: "unknown-birth-time",
    label: "Unknown birth time",
    context: unknownBirthTimeContext,
    report: { ...report, precisionNote: "Birth time is unknown. Houses are hidden." },
    selectedTransit: unknownBirthTimeContext.rankedTransits[0],
    chartFactsId: "fixture-unknown-birth-time",
    generatedAtISO: "2026-05-31T12:00:00.000Z",
  },
  {
    id: "long-term-transit",
    label: "Long-term transit",
    context: knownBirthTimeContext,
    report: longTermReport,
    selectedTransit: longTransit,
    chartFactsId: "fixture-long-term-transit",
    generatedAtISO: "2026-05-31T12:00:00.000Z",
  },
];

export function getCurrentAdapterFixtures() {
  return currentAdapterFixtures;
}

export function getCurrentAdapterFixture(id: CurrentAdapterFixtureId) {
  return currentAdapterFixtures.find((fixture) => fixture.id === id) ?? currentAdapterFixtures[0];
}
