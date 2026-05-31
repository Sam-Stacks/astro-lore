import type {
  EngineSafetyFlags,
  FullNatalReport,
  FullTransitReport,
  InterpretationMeta,
  NatalPlacementRead,
  ShareLine,
  TechnicalNote,
  TransitInfluenceRead,
} from "@/lib/engine/types";

const safeFlags: EngineSafetyFlags = {
  birthTimeKnown: true,
  housesKnown: true,
  risingVisible: true,
  housesVisible: true,
  shareSafe: true,
  privateBirthDataExcluded: true,
  fallbackUsed: false,
};

const sampleMeta: InterpretationMeta = {
  contractVersion: "1",
  producedBy: "astro-engine",
  styleProfileId: "astro-lore-sample",
  model: null,
  chartFactsId: "sample-chart-facts",
  generatedAtISO: "2026-05-31T00:00:00.000Z",
  warnings: [],
};

function shareLine(id: string, text: string, source: string): ShareLine {
  return {
    id,
    text,
    surface: "any",
    isPublicSafe: true,
    source,
  };
}

function technicalNote(id: string, title: string, facts: string[]): TechnicalNote {
  return {
    id,
    title,
    body: facts.join(" | "),
    facts,
    userVisible: true,
  };
}

function placementRead(args: {
  id: string;
  placementType: NatalPlacementRead["placementType"];
  planet: NatalPlacementRead["planet"];
  sign: NatalPlacementRead["sign"];
  house: number | null;
  title: string;
  hook: string;
  read: string;
  keywords: string[];
}): NatalPlacementRead {
  return {
    id: args.id,
    placementType: args.placementType,
    planet: args.planet,
    sign: args.sign,
    house: args.house,
    retrograde: false,
    title: args.title,
    hook: args.hook,
    read: args.read,
    keywords: args.keywords,
    shareLines: [shareLine(`${args.id}-share`, `${args.title}: ${args.keywords.join(", ")}.`, args.id)],
    technicalSourceNotes: [
      technicalNote(`${args.id}-facts`, "Chart facts", [
        args.title,
        args.sign ? `Sign: ${args.sign}` : "",
        typeof args.house === "number" ? `House: ${args.house}` : "",
      ].filter(Boolean)),
    ],
    safetyFlags: safeFlags,
  };
}

const sunRead = placementRead({
  id: "sun-aquarius-12",
  placementType: "sun",
  planet: "Sun",
  sign: "Aquarius",
  house: 12,
  title: "Sun in Aquarius",
  hook: "You notice the pattern before the room has language for it.",
  read: "Your core read is wired for distance, pattern recognition, and clean outsider clarity.",
  keywords: ["pattern", "clarity", "distance"],
});

const moonRead = placementRead({
  id: "moon-taurus-3",
  placementType: "moon",
  planet: "Moon",
  sign: "Taurus",
  house: 3,
  title: "Moon in Taurus",
  hook: "Your feelings settle when the facts stop moving.",
  read: "You regulate through steadiness, direct words, and a pace that lets the body catch up.",
  keywords: ["steady", "body", "words"],
});

const risingRead = placementRead({
  id: "pisces-rising",
  placementType: "rising",
  planet: null,
  sign: "Pisces",
  house: 1,
  title: "Pisces Rising",
  hook: "People meet the soft read before they see the boundary.",
  read: "Your first impression is perceptive and porous, then the structure arrives underneath it.",
  keywords: ["perception", "boundary", "first impression"],
});

export const sampleFullNatalReport: FullNatalReport = {
  reportType: "natal",
  meta: sampleMeta,
  identitySynthesis: "You lead with outsider clarity, feel through steady proof, and meet people through soft perception.",
  bigThreeSynthesis: "You read the pattern, wait for the facts to settle, and enter the room through intuition.",
  sunRead,
  moonRead,
  risingRead,
  personalPlanetReads: [],
  outerPlanetReads: [],
  loudHouseReads: [],
  chartPatterns: [],
  chartTensions: [],
  shareLines: [
    shareLine("natal-identity-share", "Outsider clarity, steady proof, soft perception.", "identitySynthesis"),
  ],
  technicalSourceNotes: [
    technicalNote("big-three-facts", "Big Three facts", [
      "Sun in Aquarius",
      "Moon in Taurus",
      "Pisces Rising",
    ]),
  ],
  safetyFlags: safeFlags,
};

const featuredInfluence: TransitInfluenceRead = {
  id: "mars-conjunction-sun",
  transitPlanet: "Mars",
  transitSign: "Cancer",
  aspect: "conjunction",
  natalTarget: "Sun",
  natalTargetSign: "Aquarius",
  transitHouse: 5,
  natalHouse: 12,
  title: "Mars meets your Sun",
  plainLanguageLabel: "Mars meets your Sun",
  intensityLabel: "loud",
  intensityScore: 82,
  feltTiming: "building now",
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
  read: "Pressure is easier to use when you name the one thing you actually want to move.",
  do: ["ask one clear question", "move the next small piece", "check what changes after direct words"],
  dont: ["turn one reply into proof", "make urgency do the job of clarity"],
  watchFor: ["the same signal repeating", "your body reacting before the story forms"],
  shareLines: [shareLine("mars-sun-share", "One clean question beats a whole paragraph today.", "featuredInfluence")],
  technicalSourceNotes: [
    technicalNote("mars-sun-facts", "Transit facts", [
      "Mars conjunction Sun",
      "Transit planet: Mars",
      "Natal target: Sun",
      "Orb: 1.2",
    ]),
  ],
  safetyFlags: safeFlags,
};

export const sampleFullTransitReport: FullTransitReport = {
  reportType: "transit",
  meta: sampleMeta,
  dailyGuide: "Use today for one clean question, not a final verdict.",
  verbHeadline: "Ask once, then wait.",
  coreQuestion: "What changes after I ask directly?",
  do: ["ask directly", "slow the reaction down", "check whether the signal repeats"],
  dont: ["send the whole paragraph", "build a verdict from one unclear moment"],
  watchFor: ["the same pattern showing up twice", "pressure turning into a story too fast"],
  feltTiming: "building now",
  featuredInfluence,
  shortTermInfluences: [],
  longTermInfluences: [],
  whyThisIsHappening: "Mars is touching the part of your chart that wants clean motion instead of hidden pressure.",
  astrologyNote: technicalNote("selected-transit-note", "Astrology note", [
    "Mars conjunction Sun",
    "Sun in Aquarius",
    "Active from 2026-05-29 to 2026-06-03",
  ]),
  shareLines: [
    shareLine("daily-guide-share", "One clean question, then let the pattern answer.", "dailyGuide"),
  ],
  technicalSourceNotes: [
    technicalNote("transit-source-note", "Transit source facts", [
      "Mars conjunction Sun",
      "Selected transit score: 82",
    ]),
  ],
  safetyFlags: safeFlags,
};

export const sampleEngineReports = [sampleFullNatalReport, sampleFullTransitReport] as const;
