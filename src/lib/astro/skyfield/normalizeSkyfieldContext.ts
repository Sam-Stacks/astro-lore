import type {
  AstrologyContext,
  AstrologyContextCurrentSky,
  AstrologyContextNatal,
  BirthFormInput,
  NatalPlanet,
  PlanetName,
  TransitPlanet,
  ZodiacSign,
} from "@/lib/astro/types";
import type { CandidateTransit } from "@/lib/astro/providers/types";
import { buildContext } from "@/lib/astro/normalizeAstrology";
import { rankTransits } from "@/lib/astro/rankTransits";
import { isPlanetName } from "@/lib/astro/skyfield/zodiac";

export type SkyfieldPythonPlacement = {
  planet: string;
  longitude: number;
  sign: string;
  degreesInSign?: number;
  retrograde?: boolean;
  house?: number | null;
};

export type SkyfieldPythonCandidate = {
  transitPlanet: string;
  natalTarget: string;
  aspect: string;
  orb: number;
  transitHouse?: number | null;
  natalHouse?: number | null;
  applying?: boolean | null;
};

export type SkyfieldPythonOutput = {
  version: number;
  birthTimeKnown: boolean;
  natal: {
    placements: SkyfieldPythonPlacement[];
    ascendantLongitude: number | null;
    risingSign: string | null;
  };
  transit: {
    placements: SkyfieldPythonPlacement[];
    timeUtc?: string;
  };
  candidates: SkyfieldPythonCandidate[];
};

function asZodiacSign(s: string): ZodiacSign | null {
  const t = s.trim();
  const signs: ZodiacSign[] = [
    "Aries",
    "Taurus",
    "Gemini",
    "Cancer",
    "Leo",
    "Virgo",
    "Libra",
    "Scorpio",
    "Sagittarius",
    "Capricorn",
    "Aquarius",
    "Pisces",
  ];
  return signs.find((x) => x.toLowerCase() === t.toLowerCase()) ?? null;
}

function placementsToNatal(rows: SkyfieldPythonPlacement[], housesKnown: boolean): NatalPlanet[] {
  const out: NatalPlanet[] = [];
  for (const row of rows) {
    if (!isPlanetName(row.planet)) continue;
    const sign = asZodiacSign(String(row.sign));
    if (!sign) continue;
    const house =
      housesKnown && typeof row.house === "number" && row.house >= 1 && row.house <= 12
        ? row.house
        : null;
    out.push({
      planet: row.planet,
      sign,
      house,
      degreesInSign: typeof row.degreesInSign === "number" ? row.degreesInSign : null,
      retrograde: typeof row.retrograde === "boolean" ? row.retrograde : null,
    });
  }
  return out;
}

function placementsToTransit(rows: SkyfieldPythonPlacement[], housesKnown: boolean): TransitPlanet[] {
  const out: TransitPlanet[] = [];
  for (const row of rows) {
    if (!isPlanetName(row.planet)) continue;
    const sign = asZodiacSign(String(row.sign));
    if (!sign) continue;
    const house =
      housesKnown && typeof row.house === "number" && row.house >= 1 && row.house <= 12
        ? row.house
        : null;
    out.push({
      planet: row.planet,
      sign,
      house,
      retrograde: typeof row.retrograde === "boolean" ? row.retrograde : null,
    });
  }
  return out;
}

function isAspectName(s: string): s is CandidateTransit["aspect"] {
  return (
    s === "conjunction" ||
    s === "sextile" ||
    s === "square" ||
    s === "trine" ||
    s === "opposition"
  );
}

/** Normalize stdout JSON from scripts/skyfield-context.py into AstrologyContext. */
export function normalizeSkyfieldContext(raw: unknown, input: BirthFormInput): AstrologyContext {
  const data = raw as SkyfieldPythonOutput;
  if (!data || data.version !== 1 || !Array.isArray(data.natal?.placements)) {
    throw new Error("SKYFIELD_OUTPUT_INVALID: missing version or natal.placements");
  }
  const birthTimeKnown = Boolean(data.birthTimeKnown);
  const housesKnown = birthTimeKnown;

  const natalRows = data.natal.placements;
  const transitRows = data.transit?.placements ?? [];
  const rising =
    housesKnown && data.natal.risingSign ? asZodiacSign(String(data.natal.risingSign)) : null;

  const planets = placementsToNatal(natalRows, housesKnown);
  const sun = planets.find((p) => p.planet === "Sun");
  const moon = planets.find((p) => p.planet === "Moon");

  const natal: AstrologyContextNatal = {
    sunSign: sun?.sign ?? null,
    moonSign: moon?.sign ?? null,
    risingSign: rising,
    housesKnown,
    planets,
  };

  const transitingPlanets = placementsToTransit(transitRows, housesKnown);
  const transitByPlanet = new Map(transitingPlanets.map((p) => [p.planet, p]));
  const natalByPlanet = new Map(planets.map((p) => [p.planet, p]));

  const candidates: CandidateTransit[] = [];
  for (const c of data.candidates ?? []) {
    const aspectStr = String(c.aspect);
    if (!isPlanetName(c.transitPlanet) || !isAspectName(aspectStr)) continue;
    const aspect = aspectStr;

    let natalTarget: PlanetName | "Ascendant";
    if (c.natalTarget === "Ascendant") natalTarget = "Ascendant";
    else if (isPlanetName(c.natalTarget)) natalTarget = c.natalTarget;
    else continue;

    const tr = transitByPlanet.get(c.transitPlanet);
    if (!tr) continue;

    let natalTargetSign: ZodiacSign | null = null;
    if (natalTarget === "Ascendant") {
      natalTargetSign = rising;
    } else {
      natalTargetSign = natalByPlanet.get(natalTarget)?.sign ?? null;
    }
    if (!natalTargetSign) continue;

    const th =
      housesKnown &&
      typeof c.transitHouse === "number" &&
      c.transitHouse >= 1 &&
      c.transitHouse <= 12
        ? c.transitHouse
        : null;
    const nh =
      housesKnown &&
      typeof c.natalHouse === "number" &&
      c.natalHouse >= 1 &&
      c.natalHouse <= 12
        ? c.natalHouse
        : null;

    candidates.push({
      transitPlanet: c.transitPlanet,
      transitSign: tr.sign,
      transitHouse: th,
      aspect,
      natalTarget,
      natalTargetSign,
      natalHouse: nh,
      orbDegrees: Math.min(6, Math.max(0, Number(c.orb) || 0)),
      applying: typeof c.applying === "boolean" ? c.applying : null,
    });
  }

  if (candidates.length === 0) {
    throw new Error("SKYFIELD_NO_TRANSITS_FOUND");
  }

  const ranked = rankTransits(candidates, 3);
  const nowIso = data.transit?.timeUtc ?? new Date().toISOString();
  const currentSky: AstrologyContextCurrentSky = {
    dateTimeISO: nowIso,
    transitingPlanets,
  };

  return buildContext(input, natal, currentSky, ranked);
}
