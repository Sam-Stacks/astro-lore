import type { AstrologyContext, RankedTransit } from "@/lib/astro/types";
import { evaluateSampleReport } from "@/lib/engine/eval/evaluateSampleReport";
import {
  summarizeEvalResult,
  type EngineEvalDimension,
  type EngineEvalResult,
  type EngineEvalSummary,
} from "@/lib/engine/eval/rubric";
import { buildNativeTransitReport } from "@/lib/engine/reports/buildNativeTransitReport";
import type { FullTransitReport } from "@/lib/engine/types";

export type EvaluateNativeTransitReportArgs = {
  context: AstrologyContext;
  selectedTransit?: RankedTransit | null;
  rankedTransits?: readonly RankedTransit[];
  selectedTransitKey?: string | null;
  styleProfileId?: string;
  chartFactsId?: string | null;
  generatedAtISO?: string | null;
};

export type NativeTransitReportEvalResult = {
  nativeReport: FullTransitReport;
  nativeEvalResult: EngineEvalResult;
  nativeSummary: EngineEvalSummary;
  nativeWeakDimensions: EngineEvalDimension[];
  selectedTransitKey: string;
  keyTransitIdentity: string;
};

export type NativeTransitReportKey = {
  selectedTransitKey: string;
  keyTransitIdentity: string;
};

export function evaluateNativeTransitReport({
  context,
  selectedTransit,
  rankedTransits,
  selectedTransitKey,
  styleProfileId,
  chartFactsId,
  generatedAtISO = null,
}: EvaluateNativeTransitReportArgs): NativeTransitReportEvalResult {
  const nativeReport = buildNativeTransitReport({
    context,
    selectedTransit,
    rankedTransits,
    selectedTransitKey,
    styleProfileId,
    chartFactsId,
    generatedAtISO,
  });
  const nativeEvalResult = evaluateSampleReport(nativeReport);
  const nativeSummary = summarizeEvalResult(nativeEvalResult);
  const key = nativeTransitReportKey(nativeReport);

  return {
    nativeReport,
    nativeEvalResult,
    nativeSummary,
    nativeWeakDimensions: nativeSummary.failingDimensions,
    selectedTransitKey: key.selectedTransitKey,
    keyTransitIdentity: key.keyTransitIdentity,
  };
}

export function nativeTransitReportKey(report: FullTransitReport): NativeTransitReportKey {
  return {
    selectedTransitKey: report.featuredInfluence.id,
    keyTransitIdentity: report.featuredInfluence.plainLanguageLabel,
  };
}
