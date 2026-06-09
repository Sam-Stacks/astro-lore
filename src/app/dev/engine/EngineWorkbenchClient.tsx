"use client";

import { FormEvent, useMemo, useState } from "react";
import { buildFullNatalReport } from "@/lib/engine/reports/buildFullNatalReport";
import { buildFullTransitReport } from "@/lib/engine/reports/buildFullTransitReport";
import type { FullNatalReport, FullTransitReport } from "@/lib/engine/types";
import type { AstrologyContext, BirthFormInput, RankedTransit } from "@/lib/astro/types";
import type { GenerateChartResponse, GenerateReportResponse } from "@/lib/lore/types";

type WorkbenchStage = "idle" | "chart" | "today" | "done" | "error";

type HeaderTiming = Record<string, string | null>;

type PreferredReportPath = "adapter" | "native";

type ReportPathPanel = {
  title: string;
  value: unknown;
};

type ChartFactsIdentityStatus = "matched" | "unavailable" | "mismatch";

type ChartFactsIdentityComparison = {
  adapterBacked: string | null;
  native: string | null;
  status: ChartFactsIdentityStatus;
  meaningfulMatch: boolean;
  warning: string | null;
};

type WorkbenchScoreReasons = {
  scoreReasons: string[];
  scoreReasonNotes: string[];
};

type WorkbenchState = {
  chartResponse: GenerateChartResponse | null;
  reportResponse: GenerateReportResponse | null;
  adapterNatalReport: FullNatalReport | null;
  nativeNatalReport: FullNatalReport | null;
  natalComparison: NatalComparisonSummary;
  adapterTransitReport: FullTransitReport | null;
  nativeTransitReport: FullTransitReport | null;
  transitComparison: TransitComparisonSummary;
  chartHeaders: HeaderTiming | null;
  reportHeaders: HeaderTiming | null;
};

type NatalComparisonSummary = {
  chartFactsIdentity: ChartFactsIdentityComparison;
  placementCount: CountComparison;
  loudHouseCount: CountComparison;
  shareLineCount: CountComparison;
  safetyFlags: {
    birthTimeKnownMatches: boolean;
    housesVisibleMatches: boolean;
    shareSafeMatches: boolean;
    privateBirthDataExcludedMatches: boolean;
  };
  styleProfiles: {
    adapterBacked: string;
    native: string;
  };
};

