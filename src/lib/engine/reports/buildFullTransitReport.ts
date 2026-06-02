import type { FullTransitReport } from "@/lib/engine/types";
import {
  buildCurrentFullTransitReport,
  type BuildCurrentFullTransitReportArgs,
} from "@/lib/engine/adapters/currentTransitReportAdapter";
import { buildNativeTransitReport } from "@/lib/engine/reports/buildNativeTransitReport";

export type BuildFullTransitReportSource = "adapter" | "native";

export type BuildFullTransitReportArgs = BuildCurrentFullTransitReportArgs & {
  /** Internal-only switch for dev/test/eval paths. Public defaults stay adapter-backed. */
  source?: BuildFullTransitReportSource;
  /** Optional internal selected transit identity for native report comparisons. */
  selectedTransitKey?: string | null;
};

export function buildFullTransitReport({
  source = "adapter",
  selectedTransitKey,
  ...args
}: BuildFullTransitReportArgs): FullTransitReport {
  const chartFactsId = chartFactsIdFor(args);
  if (source === "native") {
    return buildNativeTransitReport({
      context: args.context,
      selectedTransit: args.selectedTransit,
      selectedTransitKey,
      styleProfileId: args.styleProfileId,
      chartFactsId,
      generatedAtISO: args.generatedAtISO,
    });
  }

  return buildCurrentFullTransitReport({
    ...args,
    chartFactsId,
  });
}

function chartFactsIdFor(args: BuildCurrentFullTransitReportArgs) {
  if (args.chartFactsId !== undefined) return args.chartFactsId;
  return args.context.meta?.chartFactsHash ?? null;
}
