"use client";

import type { ReactNode } from "react";
import type { AstrologyContext, NatalPlanet, PlanetName, RankedTransit } from "@/lib/astro/types";
import {
  formatHouse,
  formatTimingUtcDate,
  otherTransits,
  timingShortText,
} from "@/lib/lore/deriveLorePins";
import { cleanStoryLanguage } from "@/lib/lore/displayLanguage";
import type { GenerateReportResponse } from "@/lib/lore/types";
import { transitSelectionKey } from "@/lib/astro/transitSelectionKey";
import { ShareChapterCard } from "@/components/ShareChapterCard";

const PLANET_ORDER: readonly PlanetName[] = [
  "Sun",
  "Moon",
  "Mercury",
  "Venus",
  "Mars",
  "Jupiter",
  "Saturn",
  "Uranus",
  "Neptune",
  "Pluto",
];

export type LoreBoardProps = {
  data: GenerateReportResponse;
  onSelectChapter?: (selectionKey: string) => void | Promise<void>;
  chapterSwitchPending?: boolean;
};

export function LoreBoard({ data, onSelectChapter, chapterSwitchPending }: LoreBoardProps) {
  const { report, context, selectedTransit } = data;
  const showDevFallbackBadge =
    process.env.NEXT_PUBLIC_SHOW_FALLBACK_DEBUG === "1" && report.isFallback;
  const activeEnergy = formatTransitLabel(selectedTransit);
  const supportText = cleanStoryLanguage(report.currentChapter || report.oneLineSummary);
  const doItems = dailyItems(report.theMove, [
    "Ask one clear question before you decide what it means.",
  ]);
  const dontForceItems = dailyItems(report.discernmentGuide.spiralingIf.join("\n"), [
    "Do not turn one unclear moment into a whole verdict.",
  ]);
  const watchItems = dailyItems(report.discernmentGuide.trustIntuitionIf.join("\n"), [
    "Watch for repeated behavior that still holds after you check the facts.",
  ]);

  return (
    <article
      className="comet-today-dashboard lumen-today-screen space-y-4"
      data-lumen-screen="today"
      data-comet-screen="today"
    >
      <header className="comet-today-hero lumen-today-hero">
        <div className="lumen-hero-flare" aria-hidden="true" />
        <p className="lumen-kicker">Active energy</p>
        <h2 className="lumen-today-title">Today</h2>
        <p className="lumen-today-energy">{activeEnergy}</p>
        <p className="lumen-today-summary">{cleanStoryLanguage(report.oneLineSummary)}</p>
        <div className="comet-scan-chip-row lumen-scan-chip-row" aria-label="Today summary">
          <PathChip label="active" value={activeEnergy} tone="cyber" />
          <PathChip label="intensity" value={`${report.intensity}/10`} tone="flare" />
          {selectedTransit.timing ? (
            <PathChip label="timing" value={timingShortText(selectedTransit.timing) ?? "active now"} tone="acid" />
          ) : null}
        </div>
      </header>

      <div className="comet-path-grid lumen-path-grid">
        <DailyPathCard title="Supported today" eyebrow="use this for" icon="✦">
        <p className="text-sm leading-relaxed">{supportText}</p>
        </DailyPathCard>

        <DailyPathCard title="Do" eyebrow="next move" accent="emerald" icon="+">
          <DailyList items={doItems} />
        </DailyPathCard>

        <DailyPathCard title="Don’t force" eyebrow="overread check" accent="rose" icon="!">
          <DailyList items={dontForceItems} />
        </DailyPathCard>

        <DailyPathCard title="Watch for" eyebrow="signal check" accent="cyan" icon="◎">
          <DailyList items={watchItems} />
        </DailyPathCard>

        {selectedTransit.timing ? (
          <DailyPathCard title="Timing" eyebrow="timing window" icon="◷">
            <TimingNote timing={selectedTransit.timing} />
          </DailyPathCard>
        ) : null}

        <DailyPathCard title="Astrology note" eyebrow="why this is showing up" icon="♆">
          <AstrologyNote
            context={context}
            selectedTransit={selectedTransit}
            currentSky={report.currentSky}
            whyPersonal={report.whyThisIsShowingUp}
            rows={[
              ["Transit", report.astrologyBreakdown.transit],
              ["Natal activation", report.astrologyBreakdown.natalActivation],
              ...(knownHouses(context)
                ? [["House area", report.astrologyBreakdown.houseArea ?? "Not house-specific"] as [string, string]]
                : []),
              ["Aspect meaning", report.astrologyBreakdown.aspectMeaning],
              ["Theme", report.astrologyBreakdown.theme],
              ["Core question", report.astrologyBreakdown.coreQuestion],
            ]}
          />
        </DailyPathCard>

        <DailyPathCard title="Chart base" eyebrow="natal context" icon="☉">
          <NatalSourceNote context={context} sourceMaterial={report.sourceMaterial} precisionNote={report.precisionNote} />
        </DailyPathCard>

        {otherTransits(context, selectedTransit).length > 0 ? (
          <DailyPathCard title="Other activations" eyebrow="today queue" icon="↗">
            <ReadNextQueue
              context={context}
              selectedTransit={selectedTransit}
              onSelectChapter={onSelectChapter}
              chapterSwitchPending={chapterSwitchPending}
            />
          </DailyPathCard>
        ) : null}

        <DailyPathCard title="Share" eyebrow="public-safe" icon="⧉">
          <ShareChapterCard report={report} selectedTransit={selectedTransit} variant="inline" />
        </DailyPathCard>
      </div>

      {showDevFallbackBadge ? (
        <p className="lumen-note lumen-note-warn mt-4 text-right text-[10px] font-medium uppercase tracking-wider">
          Dev · fallback read (no live model)
        </p>
      ) : null}
    </article>
  );
}

