import type { AstrologyContext, RankedTransit } from "@/lib/astro/types";
import type { AstroLoreReport } from "@/lib/lore/types";
import { buildCurrentFullNatalReport } from "@/lib/engine/adapters/currentNatalReportAdapter";
import { buildCurrentFullTransitReport } from "@/lib/engine/adapters/currentTransitReportAdapter";
import type { FullNatalReport, FullTransitReport } from "@/lib/engine/types";
import { evaluateSampleReport } from "@/lib/engine/eval/evaluateSampleReport";
import type { EngineEvalResult } from "@/lib/engine/eval/rubric";

export type EvaluateCurrentAdaptersArgs = {
  context: AstrologyContext;
  report: AstroLoreReport;
  selectedTransit: RankedTransit;
  styleProfileId?: string;
  chartFactsId?: string | null;
  generatedAtISO?: string | null;
};

export type CurrentAdaptersEvalResult = {
  natalReport: FullNatalReport;
  transitReport: FullTransitReport;
  natalEvalResult: EngineEvalResult;
  transitEvalResult: EngineEvalResult;
};

export function evaluateCurrentAdapters({
  context,
  report,
  selectedTransit,
  styleProfileId = "astro-lore-current-adapters",
  chartFactsId = null,
  generatedAtISO = null,
}: EvaluateCurrentAdaptersArgs): CurrentAdaptersEvalResult {
  const natalReport = buildCurrentFullNatalReport({
    context,
    styleProfileId,
    chartFactsId,
    generatedAtISO,
  });
  const transitReport = buildCurrentFullTransitReport({
    report,
    context,
    selectedTransit,
    styleProfileId,
    chartFactsId,
    generatedAtISO,
  });

  return {
    natalReport,
    transitReport,
    natalEvalResult: evaluateSampleReport(natalReport),
    transitEvalResult: evaluateSampleReport(transitReport),
  };
}
