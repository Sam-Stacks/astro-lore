import type { AstrologyContext, PlanetName, ZodiacSign } from "@/lib/astro/types";
import { deriveNatalPins, type NatalPin } from "@/lib/lore/deriveNatalPins";
import type {
  EngineSafetyFlags,
  FullNatalReport,
  InterpretationMeta,
  NatalPlacementRead,
  ShareLine,
  TechnicalNote,
} from "@/lib/engine/types";

export type BuildNativeNatalReportArgs = {
  context: AstrologyContext;
  styleProfileId?: string;
  chartFactsId?: string | null;
  generatedAtISO?: string | null;
};

const personalPlanets: readonly PlanetName[] = ["Mercury", "Venus", "Mars"];
const outerPlanets: readonly PlanetName[] = ["Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"];

export function buildNativeNatalReport({
  context,
  styleProfileId = "astro-engine-native",
  chartFactsId,
  generatedAtISO = null,
}: BuildNativeNatalReportArgs): FullNatalReport {
  const safetyFlags = nativeNatalSafetyFlags(context);
  const pins = deriveNatalPins(context);
  const reads = pins.map((pin) => natalPinToNativeRead(pin, safetyFlags));
  const sunRead = reads.find((read) => read.placementType === "sun") ?? null;
  const moonRead = reads.find((read) => read.placementType === "moon") ?? null;
  const risingRead = safetyFlags.risingVisible
    ? reads.find((read) => read.placementType === "rising") ?? null
    : null;
  const personalPlanetReads = readsForPlanets(reads, personalPlanets);
  const outerPlanetReads = readsForPlanets(reads, outerPlanets);
  const loudHouseReads = safetyFlags.housesVisible
    ? reads.filter((read) => read.placementType === "loud_house")
    : [];
  const visibleReads = [
    sunRead,
    moonRead,
    risingRead,
    ...personalPlanetReads,
    ...outerPlanetReads,
    ...loudHouseReads,
  ].filter((read): read is NatalPlacementRead => Boolean(read));

  return {
    reportType: "natal",
    meta: nativeNatalMeta({
      styleProfileId,
      chartFactsId: chartFactsId === undefined ? context.meta?.chartFactsHash ?? null : chartFactsId,
      generatedAtISO,
      warnings: safetyWarnings(context),
    }),
    identitySynthesis: nativeIdentitySynthesis({ sunRead, moonRead, risingRead }),
    bigThreeSynthesis: nativeBigThreeSynthesis({ sunRead, moonRead, risingRead }),
    sunRead,
    moonRead,
    risingRead,
    personalPlanetReads,
    outerPlanetReads,
    loudHouseReads,
    chartPatterns: [],
    chartTensions: [],
    shareLines: nativeReportShareLines({ sunRead, moonRead, risingRead }),
    technicalSourceNotes: visibleReads.flatMap((read) => read.technicalSourceNotes),
    safetyFlags,
  };
}

function natalPinToNativeRead(pin: NatalPin, safetyFlags: EngineSafetyFlags): NatalPlacementRead {
  const placementType = nativePlacementType(pin);
  const house = safetyFlags.housesVisible ? pin.house ?? null : null;
  const sign = zodiacSignOrNull(pin.sign);
  const facts = [
    pin.title,
    sign ? `Sign: ${sign}` : null,
    typeof house === "number" ? `House: ${house}` : null,
    `Group: ${pin.group}`,
  ].filter((fact): fact is string => Boolean(fact));

  return {
    id: `native-${pin.id}`,
    placementType,
    planet: pin.planet ?? null,
    sign,
    house,
    retrograde: null,
    title: pin.title,
    hook: pin.shortLabel,
    read: pin.detailText,
    keywords: pin.tags,
    shareLines: [nativeShareLineForPin(pin)],
    technicalSourceNotes: [technicalNoteForPin(pin, facts)],
    safetyFlags,
  };
}

function nativePlacementType(pin: NatalPin): NatalPlacementRead["placementType"] {
  if (pin.visualVariant === "rising") return "rising";
  if (pin.visualVariant === "house") return "loud_house";
  if (pin.planet === "Sun") return "sun";
  if (pin.planet === "Moon") return "moon";
  if (pin.group === "Personal Planets") return "personal_planet";
  if (pin.group === "Social / Outer Planets") return "outer_planet";
  return "chart_pattern";
}

