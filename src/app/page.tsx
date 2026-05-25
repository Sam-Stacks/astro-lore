"use client";

import { useRef, useState } from "react";
import { BirthForm } from "@/components/BirthForm";
import { persistBirthForm } from "@/lib/client/savedBirthForm";
import { ReportView } from "@/components/ReportView";
import { LoadingChapter } from "@/components/LoadingChapter";
import type { BirthFormInput } from "@/lib/astro/types";
import type { GenerateReportResponse } from "@/lib/lore/types";
import { trackEvent } from "@/lib/analytics/trackEvent";

type Phase =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "ready"; data: GenerateReportResponse; birthInput: BirthFormInput };

function withoutChapterSelection(input: BirthFormInput): BirthFormInput {
  const { selectedTransitKey: _omit, ...rest } = input;
  return rest;
}

export default function Home() {
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  /** Keeps birth fields for chapter switches even if React replays or closures lag. */
  const birthInputRef = useRef<BirthFormInput | null>(null);

  async function fetchReport(input: BirthFormInput): Promise<GenerateReportResponse> {
    const startedAt = nowMs();
    trackEvent("report_started", {
      provider: "skyfield",
      birthTimeKnown: !input.birthTimeUnknown,
      outputLanguage: input.outputLanguage,
    });

    let failureTracked = false;
    try {
      const res = await fetch("/api/generate-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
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
    setPhase({ kind: "loading" });
    try {
      const data = await fetchReport(base);
      persistBirthForm(base);
      birthInputRef.current = base;
      setPhase({ kind: "ready", data, birthInput: base });
    } catch (err) {
      setPhase({
        kind: "error",
        message: (err as Error).message ?? "Unknown error",
      });
    }
  }

  return (
    <main className="flex flex-1 flex-col items-center px-4 py-12 sm:px-8 sm:py-20">
      {phase.kind !== "ready" ? (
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
      ) : null}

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
            className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-5 py-3 text-sm font-medium text-zinc-200 hover:bg-zinc-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-200"
          >
            Try again
          </button>
        </div>
      ) : (
        <div className="w-full max-w-[560px] space-y-6 pt-2">
          <ReportView
            data={phase.data}
            onSelectChapter={async (selectionKey) => {
              const bi = birthInputRef.current ?? phase.birthInput;
              setPhase({ kind: "loading" });
              try {
                const data = await fetchReport({
                  ...bi,
                  selectedTransitKey: selectionKey,
                });
                birthInputRef.current = bi;
                setPhase({ kind: "ready", data, birthInput: bi });
              } catch (err) {
                setPhase({
                  kind: "error",
                  message: (err as Error).message ?? "Unknown error",
                });
              }
            }}
          />
          <button
            type="button"
            onClick={() => {
              birthInputRef.current = null;
              setPhase({ kind: "idle" });
            }}
            className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-5 py-3 text-sm font-medium text-zinc-200 hover:bg-zinc-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-200"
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
