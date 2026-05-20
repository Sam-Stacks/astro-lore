"use client";

import type { ReactNode } from "react";
import type { GenerateReportResponse } from "@/lib/lore/types";
import type { AstrologyContext, RankedTransit } from "@/lib/astro/types";
import { transitSelectionKey } from "@/lib/astro/transitSelectionKey";
import { AstrologyFactsPanel } from "@/components/AstrologyFactsPanel";
import { NatalSourcePanel } from "@/components/NatalSourcePanel";
import { ShareChapterCard } from "@/components/ShareChapterCard";
import { TimingSummary } from "@/components/TimingSummary";

export type ReportViewProps = {
  data: GenerateReportResponse;
  onSelectChapter?: (selectionKey: string) => void | Promise<void>;
  chapterSwitchPending?: boolean;
};

export function ReportView({ data, onSelectChapter, chapterSwitchPending }: ReportViewProps) {
  const { report, context, selectedTransit } = data;
  /** Set NEXT_PUBLIC_SHOW_FALLBACK_DEBUG=1 when you need to confirm template/fallback output. */
  const showDevFallbackBadge =
    process.env.NEXT_PUBLIC_SHOW_FALLBACK_DEBUG === "1" && report.isFallback;
  const houseDisplay = report.astrologyBreakdown.houseArea?.trim()
    ? report.astrologyBreakdown.houseArea
    : "Not house-specific";

  return (
    <article className="w-full max-w-3xl space-y-5 sm:space-y-6">
      <header className="rounded-2xl border border-fuchsia-500/20 bg-gradient-to-b from-zinc-900/80 to-zinc-950/80 p-5 shadow-xl shadow-fuchsia-950/10 sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 space-y-2">
            <p className="text-[11px] font-medium uppercase tracking-wider text-fuchsia-300/80">
              Today&apos;s page / Current chapter
            </p>
            <h1 className="text-3xl font-semibold leading-tight tracking-tight text-zinc-50 sm:text-4xl">
              {report.chapterTitle}
            </h1>
          </div>
          <IntensityBadge value={report.intensity} />
        </div>

        <div className="mt-5">
          <TransitChip transit={selectedTransit} housesKnown={context.natal.housesKnown} />
        </div>

        <div className="mt-5 border-t border-zinc-800/80 pt-5">
          <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
            Page summary
          </p>
          <p className="mt-2 text-lg leading-snug text-zinc-200">{report.oneLineSummary}</p>
        </div>
      </header>

      <ShareChapterCard report={report} selectedTransit={selectedTransit} />

      <ReportCard title="The Scene" tone="primary">
        <Prose text={report.astroLore} />
      </ReportCard>

      <ReportCard title="What This Page Is Asking">
        <Prose text={report.currentChapter} />
      </ReportCard>

      <ReportCard title="How To Read This Page">
        <Prose text={report.howLongThisLasts} />
      </ReportCard>

      {selectedTransit.timing ? <TimingSummary timing={selectedTransit.timing} /> : null}

      <section className="rounded-2xl border border-fuchsia-500/20 bg-fuchsia-500/[0.04] p-5 sm:p-6">
        <div className="mb-5">
          <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
            Spiral vs Signal
          </p>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-400">
            Spiraling is one-off clues with no pattern. Signal is repeated behavior and evidence that
            still holds after you check the facts.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <DiscernmentPanel title="You&apos;re probably spiraling if..." items={report.discernmentGuide.spiralingIf} />
          <DiscernmentPanel title="Trust your intuition if..." items={report.discernmentGuide.trustIntuitionIf} />
        </div>
      </section>

      <ReportCard title="The Move" tone="accent">
        <Prose text={report.theMove} />
      </ReportCard>

      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/45 p-5 sm:p-6">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
              The Astrology Behind It
            </p>
            <p className="mt-2 text-sm leading-relaxed text-zinc-400">
              The generated read above, backed by the current sky and your natal source material.
            </p>
          </div>
          {report.tags.length > 0 ? <TagList tags={report.tags} /> : null}
        </div>

        <div className="space-y-5">
          <AstrologyBlock title="Current sky">
            <Prose text={report.currentSky} />
          </AstrologyBlock>
          <AstrologyBlock title="Why This Feels Personal">
            <Prose text={report.whyThisIsShowingUp} />
          </AstrologyBlock>
          <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/35">
            <div className="border-b border-zinc-800/80 px-4 py-3">
              <h3 className="text-xs font-medium uppercase tracking-wider text-zinc-400">
                Astrology breakdown
              </h3>
            </div>
            <dl className="divide-y divide-zinc-800/80">
              <BreakdownItem label="Transit" value={report.astrologyBreakdown.transit} />
              <BreakdownItem label="Natal activation" value={report.astrologyBreakdown.natalActivation} />
              <BreakdownItem label="House area" value={houseDisplay} />
              <BreakdownItem label="Aspect meaning" value={report.astrologyBreakdown.aspectMeaning} />
              <BreakdownItem label="Theme" value={report.astrologyBreakdown.theme} />
              <BreakdownItem label="Core question" value={report.astrologyBreakdown.coreQuestion} />
            </dl>
          </div>
        </div>
      </section>

      <ReportCard title="Your Natal Source Material">
        <Prose text={report.sourceMaterial} />
      </ReportCard>

      <NatalSourcePanel context={context} reportPrecisionNote={report.precisionNote} />

      <UpcomingTransitsPeek
        context={context}
        selectedTransit={selectedTransit}
        onSelectChapter={onSelectChapter}
        chapterSwitchPending={chapterSwitchPending}
      />

      <AstrologyFactsPanel context={context} selectedTransit={selectedTransit} />

      {showDevFallbackBadge ? (
        <p className="text-right text-[10px] font-medium uppercase tracking-wider text-amber-500/70">
          Dev · fallback read (no live model)
        </p>
      ) : null}
    </article>
  );
}

