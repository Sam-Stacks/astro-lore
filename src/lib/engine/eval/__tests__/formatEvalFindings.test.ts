import { describe, expect, test, vi } from "vitest";
import { getCurrentAdapterFixture } from "@/fixtures/engine/current-adapter/currentAdapterFixtures";
import { evaluateCurrentAdapters } from "@/lib/engine/eval/evaluateCurrentAdapters";
import { evaluateSampleReport } from "@/lib/engine/eval/evaluateSampleReport";
import { formatEvalFindings } from "@/lib/engine/eval/formatEvalFindings";
import { sampleFullNatalReport, sampleFullTransitReport } from "@/lib/engine/eval/sampleReports";
import { summarizeEvalResult } from "@/lib/engine/eval/rubric";

describe("formatEvalFindings", () => {
  test("includes ideal sample and current adapter fixture sections", () => {
    const output = formatEvalFindings({
      idealResults: [
        resultEntry("FullNatalReport sample", evaluateSampleReport(sampleFullNatalReport)),
        resultEntry("FullTransitReport sample", evaluateSampleReport(sampleFullTransitReport)),
      ],
      fixtureResults: currentFixtureEntries(),
    });

    expect(output).toContain("Engine Eval Findings");
    expect(output).toContain("Ideal Sample Reports");
    expect(output).toContain("- FullNatalReport sample: PASS");
    expect(output).toContain("- FullTransitReport sample: PASS");
    expect(output).toContain("Current Adapter Fixtures");
    expect(output).toContain("Informational only");
  });

  test("lists weak dimensions and finding notes for informational fixture entries", () => {
    const output = formatEvalFindings({
      idealResults: [],
      fixtureResults: [weakFixtureEntry()],
    });

    expect(output).toContain("repetitionControl: weak");
    expect(output).toContain("jargonControl: weak");
    expect(output).toContain("Finding: A user-facing line is repeated.");
    expect(output).toContain("Finding: Technical astrology terms appear in normal user-facing lines.");
    expect(output).toContain("Top Findings By Dimension");
    expect(output).toContain("repetitionControl");
    expect(output).toContain("Synthetic weak fixture");
  });

  test("includes per-dimension score summaries", () => {
    const output = formatEvalFindings({
      idealResults: [resultEntry("FullNatalReport sample", evaluateSampleReport(sampleFullNatalReport))],
      fixtureResults: [],
    });

    expect(output).toContain("chartGrounding:");
    expect(output).toContain("privacySafety:");
    expect(output).toContain("technicalAccuracy:");
  });

  test("does not make network or OpenAI calls", () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    formatEvalFindings({
      idealResults: [resultEntry("FullTransitReport sample", evaluateSampleReport(sampleFullTransitReport))],
      fixtureResults: currentFixtureEntries(),
    });

    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });
});

function currentFixtureEntries() {
  const fixture = getCurrentAdapterFixture("known-birth-time");
  const result = evaluateCurrentAdapters(fixture);
  return [
    resultEntry(`${fixture.label} natal`, result.natalEvalResult),
    resultEntry(`${fixture.label} transit`, result.transitEvalResult),
  ];
}

function resultEntry(label: string, evalResult: ReturnType<typeof evaluateSampleReport>) {
  return {
    label,
    evalResult,
    summary: summarizeEvalResult(evalResult),
  };
}

function weakFixtureEntry() {
  const evalResult = {
    rubricVersion: "1",
    findings: [
      {
        dimension: "repetitionControl",
        score: 2,
        note: "A user-facing line is repeated.",
        evidence: ["same line twice"],
      },
      {
        dimension: "jargonControl",
        score: 2,
        note: "Technical astrology terms appear in normal user-facing lines.",
        evidence: ["natal"],
      },
    ],
  } satisfies ReturnType<typeof evaluateSampleReport>;

  return resultEntry("Synthetic weak fixture", evalResult);
}
