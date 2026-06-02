import type { AstrologyContext, RankedTransit } from "@/lib/astro/types";
import { evaluateSampleReport } from "@/lib/engine/eval/evaluateSampleReport";
import {
  summarizeEvalResult,
  type EngineEvalDimension,
  type EngineEvalResult,
  type EngineEvalSummary,
} from "@/lib/engine/eval/rubric";
import { buildFullTransitReport } from "@/lib/engine/reports/buildFullTransitReport";
import { buildNativeTransitReport } from "@/lib/engine/reports/buildNativeTransitReport";
import type { AstroLoreReport } from "@/lib/lore/types";
import type { FullTransitReport } from "@/lib/engine/types";

export type EvaluateNativeTransitReportArgs = {
  context: AstrologyContext;
  report: AstroLoreReport;
  selectedTransit?: RankedTransit | null;
  rankedTransits?: readonly RankedTransit[];
  selectedTransitKey?: string | null;
  styleProfileId?: string;
  adapterStyleProfileId?: string;
  chartFactsId?: string | null;
  generatedAtISO?: string | null;
};

export type NativeTransitReportEvalResult = {
  nativeReport: FullTransitReport;
  adapterBackedReport: FullTransitReport;
  nativeEvalResult: EngineEvalResult;
  adapterBackedEvalResult: EngineEvalResult;
  nativeSummary: EngineEvalSummary;
  adapterBackedSummary: EngineEvalSummary;
  nativeWeakDimensions: EngineEvalDimension[];
  adapterBackedWeakDimensions: EngineEvalDimension[];
  selectedTransitKey: string;
  keyTransitIdentity: string;
  comparison: NativeTransitReportComparison;
};

export type NativeTransitReportKey = {
  selectedTransitKey: string;
  keyTransitIdentity: string;
};

export type NativeTransitReportComparison = {
  selectedTransitKey: {
    native: string;
    adapterBacked: string;
    matches: boolean;
  };
  featuredInfluence: {
    nativeLabel: string;
    adapterBackedLabel: string;
    labelMatches: boolean;
  };
  shortTermInfluences: CountComparison;
  longTermInfluences: CountComparison;
  shareLines: CountComparison;
  safetyFlags: {
    birthTimeKnownMatches: boolean;
    housesVisibleMatches: boolean;
    shareSafeMatches: boolean;
    privateBirthDataExcludedMatches: boolean;
  };
  meta: {
    nativeChartFactsId: string | null | undefined;
    adapterBackedChartFactsId: string | null | undefined;
    chartFactsIdMatches: boolean;
    nativeStyleProfileId: string;
    adapterBackedStyleProfileId: string;
  };
};

type CountComparison = {
  nativeCount: number;
  adapterBackedCount: number;
};

export function evaluateNativeTransitReport({
  context,
  report,
  selectedTransit,
  rankedTransits,
  selectedTransitKey,
  styleProfileId,
  adapterStyleProfileId,
  chartFactsId,
  generatedAtISO = null,
}: EvaluateNativeTransitReportArgs): NativeTransitReportEvalResult {
  const selected = selectedTransit ?? rankedTransits?.[0] ?? context.rankedTransits[0] ?? null;
  if (!selected) {
    throw new Error("evaluateNativeTransitReport requires a selected transit or ranked transit.");
  }

  const nativeReport = buildNativeTransitReport({
    context,
    selectedTransit: selected,
    rankedTransits,
    selectedTransitKey,
    styleProfileId,
    chartFactsId,
    generatedAtISO,
  });
  const adapterBackedReport = buildFullTransitReport({
    report,
    context,
    selectedTransit: selected,
    styleProfileId: adapterStyleProfileId,
    chartFactsId,
    generatedAtISO,
  });
  const nativeEvalResult = evaluateSampleReport(nativeReport);
  const adapterBackedEvalResult = evaluateSampleReport(adapterBackedReport);
  const nativeSummary = summarizeEvalResult(nativeEvalResult);
  const adapterBackedSummary = summarizeEvalResult(adapterBackedEvalResult);
  const key = nativeTransitReportKey(nativeReport);

  return {
    nativeReport,
    adapterBackedReport,
    nativeEvalResult,
    adapterBackedEvalResult,
    nativeSummary,
    adapterBackedSummary,
    nativeWeakDimensions: nativeSummary.failingDimensions,
    adapterBackedWeakDimensions: adapterBackedSummary.failingDimensions,
    selectedTransitKey: key.selectedTransitKey,
    keyTransitIdentity: key.keyTransitIdentity,
    comparison: compareNativeAndAdapterBackedTransitReports(nativeReport, adapterBackedReport),
  };
}

export function nativeTransitReportKey(report: FullTransitReport): NativeTransitReportKey {
  return {
    selectedTransitKey: report.featuredInfluence.id,
    keyTransitIdentity: report.featuredInfluence.plainLanguageLabel,
  };
}

export function compareNativeAndAdapterBackedTransitReports(
  nativeReport: FullTransitReport,
  adapterBackedReport: FullTransitReport
): NativeTransitReportComparison {
  return {
    selectedTransitKey: {
      native: nativeReport.featuredInfluence.id,
      adapterBacked: adapterBackedReport.featuredInfluence.id,
      matches: nativeReport.featuredInfluence.id === adapterBackedReport.featuredInfluence.id,
    },
    featuredInfluence: {
      nativeLabel: nativeReport.featuredInfluence.plainLanguageLabel,
      adapterBackedLabel: adapterBackedReport.featuredInfluence.plainLanguageLabel,
      labelMatches:
        nativeReport.featuredInfluence.plainLanguageLabel ===
        adapterBackedReport.featuredInfluence.plainLanguageLabel,
    },
    shortTermInfluences: {
      nativeCount: nativeReport.shortTermInfluences.length,
      adapterBackedCount: adapterBackedReport.shortTermInfluences.length,
    },
    longTermInfluences: {
      nativeCount: nativeReport.longTermInfluences.length,
      adapterBackedCount: adapterBackedReport.longTermInfluences.length,
    },
    shareLines: {
      nativeCount: nativeReport.shareLines.length,
      adapterBackedCount: adapterBackedReport.shareLines.length,
    },
    safetyFlags: {
      birthTimeKnownMatches:
        nativeReport.safetyFlags.birthTimeKnown === adapterBackedReport.safetyFlags.birthTimeKnown,
      housesVisibleMatches:
        nativeReport.safetyFlags.housesVisible === adapterBackedReport.safetyFlags.housesVisible,
      shareSafeMatches: nativeReport.safetyFlags.shareSafe === adapterBackedReport.safetyFlags.shareSafe,
      privateBirthDataExcludedMatches:
        nativeReport.safetyFlags.privateBirthDataExcluded ===
        adapterBackedReport.safetyFlags.privateBirthDataExcluded,
    },
    meta: {
      nativeChartFactsId: nativeReport.meta.chartFactsId,
      adapterBackedChartFactsId: adapterBackedReport.meta.chartFactsId,
      chartFactsIdMatches: nativeReport.meta.chartFactsId === adapterBackedReport.meta.chartFactsId,
      nativeStyleProfileId: nativeReport.meta.styleProfileId,
      adapterBackedStyleProfileId: adapterBackedReport.meta.styleProfileId,
    },
  };
}
