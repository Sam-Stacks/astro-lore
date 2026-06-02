import type { AstrologyContext, PlanetName, RankedTransit } from "@/lib/astro/types";
import { transitSelectionKey } from "@/lib/astro/transitSelectionKey";
import { formatPlainTransitLabel } from "@/lib/lore/transitDisplay";
import type {
  EngineSafetyFlags,
  FullTransitReport,
  InterpretationMeta,
  ShareLine,
  TechnicalNote,
  TransitInfluenceRead,
} from "@/lib/engine/types";

export type BuildNativeTransitReportArgs = {
  context: AstrologyContext;
  selectedTransit?: RankedTransit | null;
  rankedTransits?: readonly RankedTransit[];
  selectedTransitKey?: string | null;
  styleProfileId?: string;
  chartFactsId?: string | null;
  generatedAtISO?: string | null;
};

const shortTermPlanets: readonly PlanetName[] = ["Moon", "Sun", "Mercury", "Venus", "Mars"];
const longTermPlanets: readonly PlanetName[] = ["Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"];

export function buildNativeTransitReport({
  context,
  selectedTransit,
  rankedTransits,
  selectedTransitKey = null,
  styleProfileId = "astro-engine-native",
  chartFactsId,
  generatedAtISO = null,
}: BuildNativeTransitReportArgs): FullTransitReport {
  const selected = selectedTransit ?? rankedTransits?.[0] ?? context.rankedTransits[0] ?? null;
  if (!selected) {
    throw new Error("buildNativeTransitReport requires a selected transit or ranked transit.");
  }

  const safetyFlags = nativeTransitSafetyFlags(context);
  const selectedKey = selectedTransitKey ?? transitSelectionKey(selected);
  const activeTransits = currentActivations({ selectedTransit: selected, rankedTransits, context });
  const listedTransits = activeTransits.filter((transit) => transitSelectionKey(transit) !== transitSelectionKey(selected));
  const { shortTerm, longTerm } = splitTransitsByDuration(listedTransits);
  const featuredInfluence = transitToNativeInfluence({
    transit: selected,
    context,
    safetyFlags,
    id: selectedKey,
    isFeatured: true,
  });
  const dailyGuide = nativeDailyGuide(selected);
  const verbHeadline = nativeVerbHeadline(selected);
  const astrologyNote = buildNativeAstrologyNote({ transit: selected, context, selectedTransitKey: selectedKey });

  return {
    reportType: "transit",
    meta: nativeTransitMeta({
      styleProfileId,
      chartFactsId: chartFactsId === undefined ? context.meta?.chartFactsHash ?? null : chartFactsId,
      generatedAtISO,
      warnings: safetyWarnings(context),
    }),
    dailyGuide,
    verbHeadline,
    coreQuestion: nativeCoreQuestion(selected),
    do: nativeDoItems(selected),
    dont: nativeDontItems(selected),
    watchFor: nativeWatchItems(selected),
    feltTiming: feltTimingLabel(selected),
    featuredInfluence,
    shortTermInfluences: shortTerm.map((transit) =>
      transitToNativeInfluence({ transit, context, safetyFlags })
    ),
    longTermInfluences: longTerm.map((transit) =>
      transitToNativeInfluence({ transit, context, safetyFlags })
    ),
    whyThisIsHappening: nativeWhyThisIsHappening(selected),
    astrologyNote,
    shareLines: [nativeShareLine("native-daily-guide-share", dailyGuideShareText(verbHeadline, dailyGuide), "dailyGuide")],
    technicalSourceNotes: [astrologyNote],
    safetyFlags,
  };
}

function transitToNativeInfluence({
  transit,
  context,
  safetyFlags,
  id = transitSelectionKey(transit),
  isFeatured = false,
}: {
  transit: RankedTransit;
  context: AstrologyContext;
  safetyFlags: EngineSafetyFlags;
  id?: string;
  isFeatured?: boolean;
}): TransitInfluenceRead {
  const plainLanguageLabel = formatPlainTransitLabel(transit);
  const timingLabel = feltTimingLabel(transit);
  const technicalNote = technicalNoteForTransit({ transit, context, id });

  return {
    id,
    transitPlanet: transit.transitPlanet,
    transitSign: transit.transitSign,
    aspect: transit.aspect,
    natalTarget: transit.natalTarget,
    natalTargetSign: transit.natalTargetSign,
    transitHouse: safetyFlags.housesVisible ? transit.transitHouse : null,
    natalHouse: safetyFlags.housesVisible ? transit.natalHouse : null,
    title: `${transit.transitPlanet} in ${transit.transitSign}`,
    plainLanguageLabel,
    intensityLabel: nativeIntensityLabel(transit),
    intensityScore: null,
    feltTiming: timingLabel,
    timing: transit.timing ?? null,
    read: nativeTransitRead({ transit, plainLanguageLabel, timingLabel, isFeatured }),
    do: [],
    dont: [],
    watchFor: [],
    shareLines: [nativeShareLine(`${id}-share`, influenceShareText(plainLanguageLabel, timingLabel), "transit")],
    technicalSourceNotes: [technicalNote],
    safetyFlags,
  };
}