function IntensityBadge({ value }: { value: number }) {
  return (
    <div className="inline-flex w-fit items-center gap-2 rounded-full border border-fuchsia-400/25 bg-fuchsia-400/10 px-3 py-1.5 text-sm font-medium text-fuchsia-100">
      <span className="h-2 w-2 rounded-full bg-fuchsia-300 shadow-[0_0_12px_rgba(240,171,252,0.8)]" />
      Intensity {value}/10
    </div>
  );
}

function TransitChip({ transit, housesKnown }: { transit: RankedTransit; housesKnown: boolean }) {
  const signLine = transit.natalTargetSign
    ? `${transit.transitSign} → ${transit.natalTargetSign}`
    : transit.transitSign;
  const houseLine =
    housesKnown &&
    (typeof transit.transitHouse === "number" || typeof transit.natalHouse === "number")
      ? `${formatHouse(transit.transitHouse)} → ${formatHouse(transit.natalHouse)}`
      : null;

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-zinc-800/90 bg-zinc-950/45 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
          Selected transit
        </p>
        <p className="mt-1 text-base font-semibold text-zinc-50">
          {transit.transitPlanet} {transit.aspect} {transit.natalTarget}
        </p>
      </div>
      <div className="flex flex-wrap gap-2 text-xs text-zinc-300">
        <span className="rounded-full border border-zinc-700/80 bg-zinc-900/80 px-3 py-1">
          {signLine}
        </span>
        {houseLine ? (
          <span className="rounded-full border border-zinc-700/80 bg-zinc-900/80 px-3 py-1">
            {houseLine}
          </span>
        ) : null}
      </div>
    </div>
  );
}

