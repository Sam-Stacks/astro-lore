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
    <section className="mx-auto w-full max-w-[560px] space-y-4">
      <div
        role="tablist"
        aria-label="Chart and today view"
        className="lumen-tabbar mx-auto flex w-full max-w-[520px] rounded-2xl border border-white/10 bg-zinc-950/45 p-1 shadow-inner shadow-white/5"
      >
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
    </section>
  );
}

function tabClass(isActive: boolean) {
  const base =
    "lumen-tab min-h-11 flex-1 rounded-xl px-3 text-sm transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-200";
  return isActive
    ? `${base} bg-[var(--lumen-acid)] font-semibold text-zinc-950 shadow-[0_8px_24px_rgba(217,255,62,0.16)]`
    : `${base} font-medium text-zinc-400 hover:text-zinc-100`;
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
