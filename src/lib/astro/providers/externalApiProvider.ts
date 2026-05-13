// AstroAPI Cloud (https://api.astroapi.cloud) — natal + transit calculations.
// Maps vendor JSON → AstrologyContext via normalizeAstroApiCloudBundle.
// Credentials: ASTROLOGY_API_KEY, ASTROLOGY_API_BASE_URL (e.g. https://api.astroapi.cloud).
//
// Geocoding: GEOAPIFY_API_KEY (required for externalApi — stub lat/lon is rejected).
// Time zone: GOOGLE_TIMEZONE_API_KEY (required for externalApi — UTC stub is rejected).

import type { AstrologyContext, BirthFormInput } from "@/lib/astro/types";
import type { AstrologyProvider } from "@/lib/astro/providers/types";
import { geocodeBirthPlace } from "@/lib/location/geocodeBirthPlace";
import { getTimezoneForBirth } from "@/lib/location/getTimezoneForBirth";
import {
  normalizeAstroApiCloudBundle,
  type AstroApiCloudNormalizeInput,
  AstroApiNormalizeError,
} from "@/lib/astro/providers/astroApiCloudNormalize";

export type ExternalAstrologyErrorCode =
  | "MISSING_ASTROLOGY_API_KEY"
  | "MISSING_ASTROLOGY_API_BASE_URL"
  | "GEOCODING_NOT_CONFIGURED"
  | "TIMEZONE_NOT_CONFIGURED"
  | "GEOCODING_FAILED"
  | "TIMEZONE_LOOKUP_FAILED"
  | "ASTRO_API_HTTP"
  | "ASTRO_API_JSON"
  | "ASTRO_API_NORMALIZE"
  | "INVALID_NORMALIZE_INPUT";

export class ExternalAstrologyError extends Error {
  constructor(
    message: string,
    public readonly code: ExternalAstrologyErrorCode
  ) {
    super(message);
    this.name = "ExternalAstrologyError";
  }
}

/** Wall-clock `YYYY-MM-DDTHH:mm` in the given IANA time zone (for AstroAPI location-bound datetimes). */
export function formatLocalWallDateTime(date: Date, timeZone: string): string {
  const s = date.toLocaleString("sv-SE", { timeZone, hour12: false });
  return s.replace(" ", "T").slice(0, 16);
}

function birthDateTimeString(input: BirthFormInput): string {
  const time =
    input.birthTimeUnknown || !input.birthTime || input.birthTime.length < 5
      ? "12:00"
      : input.birthTime.slice(0, 5);
  return `${input.birthDate}T${time}`;
}

function trimBaseUrl(raw: string): string {
  return raw.replace(/\/+$/, "");
}

async function postAstroJson(
  baseUrl: string,
  apiKey: string,
  path: string,
  body: unknown
): Promise<unknown> {
  const url = `${trimBaseUrl(baseUrl)}${path.startsWith("/") ? path : `/${path}`}`;
  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: {
        Accept: "application/vnd.api+json, application/json",
        "Content-Type": "application/json",
        "X-Api-Key": apiKey,
      },
      body: JSON.stringify(body),
    });
  } catch (e) {
    throw new ExternalAstrologyError(
      `Astrology HTTP request failed: ${(e as Error).message}`,
      "ASTRO_API_HTTP"
    );
  }
  const text = await res.text();
  let json: unknown;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    throw new ExternalAstrologyError(
      `Astrology API returned non-JSON (${res.status}): ${text.slice(0, 200)}`,
      "ASTRO_API_JSON"
    );
  }
  if (!res.ok) {
    const detail =
      json && typeof json === "object" && "errors" in (json as object)
        ? JSON.stringify((json as { errors: unknown }).errors).slice(0, 400)
        : text.slice(0, 400);
    throw new ExternalAstrologyError(`Astrology API ${res.status}: ${detail}`, "ASTRO_API_HTTP");
  }
  return json;
}

/**
 * Maps a pre-fetched AstroAPI Cloud bundle into AstrologyContext.
 * Exported for unit tests; production callers use `externalApiProvider.fetchContext`.
 */
export function normalizeExternalResponse(raw: unknown, input: BirthFormInput): AstrologyContext {
  if (!raw || typeof raw !== "object") {
    throw new ExternalAstrologyError(
      "normalizeExternalResponse: expected an object bundle from the external provider.",
      "INVALID_NORMALIZE_INPUT"
    );
  }
  const o = raw as Record<string, unknown>;
  const required = ["natalBirth", "natalNow", "transit", "birthTimeKnown", "currentSkyIso"] as const;
  for (const k of required) {
    if (!(k in o)) {
      throw new ExternalAstrologyError(
        `normalizeExternalResponse: missing "${k}" on bundle.`,
        "INVALID_NORMALIZE_INPUT"
      );
    }
  }
  const bundle: AstroApiCloudNormalizeInput = {
    natalBirth: o.natalBirth,
    natalNow: o.natalNow,
    transit: o.transit,
    birthTimeKnown: Boolean(o.birthTimeKnown),
    currentSkyIso: String(o.currentSkyIso),
  };
  try {
    return normalizeAstroApiCloudBundle(bundle, input);
  } catch (e) {
    if (e instanceof AstroApiNormalizeError) {
      throw new ExternalAstrologyError(e.message, "ASTRO_API_NORMALIZE");
    }
    throw e;
  }
}

