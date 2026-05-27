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
    <article className="lumen-phone-shell mx-auto w-full max-w-[520px] rounded-[2rem] border border-white/10 bg-[radial-gradient(circle_at_50%_0%,rgba(34,211,238,0.13),transparent_30%),radial-gradient(circle_at_18%_18%,rgba(168,85,247,0.12),transparent_34%),linear-gradient(180deg,rgba(18,17,28,0.88),rgba(7,7,12,0.94))] p-3 shadow-2xl shadow-cyan-950/20 sm:p-4">
      <header className="mb-4 space-y-4 px-1 pt-1">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="flex items-center gap-2 text-sm font-semibold tracking-tight text-zinc-50">
              <span
                aria-hidden="true"
                className="grid h-6 w-6 place-items-center rounded-full border border-cyan-200/30 bg-cyan-300/15 text-[11px] text-cyan-100 shadow-[0_0_20px_rgba(34,211,238,0.18)]"
              >
                al
              </span>
              Astro Lore
            </p>
            <h2 className="lumen-chrome-text mt-3 text-3xl font-semibold leading-tight tracking-tight">
              Today
            </h2>
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-zinc-300/80">
              What the current sky supports, what to try, and what not to force.
            </p>
          </div>
          <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-zinc-400">
            current sky
          </span>
        </div>
        <div className="flex flex-wrap gap-2 text-xs text-zinc-300">
          <span className="rounded-full border border-cyan-300/25 bg-cyan-300/10 px-3 py-1 text-cyan-100">
            {activeEnergy}
          </span>
          <span className="rounded-full border border-fuchsia-300/25 bg-fuchsia-300/10 px-3 py-1 text-fuchsia-100">
            Intensity {report.intensity}/10
          </span>
        </div>
      </header>

      <div className="grid gap-3">
        <DailyPathCard title="Active energy" eyebrow="current sky">
          <p className="text-base font-semibold leading-snug text-zinc-50">{activeEnergy}</p>
          <p className="mt-2 text-sm leading-relaxed text-zinc-300">
            {cleanStoryLanguage(report.oneLineSummary)}
          </p>
        </DailyPathCard>

        <DailyPathCard title="Supported today" eyebrow="use this for">
          <p className="text-sm leading-relaxed text-zinc-200">{supportText}</p>
        </DailyPathCard>

        <DailyPathCard title="Do" eyebrow="next move" accent="emerald">
          <DailyList items={doItems} />
        </DailyPathCard>

        <DailyPathCard title="Don’t force" eyebrow="overread check" accent="rose">
          <DailyList items={dontForceItems} />
        </DailyPathCard>

        <DailyPathCard title="Watch for" eyebrow="signal check" accent="cyan">
          <DailyList items={watchItems} />
        </DailyPathCard>

        {selectedTransit.timing ? (
          <DailyPathCard title="Timing" eyebrow="timing window">
            <TimingNote timing={selectedTransit.timing} />
          </DailyPathCard>
        ) : null}

        <DailyPathCard title="Astrology note" eyebrow="why this is showing up">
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

        <DailyPathCard title="Chart base" eyebrow="natal context">
          <NatalSourceNote context={context} sourceMaterial={report.sourceMaterial} precisionNote={report.precisionNote} />
        </DailyPathCard>

        {otherTransits(context, selectedTransit).length > 0 ? (
          <DailyPathCard title="Other activations" eyebrow="today queue">
            <ReadNextQueue
              context={context}
              selectedTransit={selectedTransit}
              onSelectChapter={onSelectChapter}
              chapterSwitchPending={chapterSwitchPending}
            />
          </DailyPathCard>
        ) : null}

        <DailyPathCard title="Share" eyebrow="public-safe">
          <ShareChapterCard report={report} selectedTransit={selectedTransit} variant="inline" />
        </DailyPathCard>
      </div>

      {showDevFallbackBadge ? (
        <p className="lumen-notice mt-4 rounded-full border px-3 py-2 text-right text-[10px] font-medium uppercase tracking-wider text-amber-100/80">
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
  children,
}: {
  title: string;
  eyebrow: string;
  accent?: "violet" | "emerald" | "rose" | "cyan";
  children: ReactNode;
}) {
  return (
    <section className={`lumen-today-card rounded-[1.35rem] border p-4 shadow-lg shadow-black/10 ${dailyCardClass(accent)}`}>
      <p className="text-[11px] font-medium tracking-wide text-zinc-400">{eyebrow}</p>
      <h3 className="mt-1 text-lg font-semibold leading-tight text-zinc-50">{title}</h3>
      <div className="mt-3 text-sm leading-relaxed text-zinc-200">{children}</div>
    </section>
  );
}

