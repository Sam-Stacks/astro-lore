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
  const dailyGuide = nativeDailyGuide(selected, context);
  const verbHeadline = nativeVerbHeadline(selected, context);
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
    coreQuestion: nativeCoreQuestion(selected, context),
    do: nativeDoItems(selected, context),
    dont: nativeDontItems(selected, context),
    watchFor: nativeWatchItems(selected, context),
    feltTiming: feltTimingLabel(selected),
    featuredInfluence,
    shortTermInfluences: shortTerm.map((transit) =>
      transitToNativeInfluence({ transit, context, safetyFlags })
    ),
    longTermInfluences: longTerm.map((transit) =>
      transitToNativeInfluence({ transit, context, safetyFlags })
    ),
    whyThisIsHappening: nativeWhyThisIsHappening(selected, context),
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
    read: nativeTransitRead({ transit, context, plainLanguageLabel, timingLabel, isFeatured }),
    do: nativeInfluenceDoItems(transit, context),
    dont: nativeInfluenceDontItems(transit, context),
    watchFor: nativeInfluenceWatchItems(transit, context),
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

function nativeDailyGuide(transit: RankedTransit, context: AstrologyContext) {
  const label = formatPlainTransitLabel(transit);
  const area = reliableLifeArea(transit, context);
  const areaClause = area ? ` through ${area}` : "";
  if (isLongTermTransit(transit)) {
    return `${label} is slow background weather${areaClause}; track what keeps repeating before you name the change.`;
  }
  if (transit.transitPlanet === "Mars") {
    return `${label} asks for one direct move${areaClause}, then let the response prove itself.`;
  }
  if (transit.transitPlanet === "Moon") {
    return `${label} brings a quick first reaction${areaClause}; name it before you build a whole story around it.`;
  }
  return `${label} highlights ${targetTheme(transit)}${areaClause}; test the pattern before you decide what it means.`;
}

function nativeVerbHeadline(transit: RankedTransit, context: AstrologyContext) {
  const target = targetLabel(transit);
  const area = reliableLifeArea(transit, context);
  if (isLongTermTransit(transit)) return area ? `Track the slow ${target} change in ${area}.` : `Track the slow ${target} change.`;
  if (transit.transitPlanet === "Mars") return area ? `Act directly around ${target} in ${area}.` : `Act directly around ${target}.`;
  if (transit.transitPlanet === "Moon") return area ? `Name the first ${target} reaction in ${area}.` : `Name the first ${target} reaction.`;
  return area ? `Test the ${target} pattern in ${area}.` : `Test the ${target} pattern.`;
}

function nativeCoreQuestion(transit: RankedTransit, context: AstrologyContext) {
  const area = reliableLifeArea(transit, context);
  const areaClause = area ? ` around ${area}` : "";
  if (isLongTermTransit(transit)) {
    return `What keeps changing in your ${targetTheme(transit)}${areaClause}, even when one day looks quiet?`;
  }
  if (transit.transitPlanet === "Mars") {
    return `Where is urgency trying to make the ${targetLabel(transit)} decision for you${areaClause}?`;
  }
  return `What becomes clearer in your ${targetTheme(transit)}${areaClause} after you wait for repeated behavior?`;
}

function nativeDoItems(transit: RankedTransit, context: AstrologyContext) {
  const area = reliableLifeArea(transit, context);
  if (isLongTermTransit(transit)) {
    return compact([
      `track the ${targetLabel(transit)} pattern over time`,
      area ? `make one small adjustment in ${area}` : "make one small adjustment you can sustain",
      "write down what keeps repeating before you rename the whole story",
    ]);
  }
  if (transit.transitPlanet === "Mars") {
    return compact([
      `make one direct request around ${targetLabel(transit)}`,
      area ? `protect one choice in ${area} that keeps the day workable` : "let the response prove itself before acting again",
      "wait for behavior to repeat before you call it clarity",
    ]);
  }
  return compact([
    `name what this brings up around ${targetLabel(transit)}`,
    area ? `test it in ${area}` : "check it against what actually happens twice",
    "choose the smallest clear next step",
  ]);
}

function nativeDontItems(transit: RankedTransit, context: AstrologyContext) {
  const area = reliableLifeArea(transit, context);
  if (isLongTermTransit(transit)) {
    return compact([
      "force a final answer from one day",
      area ? `treat one ${area} disruption as the whole pattern` : "treat one disruption as the whole pattern",
      "rush the slow change because it is uncomfortable",
    ]);
  }
  return compact([
    "confuse urgency with truth",
    "treat one intense moment as proof",
    area ? `let one disruption in ${area} decide the whole day` : "answer before the pattern repeats",
  ]);
}

function nativeWatchItems(transit: RankedTransit, context: AstrologyContext) {
  const area = reliableLifeArea(transit, context);
  if (isLongTermTransit(transit)) {
    return compact([
      `the same ${targetLabel(transit)} theme returning`,
      area ? `what keeps shifting in ${area}` : "what feels outdated but familiar",
      "the answer that gets clearer over time",
    ]);
  }
  return compact([
    "the pattern that repeats after the first intense moment",
    `how the ${targetTheme(transit)} theme responds after the first reaction`,
    area ? `what stays true in ${area} after the first wave passes` : "what stays true after the first wave passes",
  ]);
}

