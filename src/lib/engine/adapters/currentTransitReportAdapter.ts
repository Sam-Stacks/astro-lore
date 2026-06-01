import type { AstrologyContext, PlanetName, RankedTransit } from "@/lib/astro/types";
import { transitSelectionKey } from "@/lib/astro/transitSelectionKey";
import { formatHouse } from "@/lib/lore/deriveLorePins";
import { cleanStoryLanguage } from "@/lib/lore/displayLanguage";
import {
  formatPlainTransitLabel,
  translateTransitPhrases,
} from "@/lib/lore/transitDisplay";
import type { AstroLoreReport } from "@/lib/lore/types";
import type {
  EngineSafetyFlags,
  FullTransitReport,
  InterpretationMeta,
  ShareLine,
  TechnicalNote,
  TransitInfluenceRead,
} from "@/lib/engine/types";

const SHORT_TERM_PLANETS: readonly PlanetName[] = ["Moon", "Sun", "Mercury", "Venus", "Mars"];
const LONG_TERM_PLANETS: readonly PlanetName[] = ["Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"];

export type BuildCurrentFullTransitReportArgs = {
  report: AstroLoreReport;
  context: AstrologyContext;
  selectedTransit: RankedTransit;
  styleProfileId?: string;
  chartFactsId?: string | null;
  generatedAtISO?: string | null;
};

export function buildCurrentFullTransitReport({
  report,
  context,
  selectedTransit,
  styleProfileId = "astro-lore",
  chartFactsId = null,
  generatedAtISO = null,
}: BuildCurrentFullTransitReportArgs): FullTransitReport {
  const safetyFlags = transitSafetyFlags(context, report);
  const activeTransits = currentActivations(context, selectedTransit);
  const listedTransits = activeTransits.filter(
    (transit) => transitSelectionKey(transit) !== transitSelectionKey(selectedTransit)
  );
  const { shortTerm, longTerm } = splitTransitsByDuration(listedTransits);
  const dailyGuide = dailyGuideText(report, activeTransits);
  const verbHeadline = guideHeadline(report, dailyGuide, activeTransits);
  const doItems = goodForListItems(report, activeTransits);
  const dontItems = report.discernmentGuide.spiralingIf.map((item) => todayText(item, activeTransits));
  const watchItems = report.discernmentGuide.trustIntuitionIf.map((item) => todayText(item, activeTransits));
  const featuredInfluence = transitToInfluenceRead({
    transit: selectedTransit,
    context,
    safetyFlags,
    read: report.oneLineSummary,
  });
  const astrologyNote = buildAstrologyNote({ report, context, selectedTransit });

  return {
    reportType: "transit",
    meta: engineMeta({
      styleProfileId,
      chartFactsId,
      generatedAtISO,
      model: null,
      warnings: safetyWarnings(context, report),
    }),
    dailyGuide,
    verbHeadline,
    coreQuestion: cleanStoryLanguage(report.astrologyBreakdown.coreQuestion).trim() || null,
    do: doItems,
    dont: dontItems,
    watchFor: watchItems,
    feltTiming: selectedTransit.timing ? feltTimingLabel(selectedTransit.timing) : report.howLongThisLasts,
    featuredInfluence,
    shortTermInfluences: shortTerm.map((transit) =>
      transitToInfluenceRead({ transit, context, safetyFlags })
    ),
    longTermInfluences: longTerm.map((transit) =>
      transitToInfluenceRead({ transit, context, safetyFlags })
    ),
    whyThisIsHappening: userFacingTodayText(report.whyThisIsShowingUp, activeTransits),
    astrologyNote,
    shareLines: [
      shareLine("daily-guide-share", dailyGuideShareText({ dailyGuide, verbHeadline }), "dailyGuide"),
    ],
    technicalSourceNotes: astrologyNote ? [astrologyNote] : [],
    safetyFlags,
  };
}

function transitToInfluenceRead({
  transit,
  context,
  safetyFlags,
  read,
  doItems,
  dontItems,
  watchItems,
}: {
  transit: RankedTransit;
  context: AstrologyContext;
  safetyFlags: EngineSafetyFlags;
  read?: string;
  doItems?: string[];
  dontItems?: string[];
  watchItems?: string[];
}): TransitInfluenceRead {
  const plainLanguageLabel = formatPlainTransitLabel(transit);
  const timingLabel = transit.timing ? feltTimingLabel(transit.timing) : "active now";
  const technicalNote = technicalNoteForTransit({ transit, context, body: read ?? plainLanguageLabel });
  const userRead = userFacingTodayText(read ?? `${plainLanguageLabel} is ${timingLabel}.`, [transit]);

  return {
    id: transitSelectionKey(transit),
    transitPlanet: transit.transitPlanet,
    transitSign: transit.transitSign,
    aspect: transit.aspect,
    natalTarget: transit.natalTarget,
    natalTargetSign: transit.natalTargetSign,
    transitHouse: safetyFlags.housesVisible ? transit.transitHouse : null,
    natalHouse: safetyFlags.housesVisible ? transit.natalHouse : null,
    title: `${transit.transitPlanet} in ${transit.transitSign}`,
    plainLanguageLabel,
    intensityLabel: intensityLabel(transit.score),
    intensityScore: transit.score,
    feltTiming: timingLabel,
    timing: transit.timing ?? null,
    read: userRead,
    do: doItems ?? [],
    dont: dontItems ?? [],
    watchFor: watchItems ?? [],
    shareLines: [shareLine(`${transitSelectionKey(transit)}-share`, influenceShareText(plainLanguageLabel, timingLabel), "transit")],
    technicalSourceNotes: [technicalNote],
    safetyFlags,
  };
}