function technicalNoteForPin(pin: NatalPin, facts: string[]): TechnicalNote {
  return {
    id: `native-${pin.id}-source`,
    title: "Chart facts",
    body: facts.join(" · "),
    facts,
    userVisible: true,
  };
}

function nativeShareLineForPin(pin: NatalPin): ShareLine {
  return {
    id: `native-${pin.id}-share`,
    text: `${pin.title}: ${pin.shortLabel}`,
    surface: "any",
    isPublicSafe: true,
    source: `native-${pin.id}`,
  };
}

function nativeReportShareLines({
  sunRead,
  moonRead,
  risingRead,
}: {
  sunRead: NatalPlacementRead | null;
  moonRead: NatalPlacementRead | null;
  risingRead: NatalPlacementRead | null;
}): ShareLine[] {
  const titles = [sunRead?.title, moonRead?.title, risingRead?.title].filter((title): title is string =>
    Boolean(title)
  );
  const bestHook = [sunRead?.hook, moonRead?.hook, risingRead?.hook].find((hook): hook is string => Boolean(hook));
  if (titles.length === 0 && !bestHook) return [];

  return [
    {
      id: "native-big-three-share",
      text: bestHook ? `${bestHook} ${titles.join(" / ")}.` : `Big Three: ${titles.join(" / ")}.`,
      surface: "any",
      isPublicSafe: true,
      source: "bigThreeSynthesis",
    },
  ];
}

function nativeNatalSafetyFlags(context: AstrologyContext): EngineSafetyFlags {
  const housesKnown = context.natal.housesKnown && context.precision.birthTimeKnown && context.precision.housesReliable;
  return {
    birthTimeKnown: context.precision.birthTimeKnown,
    housesKnown,
    risingVisible: housesKnown && Boolean(context.natal.risingSign),
    housesVisible: housesKnown,
    shareSafe: true,
    privateBirthDataExcluded: true,
    fallbackUsed: false,
  };
}

