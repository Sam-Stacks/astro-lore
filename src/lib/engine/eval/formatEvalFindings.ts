import type { NativeNatalReportComparison } from "@/lib/engine/eval/evaluateNativeNatalReport";
import type { NativeTransitReportComparison } from "@/lib/engine/eval/evaluateNativeTransitReport";
import type { EngineEvalDimension, EngineEvalResult, EngineEvalSummary } from "@/lib/engine/eval/rubric";
import { getEngineEvalRubric } from "@/lib/engine/eval/rubric";

export type EvalFindingsEntry = {
  label: string;
  evalResult: EngineEvalResult;
  summary: EngineEvalSummary;
};

export type NativeNatalComparisonEntry = {
  label: string;
  nativeReportType: "natal";
  adapterBackedReportType: "natal";
  comparison: NativeNatalReportComparison;
};

export type NativeTransitEvalEntry = EvalFindingsEntry & {
  selectedTransitKey: string;
  keyTransitIdentity: string;
};

export type NativeTransitComparisonEntry = {
  label: string;
  nativeReportType: "transit";
  adapterBackedReportType: "transit";
  comparison: NativeTransitReportComparison;
};

export type FormatEvalFindingsArgs = {
  idealResults: readonly EvalFindingsEntry[];
  nativeNatalResults?: readonly EvalFindingsEntry[];
  nativeTransitResults?: readonly NativeTransitEvalEntry[];
  nativeNatalComparisons?: readonly NativeNatalComparisonEntry[];
  nativeTransitComparisons?: readonly NativeTransitComparisonEntry[];
  fixtureResults: readonly EvalFindingsEntry[];
};

export function formatEvalFindings({
  idealResults,
  nativeNatalResults = [],
  nativeTransitResults = [],
  nativeNatalComparisons = [],
  nativeTransitComparisons = [],
  fixtureResults,
}: FormatEvalFindingsArgs): string {
  return [
    "Engine Eval Findings",
    "",
    "Ideal Sample Reports",
    ...formatEntries(idealResults, "standard"),
    "",
    "Native Natal Report",
    "Informational only - does not fail CI.",
    ...formatNativeNatalEntries(nativeNatalResults),
    "",
    "Native Transit Report",
    "Informational only - does not fail CI.",
    ...formatNativeTransitEntries(nativeTransitResults),
    "",
    "Native vs Adapter Transit Comparison",
    "Informational only - does not fail CI.",
    ...formatNativeTransitComparisons(nativeTransitComparisons),
    "",
    "Native vs Adapter Natal Comparison",
    "Informational only - does not fail CI.",
    ...formatNativeNatalComparisons(nativeNatalComparisons),
    "",
    "Current Adapter Fixtures",
    "Informational only - does not fail CI.",
    ...formatEntries(fixtureResults, "informational"),
    ...formatFindingRollup(fixtureResults),
  ].join("\n");
}

function formatEntries(entries: readonly EvalFindingsEntry[], mode: "standard" | "informational") {
  if (entries.length === 0) return ["- none"];

  return entries.flatMap((entry) => formatEntry(entry, mode));
}

function formatNativeNatalEntries(entries: readonly EvalFindingsEntry[]) {
  if (entries.length === 0) return ["- none"];

  return entries.flatMap((entry) => {
    const average = entry.summary.averageScore === null ? "n/a" : entry.summary.averageScore.toFixed(2);
    const weakFindings = entry.evalResult.findings.filter(
      (finding) => finding.score < entry.summary.minimumPassingScore
    );
    const weakDimensions =
      weakFindings.length > 0 ? weakFindings.map((finding) => finding.dimension).join(", ") : "none";

    return [
      `- ${entry.label}: INFO (${entry.summary.passing ? "PASS" : "FAIL"})`,
      `  Average score: ${average}`,
      `  Weak dimensions: ${weakDimensions}`,
      `  privacySafety: ${dimensionScore(entry.evalResult, "privacySafety")}`,
      `  chartGrounding: ${dimensionScore(entry.evalResult, "chartGrounding")}`,
    ];
  });
}