type TransitComparisonSummary = {
  chartFactsIdentity: ChartFactsIdentityComparison;
  selectedTransitKey: {
    adapterBacked: string | null | undefined;
    native: string | null | undefined;
    matches: boolean;
  };
  featuredInfluence: {
    adapterBacked: string | null | undefined;
    native: string | null | undefined;
    matches: boolean;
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
  styleProfiles: {
    adapterBacked: string;
    native: string;
  };
};

type CountComparison = {
  adapterBacked: number;
  native: number;
  matches: boolean;
};

type BirthFormState = {
  name: string;
  birthDate: string;
  birthTime: string;
  birthTimeUnknown: boolean;
  birthPlace: string;
  outputLanguage: string;
};

const emptyWorkbenchState: WorkbenchState = {
  chartResponse: null,
  reportResponse: null,
  adapterNatalReport: null,
  nativeNatalReport: null,
  natalComparison: buildNatalComparison(null, null),
  adapterTransitReport: null,
  nativeTransitReport: null,
  transitComparison: buildTransitComparison(null, null),
  chartHeaders: null,
  reportHeaders: null,
};

export function orderReportPathPanels(
  preferredReportPath: PreferredReportPath,
  panels: { adapterBacked: ReportPathPanel; native: ReportPathPanel }
): ReportPathPanel[] {
  return preferredReportPath === "native"
    ? [panels.native, panels.adapterBacked]
    : [panels.adapterBacked, panels.native];
}

export function compareChartFactsIdentity(
  adapterBackedChartFactsId: string | null | undefined,
  nativeChartFactsId: string | null | undefined
): ChartFactsIdentityComparison {
  const adapterBacked = normalizeChartFactsIdentity(adapterBackedChartFactsId);
  const native = normalizeChartFactsIdentity(nativeChartFactsId);

  if (!adapterBacked && !native) {
    return {
      adapterBacked,
      native,
      status: "unavailable",
      meaningfulMatch: false,
      warning: "Chart facts identity is unavailable for both report paths.",
    };
  }

  if (adapterBacked && native && adapterBacked === native) {
    return {
      adapterBacked,
      native,
      status: "matched",
      meaningfulMatch: true,
      warning: null,
    };
  }

  return {
    adapterBacked,
    native,
    status: "mismatch",
    meaningfulMatch: false,
    warning: "Chart facts identity differs between adapter-backed and native report paths.",
  };
}

function normalizeChartFactsIdentity(value: string | null | undefined): string | null {
  const trimmed = typeof value === "string" ? value.trim() : "";
  return trimmed.length > 0 ? trimmed : null;
}

export function formatWorkbenchScoreReasons(
  scoreReasons: readonly string[],
  housesVisible: boolean
): WorkbenchScoreReasons {
  if (housesVisible) {
    return {
      scoreReasons: [...scoreReasons],
      scoreReasonNotes: [],
    };
  }

  const visibleReasons = scoreReasons.filter((reason) => !isHouseKnownScoreReason(reason));
  const hiddenHouseReasonCount = scoreReasons.length - visibleReasons.length;

  return {
    scoreReasons: visibleReasons,
    scoreReasonNotes:
      hiddenHouseReasonCount > 0
        ? [
            `${hiddenHouseReasonCount} house-based score ${
              hiddenHouseReasonCount === 1 ? "reason" : "reasons"
            } hidden because birth time is unknown.`,
          ]
        : [],
  };
}

function isHouseKnownScoreReason(reason: string): boolean {
  return /\b(?:transit|natal)\s+house\s+known\b/i.test(reason);
}

const defaultForm: BirthFormState = {
  name: "",
  birthDate: "",
  birthTime: "",
  birthTimeUnknown: false,
  birthPlace: "",
  outputLanguage: "en",
};

const privateResultKeys = new Set([
  "birthDate",
  "birthTime",
  "birthPlace",
  "latitude",
  "longitude",
  "coordinates",
  "rawInput",
  "apiKey",
  "prompt",
  "promptText",
  "contextJson",
]);

export function EngineWorkbenchClient() {
  const [form, setForm] = useState<BirthFormState>(defaultForm);
  const [stage, setStage] = useState<WorkbenchStage>("idle");
  const [error, setError] = useState<string | null>(null);
  const [state, setState] = useState<WorkbenchState>(emptyWorkbenchState);
  const [preferredReportPath, setPreferredReportPath] = useState<PreferredReportPath>("native");

  const chartFacts = useMemo(
    () =>
      state.chartResponse
        ? buildChartFacts({
            context: state.chartResponse.context,
            selectedTransit: state.chartResponse.selectedTransit,
            natalReport: state.adapterNatalReport,
          })
        : null,
    [state.chartResponse, state.adapterNatalReport]
  );

  const safetyPanel = useMemo(
    () =>
      buildSafetyPanel({
        context: state.chartResponse?.context ?? null,
        adapterNatalReport: state.adapterNatalReport,
        nativeNatalReport: state.nativeNatalReport,
        adapterTransitReport: state.adapterTransitReport,
        nativeTransitReport: state.nativeTransitReport,
        chartFacts,
      }),
    [
      chartFacts,
      state.chartResponse?.context,
      state.adapterNatalReport,
      state.nativeNatalReport,
      state.adapterTransitReport,
      state.nativeTransitReport,
    ]
  );

  const natalReportPanels = orderReportPathPanels(preferredReportPath, {
    adapterBacked: { title: "Adapter-backed FullNatalReport", value: state.adapterNatalReport },
    native: { title: "Native FullNatalReport", value: state.nativeNatalReport },
  });
  const transitReportPanels = orderReportPathPanels(preferredReportPath, {
    adapterBacked: { title: "Adapter-backed FullTransitReport", value: state.adapterTransitReport },
    native: { title: "Native FullTransitReport", value: state.nativeTransitReport },
  });

  async function runInspection(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setStage("chart");
    setState(emptyWorkbenchState);

    try {
      const chart = await postJson<GenerateChartResponse>("/api/generate-chart", toBirthInput(form));
      const generatedAtISO = new Date().toISOString();
      const adapterNatalReport = buildFullNatalReport({
        context: chart.body.context,
        chartFactsId: chart.body.chartFactsHash,
        generatedAtISO,
        source: "adapter",
      });
      const nativeNatalReport = buildFullNatalReport({
        context: chart.body.context,
        chartFactsId: chart.body.chartFactsHash,
        generatedAtISO,
        source: "native",
      });
      const natalComparison = buildNatalComparison(adapterNatalReport, nativeNatalReport);

      setState({
        chartResponse: chart.body,
        reportResponse: null,
        adapterNatalReport,
        nativeNatalReport,
        natalComparison,
        adapterTransitReport: null,
        nativeTransitReport: null,
        transitComparison: buildTransitComparison(null, null),
        chartHeaders: chart.headers,
        reportHeaders: null,
      });
      setStage("today");

      const report = await postJson<GenerateReportResponse>("/api/generate-report", {
        chartSignature: chart.body.chartSignature,
      });
      const reportGeneratedAtISO = new Date().toISOString();
      const adapterTransitReport = buildFullTransitReport({
        report: report.body.report,
        context: report.body.context,
        selectedTransit: report.body.selectedTransit,
        chartFactsId: chart.body.chartFactsHash,
        generatedAtISO: reportGeneratedAtISO,
        source: "adapter",
      });
      const nativeTransitReport = buildFullTransitReport({
        report: report.body.report,
        context: report.body.context,
        selectedTransit: report.body.selectedTransit,
        chartFactsId: chart.body.chartFactsHash,
        generatedAtISO: reportGeneratedAtISO,
        selectedTransitKey: adapterTransitReport.featuredInfluence.id,
        source: "native",
      });
      const transitComparison = buildTransitComparison(adapterTransitReport, nativeTransitReport);

      setState({
        chartResponse: chart.body,
        reportResponse: report.body,
        adapterNatalReport,
        nativeNatalReport,
        natalComparison,
        adapterTransitReport,
        nativeTransitReport,
        transitComparison,
        chartHeaders: chart.headers,
        reportHeaders: report.headers,
      });
      setStage("done");
    } catch (caught) {
      setStage("error");
      setError(caught instanceof Error ? caught.message : "Engine inspection failed.");
    }
  }

  return (
    <main style={styles.page}>
      <section style={styles.header}>
        <p style={styles.eyebrow}>Internal tool - development only</p>
        <h1 style={styles.title}>Engine workbench</h1>
        <p style={styles.lede}>
          Inspect sanitized chart facts, adapted engine reports, timing headers, and safety flags without
          changing the public Astro Lore app.
        </p>
      </section>

      <div style={styles.grid}>
        <section style={styles.panel}>
          <h2 style={styles.panelTitle}>Input</h2>
          <form onSubmit={runInspection} style={styles.form}>
            <label style={styles.label}>
              Name
              <input
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                required
                style={styles.input}
              />
            </label>
            <label style={styles.label}>
              Birth date
              <input
                type="date"
                value={form.birthDate}
                onChange={(event) => setForm({ ...form, birthDate: event.target.value })}
                required
                style={styles.input}
              />
            </label>
            <label style={styles.label}>
              Birth time
              <input
                type="time"
                value={form.birthTime}
                disabled={form.birthTimeUnknown}
                onChange={(event) => setForm({ ...form, birthTime: event.target.value })}
                required={!form.birthTimeUnknown}
                style={styles.input}
              />
            </label>
            <label style={styles.checkLabel}>
              <input
                type="checkbox"
                checked={form.birthTimeUnknown}
                onChange={(event) =>
                  setForm({ ...form, birthTimeUnknown: event.target.checked, birthTime: "" })
                }
              />
              Unknown birth time
            </label>
            <label style={styles.label}>
              Birth place
              <input
                value={form.birthPlace}
                onChange={(event) => setForm({ ...form, birthPlace: event.target.value })}
                required
                style={styles.input}
              />
            </label>
            <label style={styles.label}>
              Language
              <input
                value={form.outputLanguage}
                onChange={(event) => setForm({ ...form, outputLanguage: event.target.value })}
                required
                style={styles.input}
              />
            </label>
            <fieldset style={styles.fieldset}>
              <legend style={styles.legend}>Preferred report path</legend>
              <label style={styles.radioLabel}>
                <input
                  type="radio"
                  name="preferredReportPath"
                  value="adapter"
                  checked={preferredReportPath === "adapter"}
                  onChange={() => setPreferredReportPath("adapter")}
                />
                Adapter-backed
              </label>
              <label style={styles.radioLabel}>
                <input
                  type="radio"
                  name="preferredReportPath"
                  value="native"
                  checked={preferredReportPath === "native"}
                  onChange={() => setPreferredReportPath("native")}
                />
                Native
              </label>
            </fieldset>
            <button type="submit" disabled={stage === "chart" || stage === "today"} style={styles.button}>
              Run engine inspection
            </button>
          </form>
          <Status stage={stage} error={error} />
        </section>

        <Panel title="Chart facts" value={chartFacts} />
        <Panel title="Native vs adapter natal comparison" value={state.natalComparison} />
        {natalReportPanels.map((panel) => (
          <Panel key={panel.title} title={panel.title} value={panel.value} />
        ))}
        <Panel title="Native vs adapter transit comparison" value={state.transitComparison} />
        {transitReportPanels.map((panel) => (
          <Panel key={panel.title} title={panel.title} value={panel.value} />
        ))}
        <Panel title="Timing" value={buildTimingPanel(state.chartHeaders, state.reportHeaders)} />
        <Panel title="Safety / privacy" value={safetyPanel} />
      </div>
    </main>
  );
}

function buildNatalComparison(
  adapterBacked: FullNatalReport | null,
  native: FullNatalReport | null
): NatalComparisonSummary {
  if (!adapterBacked || !native) {
    return {
      chartFactsIdentity: compareChartFactsIdentity(
        adapterBacked?.meta.chartFactsId,
        native?.meta.chartFactsId
      ),
      placementCount: compareCounts(
        adapterBacked ? placementCount(adapterBacked) : 0,
        native ? placementCount(native) : 0
      ),
      loudHouseCount: compareCounts(
        adapterBacked?.loudHouseReads.length ?? 0,
        native?.loudHouseReads.length ?? 0
      ),
      shareLineCount: compareCounts(adapterBacked?.shareLines.length ?? 0, native?.shareLines.length ?? 0),
      safetyFlags: {
        birthTimeKnownMatches:
          adapterBacked?.safetyFlags.birthTimeKnown === native?.safetyFlags.birthTimeKnown,
        housesVisibleMatches:
          adapterBacked?.safetyFlags.housesVisible === native?.safetyFlags.housesVisible,
        shareSafeMatches: adapterBacked?.safetyFlags.shareSafe === native?.safetyFlags.shareSafe,
        privateBirthDataExcludedMatches:
          adapterBacked?.safetyFlags.privateBirthDataExcluded === native?.safetyFlags.privateBirthDataExcluded,
      },
      styleProfiles: {
        adapterBacked: adapterBacked?.meta.styleProfileId ?? "waiting",
        native: native?.meta.styleProfileId ?? "waiting",
      },
    };
  }

  return {
    chartFactsIdentity: compareChartFactsIdentity(
      adapterBacked.meta.chartFactsId,
      native.meta.chartFactsId
    ),
    placementCount: compareCounts(placementCount(adapterBacked), placementCount(native)),
    loudHouseCount: compareCounts(adapterBacked.loudHouseReads.length, native.loudHouseReads.length),
    shareLineCount: compareCounts(adapterBacked.shareLines.length, native.shareLines.length),
    safetyFlags: {
      birthTimeKnownMatches: adapterBacked.safetyFlags.birthTimeKnown === native.safetyFlags.birthTimeKnown,
      housesVisibleMatches: adapterBacked.safetyFlags.housesVisible === native.safetyFlags.housesVisible,
      shareSafeMatches: adapterBacked.safetyFlags.shareSafe === native.safetyFlags.shareSafe,
      privateBirthDataExcludedMatches:
        adapterBacked.safetyFlags.privateBirthDataExcluded === native.safetyFlags.privateBirthDataExcluded,
    },
    styleProfiles: {
      adapterBacked: adapterBacked.meta.styleProfileId,
      native: native.meta.styleProfileId,
    },
  };
}

function compareCounts(adapterBacked: number, native: number): CountComparison {
  return {
    adapterBacked,
    native,
    matches: adapterBacked === native,
  };
}

function placementCount(report: FullNatalReport): number {
  return [
    report.sunRead,
    report.moonRead,
    report.risingRead,
    ...report.personalPlanetReads,
    ...report.outerPlanetReads,
    ...report.chartPatterns,
    ...report.chartTensions,
  ].filter(Boolean).length;
}

function buildTransitComparison(
  adapterBacked: FullTransitReport | null,
  native: FullTransitReport | null
): TransitComparisonSummary {
  return {
    chartFactsIdentity: compareChartFactsIdentity(
      adapterBacked?.meta.chartFactsId,
      native?.meta.chartFactsId
    ),
    selectedTransitKey: {
      adapterBacked: adapterBacked?.featuredInfluence.id,
      native: native?.featuredInfluence.id,
      matches: Boolean(
        adapterBacked && native && adapterBacked.featuredInfluence.id === native.featuredInfluence.id
      ),
    },
    featuredInfluence: {
      adapterBacked: adapterBacked?.featuredInfluence.plainLanguageLabel,
      native: native?.featuredInfluence.plainLanguageLabel,
      matches: Boolean(
        adapterBacked &&
          native &&
          adapterBacked.featuredInfluence.plainLanguageLabel ===
            native.featuredInfluence.plainLanguageLabel
      ),
    },
    shortTermInfluences: compareCounts(
      adapterBacked?.shortTermInfluences.length ?? 0,
      native?.shortTermInfluences.length ?? 0
    ),
    longTermInfluences: compareCounts(
      adapterBacked?.longTermInfluences.length ?? 0,
      native?.longTermInfluences.length ?? 0
    ),
    shareLines: compareCounts(adapterBacked?.shareLines.length ?? 0, native?.shareLines.length ?? 0),
    safetyFlags: {
      birthTimeKnownMatches:
        adapterBacked?.safetyFlags.birthTimeKnown === native?.safetyFlags.birthTimeKnown,
      housesVisibleMatches:
        adapterBacked?.safetyFlags.housesVisible === native?.safetyFlags.housesVisible,
      shareSafeMatches: adapterBacked?.safetyFlags.shareSafe === native?.safetyFlags.shareSafe,
      privateBirthDataExcludedMatches:
        adapterBacked?.safetyFlags.privateBirthDataExcluded ===
        native?.safetyFlags.privateBirthDataExcluded,
    },
    styleProfiles: {
      adapterBacked: adapterBacked?.meta.styleProfileId ?? "waiting",
      native: native?.meta.styleProfileId ?? "waiting",
    },
  };
}

function Status({ stage, error }: { stage: WorkbenchStage; error: string | null }) {
  if (stage === "idle") return <p style={styles.status}>Idle.</p>;
  if (stage === "chart") return <p style={styles.status}>Generating chart facts...</p>;
  if (stage === "today") return <p style={styles.status}>Chart ready. Generating Today report...</p>;
  if (stage === "done") return <p style={styles.status}>Inspection complete.</p>;
  return <p style={styles.error}>{error ?? "Inspection failed."}</p>;
}

function Panel({ title, value }: { title: string; value: unknown }) {
  return (
    <section style={styles.panel}>
      <h2 style={styles.panelTitle}>{title}</h2>
      <pre style={styles.pre}>{JSON.stringify(value ?? { status: "waiting" }, null, 2)}</pre>
    </section>
  );
}

async function postJson<T>(url: string, body: unknown): Promise<{ body: T; headers: HeaderTiming }> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    throw new Error(`Request to ${url} failed with ${response.status}.`);
  }

  return {
    body: (await response.json()) as T,
    headers: timingHeaders(response.headers),
  };
}

