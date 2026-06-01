import type { FullTransitReport } from "@/lib/engine/types";
import {
  buildCurrentFullTransitReport,
  type BuildCurrentFullTransitReportArgs,
} from "@/lib/engine/adapters/currentTransitReportAdapter";

export type BuildFullTransitReportArgs = BuildCurrentFullTransitReportArgs;

export function buildFullTransitReport(args: BuildFullTransitReportArgs): FullTransitReport {
  return buildCurrentFullTransitReport({
    ...args,
    chartFactsId: chartFactsIdFor(args),
  });
}

function chartFactsIdFor(args: BuildFullTransitReportArgs) {
  if (args.chartFactsId !== undefined) return args.chartFactsId;
  return args.context.meta?.chartFactsHash ?? null;
}
