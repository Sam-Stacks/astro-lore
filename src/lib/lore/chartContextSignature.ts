import { createHmac, timingSafeEqual } from "crypto";
import type {
  AstrologyContext,
  AstrologyContextCurrentSky,
  AstrologyContextNatal,
  AstrologyContextPrecision,
  NatalPlanet,
  RankedTransit,
  RankedTransitTiming,
  TransitPlanet,
} from "@/lib/astro/types";
import { hashAstrologyContextChartFacts } from "@/lib/astro/normalizeAstrology";

const TOKEN_VERSION = 1;
const TOKEN_TTL_MS = 15 * 60 * 1000;
const DEV_SECRET = "astro-lore-dev-chart-context-secret";

type SignedChartContextPayload = {
  version: typeof TOKEN_VERSION;
  issuedAt: number;
  expiresAt: number;
  chartFactsHash?: string;
  context: AstrologyContext;
};

function getChartContextSecret() {
  const configured = process.env.CHART_CONTEXT_SECRET?.trim();
  if (configured) return configured;
  if (process.env.NODE_ENV === "production") {
    throw new Error("CHART_CONTEXT_SECRET is required in production");
  }
  return DEV_SECRET;
}

function base64UrlEncode(value: string) {
  return Buffer.from(value, "utf8").toString("base64url");
}

function base64UrlDecode(value: string) {
  return Buffer.from(value, "base64url").toString("utf8");
}

function signPayload(encodedPayload: string) {
  return createHmac("sha256", getChartContextSecret())
    .update(encodedPayload)
    .digest("base64url");
}

function signaturesMatch(left: string, right: string) {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
}

function sanitizeNatalPlanet(planet: NatalPlanet): NatalPlanet {
  return {
    planet: planet.planet,
    sign: planet.sign,
    house: planet.house,
    ...(planet.degreesInSign === undefined ? {} : { degreesInSign: planet.degreesInSign }),
    ...(planet.retrograde === undefined ? {} : { retrograde: planet.retrograde }),
  };
}

function sanitizeTransitPlanet(planet: TransitPlanet): TransitPlanet {
  return {
    planet: planet.planet,
    sign: planet.sign,
    house: planet.house,
    ...(planet.retrograde === undefined ? {} : { retrograde: planet.retrograde }),
  };
}

function sanitizeTiming(timing: RankedTransitTiming | null | undefined) {
  if (!timing) return timing ?? null;
  return {
    orbUsed: timing.orbUsed,
    peakOrbUsed: timing.peakOrbUsed,
    aspectAngle: timing.aspectAngle,
    activeFrom: timing.activeFrom,
    activeTo: timing.activeTo,
    exactHitDates: [...timing.exactHitDates],
    peakWindows: timing.peakWindows
      ? timing.peakWindows.map((window) => ({
          start: window.start,
          end: window.end,
          ...(window.label === undefined ? {} : { label: window.label }),
        }))
      : null,
    isLongWave: timing.isLongWave,
    timingConfidence: timing.timingConfidence,
  };
}

function sanitizeRankedTransit(transit: RankedTransit): RankedTransit {
  return {
    transitPlanet: transit.transitPlanet,
    transitSign: transit.transitSign,
    transitHouse: transit.transitHouse,
    aspect: transit.aspect,
    natalTarget: transit.natalTarget,
    natalTargetSign: transit.natalTargetSign,
    natalHouse: transit.natalHouse,
    orbDegrees: transit.orbDegrees,
    applying: transit.applying,
    ...(transit.activeWindowLabel === undefined
      ? {}
      : { activeWindowLabel: transit.activeWindowLabel }),
    ...(transit.timing === undefined ? {} : { timing: sanitizeTiming(transit.timing) }),
    score: transit.score,
    scoreReasons: [...transit.scoreReasons],
  };
}

function sanitizeNatal(natal: AstrologyContextNatal): AstrologyContextNatal {
  return {
    sunSign: natal.sunSign,
    moonSign: natal.moonSign,
    risingSign: natal.risingSign,
    housesKnown: natal.housesKnown,
    planets: natal.planets.map(sanitizeNatalPlanet),
  };
}

function sanitizeCurrentSky(currentSky: AstrologyContextCurrentSky): AstrologyContextCurrentSky {
  return {
    dateTimeISO: currentSky.dateTimeISO,
    transitingPlanets: currentSky.transitingPlanets.map(sanitizeTransitPlanet),
  };
}

function sanitizePrecision(precision: AstrologyContextPrecision): AstrologyContextPrecision {
  return {
    birthTimeKnown: precision.birthTimeKnown,
    housesReliable: precision.housesReliable,
    note: precision.note,
  };
}

export function sanitizeAstrologyContext(context: AstrologyContext): AstrologyContext {
  return {
    user: {
      name: "Reader",
      birthTimeKnown: context.user.birthTimeKnown,
      outputLanguage: context.user.outputLanguage,
    },
    natal: sanitizeNatal(context.natal),
    currentSky: sanitizeCurrentSky(context.currentSky),
    rankedTransits: context.rankedTransits.map(sanitizeRankedTransit),
    precision: sanitizePrecision(context.precision),
  };
}

export function signChartContext(context: AstrologyContext, issuedAt = Date.now()) {
  const sanitizedContext = sanitizeAstrologyContext(context);
  const payload: SignedChartContextPayload = {
    version: TOKEN_VERSION,
    issuedAt,
    expiresAt: issuedAt + TOKEN_TTL_MS,
    chartFactsHash: hashAstrologyContextChartFacts(sanitizedContext),
    context: sanitizedContext,
  };
  const encodedPayload = base64UrlEncode(JSON.stringify(payload));
  const signature = signPayload(encodedPayload);
  return `${encodedPayload}.${signature}`;
}

export function verifyChartSignature(token: string, now = Date.now()): AstrologyContext | null {
  const [encodedPayload, signature, extra] = token.split(".");
  if (!encodedPayload || !signature || extra !== undefined) return null;

  const expectedSignature = signPayload(encodedPayload);
  if (!signaturesMatch(signature, expectedSignature)) return null;

  try {
    const payload = JSON.parse(base64UrlDecode(encodedPayload)) as SignedChartContextPayload;
    if (payload.version !== TOKEN_VERSION) return null;
    if (!Number.isFinite(payload.issuedAt) || !Number.isFinite(payload.expiresAt)) return null;
    if (payload.expiresAt < now) return null;
    if (!payload.context || payload.context.rankedTransits.length === 0) return null;
    const sanitizedContext = sanitizeAstrologyContext(payload.context);
    if (payload.chartFactsHash !== undefined) {
      if (!isSha256Hex(payload.chartFactsHash)) return null;
      if (payload.chartFactsHash !== hashAstrologyContextChartFacts(sanitizedContext)) return null;
    }
    return sanitizedContext;
  } catch {
    return null;
  }
}

function isSha256Hex(value: unknown): value is string {
  return typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
}