function buildNativeAstrologyNote({
  transit,
  context,
  selectedTransitKey,
}: {
  transit: RankedTransit;
  context: AstrologyContext;
  selectedTransitKey: string;
}): TechnicalNote {
  const facts = [
    `${transit.transitPlanet} ${transit.aspect} ${transit.natalTarget}`,
    `Transit sign: ${transit.transitSign}`,
    transit.natalTargetSign ? `Natal target sign: ${transit.natalTargetSign}` : null,
    housesVisible(context) && typeof transit.transitHouse === "number" ? `Transit house: ${transit.transitHouse}` : null,
    housesVisible(context) && typeof transit.natalHouse === "number" ? `Natal house: ${transit.natalHouse}` : null,
    transit.orbDegrees === null ? null : `Orb: ${transit.orbDegrees}`,
    `Score: ${transit.score}`,
    `Selected transit key: ${selectedTransitKey}`,
  ].filter((fact): fact is string => Boolean(fact));

  return {
    id: "native-selected-transit-astrology-note",
    title: "Astrology note",
    body: `${formatPlainTransitLabel(transit)} is the featured influence for this report.`,
    facts,
    userVisible: true,
  };
}

function technicalNoteForTransit({
  transit,
  context,
  id,
}: {
  transit: RankedTransit;
  context: AstrologyContext;
  id: string;
}): TechnicalNote {
  const facts = [
    `${transit.transitPlanet} ${transit.aspect} ${transit.natalTarget}`,
    `Transit sign: ${transit.transitSign}`,
    transit.natalTargetSign ? `Natal target sign: ${transit.natalTargetSign}` : null,
    housesVisible(context) && typeof transit.transitHouse === "number" ? `Transit house: ${transit.transitHouse}` : null,
    housesVisible(context) && typeof transit.natalHouse === "number" ? `Natal house: ${transit.natalHouse}` : null,
    transit.orbDegrees === null ? null : `Orb: ${transit.orbDegrees}`,
    `Score: ${transit.score}`,
  ].filter((fact): fact is string => Boolean(fact));

  return {
    id: `${id}-technical-note`,
    title: "Transit facts",
    body: `${formatPlainTransitLabel(transit)} is grounded in the current sky and the natal target listed in facts.`,
    facts,
    userVisible: false,
  };
}

function currentActivations({
  selectedTransit,
  rankedTransits,
  context,
}: {
  selectedTransit: RankedTransit;
  rankedTransits?: readonly RankedTransit[];
  context: AstrologyContext;
}) {
  const ranked = rankedTransits && rankedTransits.length > 0 ? rankedTransits : context.rankedTransits;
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
  if (longTermPlanets.includes(transit.transitPlanet)) return true;
  return !shortTermPlanets.includes(transit.transitPlanet);
}

function nativeDailyGuide(transit: RankedTransit) {
  if (isLongTermTransit(transit)) return "Treat today as part of a longer pattern, not a final verdict.";
  if (transit.transitPlanet === "Mars") return "Use today for one clean move, then let the signal settle.";
  if (transit.transitPlanet === "Moon") return "Notice the first reaction before you make it the whole story.";
  return "Use today to notice the signal before you decide what it means.";
}

function nativeVerbHeadline(transit: RankedTransit) {
  if (isLongTermTransit(transit)) return "Play the long arc.";
  if (transit.transitPlanet === "Mars") return "Move once, then wait.";
  if (transit.transitPlanet === "Moon") return "Notice before reacting.";
  return "Check the signal first.";
}

function nativeCoreQuestion(transit: RankedTransit) {
  if (isLongTermTransit(transit)) return "What is changing slowly enough that you do not need to force the answer today?";
  if (transit.transitPlanet === "Mars") return "Am I seeing the signal clearly, or reacting to pressure?";
  return "What becomes clearer if I pause before naming the story?";
}