function nativeNatalMeta({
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

function readsForPlanets(reads: NatalPlacementRead[], planets: readonly PlanetName[]) {
  return reads.filter((read) => read.planet && planets.includes(read.planet));
}

function safetyWarnings(context: AstrologyContext) {
  return context.precision.note ? [context.precision.note] : [];
}

function nativeIdentitySynthesis({
  sunRead,
  moonRead,
  risingRead,
}: {
  sunRead: NatalPlacementRead | null;
  moonRead: NatalPlacementRead | null;
  risingRead: NatalPlacementRead | null;
}) {
  const parts = [
    sunRead?.hook ? leadFragmentForHook(sunRead.hook) : null,
    moonRead?.hook ? feelingFragmentForHook(moonRead.hook) : null,
    risingRead?.hook ? `and ${risingFragmentForHook(risingRead.hook)}` : null,
  ].filter(Boolean);
  return parts.length > 0
    ? ensureSentence(parts.join(", "))
    : "Your fixed pattern has enough signal to read, even before the daily weather arrives.";
}

function nativeBigThreeSynthesis({
  sunRead,
  moonRead,
  risingRead,
}: {
  sunRead: NatalPlacementRead | null;
  moonRead: NatalPlacementRead | null;
  risingRead: NatalPlacementRead | null;
}) {
  const parts = [
    sunRead?.sign ? `lead with ${toneForSign(sunRead.sign)}` : null,
    moonRead?.sign ? `feel with ${toneForSign(moonRead.sign)}` : null,
    risingRead?.sign ? `meet people through ${toneForSign(risingRead.sign)}` : null,
  ].filter(Boolean);
  return parts.length > 0
    ? `You ${parts.join(", ")}.`
    : "Your core pattern, first reactions, and first impression are readable from the chart facts.";
}

function toneForSign(sign: ZodiacSign) {
  const tones: Record<ZodiacSign, string> = {
    Aries: "fire",
    Taurus: "steady ground",
    Gemini: "curiosity",
    Cancer: "feeling",
    Leo: "warmth",
    Virgo: "precision",
    Libra: "relational intelligence",
    Scorpio: "undercurrents",
    Sagittarius: "wide-angle truth",
    Capricorn: "structure",
    Aquarius: "outsider clarity",
    Pisces: "soft perception",
  };
  return tones[sign];
}

function zodiacSignOrNull(sign?: string | null): ZodiacSign | null {
  if (
    sign === "Aries" ||
    sign === "Taurus" ||
    sign === "Gemini" ||
    sign === "Cancer" ||
    sign === "Leo" ||
    sign === "Virgo" ||
    sign === "Libra" ||
    sign === "Scorpio" ||
    sign === "Sagittarius" ||
    sign === "Capricorn" ||
    sign === "Aquarius" ||
    sign === "Pisces"
  ) {
    return sign;
  }
  return null;
}

function lowerFirst(value: string) {
  return value.length > 0 ? `${value.charAt(0).toLowerCase()}${value.slice(1)}` : value;
}

function leadFragmentForHook(hook: string) {
  const cleanHook = hookFragment(hook);
  const withoutSubject = stripLeadingYou(cleanHook);
  return withoutSubject
    ? `You lead by ${toGerundPhrase(withoutSubject)}`
    : `You lead with ${lowerFirst(cleanHook)}`;
}

function feelingFragmentForHook(hook: string) {
  const cleanHook = hookFragment(hook);
  const withoutSubject = stripLeadingYou(cleanHook);
  return withoutSubject
    ? `feel through ${toGerundPhrase(withoutSubject)}`
    : `feel through ${lowerFirst(cleanHook)}`;
}

function risingFragmentForHook(hook: string) {
  const cleanHook = hookFragment(hook);
  const peopleMeet = cleanHook.match(/^people meet\s+(.+)$/i);
  if (peopleMeet?.[1]) {
    return `meet people through ${lowerFirst(peopleMeet[1])}`;
  }

  const withoutSubject = stripLeadingYou(cleanHook);
  return withoutSubject
    ? `meet people through ${toGerundPhrase(withoutSubject)}`
    : `meet the room as ${lowerFirst(cleanHook)}`;
}

function hookFragment(value: string) {
  return value
    .trim()
    .replace(/[.!?]+$/u, "")
    .replace(/[.!?]+\s+([A-Z])/gu, (_match, next: string) => ` and ${next.toLowerCase()}`);
}

function stripLeadingYou(value: string) {
  return value.match(/^you\s+(.+)$/iu)?.[1] ?? null;
}

function toGerundPhrase(value: string) {
  const trimmed = value.trim();
  const match = trimmed.match(/^([A-Za-z]+)(.*)$/u);
  if (!match) return lowerFirst(trimmed);

  const [, rawVerb, rest = ""] = match;
  const verb = rawVerb.toLowerCase();
  const modalPhrase = modalGerundPhrase(verb, rest.trim());
  if (modalPhrase) return modalPhrase;

  return `${gerundForVerb(verb)}${rest}`;
}

function modalGerundPhrase(verb: string, rest: string) {
  if (verb === "can") return `honoring that you can${rest ? ` ${rest}` : ""}`;
  if (verb === "would") return `honoring that you would${rest ? ` ${rest}` : ""}`;
  if (verb === "are") return `being${rest ? ` ${rest}` : ""}`;
  if (verb === "do") return `doing${rest ? ` ${rest}` : ""}`;
  return null;
}

function gerundForVerb(verb: string) {
  const gerunds: Record<string, string> = {
    clock: "clocking",
    expand: "expanding",
    feel: "feeling",
    lock: "locking",
    make: "making",
    need: "needing",
    notice: "noticing",
    question: "questioning",
    react: "reacting",
    remember: "remembering",
    romanticize: "romanticizing",
    say: "saying",
    want: "wanting",
  };
  if (gerunds[verb]) return gerunds[verb];
  if (verb.endsWith("e")) return `${verb.slice(0, -1)}ing`;
  return `${verb}ing`;
}

function ensureSentence(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return trimmed;
  return /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}
