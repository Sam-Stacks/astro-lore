/**
 * Maps AstroAPI Cloud JSON (natal + “now” sky + transit window) into AstrologyContext.
 * Vendor-specific — do not import from UI or lore layers.
 */

import { rankTransits } from "@/lib/astro/rankTransits";
import { buildContext } from "@/lib/astro/normalizeAstrology";
import type {
  AstrologyContext,
  BirthFormInput,
  NatalPlanet,
  PlanetName,
  TransitPlanet,
  ZodiacSign,
} from "@/lib/astro/types";
import type { CandidateTransit } from "@/lib/astro/providers/types";
import type { AspectName } from "@/lib/data/aspectDrama";

const ZODIAC: readonly ZodiacSign[] = [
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
] as const;

const PLANETS: readonly PlanetName[] = [
  "Sun",
  "Moon",
  "Mercury",
  "Venus",
  "Mars",
  "Jupiter",
  "Saturn",
  "Uranus",
  "Neptune",
  "Pluto",
] as const;

const ASPECT_MAP: Record<string, AspectName> = {
  conjunction: "conjunction",
  conjunct: "conjunction",
  square: "square",
  opposition: "opposition",
  opposite: "opposition",
  trine: "trine",
  sextile: "sextile",
};

export type AstroApiCloudNormalizeInput = {
  natalBirth: unknown;
  natalNow: unknown;
  transit: unknown;
  birthTimeKnown: boolean;
  currentSkyIso: string;
};

export class AstroApiNormalizeError extends Error {
  constructor(
    message: string,
    public readonly code: "ASTRO_API_ERRORS" | "ASTRO_API_MISSING_DATA" | "ASTRO_API_NO_CANDIDATES"
  ) {
    super(message);
    this.name = "AstroApiNormalizeError";
  }
}

function capitalizeSign(raw: string): ZodiacSign | null {
  const t = raw.trim();
  if (!t) return null;
  const found = ZODIAC.find((z) => z.toLowerCase() === t.toLowerCase());
  return found ?? null;
}

function longitudeToSign(longitude: number): ZodiacSign {
  const lon = ((longitude % 360) + 360) % 360;
  const idx = Math.floor(lon / 30);
  return ZODIAC[idx] ?? "Aries";
}

/** Unwrap JSON:API `{ data: { attributes? } }` or flat `{ data: { ... } }`. */
export function unwrapAstroApiData(json: unknown): Record<string, unknown> {
  if (!json || typeof json !== "object") {
    throw new AstroApiNormalizeError("AstroAPI response was not an object.", "ASTRO_API_MISSING_DATA");
  }
  const root = json as Record<string, unknown>;
  if (Array.isArray(root.errors) && root.errors.length > 0) {
    const e0 = root.errors[0] as { title?: string; detail?: string; status?: string };
    const msg = [e0.status, e0.title, e0.detail].filter(Boolean).join(" — ");
    throw new AstroApiNormalizeError(`AstroAPI error: ${msg || "unknown"}`, "ASTRO_API_ERRORS");
  }
  const data = root.data;
  if (!data || typeof data !== "object") {
    throw new AstroApiNormalizeError("AstroAPI response missing `data` object.", "ASTRO_API_MISSING_DATA");
  }
  const d = data as Record<string, unknown>;
  if (d.attributes && typeof d.attributes === "object") {
    return d.attributes as Record<string, unknown>;
  }
  return d;
}

function canonicalPlanetFromLabel(label: string): PlanetName | null {
  const lower = label.toLowerCase();
  for (const p of PLANETS) {
    if (lower === p.toLowerCase()) return p;
    if (lower.includes(p.toLowerCase())) return p;
  }
  return null;
}

function canonicalNatalTarget(label: string): PlanetName | "Ascendant" | null {
  if (/\b(ascendant|rising)\b/i.test(label)) return "Ascendant";
  return canonicalPlanetFromLabel(label);
}

function parseAspectName(raw: string): AspectName | null {
  const key = raw.trim().toLowerCase();
  if (ASPECT_MAP[key]) return ASPECT_MAP[key];
  for (const [k, v] of Object.entries(ASPECT_MAP)) {
    if (key.includes(k)) return v;
  }
  return null;
}

