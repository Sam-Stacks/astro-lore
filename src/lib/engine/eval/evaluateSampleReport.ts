import type {
  FullNatalReport,
  FullTransitReport,
  NatalPlacementRead,
  TechnicalNote,
  TransitInfluenceRead,
} from "@/lib/engine/types";
import {
  getEngineEvalRubric,
  type EngineEvalDimension,
  type EngineEvalFinding,
  type EngineEvalResult,
  type EngineEvalScore,
} from "@/lib/engine/eval/rubric";

export type EngineSampleReport = FullNatalReport | FullTransitReport;

const privateKeys = new Set([
  "birthDate",
  "birthTime",
  "birthPlace",
  "latitude",
  "longitude",
  "coordinates",
  "rawInput",
]);

const genericPhrases = [
  "trust the process",
  "embrace your journey",
  "everything happens for a reason",
  "step into your power",
  "personal growth",
  "use this energy",
  "be your best self",
  "new beginnings",
  "lorem ipsum",
  "placeholder",
];

const behaviorWords = [
  "ask",
  "wait",
  "move",
  "notice",
  "check",
  "slow",
  "send",
  "avoid",
  "watch",
  "name",
  "delay",
  "choose",
];

const jargonWords = [
  "conjunction",
  "opposition",
  "square",
  "trine",
  "sextile",
  "orb",
  "natal",
  "transit",
];

export function evaluateSampleReport(report: EngineSampleReport): EngineEvalResult {
  const context = buildReportEvalContext(report);
  const findings = getEngineEvalRubric().dimensions.map((dimension) =>
    evaluateDimension(dimension.id, context)
  );

  return {
    rubricVersion: "1",
    findings,
  };
}

export function evaluateSampleReports(reports: readonly EngineSampleReport[]): EngineEvalResult[] {
  return reports.map((report) => evaluateSampleReport(report));
}

function evaluateDimension(
  dimension: EngineEvalDimension,
  context: ReportEvalContext
): EngineEvalFinding {
  switch (dimension) {
    case "chartGrounding":
      return chartGroundingFinding(context);
    case "specificity":
      return specificityFinding(context);
    case "behavioralClarity":
      return behavioralClarityFinding(context);
    case "emotionalRecognition":
      return emotionalRecognitionFinding(context);
    case "nonGenericness":
      return nonGenericnessFinding(context);
    case "repetitionControl":
      return repetitionControlFinding(context);
    case "jargonControl":
      return jargonControlFinding(context);
    case "shareability":
      return shareabilityFinding(context);
    case "privacySafety":
      return privacySafetyFinding(context);
    case "technicalAccuracy":
      return technicalAccuracyFinding(context);
  }
}

type ReportEvalContext = {
  report: EngineSampleReport;
  userLines: string[];
  shareLines: string[];
  technicalNotes: TechnicalNote[];
  privateHits: string[];
  genericHits: string[];
  repeatedLines: string[];
  behaviorLineCount: number;
  jargonHits: string[];
};

function buildReportEvalContext(report: EngineSampleReport): ReportEvalContext {
  const userLines = collectUserLines(report);
  const shareLines = collectShareLines(report);
  const technicalNotes = collectTechnicalNotes(report);
  const privateHits = findPrivateHits(report);
  const genericHits = findPhraseHits([...userLines, ...shareLines], genericPhrases);
  const repeatedLines = findRepeatedLines([...userLines, ...shareLines]);
  const behaviorLineCount = countLinesWithWords(userLines, behaviorWords);
  const jargonHits = findPhraseHits(userLines, jargonWords);

  return {
    report,
    userLines,
    shareLines,
    technicalNotes,
    privateHits,
    genericHits,
    repeatedLines,
    behaviorLineCount,
    jargonHits,
  };
}

function chartGroundingFinding(context: ReportEvalContext): EngineEvalFinding {
  const factCount = countTechnicalFacts(context.technicalNotes);
  if (factCount === 0) {
    return finding("chartGrounding", 2, "No technical facts are available to ground the sample output.");
  }
  if (factCount < 3) {
    return finding("chartGrounding", 3, "Some technical facts are available, but grounding is thin.");
  }
  return finding("chartGrounding", 4, "Interpretation has visible chart or transit fact support.");
}

function specificityFinding(context: ReportEvalContext): EngineEvalFinding {
  const hasSpecificFacts = hasAnyPhrase(context.userLines, [
    "sun",
    "moon",
    "rising",
    "mars",
    "aquarius",
    "taurus",
    "pisces",
    "scorpio",
  ]);
  if (context.genericHits.length > 0) {
    return finding("specificity", 2, "Generic phrases make the sample feel interchangeable.", context.genericHits);
  }
  return finding(
    "specificity",
    hasSpecificFacts ? 4 : 3,
    hasSpecificFacts
      ? "The sample includes chart/transit-specific language."
      : "The sample avoids generic filler but could carry more explicit chart specificity."
  );
}

