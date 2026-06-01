import { describe, expect, test, vi } from "vitest";
import {
  getCurrentAdapterFixture,
  getCurrentAdapterFixtures,
} from "@/fixtures/engine/current-adapter/currentAdapterFixtures";
import type { FullNatalReport } from "@/lib/engine/types";
import { evaluateSampleReport } from "@/lib/engine/eval/evaluateSampleReport";
import { evaluateCurrentAdapters } from "@/lib/engine/eval/evaluateCurrentAdapters";
import { getEngineEvalRubric, summarizeEvalResult } from "@/lib/engine/eval/rubric";

const knownFixture = getCurrentAdapterFixture("known-birth-time");

describe("current adapter eval runner", () => {
  test("adapted FullNatalReport gets an EngineEvalResult", () => {
    const result = evaluateCurrentAdapters(knownFixture);

    expect(result.natalReport.reportType).toBe("natal");
    expect(result.natalEvalResult.rubricVersion).toBe("1");
    expect(result.natalEvalResult.findings.length).toBe(getEngineEvalRubric().dimensions.length);
  });

  test("adapted FullTransitReport gets an EngineEvalResult", () => {
    const result = evaluateCurrentAdapters(knownFixture);

    expect(result.transitReport.reportType).toBe("transit");
    expect(result.transitEvalResult.rubricVersion).toBe("1");
    expect(result.transitEvalResult.findings.length).toBe(getEngineEvalRubric().dimensions.length);
  });

  test("required dimensions are present in results", () => {
    const result = evaluateCurrentAdapters(knownFixture);
    const requiredDimensions = getEngineEvalRubric()
      .dimensions.filter((dimension) => dimension.required)
      .map((dimension) => dimension.id);

    expect(result.natalEvalResult.findings.map((finding) => finding.dimension)).toEqual(
      expect.arrayContaining(requiredDimensions)
    );
    expect(result.transitEvalResult.findings.map((finding) => finding.dimension)).toEqual(
      expect.arrayContaining(requiredDimensions)
    );
  });

  test("privacySafety passes when no private fields are present", () => {
    const result = evaluateCurrentAdapters(knownFixture);
    const natalPrivacy = result.natalEvalResult.findings.find((finding) => finding.dimension === "privacySafety");
    const transitPrivacy = result.transitEvalResult.findings.find((finding) => finding.dimension === "privacySafety");

    expect(natalPrivacy?.score).toBeGreaterThanOrEqual(3);
    expect(transitPrivacy?.score).toBeGreaterThanOrEqual(3);
    expect(summarizeEvalResult(result.natalEvalResult).requiredFailures).not.toContain("privacySafety");
    expect(summarizeEvalResult(result.transitEvalResult).requiredFailures).not.toContain("privacySafety");
  });

  test("current adapter fixtures pass repetition and jargon eval dimensions", () => {
    for (const fixture of getCurrentAdapterFixtures()) {
      const result = evaluateCurrentAdapters(fixture);
      const findings = [...result.natalEvalResult.findings, ...result.transitEvalResult.findings].filter(
        (finding) => finding.dimension === "repetitionControl" || finding.dimension === "jargonControl"
      );

      for (const finding of findings) {
        expect(finding.score, `${fixture.label} ${finding.dimension}`).toBeGreaterThanOrEqual(3);
      }
    }
  });

  test("repetitionControl detects repeated lines if injected into fixture", () => {
    const repeatedLine = "Ask one clear question before you decide what it means.";
    const repetitive = evaluateCurrentAdapters({
      ...knownFixture,
      report: {
        ...knownFixture.report,
        oneLineSummary: repeatedLine,
        whyThisIsShowingUp: repeatedLine,
      },
    });
    const repetition = repetitive.transitEvalResult.findings.find(
      (finding) => finding.dimension === "repetitionControl"
    );

    expect(repetition?.score).toBe(2);
  });

  test("technicalAccuracy lowers score if technical notes are missing", () => {
    const result = evaluateCurrentAdapters(knownFixture);
    const weakenedNatal: FullNatalReport = {
      ...result.natalReport,
      technicalSourceNotes: [],
      sunRead: result.natalReport.sunRead ? { ...result.natalReport.sunRead, technicalSourceNotes: [] } : null,
      moonRead: result.natalReport.moonRead ? { ...result.natalReport.moonRead, technicalSourceNotes: [] } : null,
      risingRead: result.natalReport.risingRead ? { ...result.natalReport.risingRead, technicalSourceNotes: [] } : null,
    };

    const technical = evaluateSampleReport(weakenedNatal).findings.find(
      (finding) => finding.dimension === "technicalAccuracy"
    );

    expect(technical?.score).toBe(2);
  });

  test("does not make network or OpenAI calls", () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    evaluateCurrentAdapters(knownFixture);

    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });

  test("adapters do not mutate input fixtures", () => {
    const contextBefore = JSON.stringify(knownFixture.context);
    const reportBefore = JSON.stringify(knownFixture.report);
    const selectedTransitBefore = JSON.stringify(knownFixture.selectedTransit);

    evaluateCurrentAdapters(knownFixture);

    expect(JSON.stringify(knownFixture.context)).toBe(contextBefore);
    expect(JSON.stringify(knownFixture.report)).toBe(reportBefore);
    expect(JSON.stringify(knownFixture.selectedTransit)).toBe(selectedTransitBefore);
  });
});
