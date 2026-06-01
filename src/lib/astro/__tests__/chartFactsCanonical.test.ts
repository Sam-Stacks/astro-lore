import { describe, expect, test, vi } from "vitest";
import {
  canonicalizeChartFacts,
  hashCanonicalChartFacts,
  stringifyCanonicalChartFacts,
} from "@/lib/astro/chartFactsCanonical";

describe("chart facts canonical JSON", () => {
  test("same object with different key order produces the same canonical string", () => {
    const left = {
      moon: { sign: "Aries", house: 8 },
      sun: { house: 6, sign: "Scorpio" },
    };
    const right = {
      sun: { sign: "Scorpio", house: 6 },
      moon: { house: 8, sign: "Aries" },
    };

    expect(stringifyCanonicalChartFacts(left)).toBe(stringifyCanonicalChartFacts(right));
    expect(stringifyCanonicalChartFacts(left)).toBe(
      '{"moon":{"house":8,"sign":"Aries"},"sun":{"house":6,"sign":"Scorpio"}}'
    );
  });

  test("same object produces the same hash", () => {
    const value = {
      natal: {
        sunSign: "Scorpio",
        moonSign: "Aries",
      },
    };

    expect(hashCanonicalChartFacts(value)).toBe(hashCanonicalChartFacts(value));
    expect(hashCanonicalChartFacts(value)).toHaveLength(64);
  });

  test("changed meaningful value changes hash", () => {
    const first = { natal: { sunSign: "Scorpio" } };
    const second = { natal: { sunSign: "Sagittarius" } };

    expect(hashCanonicalChartFacts(first)).not.toBe(hashCanonicalChartFacts(second));
  });

  test("undefined fields are omitted and null fields are preserved", () => {
    const value = {
      risingSign: null,
      moonSign: "Aries",
      ignored: undefined,
    };

    expect(canonicalizeChartFacts(value)).toEqual({
      moonSign: "Aries",
      risingSign: null,
    });
    expect(stringifyCanonicalChartFacts(value)).toBe('{"moonSign":"Aries","risingSign":null}');
  });

  test("arrays preserve order", () => {
    const first = { rankedTransits: ["Mars meets Sun", "Venus meets Moon"] };
    const second = { rankedTransits: ["Venus meets Moon", "Mars meets Sun"] };

    expect(stringifyCanonicalChartFacts(first)).toBe(
      '{"rankedTransits":["Mars meets Sun","Venus meets Moon"]}'
    );
    expect(stringifyCanonicalChartFacts(first)).not.toBe(stringifyCanonicalChartFacts(second));
  });

  test("number precision is deterministic", () => {
    const value = {
      orbDegrees: 1.123456789,
      nearZero: -0,
      whole: 6,
    };

    expect(canonicalizeChartFacts(value)).toEqual({
      nearZero: 0,
      orbDegrees: 1.123457,
      whole: 6,
    });
    expect(stringifyCanonicalChartFacts(value)).toBe(
      '{"nearZero":0,"orbDegrees":1.123457,"whole":6}'
    );
  });

  test("private raw input fields are omitted by default", () => {
    const value = {
      natal: {
        sunSign: "Scorpio",
      },
      birthDate: "1990-01-02",
      birthTime: "03:04",
      birthPlace: "Miami, FL",
      coordinates: { latitude: 25.7617, longitude: -80.1918 },
      rawInput: {
        name: "Reader",
      },
    };

    expect(stringifyCanonicalChartFacts(value)).toBe('{"natal":{"sunSign":"Scorpio"}}');
  });

  test("custom omit keys can remove additional caller-specific fields", () => {
    const value = {
      natal: { sunSign: "Scorpio" },
      debugTiming: 123,
    };

    expect(stringifyCanonicalChartFacts(value, { omitKeys: ["debugTiming"] })).toBe(
      '{"natal":{"sunSign":"Scorpio"}}'
    );
  });

  test("does not call fetch or OpenAI", () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    stringifyCanonicalChartFacts({ natal: { sunSign: "Scorpio" } });
    hashCanonicalChartFacts({ natal: { sunSign: "Scorpio" } });

    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });
});
