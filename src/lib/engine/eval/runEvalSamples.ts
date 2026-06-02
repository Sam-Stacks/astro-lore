import type { EngineSampleReport } from "@/lib/engine/eval/evaluateSampleReport";
import { evaluateSampleReport } from "@/lib/engine/eval/evaluateSampleReport";
import { sampleFullNatalReport, sampleFullTransitReport } from "@/lib/engine/eval/sampleReports";
import { currentAdapterFixtures } from "@/fixtures/engine/current-adapter/currentAdapterFixtures";
import { evaluateCurrentAdapters } from "@/lib/engine/eval/evaluateCurrentAdapters";
import {
  evaluateNativeNatalReport,
  type NativeNatalReportComparison,
} from "@/lib/engine/eval/evaluateNativeNatalReport";
import { evaluateNativeTransitReport } from "@/lib/engine/eval/evaluateNativeTransitReport";
import type { EngineEvalResult, EngineEvalSummary } from "@/lib/engine/eval/rubric";
import { summarizeEvalResult } from "@/lib/engine/eval/rubric";
import { formatEvalFindings, type NativeTransitEvalEntry } from "@/lib/engine/eval/formatEvalFindings";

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

export type EngineEvalNativeNatalComparisonResult = {
  label: string;
  nativeReportType: "natal";
  adapterBackedReportType: "natal";
  comparison: NativeNatalReportComparison;
};

export type EngineEvalSamplesRun = {
  title: "Engine Eval Samples";
  results: EngineEvalSampleRunResult[];
  nativeNatalResults: EngineEvalSampleRunResult[];
  nativeTransitResults: NativeTransitEvalEntry[];
  nativeNatalComparisons: EngineEvalNativeNatalComparisonResult[];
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
  const nativeNatalRuns = getNativeNatalEvalRuns();
  const nativeNatalResults = nativeNatalRuns.map((run) => run.evalResult);
  const nativeNatalComparisons = nativeNatalRuns.map((run) => run.comparisonResult);
  const nativeTransitResults = getNativeTransitEvalResults();
  const fixtureResults = getCurrentAdapterFixtureEvalResults();
  const passing = results.every((result) => result.summary.passing);

  return {
    title: "Engine Eval Samples",
    results,
    nativeNatalResults,
    nativeTransitResults,
    nativeNatalComparisons,
    fixtureResults,
    passing,
    exitCode: passing ? 0 : 1,
    output: formatEngineEvalSamples(
      results,
      fixtureResults,
      nativeNatalResults,
      nativeNatalComparisons,
      nativeTransitResults
    ),
  };
}

export function formatEngineEvalSamples(
  results: readonly EngineEvalSampleRunResult[],
  fixtureResults: readonly EngineEvalSampleRunResult[] = [],
  nativeNatalResults: readonly EngineEvalSampleRunResult[] = [],
  nativeNatalComparisons: readonly EngineEvalNativeNatalComparisonResult[] = [],
  nativeTransitResults: readonly NativeTransitEvalEntry[] = []
): string {
  return formatEvalFindings({
    idealResults: results,
    nativeNatalResults,
    nativeTransitResults,
    nativeNatalComparisons,
    fixtureResults,
  });
}

function getNativeNatalEvalRuns(): Array<{
  evalResult: EngineEvalSampleRunResult;
  comparisonResult: EngineEvalNativeNatalComparisonResult;
}> {
  const fixture = currentAdapterFixtures[0];
  const result = evaluateNativeNatalReport({
    context: fixture.context,
    chartFactsId: fixture.chartFactsId,
    generatedAtISO: fixture.generatedAtISO,
  });

  return [
    {
      evalResult: evalResultFor("Native natal report", result.nativeEvalResult, "natal"),
      comparisonResult: {
        label: "Native natal vs adapter-backed natal",
        nativeReportType: result.nativeReport.reportType,
        adapterBackedReportType: result.adapterBackedReport.reportType,
        comparison: result.comparison,
      },
    },
  ];
}

function getNativeTransitEvalResults(): NativeTransitEvalEntry[] {
  const fixture = currentAdapterFixtures[0];
  const result = evaluateNativeTransitReport({
    context: fixture.context,
    selectedTransit: fixture.selectedTransit,
    chartFactsId: fixture.chartFactsId,
    generatedAtISO: fixture.generatedAtISO,
  });

  return [
    {
      ...evalResultFor("Native transit report", result.nativeEvalResult, "transit"),
      selectedTransitKey: result.selectedTransitKey,
      keyTransitIdentity: result.keyTransitIdentity,
    },
  ];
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