function toBirthInput(form: BirthFormState): BirthFormInput {
  return {
    name: form.name.trim(),
    birthDate: form.birthDate,
    birthTime: form.birthTimeUnknown ? null : form.birthTime,
    birthTimeUnknown: form.birthTimeUnknown,
    birthPlace: form.birthPlace.trim(),
    outputLanguage: form.outputLanguage.trim() || "en",
  };
}

function timingHeaders(headers: Headers): HeaderTiming {
  return {
    chartTotalMs: headers.get("x-astro-lore-chart-total-ms"),
    providerMs: headers.get("x-astro-lore-provider-ms"),
    timingAttachMs: headers.get("x-astro-lore-provider-timing-attach-ms"),
    totalMs: headers.get("x-astro-lore-total-ms"),
    openAiMs: headers.get("x-astro-lore-openai-ms"),
    guardMs: headers.get("x-astro-lore-guard-ms"),
    attemptCount: headers.get("x-astro-lore-attempt-count"),
    fallbackReason: headers.get("x-astro-lore-fallback-reason"),
    pipeline: headers.get("x-astro-lore-pipeline"),
  };
}

function buildTimingPanel(chartHeaders: HeaderTiming | null, reportHeaders: HeaderTiming | null) {
  return {
    chart: {
      chartTotalMs: chartHeaders?.chartTotalMs ?? null,
      providerMs: chartHeaders?.providerMs ?? null,
      timingAttachMs: chartHeaders?.timingAttachMs ?? null,
    },
    report: {
      totalMs: reportHeaders?.totalMs ?? null,
      providerMs: reportHeaders?.providerMs ?? null,
      openAiMs: reportHeaders?.openAiMs ?? null,
      guardMs: reportHeaders?.guardMs ?? null,
      attemptCount: reportHeaders?.attemptCount ?? null,
      fallbackReason: reportHeaders?.fallbackReason ?? null,
      pipeline: reportHeaders?.pipeline ?? null,
    },
  };
}