function nativeInfluenceDoItems(transit: RankedTransit, context: AstrologyContext) {
  const area = reliableLifeArea(transit, context);
  if (isLongTermTransit(transit)) {
    return compact([
      `mark the next ${targetLabel(transit)} shift you can actually verify`,
      area ? `change one repeatable habit in ${area}` : "change one repeatable habit instead of the whole story",
    ]);
  }
  if (transit.transitPlanet === "Mars") {
    return compact([
      `ask one direct question before acting on ${targetLabel(transit)}`,
      area ? `keep the next step practical inside ${area}` : "keep the next step practical",
    ]);
  }
  return compact([
    `name the first reaction around ${targetLabel(transit)}`,
    area ? `compare it with what happens in ${area}` : "compare it with what happens twice",
  ]);
}

function nativeInfluenceDontItems(transit: RankedTransit, context: AstrologyContext) {
  const area = reliableLifeArea(transit, context);
  if (isLongTermTransit(transit)) {
    return compact([
      "rename your whole life from one hard day",
      area ? `overcorrect every part of ${area}` : "overcorrect before the pattern is clear",
    ]);
  }
  if (transit.transitPlanet === "Mars") {
    return compact([
      "let urgency choose the timing",
      area ? `turn one messy moment in ${area} into a verdict` : "turn one messy moment into a verdict",
    ]);
  }
  return compact([
    "make the first reaction the final answer",
    area ? `treat one moment in ${area} as proof` : "treat one moment as proof",
  ]);
}

function nativeInfluenceWatchItems(transit: RankedTransit, context: AstrologyContext) {
  const area = reliableLifeArea(transit, context);
  if (isLongTermTransit(transit)) {
    return compact([
      `where the ${targetLabel(transit)} story keeps changing shape`,
      area ? `the part of ${area} that asks for a slower edit` : "the old answer that no longer fits",
    ]);
  }
  if (transit.transitPlanet === "Mars") {
    return compact([
      "repeated behavior, not one intense moment",
      area ? `the practical consequence inside ${area}` : "the response after your direct ask",
    ]);
  }
  return compact([
    "what repeats after the first reaction",
    area ? `what gets clearer inside ${area}` : "what gets clearer after the first wave",
  ]);
}

function nativeWhyThisIsHappening(transit: RankedTransit, context: AstrologyContext) {
  const plainLanguageLabel = formatPlainTransitLabel(transit);
  const area = reliableLifeArea(transit, context);
  return `${plainLanguageLabel} is active in the current sky, so today's read is tied to your ${targetTheme(transit)}${
    area ? ` in ${area}` : ""
  }.`;
}

function nativeTransitRead({
  transit,
  context,
  plainLanguageLabel,
  timingLabel,
  isFeatured,
}: {
  transit: RankedTransit;
  context: AstrologyContext;
  plainLanguageLabel: string;
  timingLabel: string;
  isFeatured: boolean;
}) {
  const area = reliableLifeArea(transit, context);
  const areaSentence = area ? ` This is most useful when you apply it to ${area}.` : "";
  if (isFeatured && isLongTermTransit(transit)) {
    return `${plainLanguageLabel} is moving through a longer ${targetLabel(transit)} pattern. Let the shape change before you name it.${areaSentence}`;
  }
  if (isFeatured) {
    return `${plainLanguageLabel} is ${timingLabel}. Make the direct move that matches your ${targetTheme(
      transit
    )}, then let the response show you what is real.${areaSentence}`;
  }
  return `${plainLanguageLabel} is ${timingLabel}. Let repeated behavior matter more than the first spike.${areaSentence}`;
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
  if (isLongTermTransit(transit)) return "slow background shift";
  if (transit.transitPlanet === "Moon") return "quick first reaction";
  if (transit.score >= 80) return "loud";
  if (transit.score >= 55) return "noticeable";
  return "background pattern";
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

function targetTheme(transit: RankedTransit) {
  const themes: Record<PlanetName | "Ascendant", string> = {
    Sun: "identity and agency",
    Moon: "emotional instinct",
    Mercury: "thinking and language",
    Venus: "desire and reciprocity",
    Mars: "action and boundaries",
    Jupiter: "growth and trust",
    Saturn: "structure and responsibility",
    Uranus: "change and independence",
    Neptune: "longing and intuition",
    Pluto: "power and control",
    Ascendant: "visibility and first reactions",
  };
  return themes[transit.natalTarget];
}

function reliableLifeArea(transit: RankedTransit, context: AstrologyContext) {
  if (!housesVisible(context)) return null;
  const house = typeof transit.natalHouse === "number" ? transit.natalHouse : transit.transitHouse;
  if (typeof house !== "number") return null;
  return lifeAreaForHouse(house);
}

function lifeAreaForHouse(house: number) {
  const areas: Record<number, string> = {
    1: "identity and first impressions",
    2: "money and self-worth",
    3: "texts and local conversations",
    4: "home and private life",
    5: "desire, creativity, and being seen",
    6: "routines, work habits, and body care",
    7: "one-on-one relationships",
    8: "trust, shared stakes, and private fears",
    9: "beliefs, learning, and distance",
    10: "reputation and public direction",
    11: "friends, audience, and belonging",
    12: "privacy, recovery, and hidden loops",
  };
  return areas[house] ?? "the life area this transit is activating";
}

function compact(values: Array<string | null>) {
  return values.filter((value): value is string => Boolean(value));
}

function safetyWarnings(context: AstrologyContext) {
  return context.precision.note ? [context.precision.note] : [];
}

function housesVisible(context: AstrologyContext) {
  return context.natal.housesKnown && context.precision.birthTimeKnown && context.precision.housesReliable;
}