function buildAstrologyNote({
  report,
  context,
  selectedTransit,
}: {
  report: AstroLoreReport;
  context: AstrologyContext;
  selectedTransit: RankedTransit;
}): TechnicalNote {
  const housesVisible = knownHouses(context);
  const facts = [
    report.astrologyBreakdown.transit,
    report.astrologyBreakdown.natalActivation,
    housesVisible ? report.astrologyBreakdown.houseArea : null,
    report.astrologyBreakdown.aspectMeaning,
    report.astrologyBreakdown.theme,
    `Score: ${selectedTransit.score}`,
  ].filter((fact): fact is string => Boolean(fact));

  return {
    id: "selected-transit-astrology-note",
    title: "Astrology note",
    body: [report.currentSky, report.whyThisIsShowingUp].filter(Boolean).join("\n\n"),
    facts,
    userVisible: true,
  };
}

function technicalNoteForTransit({
  transit,
  context,
  body,
}: {
  transit: RankedTransit;
  context: AstrologyContext;
  body: string;
}): TechnicalNote {
  const facts = [
    `${transit.transitPlanet} ${transit.aspect} ${transit.natalTarget}`,
    transit.natalTargetSign ? `Natal target sign: ${transit.natalTargetSign}` : null,
    knownHouses(context) && typeof transit.transitHouse === "number"
      ? `Transit house: ${formatHouse(transit.transitHouse)}`
      : null,
    knownHouses(context) && typeof transit.natalHouse === "number"
      ? `Natal house: ${formatHouse(transit.natalHouse)}`
      : null,
    `Score: ${transit.score}`,
  ].filter((fact): fact is string => Boolean(fact));

  return {
    id: `${transitSelectionKey(transit)}-technical-note`,
    title: "Transit facts",
    body,
    facts,
    userVisible: false,
  };
}

