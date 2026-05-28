"use client";

import { useState, type KeyboardEvent } from "react";
import type { GenerateChartResponse, GenerateReportResponse } from "@/lib/lore/types";
import { LoreBoard } from "@/components/LoreBoard";
import { MyChartBoard } from "@/components/MyChartBoard";

export type TodayReportState =
  | { kind: "loading" }
  | { kind: "ready"; data: GenerateReportResponse }
  | { kind: "error"; message: string };

type BaseReportViewProps = {
  onSelectChapter?: (selectionKey: string) => void | Promise<void>;
  chapterSwitchPending?: boolean;
  initialMode?: ReportMode;
};

type ReportMode = "activations" | "chart";

export type ReportViewProps =
  | (BaseReportViewProps & { data: GenerateReportResponse; chart?: never; today?: never })
  | (BaseReportViewProps & {
      chart: GenerateChartResponse;
      today: TodayReportState;
      data?: never;
    });

export function ReportView(props: ReportViewProps) {
  const {
    onSelectChapter,
    chapterSwitchPending,
    initialMode = "chart",
  } = props;
  const hasReportData = "data" in props && props.data !== undefined;
  const chart = hasReportData ? chartFromReport(props.data) : props.chart;
  const today: TodayReportState = hasReportData
    ? { kind: "ready", data: props.data }
    : props.today;
  const [mode, setMode] = useState<ReportMode>(initialMode);

  function selectMode(nextMode: ReportMode) {
    setMode(nextMode);
    window.requestAnimationFrame(() => {
      document.getElementById(tabId(nextMode))?.focus();
    });
  }

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const nextMode = nextModeForKey(event.key, mode);
    if (!nextMode) return;
    event.preventDefault();
    selectMode(nextMode);
  }

  return (
    <section
      className="comet-app-shell lumen-mobile-shell mx-auto w-full max-w-[440px]"
      data-lumen-shell="post-submit"
      data-comet-shell="post-submit"
      data-mobile-frame="native"
    >
      <div className="lumen-status-bar" aria-hidden="true">
        <span>12:12</span>
        <span className="flex items-center gap-1.5">
          <span>●●●</span>
          <span>5G</span>
          <span className="lumen-battery" />
        </span>
      </div>

      <header className="lumen-app-header">
        <div className="min-w-0">
          <p className="lumen-kicker">astro lore</p>
          <h1 className="lumen-app-title">{mode === "chart" ? "Your Chart" : "Today"}</h1>
        </div>
        <span className="lumen-mode-chip">
          {mode === "chart" ? "fixed chart" : "current sky"}
        </span>
      </header>

      <div role="tablist" aria-label="Chart and today view" className="comet-mode-control lumen-tabbar">
        <button
          id="my-chart-tab"
          type="button"
          role="tab"
          aria-selected={mode === "chart"}
          aria-controls="my-chart-panel"
          tabIndex={mode === "chart" ? 0 : -1}
          onClick={() => selectMode("chart")}
          onKeyDown={handleTabKeyDown}
          className={tabClass(mode === "chart")}
        >
          Your Chart
        </button>
        <button
          id="today-tab"
          type="button"
          role="tab"
          aria-selected={mode === "activations"}
          aria-controls="today-panel"
          tabIndex={mode === "activations" ? 0 : -1}
          onClick={() => selectMode("activations")}
          onKeyDown={handleTabKeyDown}
          className={tabClass(mode === "activations")}
        >
          Today
        </button>
      </div>

      <div className="lumen-screen-body">
        <div
          id="my-chart-panel"
          role="tabpanel"
          aria-labelledby="my-chart-tab"
          tabIndex={0}
          hidden={mode !== "chart"}
        >
          {mode === "chart" ? <MyChartBoard context={chart.context} /> : null}
        </div>

        <div
          id="today-panel"
          role="tabpanel"
          aria-labelledby="today-tab"
          tabIndex={0}
          hidden={mode !== "activations"}
        >
          {mode === "activations" ? (
            <TodayPanel
              today={today}
              onSelectChapter={onSelectChapter}
              chapterSwitchPending={chapterSwitchPending}
            />
          ) : null}
        </div>
      </div>
    </section>
  );
}

function chartFromReport(data: GenerateReportResponse): GenerateChartResponse {
  return {
    context: data.context,
    selectedTransit: data.selectedTransit,
    chartSignature: "",
  };
}

function TodayPanel({
  today,
  onSelectChapter,
  chapterSwitchPending,
}: {
  today: TodayReportState;
  onSelectChapter?: (selectionKey: string) => void | Promise<void>;
  chapterSwitchPending?: boolean;
}) {
  if (today.kind === "ready") {
    return (
      <LoreBoard
        data={today.data}
        onSelectChapter={onSelectChapter}
        chapterSwitchPending={chapterSwitchPending}
      />
    );
  }
  if (today.kind === "error") {
    return <TodayError message={today.message} />;
  }
  return <TodayLoading />;
}

function TodayLoading() {
  return (
    <section className="comet-path-module lumen-path-card lumen-path-card-cyan border-cyan-300/18">
      <div className="comet-path-card-head lumen-path-card-head">
        <span className="comet-starburst comet-path-icon lumen-path-icon" aria-hidden="true">
          ◷
        </span>
        <div className="min-w-0">
          <p className="lumen-kicker">current sky</p>
          <h2 className="lumen-path-title">Today is loading</h2>
        </div>
      </div>
      <div className="comet-path-body lumen-path-body">
        <p className="text-sm leading-relaxed">
          Your Chart is ready. Today is still checking the current sky, so you can read
          your fixed chart while the daily path finishes.
        </p>
      </div>
    </section>
  );
}

function TodayError({ message }: { message: string }) {
  return (
    <section className="comet-error-panel lumen-error-panel">
      <p className="lumen-kicker">today</p>
      <h2 className="mt-2 text-lg font-semibold text-[var(--lumen-ink)]">
        Today could not load yet.
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-[rgba(13,12,16,0.72)]">
        Your Chart is still here. Try Today again in a moment.
      </p>
      <p className="mt-3 text-xs leading-relaxed text-[rgba(13,12,16,0.62)]">
        {message}
      </p>
    </section>
  );
}

function tabClass(isActive: boolean) {
  const base =
    "comet-tab lumen-tab min-h-11 flex-1 rounded-full px-3 text-sm transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-200";
  return isActive
    ? `${base} lumen-tab-active font-semibold`
    : `${base} font-medium text-[rgba(251,247,238,0.62)] hover:text-[var(--lumen-bone)]`;
}

function tabId(mode: ReportMode) {
  return mode === "chart" ? "my-chart-tab" : "today-tab";
}

function nextModeForKey(key: string, currentMode: ReportMode): ReportMode | null {
  if (key === "Home") return "chart";
  if (key === "End") return "activations";
  if (key === "ArrowRight") return currentMode === "chart" ? "activations" : "chart";
  if (key === "ArrowLeft") return currentMode === "chart" ? "activations" : "chart";
  return null;
}
