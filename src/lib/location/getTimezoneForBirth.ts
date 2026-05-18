// Resolve a (lat, lon, timestamp) to an IANA timezone + UTC offset.
// Only called when ASTROLOGY_PROVIDER=externalApi.
//
// When GOOGLE_TIMEZONE_API_KEY is set, hit
// https://maps.googleapis.com/maps/api/timezone/json.
// Otherwise return a deterministic UTC stub.

export type TimezoneInfo = {
  /** IANA tz e.g. "America/New_York". */
  timezoneId: string;
  /** Offset (incl. DST when applicable) in seconds east of UTC. */
  utcOffsetSeconds: number;
  /** Human-readable name. */
  timezoneName: string;
  source: "google" | "stub" | "direct";
};

const STUB_TZ: TimezoneInfo = {
  timezoneId: "UTC",
  utcOffsetSeconds: 0,
  timezoneName: "Coordinated Universal Time",
  source: "stub",
};

export async function getTimezoneForBirth(
  latitude: number,
  longitude: number,
  whenISO: string
): Promise<TimezoneInfo> {
  const apiKey = process.env.GOOGLE_TIMEZONE_API_KEY;
  if (!apiKey) {
    return STUB_TZ;
  }

  const timestampSeconds = Math.floor(new Date(whenISO).getTime() / 1000);
  const url = new URL("https://maps.googleapis.com/maps/api/timezone/json");
  url.searchParams.set("location", `${latitude},${longitude}`);
  url.searchParams.set("timestamp", String(timestampSeconds));
  url.searchParams.set("key", apiKey);

  const res = await fetch(url.toString(), {
    headers: { Accept: "application/json" },
  });
  if (!res.ok) {
    throw new Error(`Google Time Zone API failed: ${res.status} ${res.statusText}`);
  }
  const json = (await res.json()) as {
    status?: string;
    timeZoneId?: string;
    timeZoneName?: string;
    rawOffset?: number;
    dstOffset?: number;
    errorMessage?: string;
  };
  if (json.status !== "OK" || typeof json.timeZoneId !== "string") {
    throw new Error(
      `Google Time Zone API returned ${json.status ?? "unknown"}: ${json.errorMessage ?? ""}`
    );
  }
  return {
    timezoneId: json.timeZoneId,
    utcOffsetSeconds: (json.rawOffset ?? 0) + (json.dstOffset ?? 0),
    timezoneName: json.timeZoneName ?? json.timeZoneId,
    source: "google",
  };
}