type PointRow = {
  sign?: string;
  longitude?: number;
  houseNumber?: number;
  retrograde?: boolean;
  degreesInSign?: number;
};

function readPointsMap(payload: Record<string, unknown>): Record<string, PointRow> {
  const points = payload.points;
  if (!points || typeof points !== "object") return {};
  const out: Record<string, PointRow> = {};
  for (const [k, v] of Object.entries(points as Record<string, unknown>)) {
    if (!v || typeof v !== "object") continue;
    const row = v as PointRow;
    out[k.toLowerCase()] = row;
  }
  return out;
}

function planetHouseFromPoints(points: Record<string, PointRow>, planet: PlanetName): number | null {
  const row = points[planet.toLowerCase()];
  if (!row || typeof row.houseNumber !== "number") return null;
  const h = row.houseNumber;
  if (h < 1 || h > 12) return null;
  return h;
}

function planetSignFromPoints(points: Record<string, PointRow>, planet: PlanetName): ZodiacSign | null {
  const row = points[planet.toLowerCase()];
  if (row?.sign) {
    const c = capitalizeSign(String(row.sign));
    if (c) return c;
  }
  if (typeof row?.longitude === "number") {
    return longitudeToSign(row.longitude);
  }
  return null;
}

function buildNatalPlanets(
  points: Record<string, PointRow>,
  housesKnown: boolean
): { planets: NatalPlanet[]; sunSign: ZodiacSign | null; moonSign: ZodiacSign | null } {
  const planets: NatalPlanet[] = [];
  for (const planet of PLANETS) {
    const row = points[planet.toLowerCase()];
    const sign = planetSignFromPoints(points, planet);
    if (!sign) continue;
    const house =
      housesKnown && typeof row?.houseNumber === "number" && row.houseNumber >= 1 && row.houseNumber <= 12
        ? row.houseNumber
        : null;
    planets.push({
      planet,
      sign,
      house,
      degreesInSign: typeof row?.degreesInSign === "number" ? row.degreesInSign : null,
      retrograde: typeof row?.retrograde === "boolean" ? row.retrograde : null,
    });
  }
  const sun = planets.find((p) => p.planet === "Sun") ?? null;
  const moon = planets.find((p) => p.planet === "Moon") ?? null;
  return { planets, sunSign: sun?.sign ?? null, moonSign: moon?.sign ?? null };
}

function extractRisingSign(payload: Record<string, unknown>, housesKnown: boolean): ZodiacSign | null {
  if (!housesKnown) return null;
  const houses = payload.houses;
  if (!houses || typeof houses !== "object") return null;
  const ascmc = (houses as { ascmc?: unknown }).ascmc;
  if (!Array.isArray(ascmc) || ascmc.length === 0) return null;
  const asc = ascmc[0];
  if (!asc || typeof asc !== "object") return null;
  const signRaw = (asc as { sign?: string }).sign;
  if (!signRaw) {
    const lon = (asc as { longitude?: number }).longitude;
    if (typeof lon === "number") return longitudeToSign(lon);
    return null;
  }
  return capitalizeSign(signRaw);
}

function buildTransitingPlanets(points: Record<string, PointRow>, housesKnown: boolean): TransitPlanet[] {
  return PLANETS.map((planet) => {
    const sign = planetSignFromPoints(points, planet);
    if (!sign) {
      return { planet, sign: "Aries", house: null, retrograde: null };
    }
    const row = points[planet.toLowerCase()];
    const house =
      housesKnown && typeof row?.houseNumber === "number" && row.houseNumber >= 1 && row.houseNumber <= 12
        ? row.houseNumber
        : null;
    return {
      planet,
      sign,
      house,
      retrograde: typeof row?.retrograde === "boolean" ? row.retrograde : null,
    };
  });
}

/**
 * Transit aspects: try pointA = transiting body, pointB = natal body (AstroAPI convention).
 * If parsing fails, swap and retry.
 */
