"use client";

import type { ReactNode } from "react";
import type { GenerateReportResponse } from "@/lib/lore/types";
import type { AstrologyContext, RankedTransit } from "@/lib/astro/types";
import { transitSelectionKey } from "@/lib/astro/transitSelectionKey";
import { AstrologyFactsPanel } from "@/components/AstrologyFactsPanel";
import { NatalSourcePanel } from "@/components/NatalSourcePanel";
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
    : "—";

  return (
    <article className="w-full max-w-2xl space-y-6">
      <header className="space-y-3">
        <div className="space-y-1">
          <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">Astro Lore</p>
          <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">Today&apos;s page</p>
        </div>
        <h1 className="text-3xl font-semibold leading-tight tracking-tight text-zinc-50 sm:text-4xl">
          {report.chapterTitle}
        </h1>
        <p className="text-xs text-zinc-400">Intensity {report.intensity}/10</p>
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">Page summary</p>
          <p className="mt-1 text-lg leading-snug text-zinc-300">{report.oneLineSummary}</p>
        </div>
      </header>

      <section className="rounded-2xl border border-zinc-800 bg-gradient-to-b from-zinc-900/55 to-zinc-950/40 p-5 md:p-6">
        <h2 className="mb-4 text-[11px] font-medium uppercase tracking-wider text-zinc-500">The spread</h2>
        <div className="grid gap-6 md:grid-cols-2 md:gap-8">
          <div className="min-w-0 space-y-2 md:border-r md:border-zinc-800/80 md:pr-6">
            <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">The scene</p>
            <div className="text-base leading-relaxed text-zinc-100">
              <Prose text={report.astroLore} />
            </div>
          </div>
          <div className="min-w-0 space-y-2">
            <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
              What this page is asking
            </p>
            <div className="text-base leading-relaxed text-zinc-100">
              <Prose text={report.currentChapter} />
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-fuchsia-500/25 bg-fuchsia-500/[0.04] p-5">
        <h2 className="mb-4 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
          How to read this page
        </h2>
        <div className="space-y-6">
          <div>
            <h3 className="text-xs font-medium uppercase tracking-wider text-zinc-400">How long this lasts</h3>
            <div className="mt-2 text-base leading-relaxed text-zinc-100">
              <Prose text={report.howLongThisLasts} />
              {selectedTransit.timing ? <TimingSummary timing={selectedTransit.timing} /> : null}
            </div>
          </div>

          <div className="rounded-xl border border-zinc-800/90 bg-zinc-950/35 p-4">
            <h3 className="mb-1 text-xs font-medium uppercase tracking-wider text-zinc-400">Spiral vs signal</h3>
            <p className="mb-4 text-xs leading-relaxed text-zinc-500">
              Spiraling is one-off clues with no pattern. Signal is repeated behavior and evidence that still
              holds after you check the facts.
            </p>
            <div className="grid gap-4 md:grid-cols-2">
              <DiscernmentCard title="You&apos;re probably spiraling if…" items={report.discernmentGuide.spiralingIf} />
              <DiscernmentCard title="Trust your intuition if…" items={report.discernmentGuide.trustIntuitionIf} />
            </div>
          </div>

          <div>
            <h3 className="text-xs font-medium uppercase tracking-wider text-zinc-400">The move</h3>
            <div className="mt-2 text-base leading-relaxed text-zinc-100">
              <Prose text={report.theMove} />
            </div>
          </div>
        </div>
      </section>

      <div className="border-t border-zinc-800" role="presentation" />

      <div className="space-y-2">
        <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-600">Footnotes</p>
        {report.tags.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {report.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-md border border-zinc-800/70 bg-zinc-950/20 px-2 py-0.5 text-[11px] font-medium text-zinc-500"
              >
                {formatAstrologyTagChip(tag)}
              </span>
            ))}
          </div>
        ) : null}
      </div>

      <Section title="Current sky">
        <Prose text={report.currentSky} />
      </Section>

      <Section title="Why this is showing up">
        <Prose text={report.whyThisIsShowingUp} />
      </Section>

      <Section title="Astrology breakdown">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-zinc-700 text-xs uppercase tracking-wider text-zinc-500">
              <th className="py-2.5 pr-4 font-medium">Factor</th>
              <th className="py-2.5 font-medium">Meaning</th>
            </tr>
          </thead>
          <tbody className="text-zinc-200">
            <BreakdownRow label="Transit" value={report.astrologyBreakdown.transit} />
            <BreakdownRow
              label="Natal activation"
              value={report.astrologyBreakdown.natalActivation}
            />
            <BreakdownRow label="House area" value={houseDisplay} />
            <BreakdownRow label="Aspect meaning" value={report.astrologyBreakdown.aspectMeaning} />
            <BreakdownRow label="Theme" value={report.astrologyBreakdown.theme} />
            <BreakdownRow
              label="Core question"
              value={report.astrologyBreakdown.coreQuestion}
            />
          </tbody>
        </table>
      </Section>

      <Section title="Natal baseline">
        <Prose text={report.sourceMaterial} />
      </Section>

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

