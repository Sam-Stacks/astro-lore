"use client";

import { useMemo, useState } from "react";
import type { RankedTransit, RankedTransitTiming } from "@/lib/astro/types";
import type { AstroLoreReport } from "@/lib/lore/types";
import { trackEvent } from "@/lib/analytics/trackEvent";
import { cleanStoryLanguage } from "@/lib/lore/displayLanguage";
import { formatPlainTransitLabel, translateTransitPhrases } from "@/lib/lore/transitDisplay";

const SITE_URL = "https://astro-lore.onrender.com";

export type ShareChapterCardProps = {
  report: AstroLoreReport;
  selectedTransit: RankedTransit;
  variant?: "standalone" | "inline";
  guideText?: string;
  timingLabel?: string | null;
};

export function ShareChapterCard({
  report,
  selectedTransit,
  variant = "standalone",
  guideText,
  timingLabel: providedTimingLabel,
}: ShareChapterCardProps) {
  const [copyState, setCopyState] = useState<"idle" | "copied" | "unavailable">("idle");
  const shareText = useMemo(
    () => buildShareText({ report, selectedTransit, guideText, timingLabel: providedTimingLabel }),
    [guideText, providedTimingLabel, report, selectedTransit]
  );
  const transitLabel = formatPlainTransitLabel(selectedTransit);
  const timingLabel = providedTimingLabel ?? formatShareTimingLabel(selectedTransit.timing);
  const summary = shareGuideText({ report, selectedTransit, guideText });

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
      {variant === "standalone" ? (
        <div className="flex flex-col gap-2">
        <div className="min-w-0 space-y-1">
          <p className="lumen-kicker">Share</p>
          <h2 className="text-xl font-semibold leading-tight text-[var(--lumen-bone)] sm:text-2xl">
            Astro Lore
          </h2>
        </div>
      </div>
      ) : null}

      <div className="lumen-share-preview lumen-share-preview-readable mt-4 space-y-4">
        {variant === "inline" ? (
          <p className="lumen-share-brand">
            Astro Lore
          </p>
        ) : null}
        <p className="lumen-share-summary">{summary}</p>
        <div className="flex flex-wrap gap-2 text-xs">
          <span className="lumen-soft-chip lumen-share-chip">
            {transitLabel}
          </span>
          {timingLabel ? (
            <span className="lumen-soft-chip lumen-share-chip">
              {timingLabel}
            </span>
          ) : null}
        </div>
      </div>
      <button
        type="button"
        onClick={() => void handleCopy()}
        className="lumen-copy-share-button mt-4"
      >
        {copyState === "copied"
          ? "Copied"
          : copyState === "unavailable"
            ? "Copy unavailable"
            : "Copy share text"}
      </button>
    </section>
  );
}

export function buildShareText({
  report,
  selectedTransit,
  guideText,
  timingLabel: providedTimingLabel,
}: {
  report: AstroLoreReport;
  selectedTransit: RankedTransit;
  guideText?: string;
  timingLabel?: string | null;
}) {
  const timingLabel = providedTimingLabel ?? formatShareTimingLabel(selectedTransit.timing);
  const lines = [
    "Astro Lore",
    "",
    shareGuideText({ report, selectedTransit, guideText }),
    "",
    `Transit: ${formatPlainTransitLabel(selectedTransit)}`,
  ];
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

function shortenSummary(summary: string) {
  const normalized = summary.replace(/\s+/g, " ").trim();
  if (normalized.length <= 180) return normalized;
  return `${normalized.slice(0, 177).trimEnd()}...`;
}

function shareGuideText({
  report,
  selectedTransit,
  guideText,
}: {
  report: AstroLoreReport;
  selectedTransit: RankedTransit;
  guideText?: string;
}) {
  const source = guideText ?? report.oneLineSummary;
  return shortenSummary(translateTransitPhrases(cleanStoryLanguage(source), [selectedTransit]));
}

function formatShareTimingLabel(timing?: RankedTransitTiming | null) {
  if (!timing) return null;
  if (timing.isLongWave) {
    const end = timing.activeTo ? formatMonth(timing.activeTo) : null;
    return end ? `long arc until ${end}` : "long arc";
  }
  const start = formatShortDate(timing.activeFrom);
  const end = timing.activeTo ? formatShortDate(timing.activeTo) : null;
  if (!start) return null;
  if (!end) return "building now";
  const durationDays = Math.abs(Date.parse(timing.activeTo ?? timing.activeFrom) - Date.parse(timing.activeFrom)) / 86_400_000;
  if (Number.isFinite(durationDays) && durationDays <= 14) return "building now";
  if (Number.isFinite(durationDays) && durationDays <= 45) return "active for weeks";
  return "active for months";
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

function formatMonth(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    timeZone: "UTC",
  }).format(date);
}