function buildChartFacts({
  context,
  selectedTransit,
  natalReport,
}: {
  context: AstrologyContext;
  selectedTransit: RankedTransit;
  natalReport: FullNatalReport | null;
}) {
  const housesVisible = context.precision.birthTimeKnown && context.natal.housesKnown;

  return {
    precision: context.precision,
    bigThree: {
      sun: context.natal.sunSign,
      moon: context.natal.moonSign,
      rising: housesVisible ? context.natal.risingSign : null,
    },
    natalPlacements: context.natal.planets.map((planet) => ({
      planet: planet.planet,
      sign: planet.sign,
      house: housesVisible ? planet.house : null,
      retrograde: planet.retrograde ?? null,
    })),
    currentSky: {
      dateTimeISO: context.currentSky.dateTimeISO,
      transitingPlanets: context.currentSky.transitingPlanets.map((planet) => ({
        planet: planet.planet,
        sign: planet.sign,
        house: housesVisible ? planet.house : null,
        retrograde: planet.retrograde ?? null,
      })),
    },
    selectedTransit: safeTransit(selectedTransit, housesVisible),
    rankedTransits: context.rankedTransits.map((transit) => safeTransit(transit, housesVisible)),
    loudHouses:
      natalReport?.loudHouseReads.map((read) => ({
        id: read.id,
        title: read.title,
        house: housesVisible ? read.house : null,
        hook: read.hook,
      })) ?? [],
  };
}

