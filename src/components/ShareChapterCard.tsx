"use client";

import { useMemo, useState } from "react";
import type { RankedTransit, RankedTransitTiming } from "@/lib/astro/types";
import type { AstroLoreReport } from "@/lib/lore/types";
import { trackEvent } from "@/lib/analytics/trackEvent";
import { cleanStoryLanguage } from "@/lib/lore/displayLanguage";

const SITE_URL = "https://astro-lore.onrender.com";

export type ShareChapterCardProps = {
  report: AstroLoreReport;
  selectedTransit: RankedTransit;
  variant?: "standalone" | "inline";
};

export function ShareChapterCard({
  report,
  selectedTransit,
  variant = "standalone",
}: ShareChapterCardProps) {
  const [copyState, setCopyState] = useState<"idle" | "copied" | "unavailable">("idle");
  const shareText = useMemo(
    () => buildShareText({ report, selectedTransit }),
    [report, selectedTransit]
  );
  const transitLabel = formatTransitLabel(selectedTransit);
  const timingLabel = formatShareTimingLabel(selectedTransit.timing);

  async function handleCopy() {
    const result = await copyShareText(shareText);
    trackEvent("share_copied", result);
    setCopyState(result.success ? "copied" : "unavailable");
    window.setTimeout(() => setCopyState("idle"), 1800);
  }

  const shellClass =
    variant === "inline"
      ? "lumen-share-card space-y-5 rounded-2xl border p-4"
      : "lumen-share-card rounded-2xl border border-fuchsia-400/25 bg-[radial-gradient(circle_at_top_left,rgba(217,70,239,0.16),transparent_34%),rgba(24,24,27,0.72)] p-5 shadow-xl shadow-fuchsia-950/10 sm:p-6";

  return (
    <section className={shellClass}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1">
          <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-[var(--lumen-acid)]">
            Share this read
          </p>
          <h2 className="text-xl font-semibold leading-tight text-zinc-50 sm:text-2xl">
            {cleanStoryLanguage(report.chapterTitle)}
          </h2>
        </div>
        <button
          type="button"
          onClick={() => void handleCopy()}
          data-copy-state={copyState}
          className="lumen-copy-control inline-flex min-h-11 w-full items-center justify-center rounded-xl border px-4 py-2 text-sm font-medium transition sm:w-auto"
        >
          {copyState === "copied"
            ? "Copied"
            : copyState === "unavailable"
              ? "Copy unavailable"
              : "Copy share text"}
        </button>
      </div>

      <div className="lumen-detail-panel mt-5 space-y-4 rounded-2xl border border-zinc-800/80 p-4">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-zinc-500">
          Astro Lore
        </p>
        <p className="text-base leading-snug text-zinc-100">{shortenSummary(cleanStoryLanguage(report.oneLineSummary))}</p>
        <div className="flex flex-wrap gap-2 text-xs text-zinc-300">
          <span className="rounded-full border border-zinc-700/80 bg-zinc-900/80 px-3 py-1">
            {transitLabel}
          </span>
          <span className="rounded-full border border-fuchsia-400/25 bg-fuchsia-400/10 px-3 py-1 text-fuchsia-100">
            Intensity {report.intensity}/10
          </span>
          {timingLabel ? (
            <span className="rounded-full border border-zinc-700/80 bg-zinc-900/80 px-3 py-1">
              {timingLabel}
            </span>
          ) : null}
        </div>
      </div>
    </section>
  );
}

export function buildShareText({
  report,
  selectedTransit,
}: {
  report: AstroLoreReport;
  selectedTransit: RankedTransit;
}) {
  const lines = [
    `Astro Lore: ${cleanStoryLanguage(report.chapterTitle)}`,
    "",
    shortenSummary(cleanStoryLanguage(report.oneLineSummary)),
    "",
    `Transit: ${formatTransitLabel(selectedTransit)}`,
    `Intensity: ${report.intensity}/10`,
  ];
  const timingLabel = formatShareTimingLabel(selectedTransit.timing);
  if (timingLabel) {
    lines.push(`Timing: ${timingLabel}`);
  }
  lines.push("", SITE_URL);
  return lines.join("\n");
}

export async function copyShareTextToClipboard(text: string): Promise<boolean> {
  return (await copyShareText(text)).success;
}

export type ShareCopyResult = {
  method: "clipboard" | "fallback";
  success: boolean;
};

export async function copyShareText(text: string): Promise<ShareCopyResult> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return { method: "clipboard", success: true };
    } catch {
      // Fall through to textarea fallback below.
    }
  }

  if (typeof document === "undefined") return { method: "fallback", success: false };
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.left = "-9999px";
  document.body.appendChild(textarea);
  textarea.select();
  try {
    return { method: "fallback", success: document.execCommand("copy") };
  } catch {
    return { method: "fallback", success: false };
  } finally {
    document.body.removeChild(textarea);
  }
}

function formatTransitLabel(transit: RankedTransit) {
  return `${transit.transitPlanet} ${formatAspectForShare(transit.aspect)} ${transit.natalTarget}`;
}

function formatAspectForShare(aspect: RankedTransit["aspect"]) {
  if (aspect === "conjunction") return "conjunct";
  if (aspect === "opposition") return "opposite";
  return aspect;
}

function shortenSummary(summary: string) {
  const normalized = summary.replace(/\s+/g, " ").trim();
  if (normalized.length <= 180) return normalized;
  return `${normalized.slice(0, 177).trimEnd()}...`;
}

function formatShareTimingLabel(timing?: RankedTransitTiming | null) {
  if (!timing) return null;
  const start = formatShortDate(timing.activeFrom);
  const end = timing.activeTo ? formatShortDate(timing.activeTo) : null;
  if (!start) return null;
  return end ? `${start} - ${end}` : `since ${start}`;
}

function formatShortDate(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}
