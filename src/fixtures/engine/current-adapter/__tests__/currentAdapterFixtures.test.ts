import { describe, expect, test, vi } from "vitest";
import {
  currentAdapterFixtures,
  getCurrentAdapterFixture,
  getCurrentAdapterFixtures,
} from "@/fixtures/engine/current-adapter/currentAdapterFixtures";
import { evaluateCurrentAdapters } from "@/lib/engine/eval/evaluateCurrentAdapters";

describe("current adapter engine fixtures", () => {
  test("loads stable known, unknown, and long-term fixture inputs", () => {
    expect(getCurrentAdapterFixtures().map((fixture) => fixture.id)).toEqual([
      "known-birth-time",
      "unknown-birth-time",
      "long-term-transit",
    ]);
    expect(getCurrentAdapterFixture("known-birth-time").label).toBe("Known birth time");
  });

  test("known birth time fixture evaluates current adapter reports", () => {
    const fixture = getCurrentAdapterFixture("known-birth-time");
    const result = evaluateCurrentAdapters(fixture);

    expect(result.natalReport.reportType).toBe("natal");
    expect(result.transitReport.reportType).toBe("transit");
    expect(result.natalEvalResult.findings.length).toBeGreaterThan(0);
    expect(result.transitEvalResult.findings.length).toBeGreaterThan(0);
    expect(result.natalReport.safetyFlags.housesVisible).toBe(true);
  });

  test("unknown birth time fixture evaluates with Rising and houses hidden", () => {
    const fixture = getCurrentAdapterFixture("unknown-birth-time");
    const result = evaluateCurrentAdapters(fixture);
    const natalPrivacy = result.natalEvalResult.findings.find((finding) => finding.dimension === "privacySafety");
    const transitPrivacy = result.transitEvalResult.findings.find((finding) => finding.dimension === "privacySafety");

    expect(fixture.context.natal.risingSign).toBeNull();
    expect(fixture.context.natal.housesKnown).toBe(false);
    expect(result.natalReport.risingRead).toBeNull();
    expect(result.natalReport.loudHouseReads).toEqual([]);
    expect(result.transitReport.featuredInfluence.transitHouse).toBeNull();
    expect(result.transitReport.featuredInfluence.natalHouse).toBeNull();
    expect(result.natalReport.safetyFlags.housesVisible).toBe(false);
    expect(result.transitReport.safetyFlags.risingVisible).toBe(false);
    expect(natalPrivacy?.score).toBeGreaterThanOrEqual(3);
    expect(transitPrivacy?.score).toBeGreaterThanOrEqual(3);
  });

  test("long-term transit fixture evaluates with long arc timing", () => {
    const fixture = getCurrentAdapterFixture("long-term-transit");
    const result = evaluateCurrentAdapters(fixture);

    expect(fixture.selectedTransit.timing?.isLongWave).toBe(true);
    expect(result.transitReport.feltTiming).toBe("long arc");
    expect(result.transitReport.featuredInfluence.feltTiming).toBe("long arc");
  });

  test("fixtures do not include private birth input fields or values", () => {
    const serialized = JSON.stringify(currentAdapterFixtures);

    expect(serialized).not.toContain('"birthDate"');
    expect(serialized).not.toContain('"birthTime":');
    expect(serialized).not.toContain('"birthPlace"');
    expect(serialized).not.toContain('"latitude"');
    expect(serialized).not.toContain('"longitude"');
    expect(serialized).not.toContain('"coordinates"');
    expect(serialized).not.toContain("1990");
    expect(serialized).not.toContain("12:34");
    expect(serialized).not.toContain("Miami");
    expect(serialized).not.toContain("25.7617");
    expect(serialized).not.toContain("-80.1918");
  });

  test("fixture evals do not call fetch or OpenAI", () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    for (const fixture of getCurrentAdapterFixtures()) {
      evaluateCurrentAdapters(fixture);
    }

    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });
});