function safeTransit(transit: RankedTransit, housesVisible: boolean) {
  const scoreReasons = formatWorkbenchScoreReasons(transit.scoreReasons, housesVisible);

  return {
    transitPlanet: transit.transitPlanet,
    transitSign: transit.transitSign,
    transitHouse: housesVisible ? transit.transitHouse : null,
    aspect: transit.aspect,
    natalTarget: transit.natalTarget,
    natalTargetSign: transit.natalTargetSign,
    natalHouse: housesVisible ? transit.natalHouse : null,
    orbDegrees: transit.orbDegrees,
    applying: transit.applying,
    score: transit.score,
    scoreReasons: scoreReasons.scoreReasons,
    scoreReasonNotes: scoreReasons.scoreReasonNotes,
    timing: transit.timing ?? null,
  };
}

function buildSafetyPanel({
  context,
  adapterNatalReport,
  nativeNatalReport,
  adapterTransitReport,
  nativeTransitReport,
  chartFacts,
}: {
  context: AstrologyContext | null;
  adapterNatalReport: FullNatalReport | null;
  nativeNatalReport: FullNatalReport | null;
  adapterTransitReport: FullTransitReport | null;
  nativeTransitReport: FullTransitReport | null;
  chartFacts: unknown;
}) {
  const inspectedPayload = {
    chartFacts,
    adapterNatalReport,
    nativeNatalReport,
    adapterTransitReport,
    nativeTransitReport,
  };

  return {
    birthTimeKnown: context?.precision.birthTimeKnown ?? null,
    housesReliable: context?.precision.housesReliable ?? null,
    containsPrivateBirthData: containsPrivateResultKeys(inspectedPayload),
    shareSafe:
      Boolean(adapterNatalReport?.safetyFlags.shareSafe ?? true) &&
      Boolean(nativeNatalReport?.safetyFlags.shareSafe ?? true) &&
      Boolean(adapterTransitReport?.safetyFlags.shareSafe ?? true) &&
      Boolean(nativeTransitReport?.safetyFlags.shareSafe ?? true),
    adapterNatalSafety: adapterNatalReport?.safetyFlags ?? null,
    nativeNatalSafety: nativeNatalReport?.safetyFlags ?? null,
    adapterTransitSafety: adapterTransitReport?.safetyFlags ?? null,
    nativeTransitSafety: nativeTransitReport?.safetyFlags ?? null,
  };
}