function formatNativeTransitEntries(entries: readonly NativeTransitEvalEntry[]) {
  if (entries.length === 0) return ["- none"];

  return entries.flatMap((entry) => {
    const average = entry.summary.averageScore === null ? "n/a" : entry.summary.averageScore.toFixed(2);
    const weakFindings = entry.evalResult.findings.filter(
      (finding) => finding.score < entry.summary.minimumPassingScore
    );
    const weakDimensions =
      weakFindings.length > 0 ? weakFindings.map((finding) => finding.dimension).join(", ") : "none";

    return [
      `- ${entry.label}: INFO (${entry.summary.passing ? "PASS" : "FAIL"})`,
      `  Average score: ${average}`,
      `  Weak dimensions: ${weakDimensions}`,
      `  privacySafety: ${dimensionScore(entry.evalResult, "privacySafety")}`,
      `  chartGrounding: ${dimensionScore(entry.evalResult, "chartGrounding")}`,
      `  Key transit: ${entry.keyTransitIdentity}`,
      `  selectedTransitKey: ${entry.selectedTransitKey}`,
    ];
  });
}

function formatNativeTransitComparisons(entries: readonly NativeTransitComparisonEntry[]) {
  if (entries.length === 0) return ["- none"];

  return entries.flatMap((entry) => {
    const comparison = entry.comparison;

    return [
      `- ${entry.label}: INFO`,
      `  FullTransitReport compatible: native ${yesNo(entry.nativeReportType === "transit")} / adapter ${yesNo(entry.adapterBackedReportType === "transit")}`,
      `  chartFactsId match: ${yesNo(comparison.meta.chartFactsIdMatches)}`,
      `  selectedTransitKey match: ${yesNo(comparison.selectedTransitKey.matches)}`,
      `  featuredInfluence label: native ${comparison.featuredInfluence.nativeLabel} / adapter ${comparison.featuredInfluence.adapterBackedLabel}`,
      `  shortTermInfluence count: native ${comparison.shortTermInfluences.nativeCount} / adapter ${comparison.shortTermInfluences.adapterBackedCount}`,
      `  longTermInfluence count: native ${comparison.longTermInfluences.nativeCount} / adapter ${comparison.longTermInfluences.adapterBackedCount}`,
      `  shareLine count: native ${comparison.shareLines.nativeCount} / adapter ${comparison.shareLines.adapterBackedCount}`,
      `  safety flags match: ${yesNo(transitSafetyFlagsMatch(comparison))}`,
      `  style profiles: native ${comparison.meta.nativeStyleProfileId} / adapter ${comparison.meta.adapterBackedStyleProfileId}`,
    ];
  });
}

function formatNativeNatalComparisons(entries: readonly NativeNatalComparisonEntry[]) {
  if (entries.length === 0) return ["- none"];

  return entries.flatMap((entry) => {
    const comparison = entry.comparison;
    const bigThreeNative = formatBigThree(comparison.bigThree.native);
    const bigThreeAdapter = formatBigThree(comparison.bigThree.adapterBacked);

    return [
      `- ${entry.label}: INFO`,
      `  FullNatalReport compatible: native ${yesNo(entry.nativeReportType === "natal")} / adapter ${yesNo(entry.adapterBackedReportType === "natal")}`,
      `  chartFactsId match: ${yesNo(comparison.meta.chartFactsIdMatches)}`,
      `  identitySynthesis present: native ${yesNo(comparison.identitySynthesis.nativePresent)} / adapter ${yesNo(comparison.identitySynthesis.adapterBackedPresent)}`,
      `  Big Three present: native ${bigThreeNative} / adapter ${bigThreeAdapter}`,
      `  placement count: native ${comparison.placements.nativeCount} / adapter ${comparison.placements.adapterBackedCount}`,
      `  loudHouse count: native ${comparison.loudHouses.nativeCount} / adapter ${comparison.loudHouses.adapterBackedCount}`,
      `  shareLine count: native ${comparison.shareLines.nativeCount} / adapter ${comparison.shareLines.adapterBackedCount}`,
      `  safety flags match: ${yesNo(safetyFlagsMatch(comparison))}`,
      `  style profiles: native ${comparison.meta.nativeStyleProfileId} / adapter ${comparison.meta.adapterBackedStyleProfileId}`,
    ];
  });
}

