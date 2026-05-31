import type { EngineSampleReport } from "@/lib/engine/eval/evaluateSampleReport";
import { evaluateSampleReport } from "@/lib/engine/eval/evaluateSampleReport";
import { sampleFullNatalReport, sampleFullTransitReport } from "@/lib/engine/eval/sampleReports";
import { currentAdapterFixtures } from "@/fixtures/engine/current-adapter/currentAdapterFixtures";
import { evaluateCurrentAdapters } from "@/lib/engine/eval/evaluateCurrentAdapters";
import type { EngineEvalResult, EngineEvalSummary } from "@/lib/engine/eval/rubric";
import { getEngineEvalRubric, summarizeEvalResult } from "@/lib/engine/eval/rubric";

export type EngineEvalSampleEntry = {
  label: string;
  report: EngineSampleReport;
};

export type EngineEvalSampleRunResult = {
  label: string;
  reportType: EngineSampleReport["reportType"];
  evalResult: EngineEvalResult;
  summary: EngineEvalSummary;
};

export type EngineEvalSamplesRun = {
  title: "Engine Eval Samples";
  results: EngineEvalSampleRunResult[];
  fixtureResults: EngineEvalSampleRunResult[];
  passing: boolean;
  exitCode: 0 | 1;
  output: string;
};

export function getDefaultEngineEvalSampleEntries(): EngineEvalSampleEntry[] {
  return [
    { label: "FullNatalReport sample", report: sampleFullNatalReport },
    { label: "FullTransitReport sample", report: sampleFullTransitReport },
  ];
}

export function runEngineEvalSamples(
  entries: readonly EngineEvalSampleEntry[] = getDefaultEngineEvalSampleEntries()
): EngineEvalSamplesRun {
  const results = entries.map((entry) => {
    const evalResult = evaluateSampleReport(entry.report);
    return {
      label: entry.label,
      reportType: entry.report.reportType,
      evalResult,
      summary: summarizeEvalResult(evalResult),
    };
  });
  const fixtureResults = getCurrentAdapterFixtureEvalResults();
  const passing = results.every((result) => result.summary.passing);

  return {
    title: "Engine Eval Samples",
    results,
    fixtureResults,
    passing,
    exitCode: passing ? 0 : 1,
    output: formatEngineEvalSamples(results, fixtureResults),
  };
}

export function formatEngineEvalSamples(
  results: readonly EngineEvalSampleRunResult[],
  fixtureResults: readonly EngineEvalSampleRunResult[] = []
): string {
  const sections = results.map((result) => formatResult(result));
  const fixtureSections = fixtureResults.map((result) => formatResult(result));
  return [
    "Engine Eval Samples",
    "",
    ...sections,
    ...(fixtureSections.length > 0 ? ["", "Current Adapter Fixtures", "", ...fixtureSections] : []),
  ].join("\n");
}

function getCurrentAdapterFixtureEvalResults(): EngineEvalSampleRunResult[] {
  return currentAdapterFixtures.flatMap((fixture) => {
    const result = evaluateCurrentAdapters(fixture);
    return [
      evalResultFor(`${fixture.label} natal`, result.natalEvalResult, "natal"),
      evalResultFor(`${fixture.label} transit`, result.transitEvalResult, "transit"),
    ];
  });
}

function evalResultFor(
  label: string,
  evalResult: EngineEvalResult,
  reportType: EngineSampleReport["reportType"]
): EngineEvalSampleRunResult {
  return {
    label,
    reportType,
    evalResult,
    summary: summarizeEvalResult(evalResult),
  };
}

function formatResult(result: EngineEvalSampleRunResult) {
  const status = result.summary.passing ? "PASS" : "FAIL";
  const average = result.summary.averageScore === null ? "n/a" : result.summary.averageScore.toFixed(2);
  const lines = [
    `${result.label}: ${status}`,
    `Average score: ${average}`,
    `Minimum passing score: ${result.summary.minimumPassingScore}`,
    ...dimensionLines(result.evalResult),
  ];

  if (result.summary.failingDimensions.length > 0) {
    lines.push(`Failing dimensions: ${result.summary.failingDimensions.join(", ")}`);
  }
  if (result.summary.requiredFailures.length > 0) {
    lines.push(`Required failures: ${result.summary.requiredFailures.join(", ")}`);
  }

  return lines.join("\n");
}

function dimensionLines(result: EngineEvalResult) {
  const rubricDimensions = getEngineEvalRubric().dimensions;
  const findingsByDimension = new Map(result.findings.map((finding) => [finding.dimension, finding]));

  return rubricDimensions.map((dimension) => {
    const finding = findingsByDimension.get(dimension.id);
    const score = finding ? finding.score : "missing";
    return `- ${dimension.id}: ${score}`;
  });
}
