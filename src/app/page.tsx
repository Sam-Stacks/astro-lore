"use client";

import { useRef, useState } from "react";
import { BirthForm } from "@/components/BirthForm";
import { persistBirthForm } from "@/lib/client/savedBirthForm";
import { ReportView, type TodayReportState } from "@/components/ReportView";
import { LoadingChapter } from "@/components/LoadingChapter";
import type { BirthFormInput } from "@/lib/astro/types";
import type { GenerateChartResponse, GenerateReportResponse } from "@/lib/lore/types";
import { trackEvent } from "@/lib/analytics/trackEvent";

type Phase =
  | { kind: "idle" }
  | { kind: "chartLoading" }
  | { kind: "chartError"; message: string }
  | {
      kind: "ready";
      chart: GenerateChartResponse;
      today: TodayReportState;
      birthInput: BirthFormInput;
    };

function withoutChapterSelection(input: BirthFormInput): BirthFormInput {
  const { selectedTransitKey: _omit, ...rest } = input;
  return rest;
}

export default function Home() {
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  /** Keeps birth fields for chapter switches even if React replays or closures lag. */
  const birthInputRef = useRef<BirthFormInput | null>(null);
  const requestIdRef = useRef(0);

  async function fetchChart(input: BirthFormInput): Promise<GenerateChartResponse> {
    const res = await fetch("/api/generate-chart", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as {
        error?: string;
        details?: unknown;
      };
      throw new Error(body.error ?? `Request failed: ${res.status}`);
    }
    return (await res.json()) as GenerateChartResponse;
  }

  async function fetchToday({
    chartSignature,
    selectedTransitKey,
    startedAt,
  }: {
    chartSignature: string;
    selectedTransitKey?: string;
    startedAt: number;
  }): Promise<GenerateReportResponse> {
    let failureTracked = false;
    try {
      const res = await fetch("/api/generate-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chartSignature,
          ...(selectedTransitKey ? { selectedTransitKey } : {}),
        }),
      });
      const provider = res.headers.get("x-astro-lore-astrology-provider") ?? "skyfield";
      if (!res.ok) {
        failureTracked = true;
        trackEvent("report_failed", {
          provider,
          errorCategory: categorizeHttpStatus(res.status),
        });
        const body = (await res.json().catch(() => ({}))) as {
          error?: string;
          details?: unknown;
        };
        throw new Error(body.error ?? `Request failed: ${res.status}`);
      }
      const data = (await res.json()) as GenerateReportResponse;
      trackEvent("report_succeeded", {
        provider,
        isFallback: data.report.isFallback,
        fallbackReason: res.headers.get("x-astro-lore-fallback-reason") ?? "none",
        contentQualityWarning: res.headers.get("x-astro-lore-content-quality-warning") === "1",
        durationBucket: bucketDuration(nowMs() - startedAt),
      });
      return data;
    } catch (err) {
      if (!failureTracked) {
        trackEvent("report_failed", {
          provider: "skyfield",
          errorCategory: "network_error",
        });
      }
      throw err;
    }
  }

  async function handleSubmit(input: BirthFormInput) {
    const base = withoutChapterSelection(input);
    birthInputRef.current = null;
    const requestId = requestIdRef.current + 1;
    const startedAt = nowMs();
    requestIdRef.current = requestId;
    trackReportStarted(base);
    setPhase({ kind: "chartLoading" });
    try {
      const chart = await fetchChart(base);
      if (requestId !== requestIdRef.current) return;
      persistBirthForm(base);
      birthInputRef.current = base;
      setPhase({ kind: "ready", chart, today: { kind: "loading" }, birthInput: base });
      void loadToday({
        chart,
        requestId,
        startedAt,
      });
    } catch (err) {
      trackEvent("report_failed", {
        provider: "skyfield",
        errorCategory: "network_error",
      });
      setPhase({
        kind: "chartError",
        message: (err as Error).message ?? "Unknown error",
      });
    }
  }

  async function loadToday({
    chart,
    requestId,
    startedAt,
    selectedTransitKey,
  }: {
    chart: GenerateChartResponse;
    requestId: number;
    startedAt: number;
    selectedTransitKey?: string;
  }) {
    try {
      const data = await fetchToday({
        chartSignature: chart.chartSignature,
        selectedTransitKey,
        startedAt,
      });
      if (requestId !== requestIdRef.current) return;
      setPhase((current) =>
        current.kind === "ready" && current.chart.chartSignature === chart.chartSignature
          ? { ...current, today: { kind: "ready", data } }
          : current
      );
    } catch (err) {
      if (requestId !== requestIdRef.current) return;
      setPhase((current) =>
        current.kind === "ready" && current.chart.chartSignature === chart.chartSignature
          ? {
              ...current,
              today: {
                kind: "error",
                message: (err as Error).message ?? "Unknown error",
              },
            }
          : current
      );
    }
  }

  return (
    <main className="lumen-app-bg flex flex-1 flex-col items-center px-4 py-12 sm:px-8 sm:py-20">
      {phase.kind !== "ready" ? (
        <div className="mb-10 w-full max-w-2xl text-center">
          <p className="font-mono text-xs font-medium uppercase tracking-[0.3em] text-[var(--lumen-acid)]">
            Astro Lore
          </p>
          <h1 className="lumen-chrome-text mt-2 text-balance text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
            Your birth chart, translated.
          </h1>
          <p className="mx-auto mt-4 max-w-lg text-balance text-base text-[rgba(251,247,238,0.72)]">
            Build your chart first. Then check what today is activating.
          </p>
        </div>
      ) : null}

      {phase.kind === "idle" ? (
        <BirthForm onSubmit={handleSubmit} />
      ) : phase.kind === "chartLoading" ? (
        <LoadingChapter />
      ) : phase.kind === "chartError" ? (
        <div className="w-full max-w-[440px] space-y-4">
          <div className="comet-error-panel lumen-error-panel">
            <p className="lumen-kicker">error</p>
            <p className="mt-2 text-lg font-semibold text-[var(--lumen-ink)]">Something went sideways.</p>
            <p className="mt-2 text-sm leading-relaxed text-[rgba(13,12,16,0.72)]">{phase.message}</p>
          </div>
          <button
            type="button"
            onClick={() => setPhase({ kind: "idle" })}
            className="lumen-dark-action w-full"
          >
            Try again
          </button>
        </div>
      ) : (
        <div className="w-full max-w-[440px] space-y-6 pt-2">
          <ReportView
            chart={phase.chart}
            today={phase.today}
            onSelectChapter={async (selectionKey) => {
              const bi = birthInputRef.current ?? phase.birthInput;
              const requestId = requestIdRef.current + 1;
              requestIdRef.current = requestId;
              const startedAt = nowMs();
              trackReportStarted(bi);
              setPhase((current) =>
                current.kind === "ready" ? { ...current, today: { kind: "loading" } } : current
              );
              void loadToday({
                chart: phase.chart,
                requestId,
                selectedTransitKey: selectionKey,
                startedAt,
              });
            }}
          />
          <button
            type="button"
            onClick={() => {
              birthInputRef.current = null;
              setPhase({ kind: "idle" });
            }}
            className="lumen-dark-action w-full"
          >
            Open another activation
          </button>
        </div>
      )}
    </main>
  );
}

function nowMs() {
  return typeof performance !== "undefined" ? performance.now() : Date.now();
}

function trackReportStarted(input: BirthFormInput) {
  trackEvent("report_started", {
    provider: "skyfield",
    birthTimeKnown: !input.birthTimeUnknown,
    outputLanguage: input.outputLanguage,
  });
}

function bucketDuration(ms: number) {
  if (ms < 10_000) return "<10s";
  if (ms < 30_000) return "10s-30s";
  if (ms < 60_000) return "30s-60s";
  return ">60s";
}

function categorizeHttpStatus(status: number) {
  if (status >= 500) return "server_error";
  if (status >= 400) return "request_failed";
  return "request_failed";
}
