// Convert a "City, Region, Country" birth place string into (lat, lon).
// Only called when ASTROLOGY_PROVIDER=externalApi. In mock mode this is unused.
//
// When GEOAPIFY_API_KEY is set, hit https://api.geoapify.com/v1/geocode/search.
// Otherwise return a deterministic stub so dev environments without keys
// still get a valid-looking shape (and the caller can decide whether to
// proceed with mock data or refuse).

export type Geocode = {
  /** Echo of the input. */
  query: string;
  latitude: number;
  longitude: number;
  /** 0..1, where higher means more confident. Null for the stub. */
  confidence: number | null;
  /** Formatted address returned by the provider. */
  formatted: string;
  /** "geoapify" | "stub" | "direct" (direct = from BirthFormInput coordinates). */
  source: "geoapify" | "stub" | "direct";
};

const STUB_LATITUDE = 0;
const STUB_LONGITUDE = 0;

export async function geocodeBirthPlace(query: string): Promise<Geocode> {
  const apiKey = process.env.GEOAPIFY_API_KEY;
  if (!apiKey) {
    return {
      query,
      latitude: STUB_LATITUDE,
      longitude: STUB_LONGITUDE,
      confidence: null,
      formatted: query,
      source: "stub",
    };
  }

  const url = new URL("https://api.geoapify.com/v1/geocode/search");
  url.searchParams.set("text", query);
  url.searchParams.set("limit", "1");
  url.searchParams.set("apiKey", apiKey);

  const res = await fetch(url.toString(), {
    headers: { Accept: "application/json" },
  });
  if (!res.ok) {
    throw new Error(`Geoapify geocoding failed: ${res.status} ${res.statusText}`);
  }
  const json = (await res.json()) as {
    features?: Array<{
      properties?: {
        lat?: number;
        lon?: number;
        formatted?: string;
        rank?: { confidence?: number };
      };
    }>;
  };
  const top = json.features?.[0]?.properties;
  if (!top || typeof top.lat !== "number" || typeof top.lon !== "number") {
    throw new Error(`Geoapify returned no usable result for "${query}"`);
  }
  return {
    query,
    latitude: top.lat,
    longitude: top.lon,
    confidence: typeof top.rank?.confidence === "number" ? top.rank.confidence : null,
    formatted: top.formatted ?? query,
    source: "geoapify",
  };
}