function formatEntry(entry: EvalFindingsEntry, mode: "standard" | "informational") {
  const average = entry.summary.averageScore === null ? "n/a" : entry.summary.averageScore.toFixed(2);
  const status = mode === "informational" ? "INFO" : entry.summary.passing ? "PASS" : "FAIL";
  const weakFindings = entry.evalResult.findings.filter(
    (finding) => finding.score < entry.summary.minimumPassingScore
  );

  return [
    `- ${entry.label}: ${status} (avg ${average})`,
    `  Scores: ${dimensionScoreSummary(entry.evalResult)}`,
    ...(weakFindings.length > 0
      ? ["  Weak dimensions:", ...weakFindings.flatMap(formatWeakFinding)]
      : ["  Weak dimensions: none"]),
    ...(mode === "standard" && entry.summary.requiredFailures.length > 0
      ? [`  Required failures: ${entry.summary.requiredFailures.join(", ")}`]
      : []),
  ];
}

function formatBigThree(presence: NativeNatalReportComparison["bigThree"]["native"]) {
  const parts = [
    presence.sun ? "Sun" : null,
    presence.moon ? "Moon" : null,
    presence.rising ? "Rising" : null,
  ].filter((part): part is string => Boolean(part));
  return parts.length > 0 ? parts.join("/") : "none";
}

function safetyFlagsMatch(comparison: NativeNatalReportComparison) {
  return (
    comparison.safetyFlags.birthTimeKnownMatches &&
    comparison.safetyFlags.housesVisibleMatches &&
    comparison.safetyFlags.shareSafeMatches &&
    comparison.safetyFlags.privateBirthDataExcludedMatches
  );
}

function transitSafetyFlagsMatch(comparison: NativeTransitReportComparison) {
  return (
    comparison.safetyFlags.birthTimeKnownMatches &&
    comparison.safetyFlags.housesVisibleMatches &&
    comparison.safetyFlags.shareSafeMatches &&
    comparison.safetyFlags.privateBirthDataExcludedMatches
  );
}

function yesNo(value: boolean) {
  return value ? "yes" : "no";
}

function dimensionScoreSummary(result: EngineEvalResult) {
  const findingsByDimension = new Map(result.findings.map((finding) => [finding.dimension, finding]));

  return getEngineEvalRubric()
    .dimensions.map((dimension) => {
      const finding = findingsByDimension.get(dimension.id);
      return `${dimension.id}: ${finding?.score ?? "missing"}`;
    })
    .join(", ");
}

function dimensionScore(result: EngineEvalResult, dimension: EngineEvalDimension) {
  return result.findings.find((finding) => finding.dimension === dimension)?.score ?? "missing";
}

function formatWeakFinding(finding: EngineEvalResult["findings"][number]) {
  const label = scoreLabel(finding.score);
  const lines = [`  - ${finding.dimension}: ${label}`, `    Finding: ${finding.note}`];
  if (finding.evidence?.length) {
    lines.push(`    Evidence: ${finding.evidence.slice(0, 3).join(" | ")}`);
  }
  return lines;
}

function scoreLabel(score: number) {
  const scale = getEngineEvalRubric().scoreScale;
  return scale[score as keyof typeof scale] ?? "unknown";
}

function formatFindingRollup(entries: readonly EvalFindingsEntry[]) {
  const grouped = weakFindingsByDimension(entries);
  if (grouped.size === 0) return [];

  return [
    "",
    "Top Findings By Dimension",
    ...getEngineEvalRubric().dimensions.flatMap((dimension) => {
      const findings = grouped.get(dimension.id);
      if (!findings?.length) return [];
      return [
        `- ${dimension.id}`,
        ...findings.slice(0, 5).map((finding) => `  - ${finding.label}: ${finding.note}`),
      ];
    }),
  ];
}

function weakFindingsByDimension(entries: readonly EvalFindingsEntry[]) {
  const grouped = new Map<EngineEvalDimension, Array<{ label: string; note: string }>>();

  for (const entry of entries) {
    for (const finding of entry.evalResult.findings) {
      if (finding.score >= entry.summary.minimumPassingScore) continue;
      const findings = grouped.get(finding.dimension) ?? [];
      findings.push({ label: entry.label, note: finding.note });
      grouped.set(finding.dimension, findings);
    }
  }

  return grouped;
}