function aspectsToCandidates(
  aspects: unknown,
  natalPoints: Record<string, PointRow>,
  nowPoints: Record<string, PointRow>,
  birthTimeKnown: boolean,
  risingSign: ZodiacSign | null
): CandidateTransit[] {
  if (!Array.isArray(aspects)) return [];
  const candidates: CandidateTransit[] = [];

  for (const row of aspects) {
    if (!row || typeof row !== "object") continue;
    const a = String((row as { pointA?: string }).pointA ?? "").trim();
    const b = String((row as { pointB?: string }).pointB ?? "").trim();
    const aspRaw = String((row as { aspect?: string }).aspect ?? "").trim();
    const aspect = parseAspectName(aspRaw);
    if (!a || !b || !aspect) continue;
    const orbRaw = (row as { orb?: number }).orb;
    const applying = (row as { applying?: boolean }).applying;

    const tryPair = (transitLabel: string, natalLabel: string): CandidateTransit | null => {
      const transitPlanet = canonicalPlanetFromLabel(transitLabel);
      const natalBody = canonicalNatalTarget(natalLabel);
      if (!transitPlanet || !natalBody) return null;
      if (natalBody !== "Ascendant" && transitPlanet === natalBody) return null;
      const transitSign = planetSignFromPoints(nowPoints, transitPlanet);
      const natalTargetSign =
        natalBody === "Ascendant"
          ? risingSign
          : planetSignFromPoints(natalPoints, natalBody as PlanetName);
      if (!transitSign || !natalTargetSign) return null;
      const transitHouse = birthTimeKnown ? planetHouseFromPoints(nowPoints, transitPlanet) : null;
      const natalHouse =
        birthTimeKnown && natalBody !== "Ascendant"
          ? planetHouseFromPoints(natalPoints, natalBody as PlanetName)
          : null;
      return {
        transitPlanet,
        transitSign,
        transitHouse,
        aspect,
        natalTarget: natalBody,
        natalTargetSign,
        natalHouse,
        orbDegrees: typeof orbRaw === "number" && Number.isFinite(orbRaw) ? Math.abs(orbRaw) : null,
        applying: typeof applying === "boolean" ? applying : null,
      };
    };

    let c = tryPair(a, b);
    if (!c) c = tryPair(b, a);
    if (c) candidates.push(c);
  }
  return candidates;
}

export function normalizeAstroApiCloudBundle(
  bundle: AstroApiCloudNormalizeInput,
  input: BirthFormInput
): AstrologyContext {
  const natalBirth = unwrapAstroApiData(bundle.natalBirth);
  const natalNow = unwrapAstroApiData(bundle.natalNow);
  const transitRoot = unwrapAstroApiData(bundle.transit);

  const birthPoints = readPointsMap(natalBirth);
  const nowPoints = readPointsMap(natalNow);

  const housesKnown = bundle.birthTimeKnown;
  const { planets, sunSign, moonSign } = buildNatalPlanets(birthPoints, housesKnown);
  if (planets.length === 0) {
    throw new AstroApiNormalizeError(
      "AstroAPI natal response did not include recognizable planetary points.",
      "ASTRO_API_MISSING_DATA"
    );
  }

  const risingSign = extractRisingSign(natalBirth, housesKnown);
  const natal = {
    sunSign,
    moonSign,
    risingSign: housesKnown ? risingSign : null,
    housesKnown,
    planets,
  };

  const transitingPlanets = buildTransitingPlanets(nowPoints, housesKnown);
  const currentSky = {
    dateTimeISO: bundle.currentSkyIso,
    transitingPlanets,
  };

  const aspects = transitRoot.aspects;
  const candidates = aspectsToCandidates(
    aspects,
    birthPoints,
    nowPoints,
    housesKnown,
    risingSign
  );
  if (candidates.length === 0) {
    throw new AstroApiNormalizeError(
      "AstroAPI transit response contained no parsable transit-to-natal aspects.",
      "ASTRO_API_NO_CANDIDATES"
    );
  }

  const ranked = rankTransits(candidates, 3);
  return buildContext(input, natal, currentSky, ranked, { provider: "externalapi" });
}