function formatHouse(value: number | null): string {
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

function TagList({ tags }: { tags: string[] }) {
  return (
    <div className="flex flex-wrap gap-1.5 sm:max-w-xs sm:justify-end">
      {tags.map((tag) => (
        <span
          key={tag}
          className="rounded-md border border-zinc-800/70 bg-zinc-950/40 px-2 py-0.5 text-[11px] font-medium text-zinc-500"
        >
          {formatAstrologyTagChip(tag)}
        </span>
      ))}
    </div>
  );
}

function formatAstrologyTagChip(raw: string): string {
  const t = raw.trim();
  if (!t) return t;
  const lower = t.toLowerCase();
  const aspects = new Set(["conjunction", "opposition", "square", "trine", "sextile"]);
  if (aspects.has(lower)) {
    return lower.charAt(0).toUpperCase() + lower.slice(1);
  }
  if (lower === "ascendant") return "Ascendant";
  return t.charAt(0).toUpperCase() + t.slice(1).toLowerCase();
}

function Prose({ text }: { text: string }) {
  return <p className="whitespace-pre-line">{text}</p>;
}

function DiscernmentPanel({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/35 p-4">
      <h3 className="mb-3 text-sm font-semibold text-zinc-100">{title}</h3>
      <ul className="list-disc space-y-2 pl-4 text-sm leading-relaxed text-zinc-300 marker:text-fuchsia-400/80">
        {items.map((item, i) => (
          <li key={`${i}-${item.slice(0, 48)}`}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

function AstrologyBlock({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <h3 className="text-xs font-medium uppercase tracking-wider text-zinc-400">{title}</h3>
      <div className="text-base leading-relaxed text-zinc-100">{children}</div>
    </div>
  );
}

function BreakdownItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid gap-1 px-4 py-3 text-sm sm:grid-cols-[10rem_1fr] sm:gap-4">
      <dt className="font-medium text-zinc-400">{label}</dt>
      <dd className="leading-relaxed text-zinc-100">{value}</dd>
    </div>
  );
}

function UpcomingTransitsPeek({
  context,
  selectedTransit,
  onSelectChapter,
  chapterSwitchPending,
}: {
  context: AstrologyContext;
  selectedTransit: RankedTransit;
  onSelectChapter?: (selectionKey: string) => void | Promise<void>;
  chapterSwitchPending?: boolean;
}) {
  const currentKey = transitSelectionKey(selectedTransit);
  const others = context.rankedTransits.filter((t) => transitSelectionKey(t) !== currentKey);
  if (others.length === 0) return null;
  const housesKnown = context.natal.housesKnown && context.precision.birthTimeKnown;
  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-950/25 p-5 sm:p-6">
      <div className="mb-4">
        <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">Read next</p>
        <h2 className="mt-1 text-base font-semibold text-zinc-100">
          Other active chapters we can read next
        </h2>
      </div>
      <ul className="grid gap-3 text-sm text-zinc-300 sm:grid-cols-2">
        {others.map((t) => {
          const rowKey = transitSelectionKey(t);
          const inner = (
            <>
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <span className="font-semibold text-zinc-100">{t.transitPlanet}</span>
                <span className="text-zinc-500">{t.aspect}</span>
                <span className="text-zinc-400">natal {t.natalTarget}</span>
              </div>
              <div className="mt-2 flex flex-wrap gap-2 text-xs text-zinc-500">
                <span>score {t.score}</span>
                {housesKnown &&
                (typeof t.transitHouse === "number" || typeof t.natalHouse === "number") ? (
                  <span>
                    {typeof t.transitHouse === "number" ? formatHouse(t.transitHouse) : "transit house unknown"}
                    {" → "}
                    {typeof t.natalHouse === "number" ? formatHouse(t.natalHouse) : "natal house unknown"}
                  </span>
                ) : null}
              </div>
            </>
          );
          if (onSelectChapter) {
            return (
              <li key={rowKey}>
                <button
                  type="button"
                  disabled={chapterSwitchPending}
                  onClick={() => void onSelectChapter(rowKey)}
                  className="min-h-24 w-full rounded-xl border border-zinc-800/70 bg-zinc-900/35 px-4 py-3 text-left transition hover:border-fuchsia-500/35 hover:bg-zinc-900/60 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {inner}
                </button>
              </li>
            );
          }
          return (
            <li key={rowKey} className="min-h-24 rounded-xl border border-zinc-800/70 bg-zinc-900/25 px-4 py-3">
              {inner}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function ReportCard({
  title,
  children,
  tone = "default",
}: {
  title: string;
  children: ReactNode;
  tone?: "default" | "primary" | "accent";
}) {
  const toneClass =
    tone === "primary"
      ? "border-zinc-700/90 bg-zinc-900/60"
      : tone === "accent"
        ? "border-fuchsia-500/20 bg-fuchsia-500/[0.04]"
        : "border-zinc-800 bg-zinc-900/40";
  return (
    <section className={`rounded-2xl border p-5 sm:p-6 ${toneClass}`}>
      <h2 className="mb-3 text-xs font-medium uppercase tracking-wider text-zinc-400">{title}</h2>
      <div className="text-base leading-relaxed text-zinc-100">{children}</div>
    </section>
  );
}