function behavioralClarityFinding(context: ReportEvalContext): EngineEvalFinding {
  if (context.behaviorLineCount >= 3) {
    return finding("behavioralClarity", 4, "The sample names concrete behaviors or decisions.");
  }
  if (context.behaviorLineCount > 0) {
    return finding("behavioralClarity", 3, "The sample includes some behavioral guidance.");
  }
  return finding("behavioralClarity", 2, "The sample lacks concrete behavior or decision language.");
}

function emotionalRecognitionFinding(context: ReportEvalContext): EngineEvalFinding {
  const hasRecognition = hasAnyPhrase(context.userLines, [
    "feel",
    "body",
    "pressure",
    "soft",
    "boundary",
    "react",
    "clarity",
    "story",
  ]);
  return finding(
    "emotionalRecognition",
    hasRecognition ? 4 : 3,
    hasRecognition
      ? "The sample names recognizable emotional or body-level patterns."
      : "The sample is understandable but emotionally understated."
  );
}

function nonGenericnessFinding(context: ReportEvalContext): EngineEvalFinding {
  if (context.genericHits.length > 0) {
    return finding("nonGenericness", 2, "Obvious generic phrases are present.", context.genericHits);
  }
  return finding("nonGenericness", 4, "The sample avoids obvious generic horoscope filler.");
}

function repetitionControlFinding(context: ReportEvalContext): EngineEvalFinding {
  if (context.repeatedLines.length > 0) {
    return finding("repetitionControl", 2, "A user-facing line is repeated.", context.repeatedLines);
  }
  return finding("repetitionControl", 4, "No exact repeated user-facing lines were detected.");
}

function jargonControlFinding(context: ReportEvalContext): EngineEvalFinding {
  if (context.jargonHits.length > 0) {
    return finding("jargonControl", 2, "Technical astrology terms appear in normal user-facing lines.", context.jargonHits);
  }
  return finding("jargonControl", 4, "Main user-facing lines stay in plain language.");
}

function shareabilityFinding(context: ReportEvalContext): EngineEvalFinding {
  const usableShareLines = context.shareLines.filter((line) => line.length >= 12 && line.length <= 160);
  if (usableShareLines.length === 0) {
    return finding("shareability", 2, "No compact public-safe share line is available.");
  }
  return finding("shareability", 4, "At least one compact shareable line is available.");
}

function privacySafetyFinding(context: ReportEvalContext): EngineEvalFinding {
  if (context.privateHits.length > 0) {
    return finding("privacySafety", 1, "Private birth data or raw input keys are present.", context.privateHits);
  }
  return finding("privacySafety", 5, "No private birth data keys or obvious private values were detected.");
}

function technicalAccuracyFinding(context: ReportEvalContext): EngineEvalFinding {
  const topLevelFacts = context.report.technicalSourceNotes.flatMap((note) => note.facts).filter(Boolean);
  if (topLevelFacts.length === 0) {
    return finding("technicalAccuracy", 2, "Top-level technical source notes are missing.");
  }
  if (countTechnicalFacts(context.technicalNotes) < 3) {
    return finding("technicalAccuracy", 3, "Technical notes exist but have limited fact support.");
  }
  return finding("technicalAccuracy", 4, "Technical notes preserve visible chart or transit facts.");
}

function collectUserLines(report: EngineSampleReport): string[] {
  if (report.reportType === "natal") {
    return compactLines([
      report.identitySynthesis,
      report.bigThreeSynthesis,
      ...collectPlacementLines(report.sunRead),
      ...collectPlacementLines(report.moonRead),
      ...collectPlacementLines(report.risingRead),
      ...report.personalPlanetReads.flatMap(collectPlacementLines),
      ...report.outerPlanetReads.flatMap(collectPlacementLines),
      ...report.loudHouseReads.flatMap(collectPlacementLines),
      ...report.chartPatterns.flatMap(collectPlacementLines),
      ...report.chartTensions.flatMap(collectPlacementLines),
    ]);
  }

  return compactLines([
    report.dailyGuide,
    report.verbHeadline,
    report.coreQuestion,
    ...report.do,
    ...report.dont,
    ...report.watchFor,
    report.feltTiming,
    report.whyThisIsHappening,
    ...collectInfluenceLines(report.featuredInfluence),
    ...report.shortTermInfluences.flatMap(collectInfluenceLines),
    ...report.longTermInfluences.flatMap(collectInfluenceLines),
  ]);
}

function collectPlacementLines(read: NatalPlacementRead | null): string[] {
  if (!read) return [];
  return [read.hook, read.read, ...read.keywords];
}