function nativeDoItems(transit: RankedTransit) {
  if (isLongTermTransit(transit)) {
    return ["track the pattern", "move slower than the pressure", "notice what keeps repeating"];
  }
  if (transit.transitPlanet === "Mars") {
    return ["make one clean move", "ask one direct question", "separate signal from urgency"];
  }
  return ["notice the pattern", "check the facts", "choose the smallest clear next step"];
}

function nativeDontItems(transit: RankedTransit) {
  if (isLongTermTransit(transit)) {
    return ["force a final answer", "treat one day as the whole story", "rush the slow change"];
  }
  return ["turn pressure into proof", "make one reply the whole story", "answer before the signal is clear"];
}

function nativeWatchItems(transit: RankedTransit) {
  if (isLongTermTransit(transit)) {
    return ["the same pressure returning", "what feels outdated but familiar", "the answer that gets clearer over time"];
  }
  return ["the same signal repeating", "your body reacting before your words catch up", "what stays true after a pause"];
}

function nativeWhyThisIsHappening(transit: RankedTransit) {
  const plainLanguageLabel = formatPlainTransitLabel(transit);
  return `${plainLanguageLabel} is active in the current sky, so today's signal is tied to your ${targetLabel(
    transit
  )} pattern.`;
}

function nativeTransitRead({
  transit,
  plainLanguageLabel,
  timingLabel,
  isFeatured,
}: {
  transit: RankedTransit;
  plainLanguageLabel: string;
  timingLabel: string;
  isFeatured: boolean;
}) {
  if (isFeatured && isLongTermTransit(transit)) {
    return `${plainLanguageLabel} is moving through a longer pattern. Let the shape change before you name it.`;
  }
  if (isFeatured) {
    return `${plainLanguageLabel} is ${timingLabel}. Use it as a signal to act cleanly, not a reason to force the whole answer.`;
  }
  return `${plainLanguageLabel} is ${timingLabel}. Notice the signal without making it the whole story.`;
}

function feltTimingLabel(transit: RankedTransit) {
  const timing = transit.timing;
  if (!timing) return isLongTermTransit(transit) ? "long arc" : "active now";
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

function nativeIntensityLabel(transit: RankedTransit) {
  if (isLongTermTransit(transit)) return "slow pressure";
  if (transit.transitPlanet === "Moon") return "quick signal";
  if (transit.score >= 80) return "loud";
  if (transit.score >= 55) return "noticeable";
  return "background signal";
}

function dailyGuideShareText(verbHeadline: string, dailyGuide: string) {
  return `${verbHeadline.replace(/[.!?]$/, "")}: ${dailyGuide}`;
}

function influenceShareText(plainLanguageLabel: string, timingLabel: string) {
  return `${plainLanguageLabel} is ${timingLabel}.`;
}

function nativeShareLine(id: string, text: string, source: string): ShareLine {
  return {
    id,
    text,
    surface: "any",
    isPublicSafe: true,
    source,
  };
}

function nativeTransitSafetyFlags(context: AstrologyContext): EngineSafetyFlags {
  const reliableHouses = housesVisible(context);
  return {
    birthTimeKnown: context.precision.birthTimeKnown,
    housesKnown: reliableHouses,
    risingVisible: reliableHouses && Boolean(context.natal.risingSign),
    housesVisible: reliableHouses,
    shareSafe: true,
    privateBirthDataExcluded: true,
    fallbackUsed: false,
  };
}

function nativeTransitMeta({
  styleProfileId,
  chartFactsId,
  generatedAtISO,
  warnings,
}: {
  styleProfileId: string;
  chartFactsId: string | null;
  generatedAtISO: string | null;
  warnings: string[];
}): InterpretationMeta {
  return {
    contractVersion: "1",
    producedBy: "astro-engine",
    styleProfileId,
    model: null,
    chartFactsId,
    generatedAtISO,
    warnings,
  };
}

function targetLabel(transit: RankedTransit) {
  if (transit.natalTarget === "Ascendant") return "Rising";
  return transit.natalTarget;
}

function safetyWarnings(context: AstrologyContext) {
  return context.precision.note ? [context.precision.note] : [];
}

function housesVisible(context: AstrologyContext) {
  return context.natal.housesKnown && context.precision.birthTimeKnown && context.precision.housesReliable;
}
