"use client";

import { useState } from "react";
import type { GenerateReportResponse } from "@/lib/lore/types";
import { LoreBoard } from "@/components/LoreBoard";
import { MyChartBoard } from "@/components/MyChartBoard";

export type ReportViewProps = {
  data: GenerateReportResponse;
  onSelectChapter?: (selectionKey: string) => void | Promise<void>;
  chapterSwitchPending?: boolean;
};

export function ReportView({ data, onSelectChapter, chapterSwitchPending }: ReportViewProps) {
  const [mode, setMode] = useState<"activations" | "chart">("activations");

  return (
    <section className="mx-auto w-full max-w-[560px] space-y-4">
      <div className="mx-auto flex w-full max-w-[520px] rounded-2xl border border-white/10 bg-zinc-950/45 p-1 shadow-inner shadow-white/5">
        <button
          type="button"
          aria-pressed={mode === "chart"}
          onClick={() => setMode("chart")}
          className={
            mode === "chart"
              ? "min-h-11 flex-1 rounded-xl bg-fuchsia-200/90 px-3 text-sm font-semibold text-zinc-950 shadow-[0_8px_24px_rgba(217,70,239,0.18)]"
              : "min-h-11 flex-1 rounded-xl px-3 text-sm font-medium text-zinc-400 transition hover:text-zinc-100"
          }
        >
          My Chart
        </button>
        <button
          type="button"
          aria-pressed={mode === "activations"}
          onClick={() => setMode("activations")}
          className={
            mode === "activations"
              ? "min-h-11 flex-1 rounded-xl bg-fuchsia-200/90 px-3 text-sm font-semibold text-zinc-950 shadow-[0_8px_24px_rgba(217,70,239,0.18)]"
              : "min-h-11 flex-1 rounded-xl px-3 text-sm font-medium text-zinc-400 transition hover:text-zinc-100"
          }
        >
          Today’s Activations
        </button>
      </div>

      {mode === "chart" ? (
        <MyChartBoard context={data.context} />
      ) : (
        <LoreBoard
          data={data}
          onSelectChapter={onSelectChapter}
          chapterSwitchPending={chapterSwitchPending}
        />
      )}
    </section>
  );
}
