"use client";

import { useState, type KeyboardEvent } from "react";
import type { GenerateReportResponse } from "@/lib/lore/types";
import { LoreBoard } from "@/components/LoreBoard";
import { MyChartBoard } from "@/components/MyChartBoard";

export type ReportViewProps = {
  data: GenerateReportResponse;
  onSelectChapter?: (selectionKey: string) => void | Promise<void>;
  chapterSwitchPending?: boolean;
};

type ReportMode = "activations" | "chart";

export function ReportView({ data, onSelectChapter, chapterSwitchPending }: ReportViewProps) {
  const [mode, setMode] = useState<ReportMode>("chart");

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
          {mode === "chart" ? <MyChartBoard context={data.context} /> : null}
        </div>

        <div
          id="today-panel"
          role="tabpanel"
          aria-labelledby="today-tab"
          tabIndex={0}
          hidden={mode !== "activations"}
        >
          {mode === "activations" ? (
            <LoreBoard
              data={data}
              onSelectChapter={onSelectChapter}
              chapterSwitchPending={chapterSwitchPending}
            />
          ) : null}
        </div>
      </div>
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
