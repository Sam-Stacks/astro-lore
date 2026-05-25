"use client";

import type { ReactNode } from "react";
import type { AstrologyContext, NatalPlanet, PlanetName, RankedTransit } from "@/lib/astro/types";
import {
  deriveLorePins,
  formatHouse,
  formatTimingUtcDate,
  otherTransits,
  timingShortText,
  type LorePin,
} from "@/lib/lore/deriveLorePins";
import type { GenerateReportResponse } from "@/lib/lore/types";
import { transitSelectionKey } from "@/lib/astro/transitSelectionKey";
import { ShareChapterCard } from "@/components/ShareChapterCard";
import { LorePinCard } from "@/components/LorePinCard";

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
  const pins = deriveLorePins(data);
  const pinById = new Map(pins.map((pin) => [pin.id, pin]));
  const showDevFallbackBadge =
    process.env.NEXT_PUBLIC_SHOW_FALLBACK_DEBUG === "1" && report.isFallback;

  return (
    <article className="mx-auto w-full max-w-[520px] rounded-[2rem] border border-white/10 bg-[radial-gradient(circle_at_50%_0%,rgba(168,85,247,0.16),transparent_30%),linear-gradient(180deg,rgba(24,14,36,0.74),rgba(8,7,13,0.9))] p-3 shadow-2xl shadow-fuchsia-950/25 sm:p-4">
      <BoardHeader pinCount={pins.length} userName={context.user.name} />

      <div className="grid grid-cols-2 items-start gap-2.5 sm:gap-3">
        <LorePinCard pin={requiredPin(pinById, "chapter")} />

        <LorePinCard pin={requiredPin(pinById, "scene")}>
          <Prose text={report.astroLore} />
        </LorePinCard>

        <LorePinCard pin={requiredPin(pinById, "pattern")}>
          <Prose text={report.currentChapter} />
        </LorePinCard>

        <LorePinCard pin={requiredPin(pinById, "spiral-signal")}>
          <SpiralSignalPin
            spiraling={report.discernmentGuide.spiralingIf}
            signal={report.discernmentGuide.trustIntuitionIf}
          />
        </LorePinCard>

        <LorePinCard pin={requiredPin(pinById, "timing")}>
          <Prose text={report.howLongThisLasts} />
          {selectedTransit.timing ? (
            <div className="mt-5">
              <TimingReceipt timing={selectedTransit.timing} />
            </div>
          ) : null}
        </LorePinCard>

        <LorePinCard pin={requiredPin(pinById, "move")}>
          <Prose text={report.theMove} />
        </LorePinCard>

        <LorePinCard pin={requiredPin(pinById, "astrology-receipt")}>
          <AstrologyReceipt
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
        </LorePinCard>

        <LorePinCard pin={requiredPin(pinById, "natal-source")}>
          <NatalSourcePin context={context} sourceMaterial={report.sourceMaterial} precisionNote={report.precisionNote} />
        </LorePinCard>

        {pinById.get("read-next") ? (
          <LorePinCard pin={requiredPin(pinById, "read-next")}>
            <ReadNextQueue
              context={context}
              selectedTransit={selectedTransit}
              onSelectChapter={onSelectChapter}
              chapterSwitchPending={chapterSwitchPending}
            />
          </LorePinCard>
        ) : null}

        <LorePinCard pin={requiredPin(pinById, "share")}>
          <ShareChapterCard report={report} selectedTransit={selectedTransit} variant="inline" />
        </LorePinCard>
      </div>

      {showDevFallbackBadge ? (
        <p className="mt-4 text-right text-[10px] font-medium uppercase tracking-wider text-amber-500/70">
          Dev · fallback read (no live model)
        </p>
      ) : null}
    </article>
  );
}