function containsPrivateResultKeys(value: unknown): boolean {
  if (!value || typeof value !== "object") return false;
  if (Array.isArray(value)) return value.some((item) => containsPrivateResultKeys(item));

  return Object.entries(value as Record<string, unknown>).some(([key, nested]) => {
    if (privateResultKeys.has(key)) return true;
    return containsPrivateResultKeys(nested);
  });
}

const styles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: "100vh",
    background: "#f8f3e8",
    color: "#17130f",
    padding: "32px",
    fontFamily:
      'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  },
  header: {
    maxWidth: "960px",
    margin: "0 auto 24px",
  },
  eyebrow: {
    margin: "0 0 8px",
    fontSize: "12px",
    letterSpacing: "0.08em",
    textTransform: "uppercase",
    color: "#6d6258",
  },
  title: {
    margin: 0,
    fontSize: "clamp(32px, 7vw, 64px)",
    lineHeight: 0.95,
  },
  lede: {
    maxWidth: "720px",
    margin: "12px 0 0",
    fontSize: "16px",
    lineHeight: 1.5,
    color: "#433b34",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
    gap: "16px",
    maxWidth: "1400px",
    margin: "0 auto",
  },
  panel: {
    border: "2px solid #17130f",
    borderRadius: "8px",
    background: "#fffaf0",
    padding: "16px",
    minWidth: 0,
    boxShadow: "4px 4px 0 #17130f",
  },
  panelTitle: {
    margin: "0 0 12px",
    fontSize: "18px",
  },
  form: {
    display: "grid",
    gap: "12px",
  },
  label: {
    display: "grid",
    gap: "6px",
    fontSize: "13px",
    fontWeight: 700,
  },
  checkLabel: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    fontSize: "13px",
    fontWeight: 700,
  },
  fieldset: {
    border: "1px solid #17130f",
    borderRadius: "6px",
    padding: "10px",
    display: "grid",
    gap: "8px",
  },
  legend: {
    padding: "0 4px",
    fontSize: "13px",
    fontWeight: 800,
  },
  radioLabel: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    fontSize: "13px",
    fontWeight: 700,
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    border: "1px solid #17130f",
    borderRadius: "6px",
    padding: "10px",
    background: "#fff",
    color: "#17130f",
    font: "inherit",
  },
  button: {
    border: "2px solid #17130f",
    borderRadius: "999px",
    padding: "12px 16px",
    background: "#bdfb4a",
    color: "#17130f",
    fontWeight: 800,
    cursor: "pointer",
  },
  status: {
    margin: "12px 0 0",
    color: "#433b34",
  },
  error: {
    margin: "12px 0 0",
    color: "#a21b1b",
    fontWeight: 700,
  },
  pre: {
    margin: 0,
    maxHeight: "560px",
    overflow: "auto",
    whiteSpace: "pre-wrap",
    wordBreak: "break-word",
    fontSize: "12px",
    lineHeight: 1.5,
    color: "#17130f",
  },
};
