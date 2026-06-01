import type { AstrologyContext } from "@/lib/astro/types";
import { evaluateSampleReport } from "@/lib/engine/eval/evaluateSampleReport";
import {
  summarizeEvalResult,
  type EngineEvalDimension,
  type EngineEvalResult,
  type EngineEvalSummary,
} from "@/lib/engine/eval/rubric";
import { buildFullNatalReport } from "@/lib/engine/reports/buildFullNatalReport";
import { buildNativeNatalReport } from "@/lib/engine/reports/buildNativeNatalReport";
import type { FullNatalReport, NatalPlacementRead } from "@/lib/engine/types";

export type EvaluateNativeNatalReportArgs = {
  context: AstrologyContext;
  styleProfileId?: string;
  adapterStyleProfileId?: string;
  chartFactsId?: string | null;
  generatedAtISO?: string | null;
};

export type NativeNatalReportEvalResult = {
  nativeReport: FullNatalReport;
  adapterBackedReport: FullNatalReport;
  nativeEvalResult: EngineEvalResult;
  adapterBackedEvalResult: EngineEvalResult;
  nativeSummary: EngineEvalSummary;
  adapterBackedSummary: EngineEvalSummary;
  nativeWeakDimensions: EngineEvalDimension[];
  adapterBackedWeakDimensions: EngineEvalDimension[];
  comparison: NativeNatalReportComparison;
};

export type NativeNatalReportComparison = {
  identitySynthesis: StringFieldComparison;
  bigThreeSynthesis: StringFieldComparison;
  bigThree: {
    native: BigThreePresence;
    adapterBacked: BigThreePresence;
  };
  placements: CountComparison;
  loudHouses: CountComparison;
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

type StringFieldComparison = {
  nativePresent: boolean;
  adapterBackedPresent: boolean;
  exactMatch: boolean;
};

type BigThreePresence = {
  sun: boolean;
  moon: boolean;
  rising: boolean;
};

type CountComparison = {
  nativeCount: number;
  adapterBackedCount: number;
};

export function evaluateNativeNatalReport({
  context,
  styleProfileId,
  adapterStyleProfileId,
  chartFactsId,
  generatedAtISO = null,
}: EvaluateNativeNatalReportArgs): NativeNatalReportEvalResult {
  const nativeReport = buildNativeNatalReport({
    context,
    styleProfileId,
    chartFactsId,
    generatedAtISO,
  });
  const adapterBackedReport = buildFullNatalReport({
    context,
    styleProfileId: adapterStyleProfileId,
    chartFactsId,
    generatedAtISO,
  });
  const nativeEvalResult = evaluateSampleReport(nativeReport);
  const adapterBackedEvalResult = evaluateSampleReport(adapterBackedReport);
  const nativeSummary = summarizeEvalResult(nativeEvalResult);
  const adapterBackedSummary = summarizeEvalResult(adapterBackedEvalResult);

  return {
    nativeReport,
    adapterBackedReport,
    nativeEvalResult,
    adapterBackedEvalResult,
    nativeSummary,
    adapterBackedSummary,
    nativeWeakDimensions: nativeSummary.failingDimensions,
    adapterBackedWeakDimensions: adapterBackedSummary.failingDimensions,
    comparison: compareNativeAndAdapterBackedNatalReports(nativeReport, adapterBackedReport),
  };
}

export function compareNativeAndAdapterBackedNatalReports(
  nativeReport: FullNatalReport,
  adapterBackedReport: FullNatalReport
): NativeNatalReportComparison {
  return {
    identitySynthesis: compareStringField(nativeReport.identitySynthesis, adapterBackedReport.identitySynthesis),
    bigThreeSynthesis: compareStringField(nativeReport.bigThreeSynthesis, adapterBackedReport.bigThreeSynthesis),
    bigThree: {
      native: bigThreePresence(nativeReport),
      adapterBacked: bigThreePresence(adapterBackedReport),
    },
    placements: {
      nativeCount: placementReads(nativeReport).length,
      adapterBackedCount: placementReads(adapterBackedReport).length,
    },
    loudHouses: {
      nativeCount: nativeReport.loudHouseReads.length,
      adapterBackedCount: adapterBackedReport.loudHouseReads.length,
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

function compareStringField(nativeValue: string, adapterBackedValue: string): StringFieldComparison {
  return {
    nativePresent: nativeValue.trim().length > 0,
    adapterBackedPresent: adapterBackedValue.trim().length > 0,
    exactMatch: nativeValue === adapterBackedValue,
  };
}

function bigThreePresence(report: FullNatalReport): BigThreePresence {
  return {
    sun: Boolean(report.sunRead),
    moon: Boolean(report.moonRead),
    rising: Boolean(report.risingRead),
  };
}

function placementReads(report: FullNatalReport): NatalPlacementRead[] {
  return [
    report.sunRead,
    report.moonRead,
    report.risingRead,
    ...report.personalPlanetReads,
    ...report.outerPlanetReads,
    ...report.chartPatterns,
    ...report.chartTensions,
  ].filter((read): read is NatalPlacementRead => Boolean(read));
}