function BoardHeader({ pinCount, userName }: { pinCount: number; userName?: string }) {
  return (
    <div className="mb-4 space-y-4 px-1 pt-1">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 text-sm font-semibold tracking-tight text-zinc-50">
            <span className="grid h-6 w-6 place-items-center rounded-full border border-fuchsia-200/30 bg-fuchsia-300/15 text-[11px] text-fuchsia-100 shadow-[0_0_20px_rgba(217,70,239,0.22)]">
              al
            </span>
            Astro Lore
          </p>
          <p className="mt-2 text-[11px] font-medium uppercase tracking-[0.24em] text-fuchsia-100/55">
            today’s board
          </p>
          <p className="mt-1 max-w-sm text-sm leading-relaxed text-zinc-400">
            {userName ? `${userName} · ` : ""}Current chapter · {pinCount} pins
          </p>
        </div>
        <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-zinc-400">
          live file
        </span>
      </div>
      <nav
        aria-label="Lore board categories"
        className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {["today", "scene", "timing", "receipts", "source", "read next"].map((chip) => (
          <span
            key={chip}
            className={
              chip === "today"
                ? "shrink-0 rounded-full border border-fuchsia-200/30 bg-fuchsia-200/90 px-3 py-1.5 text-xs font-semibold text-zinc-950 shadow-[0_8px_24px_rgba(217,70,239,0.18)]"
                : "shrink-0 rounded-full border border-white/10 bg-white/[0.035] px-3 py-1.5 text-xs font-medium text-zinc-400 shadow-inner shadow-white/5"
            }
          >
            {chip}
          </span>
        ))}
      </nav>
    </div>
  );
}

function requiredPin(pinById: Map<string, LorePin>, id: string): LorePin {
  const pin = pinById.get(id);
  if (!pin) {
    throw new Error(`LoreBoard missing required pin: ${id}`);
  }
  return pin;
}

function knownHouses(context: AstrologyContext) {
  return context.natal.housesKnown && context.precision.birthTimeKnown;
}

function Prose({ text }: { text: string }) {
  return <p className="whitespace-pre-line">{text}</p>;
}

function SpiralSignalPin({ spiraling, signal }: { spiraling: string[]; signal: string[] }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <EvidenceList title="Probably Spiral" items={spiraling} />
      <EvidenceList title="Probably Signal" items={signal} accent />
    </div>
  );
}