export const externalApiProvider: AstrologyProvider = {
  name: "externalApi",
  async fetchContext(input: BirthFormInput): Promise<AstrologyContext> {
    const apiKey = process.env.ASTROLOGY_API_KEY?.trim();
    if (!apiKey) {
      throw new ExternalAstrologyError(
        "ASTROLOGY_API_KEY is not set. Add your AstroAPI Cloud key when using ASTROLOGY_PROVIDER=externalApi.",
        "MISSING_ASTROLOGY_API_KEY"
      );
    }
    if (!process.env.ASTROLOGY_API_BASE_URL?.trim()) {
      throw new ExternalAstrologyError(
        "ASTROLOGY_API_BASE_URL is not set. Set it to your AstroAPI base URL (e.g. https://api.astroapi.cloud).",
        "MISSING_ASTROLOGY_API_BASE_URL"
      );
    }

    const baseUrl = process.env.ASTROLOGY_API_BASE_URL.trim();

    let geo;
    try {
      geo = await geocodeBirthPlace(input.birthPlace);
    } catch (e) {
      throw new ExternalAstrologyError(`Geocoding failed: ${(e as Error).message}`, "GEOCODING_FAILED");
    }
    if (geo.source === "stub") {
      throw new ExternalAstrologyError(
        "Geocoding is not configured (GEOAPIFY_API_KEY missing). Set GEOAPIFY_API_KEY for real birth-place coordinates.",
        "GEOCODING_NOT_CONFIGURED"
      );
    }

    const birthTimeKnown = !input.birthTimeUnknown;
    const natalDateTime = birthDateTimeString(input);

    let tz;
    try {
      tz = await getTimezoneForBirth(geo.latitude, geo.longitude, `${input.birthDate}T12:00:00.000Z`);
    } catch (e) {
      throw new ExternalAstrologyError(
        `Timezone lookup failed: ${(e as Error).message}`,
        "TIMEZONE_LOOKUP_FAILED"
      );
    }
    if (tz.source === "stub") {
      throw new ExternalAstrologyError(
        "Timezone lookup is not configured (GOOGLE_TIMEZONE_API_KEY missing). Set it for accurate local birth time.",
        "TIMEZONE_NOT_CONFIGURED"
      );
    }

    const location = {
      longitude: geo.longitude,
      latitude: geo.latitude,
      timezone: tz.timezoneId,
    };

    const now = new Date();
    const nowLocal = formatLocalWallDateTime(now, tz.timezoneId);
    const transitStart = formatLocalWallDateTime(new Date(now.getTime() - 2 * 86400000), tz.timezoneId);
    const transitEnd = formatLocalWallDateTime(new Date(now.getTime() + 7 * 86400000), tz.timezoneId);

    const natalBody = {
      dateTime: natalDateTime,
      location,
      houseSystem: "placidus" as const,
      language: input.outputLanguage.slice(0, 5) || "en",
      includeText: false,
      includeReadableEntities: false,
    };

    const natalNowBody = {
      dateTime: nowLocal,
      location,
      houseSystem: "placidus" as const,
      language: input.outputLanguage.slice(0, 5) || "en",
      includeText: false,
      includeReadableEntities: false,
    };

    const transitBody = {
      birthDate: natalDateTime,
      birthLocation: location,
      transitDateStart: transitStart,
      transitDateEnd: transitEnd,
      transitLocation: location,
      houseSystem: "placidus" as const,
      language: input.outputLanguage.slice(0, 5) || "en",
      includeText: false,
      includeReadableEntities: false,
    };

    const [natalBirth, natalNow, transit] = await Promise.all([
      postAstroJson(baseUrl, apiKey, "/api/calc/natal", natalBody),
      postAstroJson(baseUrl, apiKey, "/api/calc/natal", natalNowBody),
      postAstroJson(baseUrl, apiKey, "/api/calc/transit", transitBody),
    ]);

    const bundle: AstroApiCloudNormalizeInput = {
      natalBirth,
      natalNow,
      transit,
      birthTimeKnown,
      currentSkyIso: now.toISOString(),
    };

    try {
      return normalizeAstroApiCloudBundle(bundle, input);
    } catch (e) {
      if (e instanceof AstroApiNormalizeError) {
        throw new ExternalAstrologyError(e.message, "ASTRO_API_NORMALIZE");
      }
      throw e;
    }
  },
};