function DailyPathCard({
  title,
  eyebrow,
  accent = "violet",
  icon = "✦",
  children,
}: {
  title: string;
  eyebrow: string;
  accent?: "violet" | "emerald" | "rose" | "cyan";
  icon?: string;
  children: ReactNode;
}) {
  return (
    <section className={`comet-path-module lumen-path-card lumen-path-card-${accent} ${dailyCardClass(accent)}`}>
      <div className="comet-path-card-head lumen-path-card-head">
        <span className="comet-starburst comet-path-icon lumen-path-icon" aria-hidden="true">
          {icon}
        </span>
        <div className="min-w-0">
          <p className="lumen-kicker">{eyebrow}</p>
          <h3 className="lumen-path-title">{title}</h3>
        </div>
      </div>
      <div className="comet-path-body lumen-path-body">{children}</div>
    </section>
  );
}

function dailyCardClass(accent: "violet" | "emerald" | "rose" | "cyan") {
  const base = "";
  if (accent === "emerald") return `${base} border-emerald-300/18`;
  if (accent === "rose") return `${base} border-rose-300/18`;
  if (accent === "cyan") return `${base} border-cyan-300/18`;
  return `${base} border-white/10`;
}

function PathChip({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: "acid" | "cyber" | "flare";
}) {
  return (
    <span className={`comet-chip comet-scan-chip lumen-scan-chip lumen-scan-chip-${tone}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </span>
  );
}

function DailyList({ items }: { items: string[] }) {
  return (
    <ul className="grid gap-2">
      {items.map((item, index) => (
        <li key={`${index}-${item.slice(0, 48)}`} className="flex gap-2">
          <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-200/80" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

function dailyItems(text: string, fallback: string[]) {
  const cleaned = cleanStoryLanguage(text);
  const items = cleaned
    .split(/\n+|[.!?]\s+/)
    .map((item) => item.trim().replace(/[.!?]$/, ""))
    .filter(Boolean)
    .slice(0, 3);
  return items.length > 0 ? items : fallback;
}

function TimingNote({ timing }: { timing: NonNullable<RankedTransit["timing"]> }) {
  const windowLine = timingShortText(timing);
  const wavesLine =
    timing.peakWindows && timing.peakWindows.length > 0
      ? timing.peakWindows
          .map((w) => `${formatTimingUtcDate(w.start)}–${formatTimingUtcDate(w.end)}`)
          .join(", ")
      : null;
  const exactLine =
    timing.exactHitDates.length > 0
      ? timing.exactHitDates.map((iso) => formatTimingUtcDate(iso)).join(", ")
      : null;

  return (
    <dl className="grid gap-3">
      {windowLine ? <PathRow label="Timing window" value={windowLine} /> : null}
      {wavesLine ? <PathRow label="Loudest points" value={wavesLine} /> : null}
      {exactLine ? <PathRow label="Exact hits" value={exactLine} /> : null}
      <details className="lumen-inline-disclosure">
        <summary className="lumen-read-control cursor-pointer select-none marker:text-[rgba(13,12,16,0.42)]">
          More timing details
        </summary>
        <dl className="lumen-inline-list mt-3">
          <PathRow label="Orb used" value={`${timing.orbUsed}°`} />
          <PathRow label="Peak intensity orb" value={`${timing.peakOrbUsed}°`} />
          <PathRow
            label="Timing confidence"
            value={timing.timingConfidence === "partial" ? "Partial" : "Computed"}
          />
        </dl>
      </details>
    </dl>
  );
}

function AstrologyNote({
  context,
  selectedTransit,
  currentSky,
  whyPersonal,
  rows,
}: {
  context: AstrologyContext;
  selectedTransit: RankedTransit;
  currentSky: string;
  whyPersonal: string;
  rows: Array<[string, string]>;
}) {
  return (
    <div className="space-y-5">
      <SectionNote title="Current sky">
        <Prose text={currentSky} />
      </SectionNote>
      <SectionNote title="Why this is personal">
        <Prose text={whyPersonal} />
      </SectionNote>
      <div className="lumen-inline-list">
        <dl>
          {rows.map(([label, value]) => (
            <PathRow key={label} label={label} value={value} />
          ))}
        </dl>
      </div>
      <details className="lumen-inline-disclosure">
        <summary className="lumen-read-control cursor-pointer select-none marker:text-[rgba(13,12,16,0.42)]">
          Raw facts
        </summary>
        <RawFacts context={context} selectedTransit={selectedTransit} />
      </details>
    </div>
  );
}

function NatalSourceNote({
  context,
  sourceMaterial,
  precisionNote,
}: {
  context: AstrologyContext;
  sourceMaterial: string;
  precisionNote: string | null;
}) {
  const { natal, precision } = context;
  const housesKnown = knownHouses(context);
  const unknownPrecisionNote = !housesKnown ? precision.note ?? precisionNote : null;
  const sorted = sortPlanets(natal.planets);

  return (
    <div className="space-y-4">
      <Prose text={sourceMaterial} />
      <dl className={`grid grid-cols-1 gap-3 ${housesKnown && natal.risingSign ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
        <NatalFact label="Sun" value={natal.sunSign ?? "—"} />
        <NatalFact label="Moon" value={natal.moonSign ?? "—"} />
        {housesKnown && natal.risingSign ? <NatalFact label="Rising" value={natal.risingSign} /> : null}
      </dl>
      {!housesKnown && unknownPrecisionNote ? (
        <div className="lumen-mini-paper-note">
          <p className="font-medium">Precision note</p>
          <p className="mt-1">{cleanStoryLanguage(unknownPrecisionNote)}</p>
        </div>
      ) : null}
      <details className="lumen-inline-disclosure">
        <summary className="lumen-read-control cursor-pointer select-none marker:text-[rgba(13,12,16,0.42)]">
          View all placements
        </summary>
        <div className="lumen-mini-row-list mt-3" role="list" aria-label="Natal planets by sign and house">
          {sorted.map((row) => (
            <div key={row.planet} className="lumen-mini-row" role="listitem">
              <span className="font-semibold">{row.planet}</span>
              <span>
                {row.sign}
                {housesKnown ? ` · ${typeof row.house === "number" ? formatHouse(row.house) : "house hidden"}` : ""}
              </span>
              <span>
                {typeof row.degreesInSign === "number" ? `${row.degreesInSign.toFixed(1)}°` : "—"}
              </span>
            </div>
          ))}
        </div>
      </details>
    </div>
  );
}

function ReadNextQueue({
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
  const housesKnown = knownHouses(context);
  const others = otherTransits(context, selectedTransit);
  return (
    <ul className="grid gap-3">
      {others.map((t) => {
        const rowKey = transitSelectionKey(t);
        const content = (
          <>
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <span className="font-semibold">{t.transitPlanet}</span>
              <span>{t.aspect}</span>
              <span>natal {t.natalTarget}</span>
            </div>
            <div className="mt-2 flex flex-wrap gap-2 text-xs">
              <span>score {t.score}</span>
              {housesKnown &&
              (typeof t.transitHouse === "number" || typeof t.natalHouse === "number") ? (
                <span>
                  {formatHouse(t.transitHouse)}
                  {" → "}
                  {formatHouse(t.natalHouse)}
                </span>
              ) : null}
            </div>
          </>
        );

        return (
          <li key={rowKey}>
            {onSelectChapter ? (
              <button
                type="button"
                disabled={chapterSwitchPending}
                onClick={() => void onSelectChapter(rowKey)}
                className="lumen-activation-row"
              >
                {content}
              </button>
            ) : (
              <div className="lumen-activation-row">
                {content}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function RawFacts({ context, selectedTransit }: { context: AstrologyContext; selectedTransit: RankedTransit }) {
  const t = selectedTransit;
  const birthTimeKnown = context.precision.birthTimeKnown;
  return (
    <div className="lumen-inline-list mt-4">
      <dl className="grid gap-3 sm:grid-cols-2">
        <PathRow label="Transit planet" value={t.transitPlanet} />
        <PathRow label="Transit sign" value={t.transitSign} />
        {birthTimeKnown ? (
          <PathRow
            label="Transit house"
            value={typeof t.transitHouse === "number" ? String(t.transitHouse) : "—"}
          />
        ) : null}
        <PathRow label="Aspect" value={t.aspect} />
        <PathRow label="Natal target" value={t.natalTarget} />
        <PathRow label="Natal target sign" value={t.natalTargetSign ?? "—"} />
        {birthTimeKnown ? (
          <PathRow
            label="Natal target house"
            value={typeof t.natalHouse === "number" ? String(t.natalHouse) : "—"}
          />
        ) : null}
        <PathRow label="Score" value={String(t.score)} />
      </dl>
      {!birthTimeKnown ? (
        <p className="mt-4 text-xs italic text-amber-300/80">
          Houses and rising sign are hidden because birth time is unknown.
        </p>
      ) : null}
    </div>
  );
}

function SectionNote({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <h4 className="text-xs font-semibold">{title}</h4>
      <div className="text-sm leading-relaxed">{children}</div>
    </div>
  );
}

function Prose({ text }: { text: string }) {
  return <p className="whitespace-pre-line">{cleanStoryLanguage(text)}</p>;
}

function PathRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="lumen-path-row">
      <dt>{label}</dt>
      <dd>{cleanStoryLanguage(value)}</dd>
    </div>
  );
}

function NatalFact({ label, value }: { label: string; value: string }) {
  return (
    <div className="lumen-natal-fact">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function knownHouses(context: AstrologyContext) {
  return context.natal.housesKnown && context.precision.birthTimeKnown;
}

function formatTransitLabel(transit: RankedTransit) {
  return `${transit.transitPlanet} ${formatAspectForDisplay(transit.aspect)} ${transit.natalTarget}`;
}

function formatAspectForDisplay(aspect: RankedTransit["aspect"]) {
  if (aspect === "conjunction") return "conjunct";
  if (aspect === "opposition") return "opposite";
  return aspect;
}

function sortPlanets(planets: NatalPlanet[]): NatalPlanet[] {
  return [...planets].sort(
    (a, b) => PLANET_ORDER.indexOf(a.planet) - PLANET_ORDER.indexOf(b.planet)
  );
}