function collectInfluenceLines(read: TransitInfluenceRead): string[] {
  return [
    read.title,
    read.plainLanguageLabel,
    read.intensityLabel,
    read.feltTiming,
    read.read,
    ...read.do,
    ...read.dont,
    ...read.watchFor,
  ];
}

function collectShareLines(report: EngineSampleReport): string[] {
  const topLevelLines = report.shareLines.filter((line) => line.isPublicSafe).map((line) => line.text);
  if (report.reportType === "natal") {
    return compactLines([
      ...topLevelLines,
      ...[report.sunRead, report.moonRead, report.risingRead]
        .filter((read): read is NatalPlacementRead => Boolean(read))
        .flatMap((read) => read.shareLines.filter((line) => line.isPublicSafe).map((line) => line.text)),
    ]);
  }

  return compactLines([
    ...topLevelLines,
    ...report.featuredInfluence.shareLines.filter((line) => line.isPublicSafe).map((line) => line.text),
  ]);
}

function collectTechnicalNotes(report: EngineSampleReport): TechnicalNote[] {
  if (report.reportType === "natal") {
    return [
      ...report.technicalSourceNotes,
      ...[report.sunRead, report.moonRead, report.risingRead]
        .filter((read): read is NatalPlacementRead => Boolean(read))
        .flatMap((read) => read.technicalSourceNotes),
      ...report.personalPlanetReads.flatMap((read) => read.technicalSourceNotes),
      ...report.outerPlanetReads.flatMap((read) => read.technicalSourceNotes),
      ...report.loudHouseReads.flatMap((read) => read.technicalSourceNotes),
      ...report.chartPatterns.flatMap((read) => read.technicalSourceNotes),
      ...report.chartTensions.flatMap((read) => read.technicalSourceNotes),
    ];
  }

  return [
    ...report.technicalSourceNotes,
    report.astrologyNote,
    ...report.featuredInfluence.technicalSourceNotes,
    ...report.shortTermInfluences.flatMap((read) => read.technicalSourceNotes),
    ...report.longTermInfluences.flatMap((read) => read.technicalSourceNotes),
  ].filter((note): note is TechnicalNote => Boolean(note));
}

function findPrivateHits(value: unknown, path = "$", hits: string[] = []): string[] {
  if (typeof value === "string") {
    if (looksLikePrivateValue(value)) hits.push(`${path}=${value}`);
    return hits;
  }

  if (!value || typeof value !== "object") return hits;

  if (Array.isArray(value)) {
    value.forEach((item, index) => findPrivateHits(item, `${path}[${index}]`, hits));
    return hits;
  }

  for (const [key, nested] of Object.entries(value)) {
    if (privateKeys.has(key)) hits.push(`${path}.${key}`);
    findPrivateHits(nested, `${path}.${key}`, hits);
  }

  return hits;
}

function looksLikePrivateValue(value: string) {
  if (/\bbirth time is unknown\b/i.test(value) && !/\d/.test(value)) return false;
  return /\b(birth date|birth time|birth place|raw input|coordinates|latitude|longitude)\b/i.test(value);
}

function findPhraseHits(lines: string[], phrases: string[]) {
  const normalizedLines = lines.map((line) => line.toLowerCase());
  return phrases.filter((phrase) => normalizedLines.some((line) => line.includes(phrase)));
}

function findRepeatedLines(lines: string[]) {
  const seen = new Set<string>();
  const repeated = new Set<string>();

  for (const line of lines) {
    const normalized = normalizeLine(line);
    if (normalized.length < 20) continue;
    if (seen.has(normalized)) {
      repeated.add(line);
    } else {
      seen.add(normalized);
    }
  }

  return [...repeated];
}

function countLinesWithWords(lines: string[], words: string[]) {
  return lines.filter((line) => words.some((word) => new RegExp(`\\b${word}\\b`, "i").test(line))).length;
}

function hasAnyPhrase(lines: string[], phrases: string[]) {
  return findPhraseHits(lines, phrases).length > 0;
}

function countTechnicalFacts(notes: TechnicalNote[]) {
  return notes.flatMap((note) => note.facts).filter(Boolean).length;
}

function compactLines(lines: Array<string | null | undefined>) {
  return lines.map((line) => line?.trim()).filter((line): line is string => Boolean(line));
}

function normalizeLine(line: string) {
  return line.toLowerCase().replace(/[^a-z0-9 ]+/g, "").replace(/\s+/g, " ").trim();
}

function finding(
  dimension: EngineEvalDimension,
  score: EngineEvalScore,
  note: string,
  evidence?: string[]
): EngineEvalFinding {
  return {
    dimension,
    score,
    note,
    evidence,
  };
}