function dailyCardClass(accent: "violet" | "emerald" | "rose" | "cyan") {
  const base = "bg-zinc-950/35";
  if (accent === "emerald") return `${base} border-emerald-300/18`;
  if (accent === "rose") return `${base} border-rose-300/18`;
  if (accent === "cyan") return `${base} border-cyan-300/18`;
  return `${base} border-white/10`;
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
      <details className="rounded-lg border border-zinc-800/80 bg-zinc-950/40 px-3 py-2 open:border-zinc-700/90">
        <summary className="lumen-read-control cursor-pointer select-none rounded-full border px-3 py-2 text-[11px] font-medium marker:text-zinc-500">
          More timing details
        </summary>
        <dl className="mt-3 grid gap-3 border-t border-zinc-800/60 pt-3">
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
      <div className="lumen-data-table rounded-xl border border-zinc-800/80 bg-zinc-950/30">
        <dl className="divide-y divide-zinc-800/80">
          {rows.map(([label, value]) => (
            <PathRow key={label} label={label} value={value} />
          ))}
        </dl>
      </div>
      <details className="lumen-detail-panel rounded-xl border border-zinc-800/80 bg-zinc-950/25 px-4 py-3">
        <summary className="lumen-read-control cursor-pointer select-none rounded-full border px-3 py-2 text-xs font-semibold marker:text-zinc-500">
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
        <div className="lumen-notice rounded-xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-100">
          <p className="font-medium">Precision note</p>
          <p className="mt-1 text-amber-100/80">{cleanStoryLanguage(unknownPrecisionNote)}</p>
        </div>
      ) : null}
      <details className="lumen-detail-panel rounded-xl border border-zinc-800/80 bg-zinc-950/30 px-4 py-3 text-sm text-zinc-300">
        <summary className="lumen-read-control cursor-pointer select-none rounded-full border px-3 py-2 text-xs font-semibold marker:text-zinc-500">
          View all placements
        </summary>
        <div className="mt-4 overflow-x-auto border-t border-zinc-800/80 pt-3">
          <table className="w-full min-w-[280px] border-collapse text-left text-sm">
            <caption className="sr-only">Natal planets by sign and house</caption>
            <thead>
              <tr className="border-b border-zinc-700 text-xs tracking-wide text-zinc-500">
                <th className="py-2 pr-3 font-medium">Planet</th>
                <th className="py-2 pr-3 font-medium">Sign</th>
                {housesKnown ? <th className="py-2 pr-3 font-medium">House</th> : null}
                <th className="py-2 font-medium">° in sign</th>
              </tr>
            </thead>
            <tbody className="text-zinc-200">
              {sorted.map((row) => (
                <tr key={row.planet} className="border-b border-zinc-800/80 last:border-0">
                  <td className="py-2 pr-3 font-medium text-zinc-100">{row.planet}</td>
                  <td className="py-2 pr-3">{row.sign}</td>
                  {housesKnown ? (
                    <td className="py-2 pr-3">{typeof row.house === "number" ? row.house : "—"}</td>
                  ) : null}
                  <td className="py-2 text-zinc-400">
                    {typeof row.degreesInSign === "number" ? `${row.degreesInSign.toFixed(1)}°` : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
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
              <span className="font-semibold text-zinc-100">{t.transitPlanet}</span>
              <span className="text-zinc-500">{t.aspect}</span>
              <span className="text-zinc-400">natal {t.natalTarget}</span>
            </div>
            <div className="mt-2 flex flex-wrap gap-2 text-xs text-zinc-500">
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
                className="lumen-detail-panel min-h-20 w-full rounded-xl border border-zinc-800/70 bg-zinc-950/35 px-4 py-3 text-left text-sm transition hover:border-cyan-500/35 hover:bg-zinc-900/60 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {content}
              </button>
            ) : (
              <div className="lumen-detail-panel min-h-20 rounded-xl border border-zinc-800/70 bg-zinc-950/35 px-4 py-3 text-sm">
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
    <div className="lumen-detail-panel mt-4 rounded-xl border border-zinc-800/80 p-4 text-sm text-zinc-300">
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
      <h4 className="text-xs font-semibold text-zinc-400">{title}</h4>
      <div className="text-sm leading-relaxed text-zinc-200">{children}</div>
    </div>
  );
}

function Prose({ text }: { text: string }) {
  return <p className="whitespace-pre-line">{cleanStoryLanguage(text)}</p>;
}

function PathRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid gap-1 px-3 py-2 text-sm sm:grid-cols-[9rem_1fr] sm:gap-4">
      <dt className="font-medium text-zinc-500">{label}</dt>
      <dd className="leading-relaxed text-zinc-100">{cleanStoryLanguage(value)}</dd>
    </div>
  );
}

function NatalFact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/30 px-4 py-3">
      <dt className="text-xs font-medium text-zinc-500">{label}</dt>
      <dd className="mt-1 text-base font-semibold text-zinc-100">{value}</dd>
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
