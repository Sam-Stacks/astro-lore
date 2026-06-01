import type { FullNatalReport } from "@/lib/engine/types";
import {
  buildCurrentFullNatalReport,
  type BuildCurrentFullNatalReportArgs,
} from "@/lib/engine/adapters/currentNatalReportAdapter";

export type BuildFullNatalReportArgs = BuildCurrentFullNatalReportArgs;

export function buildFullNatalReport(args: BuildFullNatalReportArgs): FullNatalReport {
  return buildCurrentFullNatalReport({
    ...args,
    chartFactsId: chartFactsIdFor(args),
  });
}

function chartFactsIdFor(args: BuildFullNatalReportArgs) {
  if (args.chartFactsId !== undefined) return args.chartFactsId;
  return args.context.meta?.chartFactsHash ?? null;
}
