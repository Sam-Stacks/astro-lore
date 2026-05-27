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
      ? "lumen-share-module"
      : "lumen-share-module lumen-share-module-standalone";

  return (
    <section className={shellClass}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1">
          <p className="lumen-kicker">
            Share this read
          </p>
          <h2 className="text-xl font-semibold leading-tight text-[var(--lumen-bone)] sm:text-2xl">
            {cleanStoryLanguage(report.chapterTitle)}
          </h2>
        </div>
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="lumen-copy-share-button"
        >
          {copyState === "copied"
            ? "Copied"
            : copyState === "unavailable"
              ? "Copy unavailable"
              : "Copy share text"}
        </button>
      </div>

      <div className="mt-5 space-y-4 border-t border-[rgba(251,247,238,0.12)] pt-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[rgba(251,247,238,0.52)]">
          Astro Lore
        </p>
        <p className="text-base leading-snug text-[var(--lumen-bone)]">{shortenSummary(cleanStoryLanguage(report.oneLineSummary))}</p>
        <div className="flex flex-wrap gap-2 text-xs text-[rgba(251,247,238,0.76)]">
          <span className="lumen-soft-chip">
            {transitLabel}
          </span>
          <span className="lumen-soft-chip lumen-soft-chip-flare">
            Intensity {report.intensity}/10
          </span>
          {timingLabel ? (
            <span className="lumen-soft-chip">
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
