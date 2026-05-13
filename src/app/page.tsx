"use client";

import { useState } from "react";
import { BirthForm } from "@/components/BirthForm";
import { ReportView } from "@/components/ReportView";
import { LoadingChapter } from "@/components/LoadingChapter";
import type { BirthFormInput } from "@/lib/astro/types";
import type { GenerateReportResponse } from "@/lib/lore/types";

type Phase =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "ready"; data: GenerateReportResponse };

export default function Home() {
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });

  async function handleSubmit(input: BirthFormInput) {
    setPhase({ kind: "loading" });
    try {
      const res = await fetch("/api/generate-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as {
          error?: string;
          details?: unknown;
        };
        setPhase({
          kind: "error",
          message: body.error ?? `Request failed: ${res.status}`,
        });
        return;
      }
      const data = (await res.json()) as GenerateReportResponse;
      setPhase({ kind: "ready", data });
    } catch (err) {
      setPhase({
        kind: "error",
        message: (err as Error).message ?? "Unknown error",
      });
    }
  }

  return (
    <main className="flex flex-1 flex-col items-center px-4 py-12 sm:px-8 sm:py-20">
      <div className="mb-10 w-full max-w-2xl text-center">
        <p className="text-xs font-medium uppercase tracking-[0.3em] text-fuchsia-400">
          Astro Lore
        </p>
        <h1 className="mt-2 text-balance text-4xl font-semibold leading-tight tracking-tight text-zinc-50 sm:text-5xl">
          Real astrology in. A read that sounds like you out.
        </h1>
        <p className="mt-4 text-balance text-base text-zinc-400">
          One transit at a time. Specific, behavioral, screenshot-worthy. No vague horoscope filler.
        </p>
      </div>

      {phase.kind === "idle" ? (
        <BirthForm onSubmit={handleSubmit} />
      ) : phase.kind === "loading" ? (
        <LoadingChapter />
      ) : phase.kind === "error" ? (
        <div className="w-full max-w-xl space-y-4">
          <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-5 text-sm text-red-200">
            <p className="font-medium">Something went sideways.</p>
            <p className="mt-1 text-red-100/80">{phase.message}</p>
          </div>
          <button
            type="button"
            onClick={() => setPhase({ kind: "idle" })}
            className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-5 py-3 text-sm font-medium text-zinc-200 hover:bg-zinc-800"
          >
            Try again
          </button>
        </div>
      ) : (
        <div className="w-full max-w-2xl space-y-6">
          <ReportView data={phase.data} />
          <button
            type="button"
            onClick={() => setPhase({ kind: "idle" })}
            className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-5 py-3 text-sm font-medium text-zinc-200 hover:bg-zinc-800"
          >
            Read a different chapter
          </button>
        </div>
      )}
    </main>
  );
}