function currentActivations(context: AstrologyContext, selectedTransit: RankedTransit) {
  const ranked = context.rankedTransits.length > 0 ? context.rankedTransits : [selectedTransit];
  const seen = new Set<string>();
  return [selectedTransit, ...ranked].filter((transit) => {
    const key = transitSelectionKey(transit);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function splitTransitsByDuration(transits: RankedTransit[]) {
  return transits.reduce(
    (groups, transit) => {
      if (isLongTermTransit(transit)) {
        groups.longTerm.push(transit);
      } else {
        groups.shortTerm.push(transit);
      }
      return groups;
    },
    { shortTerm: [] as RankedTransit[], longTerm: [] as RankedTransit[] }
  );
}

function isLongTermTransit(transit: RankedTransit) {
  if (transit.timing) return transit.timing.isLongWave;
  if (LONG_TERM_PLANETS.includes(transit.transitPlanet)) return true;
  return !SHORT_TERM_PLANETS.includes(transit.transitPlanet);
}

function dailyGuideText(report: AstroLoreReport, transits: RankedTransit[]) {
  const move = todayText(report.theMove, transits).trim();
  if (/ask one clear question/i.test(move)) return "Use today for one clean question, not a final verdict.";
  if (/signal repeat/i.test(move)) return "Let the pattern repeat before you decide.";
  if (/hold/i.test(move)) return "Keep big conclusions on a delay.";
  if (/wait/i.test(move)) return "Let the signal repeat before you act on it.";
  if (/move/i.test(move)) return "Move directly, but keep the verdict open.";
  if (/notice/i.test(move)) return "Good day for noticing the pattern before reacting to it.";
  if (move) return ensureSentence(sentenceCase(move));
  return ensureSentence(sentenceCase(todayText(report.oneLineSummary, transits)));
}

function guideHeadline(report: AstroLoreReport, dailyGuide: string, transits: RankedTransit[]) {
  const move = todayText(report.theMove, transits).trim();
  if (/ask one clear question/i.test(move)) return "Ask once, then wait.";
  if (/signal repeat/i.test(move)) return "Give it time.";
  if (/hold|wait/i.test(move)) return "Hold the big text.";
  if (/move/i.test(move)) return "Move cleanly.";
  if (/notice/i.test(move)) return "Notice before reacting.";
  const firstSentence = dailyGuide.split(/[.!?]/)[0]?.trim();
  if (firstSentence && firstSentence.length <= 56) return ensureSentence(firstSentence);
  return "Check the signal first.";
}

function goodForListItems(report: AstroLoreReport, transits: RankedTransit[]) {
  const move = todayText(report.theMove, transits);
  if (/ask one clear question/i.test(move)) {
    return ["asking directly", "checking the signal", "slowing the reaction down"];
  }
  if (/move/i.test(move)) {
    return ["planning the next small move", "using pressure cleanly", "leaving the final verdict open"];
  }
  if (/hold|wait/i.test(move)) {
    return ["letting the signal repeat", "keeping big conclusions on delay", "checking what actually changes"];
  }
  if (/signal repeat/i.test(move)) {
    return ["watching the pattern twice", "leaving the verdict open", "moving slower than the pressure"];
  }
  if (/notice/i.test(move)) {
    return ["tracking the pattern", "slowing the reaction down", "separating signal from noise"];
  }
  return [todayText(report.theMove, transits)].filter(Boolean);
}

function feltTimingLabel(timing: NonNullable<RankedTransit["timing"]>) {
  if (timing.isLongWave) return "long arc";
  const start = Date.parse(timing.activeFrom);
  const end = timing.activeTo ? Date.parse(timing.activeTo) : NaN;
  if (Number.isFinite(start) && Number.isFinite(end)) {
    const days = Math.abs(end - start) / 86_400_000;
    if (days <= 14) return "building now";
    if (days <= 45) return "active for weeks";
    return "active for months";
  }
  if (timing.peakWindows?.length || timing.exactHitDates.length) return "peaks this week";
  return "active now";
}

function intensityLabel(score: number) {
  if (score <= 30) return "background hum";
  if (score <= 60) return "worth noticing";
  if (score <= 80) return "loud";
  return "unmissable";
}

function shareLine(id: string, text: string, source: string): ShareLine {
  return {
    id,
    text,
    surface: "any",
    isPublicSafe: true,
    source,
  };
}

function dailyGuideShareText({
  dailyGuide,
  verbHeadline,
}: {
  dailyGuide: string;
  verbHeadline: string;
}) {
  if (/one clean question/i.test(dailyGuide)) {
    return "One clean question, then let the day answer.";
  }
  if (/big conclusions/i.test(dailyGuide)) {
    return "Keep the conclusion on delay until the signal repeats.";
  }
  return `${verbHeadline.replace(/[.!?]$/, "")}: ${dailyGuide}`;
}

function influenceShareText(plainLanguageLabel: string, timingLabel: string) {
  return `${plainLanguageLabel} - ${timingLabel}.`;
}

function transitSafetyFlags(context: AstrologyContext, report: AstroLoreReport): EngineSafetyFlags {
  const housesKnown = knownHouses(context);
  return {
    birthTimeKnown: context.precision.birthTimeKnown,
    housesKnown,
    risingVisible: housesKnown && Boolean(context.natal.risingSign),
    housesVisible: housesKnown,
    shareSafe: true,
    privateBirthDataExcluded: true,
    fallbackUsed: report.isFallback,
  };
}

function engineMeta({
  styleProfileId,
  chartFactsId,
  generatedAtISO,
  model,
  warnings,
}: {
  styleProfileId: string;
  chartFactsId: string | null;
  generatedAtISO: string | null;
  model: string | null;
  warnings: string[];
}): InterpretationMeta {
  return {
    contractVersion: "1",
    producedBy: "astro-engine",
    styleProfileId,
    model,
    chartFactsId,
    generatedAtISO,
    warnings,
  };
}

function safetyWarnings(context: AstrologyContext, report: AstroLoreReport) {
  return [context.precision.note, report.precisionNote].filter((value): value is string => Boolean(value));
}

function knownHouses(context: AstrologyContext) {
  return context.natal.housesKnown && context.precision.birthTimeKnown;
}

function todayText(text: string, transits: RankedTransit[]) {
  return translateTransitPhrases(cleanStoryLanguage(text), transits);
}

function userFacingTodayText(text: string, transits: RankedTransit[]) {
  return stripUserFacingJargon(todayText(text, transits));
}

function stripUserFacingJargon(text: string) {
  return text
    .replace(/\bnatal\s+/gi, "chart ")
    .replace(/\btransit\s+/gi, "")
    .replace(/\bactivation\b/gi, "influence")
    .replace(/\bscore\b/gi, "weight")
    .replace(/\borb\b/gi, "distance");
}

function sentenceCase(text: string) {
  return text ? `${text.charAt(0).toUpperCase()}${text.slice(1)}` : text;
}

function ensureSentence(text: string) {
  const trimmed = text.trim();
  if (!trimmed) return "Use today to notice the signal before you react.";
  return /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}
