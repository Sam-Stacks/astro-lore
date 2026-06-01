import type { AstrologyContext, PlanetName, ZodiacSign } from "@/lib/astro/types";
import {
  deriveNatalPins,
  type NatalPin,
} from "@/lib/lore/deriveNatalPins";
import type {
  EngineSafetyFlags,
  FullNatalReport,
  InterpretationMeta,
  NatalPlacementRead,
  ShareLine,
} from "@/lib/engine/types";

export type BuildCurrentFullNatalReportArgs = {
  context: AstrologyContext;
  styleProfileId?: string;
  chartFactsId?: string | null;
  generatedAtISO?: string | null;
};

export function buildCurrentFullNatalReport({
  context,
  styleProfileId = "astro-lore",
  chartFactsId = null,
  generatedAtISO = null,
}: BuildCurrentFullNatalReportArgs): FullNatalReport {
  const safetyFlags = natalSafetyFlags(context);
  const meta = engineMeta({ styleProfileId, chartFactsId, generatedAtISO, warnings: safetyWarnings(context) });
  const pins = deriveNatalPins(context);
  const placementReads = pins.map((pin) => natalPinToRead(pin, safetyFlags));
  const sunRead = placementReads.find((read) => read.planet === "Sun") ?? null;
  const moonRead = placementReads.find((read) => read.planet === "Moon") ?? null;
  const risingRead = safetyFlags.risingVisible
    ? placementReads.find((read) => read.placementType === "rising") ?? null
    : null;
  const personalPlanetReads = readsForPlanets(placementReads, ["Mercury", "Venus", "Mars"]);
  const outerPlanetReads = readsForPlanets(placementReads, ["Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"]);
  const loudHouseReads = safetyFlags.housesVisible
    ? placementReads.filter((read) => read.placementType === "loud_house")
    : [];
  const identity = identitySynthesis({ sunRead, moonRead, risingRead });
  const bigThree = bigThreeSynthesis({ sunRead, moonRead, risingRead });

  return {
    reportType: "natal",
    meta,
    identitySynthesis: identity,
    bigThreeSynthesis: bigThree,
    sunRead,
    moonRead,
    risingRead,
    personalPlanetReads,
    outerPlanetReads,
    loudHouseReads,
    chartPatterns: [],
    chartTensions: [],
    shareLines: reportShareLines({ sunRead, moonRead, risingRead }),
    technicalSourceNotes: placementReads.flatMap((read) => read.technicalSourceNotes),
    safetyFlags,
  };
}

function natalPinToRead(pin: NatalPin, safetyFlags: EngineSafetyFlags): NatalPlacementRead {
  const placementType = natalPlacementType(pin);
  const house = safetyFlags.housesVisible ? pin.house ?? null : null;
  const sign = zodiacSignOrNull(pin.sign);
  const facts = [
    pin.title,
    sign ? `Sign: ${sign}` : null,
    typeof house === "number" ? `House: ${house}` : null,
    `Group: ${pin.group}`,
  ].filter((fact): fact is string => Boolean(fact));

  return {
    id: pin.id,
    placementType,
    planet: pin.planet ?? null,
    sign,
    house,
    retrograde: null,
    title: pin.title,
    hook: pin.shortLabel,
    read: pin.detailText,
    keywords: pin.tags,
    shareLines: [shareLineForPin(pin)],
    technicalSourceNotes: [
      {
        id: `${pin.id}-source`,
        title: "Chart facts",
        body: facts.join(" · "),
        facts,
        userVisible: true,
      },
    ],
    safetyFlags,
  };
}

function natalPlacementType(pin: NatalPin): NatalPlacementRead["placementType"] {
  if (pin.visualVariant === "rising") return "rising";
  if (pin.visualVariant === "house") return "loud_house";
  if (pin.planet === "Sun") return "sun";
  if (pin.planet === "Moon") return "moon";
  if (pin.group === "Personal Planets") return "personal_planet";
  if (pin.group === "Social / Outer Planets") return "outer_planet";
  return "chart_pattern";
}

function shareLineForPin(pin: NatalPin): ShareLine {
  return {
    id: `${pin.id}-share`,
    text: `${pin.title}: ${pin.shortLabel}`,
    surface: "any",
    isPublicSafe: true,
    source: pin.id,
  };
}

function reportShareLines({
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
  if (titles.length === 0) return [];

  return [
    {
      id: "big-three-share",
      text: `Big Three: ${titles.join(" / ")}.`,
      surface: "any",
      isPublicSafe: true,
      source: "bigThreeSynthesis",
    },
  ];
}

function readsForPlanets(reads: NatalPlacementRead[], planets: PlanetName[]) {
  return reads.filter((read) => read.planet && planets.includes(read.planet));
}

function natalSafetyFlags(context: AstrologyContext): EngineSafetyFlags {
  const housesKnown = context.natal.housesKnown && context.precision.birthTimeKnown;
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

function engineMeta({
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

function safetyWarnings(context: AstrologyContext) {
  return context.precision.note ? [context.precision.note] : [];
}

function identitySynthesis({
  sunRead,
  moonRead,
  risingRead,
}: {
  sunRead: NatalPlacementRead | null;
  moonRead: NatalPlacementRead | null;
  risingRead: NatalPlacementRead | null;
}) {
  const parts = [
    sunRead?.hook ? `You lead with ${lowerFirst(sunRead.hook)}` : null,
    moonRead?.hook ? `feel through ${lowerFirst(moonRead.hook)}` : null,
    risingRead?.hook ? `and meet the world as ${lowerFirst(risingRead.hook)}` : null,
  ].filter(Boolean);
  return parts.length > 0
    ? ensureSentence(parts.join(", "))
    : "Your chart shows the fixed pattern underneath the daily weather.";
}

function bigThreeSynthesis({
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
    : "Your core pattern, first reactions, and first impression in one frame.";
}

function toneForSign(sign: string) {
  const tones: Record<string, string> = {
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
  return tones[sign] ?? sign.toLowerCase();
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

function ensureSentence(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return trimmed;
  return /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}
