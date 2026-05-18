import type { BirthFormInput } from "@/lib/astro/types";
import type { Geocode } from "@/lib/location/geocodeBirthPlace";
import type { TimezoneInfo } from "@/lib/location/getTimezoneForBirth";
import { geocodeBirthPlace } from "@/lib/location/geocodeBirthPlace";
import { getTimezoneForBirth } from "@/lib/location/getTimezoneForBirth";

export type SkyfieldBirthLocationResolution = {
  geo: Geocode;
  tz: TimezoneInfo;
  /** True when latitude/longitude on the input were used instead of Geoapify. */
  skippedGeocode: boolean;
  /** True when birthTimezone on the input was used instead of Google Time Zone API. */
  skippedTimezoneApi: boolean;
};

function hasDirectCoordinates(input: BirthFormInput): boolean {
  return (
    typeof input.latitude === "number" &&
    typeof input.longitude === "number" &&
    Number.isFinite(input.latitude) &&
    Number.isFinite(input.longitude)
  );
}

/**
 * Resolve birth place to lat/lon + IANA timezone for Skyfield.
 * - Skips Geoapify when finite `latitude` and `longitude` are on the input.
 * - Skips Google Time Zone API when non-empty `birthTimezone` (IANA) is on the input.
 */
export async function resolveSkyfieldBirthLocation(
  input: BirthFormInput
): Promise<SkyfieldBirthLocationResolution> {
  let geo: Geocode;
  let skippedGeocode = false;

  if (hasDirectCoordinates(input)) {
    skippedGeocode = true;
    geo = {
      query: input.birthPlace,
      latitude: input.latitude!,
      longitude: input.longitude!,
      confidence: 1,
      formatted: `${input.birthPlace} (coordinates from input)`,
      source: "direct",
    };
  } else {
    try {
      geo = await geocodeBirthPlace(input.birthPlace);
    } catch (e) {
      throw new Error(`SKYFIELD_GEOCODING_FAILED: Geocoding failed: ${(e as Error).message}`);
    }
    if (geo.source === "stub") {
      throw new Error(
        "SKYFIELD_GEOCODING_NOT_CONFIGURED: Geocoding is not configured (GEOAPIFY_API_KEY missing). Skyfield provider needs real coordinates or latitude/longitude on the input."
      );
    }
  }

  const tzStr = input.birthTimezone?.trim();
  let tz: TimezoneInfo;
  let skippedTimezoneApi = false;

  if (tzStr) {
    skippedTimezoneApi = true;
    tz = {
      timezoneId: tzStr,
      utcOffsetSeconds: 0,
      timezoneName: tzStr,
      source: "direct",
    };
  } else {
    try {
      tz = await getTimezoneForBirth(geo.latitude, geo.longitude, `${input.birthDate}T12:00:00.000Z`);
    } catch (e) {
      throw new Error(`SKYFIELD_TIMEZONE_FAILED: ${(e as Error).message}`);
    }
    if (tz.source === "stub") {
      if (hasDirectCoordinates(input)) {
        throw new Error(
          "SKYFIELD_TIMEZONE_NOT_CONFIGURED: With latitude/longitude on the input, set birthTimezone (IANA), or configure GOOGLE_TIMEZONE_API_KEY."
        );
      }
      throw new Error(
        "SKYFIELD_TIMEZONE_NOT_CONFIGURED: Timezone lookup is not configured (GOOGLE_TIMEZONE_API_KEY missing)."
      );
    }
  }

  return { geo, tz, skippedGeocode, skippedTimezoneApi };
}
