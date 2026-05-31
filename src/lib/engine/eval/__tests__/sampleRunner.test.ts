import { describe, expect, test, vi } from "vitest";
import type { FullNatalReport } from "@/lib/engine/types";
import { sampleFullNatalReport, sampleFullTransitReport } from "@/lib/engine/eval/sampleReports";
import { evaluateSampleReport, evaluateSampleReports } from "@/lib/engine/eval/evaluateSampleReport";
import { getEngineEvalRubric, summarizeEvalResult } from "@/lib/engine/eval/rubric";

describe("engine eval sample runner", () => {
  test("sample natal report receives a passing result", () => {
    const result = evaluateSampleReport(sampleFullNatalReport);
    const summary = summarizeEvalResult(result);

    expect(summary.passing).toBe(true);
    expect(result.findings.map((finding) => finding.dimension)).toEqual(
      getEngineEvalRubric().dimensions.map((dimension) => dimension.id)
    );
  });

  test("sample transit report receives a passing result", () => {
    const result = evaluateSampleReport(sampleFullTransitReport);
    const summary = summarizeEvalResult(result);

    expect(summary.passing).toBe(true);
    expect(result.findings.map((finding) => finding.dimension)).toEqual(
      getEngineEvalRubric().dimensions.map((dimension) => dimension.id)
    );
  });

  test("evaluates multiple sample reports", () => {
    const results = evaluateSampleReports([sampleFullNatalReport, sampleFullTransitReport]);

    expect(results).toHaveLength(2);
    expect(results.every((result) => summarizeEvalResult(result).passing)).toBe(true);
  });

  test("report with private birth data fails privacySafety", () => {
    const unsafeReport = {
      ...sampleFullNatalReport,
      birthDate: "1994-02-18",
      birthTime: "07:42",
      birthPlace: "Miami, FL",
    } as FullNatalReport;

    const result = evaluateSampleReport(unsafeReport);
    const privacyFinding = result.findings.find((finding) => finding.dimension === "privacySafety");

    expect(privacyFinding?.score).toBe(1);
    expect(privacyFinding?.evidence).toContain("$.birthDate");
    expect(summarizeEvalResult(result).requiredFailures).toContain("privacySafety");
  });

  test("report with repeated line fails repetitionControl", () => {
    const repeatedText = "Ask one clear question before you decide what it means.";
    const repetitiveReport = {
      ...sampleFullTransitReport,
      dailyGuide: repeatedText,
      verbHeadline: repeatedText,
      do: [repeatedText],
    };

    const result = evaluateSampleReport(repetitiveReport);
    const repetitionFinding = result.findings.find((finding) => finding.dimension === "repetitionControl");

    expect(repetitionFinding?.score).toBe(2);
    expect(summarizeEvalResult(result).failingDimensions).toContain("repetitionControl");
  });

  test("report with missing technical notes lowers technicalAccuracy", () => {
    const weakReport = {
      ...sampleFullNatalReport,
      technicalSourceNotes: [],
      sunRead: sampleFullNatalReport.sunRead
        ? { ...sampleFullNatalReport.sunRead, technicalSourceNotes: [] }
        : null,
      moonRead: sampleFullNatalReport.moonRead
        ? { ...sampleFullNatalReport.moonRead, technicalSourceNotes: [] }
        : null,
    };

    const result = evaluateSampleReport(weakReport);
    const technicalFinding = result.findings.find((finding) => finding.dimension === "technicalAccuracy");

    expect(technicalFinding?.score).toBe(2);
  });

  test("does not make network or OpenAI calls", () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    evaluateSampleReport(sampleFullNatalReport);
    evaluateSampleReports([sampleFullNatalReport, sampleFullTransitReport]);

    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });
});
