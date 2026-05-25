import type { AstrologyContext, RankedTransit, RankedTransitTiming } from "@/lib/astro/types";
import { transitSelectionKey } from "@/lib/astro/transitSelectionKey";
import type { GenerateReportResponse } from "@/lib/lore/types";

export type LorePinType =
  | "chapter"
  | "scene"
  | "pattern"
  | "timing"
  | "spiral"
  | "signal"
  | "move"
  | "astrologyReceipt"
  | "natalSource"
  | "readNext"
  | "share";

export type LorePinVisualVariant =
  | "hero"
  | "phone"
  | "timeline"
  | "receipt"
  | "source"
  | "split"
  | "sticky"
  | "queue"
  | "share";

export type LorePin = {
  id: string;
  type: LorePinType;
  visualVariant: LorePinVisualVariant;
  title: string;
  shortText: string;
  detailText?: string;
  tags?: string[];
  importance: "hero" | "large" | "medium" | "small";
  locked?: boolean;
};

export function deriveLorePins(data: GenerateReportResponse): LorePin[] {
  const { report, context, selectedTransit } = data;
  const nextTransits = otherTransits(context, selectedTransit);
  const pins: LorePin[] = [
    {
      id: "chapter",
      type: "chapter",
      visualVariant: "hero",
      title: "Today’s active chapter",
      shortText: report.chapterTitle,
      detailText: report.oneLineSummary,
      tags: [
        formatTransitLabel(selectedTransit),
        `Intensity ${report.intensity}/10`,
        ...compactHouseTag(context, selectedTransit),
      ],
      importance: "hero",
    },
    {
      id: "scene",
      type: "scene",
      visualVariant: "phone",
      title: "The thing you noticed",
      shortText: summarize(report.astroLore, 85),
      detailText: report.astroLore,
      tags: ["scene"],
      importance: "large",
    },
    {
      id: "pattern",
      type: "pattern",
      visualVariant: "sticky",
      title: "The pattern is not one text",
      shortText: summarize(report.currentChapter, 85),
      detailText: report.currentChapter,
      tags: ["pattern"],
      importance: "medium",
    },
    {
      id: "spiral-signal",
      type: "spiral",
      visualVariant: "split",
      title: "Proof check",
      shortText: "Is this evidence, or did one clue get too loud?",
      detailText: [
        "Spiraling:",
        ...report.discernmentGuide.spiralingIf,
        "",
        "Signal:",
        ...report.discernmentGuide.trustIntuitionIf,
      ].join("\n"),
      tags: ["discernment"],
      importance: "medium",
    },
    {
      id: "timing",
      type: "timing",
      visualVariant: "timeline",
      title: "When it gets loud",
      shortText: timingShortText(selectedTransit.timing) ?? summarize(report.howLongThisLasts, 150),
      detailText: report.howLongThisLasts,
      tags: selectedTransit.timing?.isLongWave ? ["chapter arc"] : ["active window"],
      importance: "medium",
    },
    {
      id: "move",
      type: "move",
      visualVariant: "sticky",
      title: "Ask one clean question",
      shortText: summarize(report.theMove, 80),
      detailText: report.theMove,
      tags: ["next action"],
      importance: "large",
    },
    {
      id: "astrology-receipt",
      type: "astrologyReceipt",
      visualVariant: "receipt",
      title: "This is the receipt",
      shortText: report.astrologyBreakdown.transit,
      detailText: [report.currentSky, report.whyThisIsShowingUp].filter(Boolean).join("\n\n"),
      tags: report.tags.length > 0 ? report.tags : [selectedTransit.transitPlanet, selectedTransit.aspect, selectedTransit.natalTarget],
      importance: "medium",
    },
    {
      id: "natal-source",
      type: "natalSource",
      visualVariant: "source",
      title: "Source material",
      shortText: natalSnapshotText(context),
      detailText: report.sourceMaterial,
      tags: context.natal.housesKnown && context.precision.birthTimeKnown ? ["source material"] : ["precision note"],
      importance: "medium",
    },
  ];

  if (nextTransits.length > 0) {
    pins.push({
      id: "read-next",
      type: "readNext",
      visualVariant: "queue",
      title: "Next file",
      shortText: `${nextTransits.length} other active chapter${nextTransits.length === 1 ? "" : "s"}`,
      tags: ["queue"],
      importance: "small",
    });
  }

  pins.push({
    id: "share",
    type: "share",
    visualVariant: "share",
    title: "Share-safe card",
    shortText: "Copy a public-safe version of this chapter.",
    tags: ["share-safe"],
    importance: "small",
    locked: true,
  });

  return pins;
}

export function formatTransitLabel(transit: RankedTransit): string {
  return `${transit.transitPlanet} ${formatAspectForDisplay(transit.aspect)} ${transit.natalTarget}`;
}

export function formatHouse(value: number | null): string {
  if (typeof value !== "number") return "house unknown";
  const suffix =
    value % 10 === 1 && value !== 11
      ? "st"
      : value % 10 === 2 && value !== 12
        ? "nd"
        : value % 10 === 3 && value !== 13
          ? "rd"
          : "th";
  return `${value}${suffix} house`;
}

export function otherTransits(context: AstrologyContext, selectedTransit: RankedTransit) {
  const currentKey = transitSelectionKey(selectedTransit);
  return context.rankedTransits.filter((t) => transitSelectionKey(t) !== currentKey);
}

export function formatTimingUtcDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return iso.length >= 10 ? iso.slice(0, 10) : iso;
  }
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(d);
}

export function timingShortText(timing?: RankedTransitTiming | null): string | null {
  if (!timing) return null;
  const end =
    timing.activeTo === null
      ? "still active beyond scan"
      : formatTimingUtcDate(timing.activeTo);
  return `${formatTimingUtcDate(timing.activeFrom)} → ${end}`;
}

export function summarize(text: string, maxLength: number): string {
  const normalized = text.replace(/\s+/g, " ").trim();
  if (normalized.length <= maxLength) return normalized;
  return `${normalized.slice(0, Math.max(0, maxLength - 3)).trimEnd()}...`;
}

function formatAspectForDisplay(aspect: RankedTransit["aspect"]): string {
  if (aspect === "conjunction") return "conjunct";
  if (aspect === "opposition") return "opposite";
  return aspect;
}

function compactHouseTag(context: AstrologyContext, transit: RankedTransit): string[] {
  const housesKnown = context.natal.housesKnown && context.precision.birthTimeKnown;
  if (!housesKnown) return [];
  if (typeof transit.transitHouse !== "number" && typeof transit.natalHouse !== "number") return [];
  return [`${formatHouse(transit.transitHouse)} → ${formatHouse(transit.natalHouse)}`];
}

function natalSnapshotText(context: AstrologyContext): string {
  const { natal, precision } = context;
  const parts = [`Sun ${natal.sunSign ?? "unknown"}`, `Moon ${natal.moonSign ?? "unknown"}`];
  if (natal.housesKnown && precision.birthTimeKnown && natal.risingSign) {
    parts.push(`Rising ${natal.risingSign}`);
  }
  return parts.join(" · ");
}