function EvidenceList({ title, items, accent = false }: { title: string; items: string[]; accent?: boolean }) {
  return (
    <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/30 p-4">
      <h3 className={accent ? "text-sm font-semibold text-emerald-100" : "text-sm font-semibold text-zinc-100"}>
        {title}
      </h3>
      <ul className="mt-3 list-disc space-y-2 pl-4 text-sm leading-relaxed text-zinc-300 marker:text-fuchsia-400/80">
        {items.map((item, i) => (
          <li key={`${i}-${item.slice(0, 48)}`}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

function TimingReceipt({ timing }: { timing: NonNullable<RankedTransit["timing"]> }) {
  const arc = timingShortText(timing);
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
    <dl className="grid gap-3 rounded-xl border border-zinc-800/80 bg-zinc-950/30 p-4">
      {arc ? <ReceiptRow label="Chapter arc" value={arc} /> : null}
      {wavesLine ? <ReceiptRow label="Plot points" value={wavesLine} /> : null}
      {exactLine ? <ReceiptRow label="Exact hits" value={exactLine} /> : null}
      <details className="rounded-lg border border-zinc-800/80 bg-zinc-950/40 px-3 py-2 open:border-zinc-700/90">
        <summary className="cursor-pointer select-none text-[11px] font-medium uppercase tracking-wider text-zinc-500 marker:text-zinc-500">
          More timing clues
        </summary>
        <dl className="mt-3 grid gap-3 border-t border-zinc-800/60 pt-3">
          <ReceiptRow label="Orb used" value={`${timing.orbUsed}°`} />
          <ReceiptRow label="Peak intensity orb" value={`${timing.peakOrbUsed}°`} />
          <ReceiptRow
            label="Timing confidence"
            value={timing.timingConfidence === "partial" ? "Partial" : "Computed"}
          />
        </dl>
      </details>
    </dl>
  );
}

function AstrologyReceipt({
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
      <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/30">
        <dl className="divide-y divide-zinc-800/80">
          {rows.map(([label, value]) => (
            <ReceiptRow key={label} label={label} value={value} />
          ))}
        </dl>
      </div>
      <details className="rounded-xl border border-zinc-800/80 bg-zinc-950/25 px-4 py-3">
        <summary className="cursor-pointer select-none text-xs font-semibold uppercase tracking-wider text-zinc-400 marker:text-zinc-500">
          Raw facts backup
        </summary>
        <RawFacts context={context} selectedTransit={selectedTransit} />
      </details>
    </div>
  );
}

function NatalSourcePin({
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
        <div className="rounded-xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-100">
          <p className="font-medium">Precision note</p>
          <p className="mt-1 text-amber-100/80">{unknownPrecisionNote}</p>
        </div>
      ) : null}
      <details className="rounded-xl border border-zinc-800/80 bg-zinc-950/30 px-4 py-3 text-sm text-zinc-300">
        <summary className="cursor-pointer select-none text-xs font-semibold uppercase tracking-wider text-zinc-400 marker:text-zinc-500">
          View full natal placements
        </summary>
        <div className="mt-4 overflow-x-auto border-t border-zinc-800/80 pt-3">
          <table className="w-full min-w-[280px] border-collapse text-left text-sm">
            <caption className="sr-only">Natal planets by sign and house</caption>
            <thead>
              <tr className="border-b border-zinc-700 text-xs uppercase tracking-wider text-zinc-500">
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
                className="min-h-20 w-full rounded-xl border border-zinc-800/70 bg-zinc-950/35 px-4 py-3 text-left text-sm transition hover:border-fuchsia-500/35 hover:bg-zinc-900/60 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {content}
              </button>
            ) : (
              <div className="min-h-20 rounded-xl border border-zinc-800/70 bg-zinc-950/35 px-4 py-3 text-sm">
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
    <div className="mt-4 border-t border-zinc-800/80 pt-4 text-sm text-zinc-300">
      <dl className="grid gap-3 sm:grid-cols-2">
        <ReceiptRow label="Transit planet" value={t.transitPlanet} />
        <ReceiptRow label="Transit sign" value={t.transitSign} />
        {birthTimeKnown ? (
          <ReceiptRow
            label="Transit house"
            value={typeof t.transitHouse === "number" ? String(t.transitHouse) : "—"}
          />
        ) : null}
        <ReceiptRow label="Aspect" value={t.aspect} />
        <ReceiptRow label="Natal target" value={t.natalTarget} />
        <ReceiptRow label="Natal target sign" value={t.natalTargetSign ?? "—"} />
        {birthTimeKnown ? (
          <ReceiptRow
            label="Natal target house"
            value={typeof t.natalHouse === "number" ? String(t.natalHouse) : "—"}
          />
        ) : null}
        <ReceiptRow label="Score" value={String(t.score)} />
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
      <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">{title}</h3>
      <div className="text-sm leading-relaxed text-zinc-200">{children}</div>
    </div>
  );
}

function ReceiptRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid gap-1 px-3 py-2 text-sm sm:grid-cols-[9rem_1fr] sm:gap-4">
      <dt className="font-medium text-zinc-500">{label}</dt>
      <dd className="leading-relaxed text-zinc-100">{value}</dd>
    </div>
  );
}

function NatalFact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/30 px-4 py-3">
      <dt className="text-xs font-medium uppercase tracking-wider text-zinc-500">{label}</dt>
      <dd className="mt-1 text-base font-semibold text-zinc-100">{value}</dd>
    </div>
  );
}

function sortPlanets(planets: NatalPlanet[]): NatalPlanet[] {
  return [...planets].sort(
    (a, b) => PLANET_ORDER.indexOf(a.planet) - PLANET_ORDER.indexOf(b.planet)
  );
}
