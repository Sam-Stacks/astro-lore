import type { RankedTransitTiming } from "@/lib/astro/types";

const PREFIX = "Use the Timing card under this section for ";

/**
 * Wording for howLongThisLasts that matches what the Timing card actually renders:
 * Chapter arc always; Plot points only if peakWindows exist; Exact hits only if exactHitDates exist.
 */
export function timingCardHowLongInstruction(tm: RankedTransitTiming | null | undefined): string | null {
  if (!tm) return null;
  const hasArc = Boolean(tm.activeFrom?.trim());
  if (!hasArc) return null;

  const hasPeaks = Array.isArray(tm.peakWindows) && tm.peakWindows.length > 0;
  const hasExact = Array.isArray(tm.exactHitDates) && tm.exactHitDates.length > 0;

  if (!hasPeaks && !hasExact) {
    return `${PREFIX}the chapter arc.`.trim();
  }
  if (hasPeaks && !hasExact) {
    return `${PREFIX}the chapter arc and plot points.`.trim();
  }
  if (!hasPeaks && hasExact) {
    return `${PREFIX}the chapter arc and exact-hit dates.`.trim();
  }
  return `${PREFIX}the chapter arc, plot points, and exact-hit dates.`.trim();
}
