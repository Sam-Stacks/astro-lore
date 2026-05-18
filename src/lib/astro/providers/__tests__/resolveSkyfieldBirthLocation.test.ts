import { describe, it, expect, vi, beforeEach } from "vitest";
import type { BirthFormInput } from "@/lib/astro/types";
import { resolveSkyfieldBirthLocation } from "@/lib/astro/providers/resolveSkyfieldBirthLocation";
import { geocodeBirthPlace } from "@/lib/location/geocodeBirthPlace";
import { getTimezoneForBirth } from "@/lib/location/getTimezoneForBirth";

vi.mock("@/lib/location/geocodeBirthPlace", () => ({
  geocodeBirthPlace: vi.fn(),
}));

vi.mock("@/lib/location/getTimezoneForBirth", () => ({
  getTimezoneForBirth: vi.fn(),
}));

const baseInput = (): BirthFormInput => ({
  name: "T",
  birthDate: "1990-01-01",
  birthTime: "12:00",
  birthTimeUnknown: false,
  birthPlace: "Test City",
  outputLanguage: "en",
});

beforeEach(() => {
  vi.mocked(geocodeBirthPlace).mockReset();
  vi.mocked(getTimezoneForBirth).mockReset();
});

describe("resolveSkyfieldBirthLocation", () => {
  it("does not call geocoding when latitude and longitude are on the input", async () => {
    const r = await resolveSkyfieldBirthLocation({
      ...baseInput(),
      latitude: 40.6782,
      longitude: -73.9442,
      birthTimezone: "America/New_York",
    });

    expect(geocodeBirthPlace).not.toHaveBeenCalled();
    expect(getTimezoneForBirth).not.toHaveBeenCalled();
    expect(r.skippedGeocode).toBe(true);
    expect(r.skippedTimezoneApi).toBe(true);
    expect(r.geo.source).toBe("direct");
    expect(r.geo.latitude).toBeCloseTo(40.6782, 4);
  });

  it("does not call timezone API when birthTimezone is on the input", async () => {
    vi.mocked(geocodeBirthPlace).mockResolvedValue({
      query: "X",
      latitude: 41,
      longitude: -87,
      confidence: 0.9,
      formatted: "Chicago",
      source: "geoapify",
    });

    const r = await resolveSkyfieldBirthLocation({
      ...baseInput(),
      birthTimezone: "America/Chicago",
    });

    expect(geocodeBirthPlace).toHaveBeenCalledTimes(1);
    expect(getTimezoneForBirth).not.toHaveBeenCalled();
    expect(r.skippedTimezoneApi).toBe(true);
    expect(r.tz.source).toBe("direct");
    expect(r.tz.timezoneId).toBe("America/Chicago");
  });

  it("with direct lat/lon but no birthTimezone, requires non-stub timezone lookup", async () => {
    vi.mocked(getTimezoneForBirth).mockResolvedValue({
      timezoneId: "America/New_York",
      utcOffsetSeconds: -18000,
      timezoneName: "EST",
      source: "google",
    });

    await resolveSkyfieldBirthLocation({
      ...baseInput(),
      latitude: 40,
      longitude: -73,
    });

    expect(getTimezoneForBirth).toHaveBeenCalled();
  });

  it("throws when direct lat/lon and timezone lookup returns stub", async () => {
    vi.mocked(getTimezoneForBirth).mockResolvedValue({
      timezoneId: "UTC",
      utcOffsetSeconds: 0,
      timezoneName: "UTC",
      source: "stub",
    });

    await expect(
      resolveSkyfieldBirthLocation({
        ...baseInput(),
        latitude: 40,
        longitude: -73,
      })
    ).rejects.toThrow(/birthTimezone|GOOGLE_TIMEZONE_API_KEY/);
  });

  it("uses geocoding when coordinates are not provided", async () => {
    vi.mocked(geocodeBirthPlace).mockResolvedValue({
      query: "Paris",
      latitude: 48.8566,
      longitude: 2.3522,
      confidence: 0.9,
      formatted: "Paris",
      source: "geoapify",
    });
    vi.mocked(getTimezoneForBirth).mockResolvedValue({
      timezoneId: "Europe/Paris",
      utcOffsetSeconds: 3600,
      timezoneName: "CET",
      source: "google",
    });

    await resolveSkyfieldBirthLocation(baseInput());

    expect(geocodeBirthPlace).toHaveBeenCalledTimes(1);
    expect(geocodeBirthPlace).toHaveBeenCalledWith("Test City");
    expect(getTimezoneForBirth).toHaveBeenCalled();
  });
});