function DiscernmentCard({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="rounded-xl border border-zinc-700/80 bg-zinc-950/40 p-4">
      <h3 className="mb-3 text-sm font-semibold text-zinc-100">{title}</h3>
      <ul className="list-disc space-y-2 pl-4 text-sm leading-relaxed text-zinc-300 marker:text-fuchsia-400/80">
        {items.map((item, i) => (
          <li key={`${i}-${item.slice(0, 48)}`}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

function BreakdownRow({ label, value }: { label: string; value: string }) {
  return (
    <tr className="border-b border-zinc-800/80 last:border-0">
      <td className="py-2.5 pr-4 align-top font-medium text-zinc-400">{label}</td>
      <td className="py-2.5 align-top text-zinc-100">{value}</td>
    </tr>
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
  const housesKnown = context.natal.housesKnown;
  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-900/30 p-5">
      <h2 className="mb-3 text-xs font-medium uppercase tracking-wider text-zinc-500">
        Other active chapters we can read next
      </h2>
      {onSelectChapter ? (
        <p className="mb-3 text-xs leading-relaxed text-zinc-500">
          Tap a chapter to regenerate this page for that transit. Your birth details stay the same.
        </p>
      ) : null}
      <ul className="space-y-3 text-sm text-zinc-300">
        {others.map((t) => {
          const rowKey = transitSelectionKey(t);
          const inner = (
            <>
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <span className="font-semibold text-zinc-100">{t.transitPlanet}</span>
                <span className="text-zinc-500">{t.aspect}</span>
                <span className="text-zinc-400">natal {t.natalTarget}</span>
                <span className="text-zinc-600">· score {t.score}</span>
              </div>
              {housesKnown &&
              (typeof t.transitHouse === "number" || typeof t.natalHouse === "number") ? (
                <div className="mt-1 text-xs text-zinc-500">
                  {typeof t.transitHouse === "number" ? (
                    <span>Transit house {t.transitHouse}</span>
                  ) : null}
                  {typeof t.transitHouse === "number" && typeof t.natalHouse === "number" ? (
                    <span> · </span>
                  ) : null}
                  {typeof t.natalHouse === "number" ? (
                    <span>Natal house {t.natalHouse}</span>
                  ) : null}
                </div>
              ) : null}
            </>
          );
          if (onSelectChapter) {
            return (
              <li key={rowKey} className="border-b border-zinc-800/60 pb-3 last:border-0 last:pb-0">
                <button
                  type="button"
                  disabled={chapterSwitchPending}
                  onClick={() => void onSelectChapter(rowKey)}
                  className="w-full rounded-lg border border-zinc-800/60 bg-zinc-950/20 px-3 py-2.5 text-left transition hover:border-fuchsia-500/35 hover:bg-zinc-950/45 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {inner}
                </button>
              </li>
            );
          }
          return (
            <li key={rowKey} className="border-b border-zinc-800/60 pb-3 last:border-0 last:pb-0">
              {inner}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5">
      <h2 className="mb-2 text-xs font-medium uppercase tracking-wider text-zinc-400">{title}</h2>
      <div className="text-base leading-relaxed text-zinc-100">{children}</div>
    </section>
  );
}
