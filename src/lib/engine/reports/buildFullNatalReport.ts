import type { FullNatalReport } from "@/lib/engine/types";
import {
  buildCurrentFullNatalReport,
  type BuildCurrentFullNatalReportArgs,
} from "@/lib/engine/adapters/currentNatalReportAdapter";
import { buildNativeNatalReport } from "@/lib/engine/reports/buildNativeNatalReport";

export type BuildFullNatalReportSource = "adapter" | "native";

export type BuildFullNatalReportArgs = BuildCurrentFullNatalReportArgs & {
  /** Internal-only switch for dev/test/eval paths. Public defaults stay adapter-backed. */
  source?: BuildFullNatalReportSource;
};

export function buildFullNatalReport({ source = "adapter", ...args }: BuildFullNatalReportArgs): FullNatalReport {
  const chartFactsId = chartFactsIdFor(args);
  if (source === "native") {
    return buildNativeNatalReport({
      context: args.context,
      styleProfileId: args.styleProfileId,
      chartFactsId,
      generatedAtISO: args.generatedAtISO,
    });
  }

  return buildCurrentFullNatalReport({
    ...args,
    chartFactsId,
  });
}

function chartFactsIdFor(args: BuildCurrentFullNatalReportArgs) {
  if (args.chartFactsId !== undefined) return args.chartFactsId;
  return args.context.meta?.chartFactsHash ?? null;
}
