import type { RankedTransit } from "@/lib/astro/types";
import type { AstroLoreReport } from "@/lib/lore/types";
import { breakdownAspectMeaningFromSelected } from "@/lib/lore/breakdownAspectMeaning";

function spokenAspectWord(aspect: RankedTransit["aspect"]): string {
  if (aspect === "conjunction") return "conjunct";
  if (aspect === "opposition") return "opposite";
  return aspect;
}

function natalPlainLabel(target: RankedTransit["natalTarget"]): string {
  return target === "Ascendant" ? "Ascendant" : target;
}

export function deterministicTransitBreakdownFromSelected(selected: RankedTransit): string {
  return `${selected.transitPlanet} ${spokenAspectWord(selected.aspect)} natal ${natalPlainLabel(selected.natalTarget)}`;
}

export function normalizeReportBreakdownForSelected(
  report: AstroLoreReport,
  selected: RankedTransit
): AstroLoreReport {
  return {
    ...report,
    astrologyBreakdown: {
      ...report.astrologyBreakdown,
      transit: deterministicTransitBreakdownFromSelected(selected),
      aspectMeaning: breakdownAspectMeaningFromSelected(selected),
    },
  };
}
