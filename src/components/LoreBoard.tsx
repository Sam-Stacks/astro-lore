"use client";

import type { ReactNode } from "react";
import type { AstrologyContext, PlanetName, RankedTransit } from "@/lib/astro/types";
import { formatHouse } from "@/lib/lore/deriveLorePins";
import { cleanStoryLanguage } from "@/lib/lore/displayLanguage";
import {
  formatPlainTransitLabel,
  translateTransitPhrases,
} from "@/lib/lore/transitDisplay";
import type { AstroLoreReport, GenerateReportResponse } from "@/lib/lore/types";
import { transitSelectionKey } from "@/lib/astro/transitSelectionKey";
import { ShareChapterCard } from "@/components/ShareChapterCard";

const SHORT_TERM_PLANETS: readonly PlanetName[] = ["Moon", "Sun", "Mercury", "Venus", "Mars"];
const LONG_TERM_PLANETS: readonly PlanetName[] = ["Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"];

export type LoreBoardProps = {
  data: GenerateReportResponse;
  onSelectChapter?: (selectionKey: string) => void | Promise<void>;
  chapterSwitchPending?: boolean;
};

export function LoreBoard({ data, onSelectChapter, chapterSwitchPending }: LoreBoardProps) {
  const { report, context, selectedTransit } = data;
  const showDevFallbackBadge =
    process.env.NEXT_PUBLIC_SHOW_FALLBACK_DEBUG === "1" && report.isFallback;
  const activeTransits = currentActivations(context, selectedTransit);
  const listedTransits = activeTransits.filter(
    (transit) => transitSelectionKey(transit) !== transitSelectionKey(selectedTransit)
  );
  const { shortTerm, longTerm } = splitTransitsByDuration(listedTransits);
  const doItems = dailyItems(report.theMove, [
    "Ask one clear question before you decide what it means.",
  ], activeTransits);
  const dontForceItems = dailyItems(report.discernmentGuide.spiralingIf.join("\n"), [
    "Do not turn one unclear moment into a whole verdict.",
  ], activeTransits);
  const watchItems = dailyItems(report.discernmentGuide.trustIntuitionIf.join("\n"), [
    "Watch for repeated behavior that still holds after you check the facts.",
  ], activeTransits);
  const dailyGuide = dailyGuideText(report, activeTransits);
  const goodForItems = goodForListItems(report, doItems, dailyGuide, activeTransits);
  const timingLabel = selectedTransit.timing ? feltTimingLabel(selectedTransit.timing) : null;
  const headline = guideHeadline(report, dailyGuide, activeTransits);
  const guideQuestion = cleanStoryLanguage(report.astrologyBreakdown.coreQuestion).trim();
  const dateLabel = todayDateLabel(context.currentSky.dateTimeISO);
  const skyOverview = currentSkyOverview(activeTransits);

  return (
    <article
      className="comet-today-dashboard lumen-today-screen space-y-4"
      data-lumen-screen="today"
      data-comet-screen="today"
    >
      <header className="comet-today-hero lumen-today-hero">
        <div className="lumen-hero-flare" aria-hidden="true" />
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 className="lumen-today-title">Today</h2>
          {dateLabel ? <p className="lumen-today-date">{dateLabel}</p> : null}
        </div>
        <MorningGuideCard
          headline={headline}
          guideText={dailyGuide}
          question={guideQuestion}
          doItems={goodForItems}
          dontItems={dontForceItems}
          watchItems={watchItems}
          timingLabel={timingLabel}
        />
      </header>

      <div className="comet-path-grid lumen-path-grid">
        <DailyPathCard title="Current sky" icon="✦" priority="current-sky-overview">
          <p className="mb-3 text-sm leading-relaxed">
            {skyOverview.summary}
          </p>
          <div className="comet-scan-chip-row lumen-scan-chip-row" aria-label="Current sky overview">
            {skyOverview.chips.map((chip) => (
              <OverviewChip key={chip.label} value={chip.label} tone={chip.tone} />
            ))}
          </div>
        </DailyPathCard>

        <TransitSection
          title="Short-term"
          eyebrow="fast movers"
          icon="☿"
          transits={shortTerm}
          context={context}
          selectedTransit={selectedTransit}
          onSelectChapter={onSelectChapter}
          chapterSwitchPending={chapterSwitchPending}
        />

        <TransitSection
          title="Long-term"
          icon="♄"
          transits={longTerm}
          context={context}
          selectedTransit={selectedTransit}
          onSelectChapter={onSelectChapter}
          chapterSwitchPending={chapterSwitchPending}
        />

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

        <DailyPathCard title="Share" eyebrow="share" icon="⧉">
          <ShareChapterCard
            report={report}
            selectedTransit={selectedTransit}
            variant="inline"
            guideText={dailyGuide}
            timingLabel={timingLabel}
          />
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

function MorningGuideCard({
  headline,
  guideText,
  question,
  doItems,
  dontItems,
  watchItems,
  timingLabel,
}: {
  headline: string;
  guideText: string;
  question: string;
  doItems: string[];
  dontItems: string[];
  watchItems: string[];
  timingLabel: string | null;
}) {
  return (
    <section className="lumen-today-stance" data-today-priority="guide">
      <h3 className="lumen-guide-title">{headline}</h3>
      <p className="lumen-guide-text">{guideText}</p>
      {question ? <p className="lumen-guide-question">{question}</p> : null}
      <div className="lumen-guide-row-grid">
        <GuideRow label="Do" items={doItems} tone="do" />
        <GuideRow label="Don't" items={dontItems} tone="dont" />
        <GuideRow label="Watch for" items={watchItems} tone="watch" />
      </div>
      {timingLabel ? <p className="lumen-guide-timing">{guideTimingText(timingLabel)}</p> : null}
    </section>
  );
}

function GuideRow({
  label,
  items,
  tone,
}: {
  label: string;
  items: string[];
  tone: "do" | "dont" | "watch";
}) {
  return (
    <div className={`lumen-guide-row lumen-guide-row-${tone}`} data-guide-row={tone}>
      <p>{label}</p>
      <ul>
        {items.slice(0, 2).map((item, index) => (
          <li key={`${tone}-${index}-${item.slice(0, 32)}`}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

function DailyPathCard({
  title,
  eyebrow,
  accent = "violet",
  icon = "✦",
  priority,
  children,
}: {
  title: string;
  eyebrow?: string;
  accent?: "violet" | "emerald" | "rose" | "cyan";
  icon?: string;
  priority?: string;
  children: ReactNode;
}) {
  return (
    <section
      className={`comet-path-module lumen-path-card lumen-path-card-${accent} ${dailyCardClass(accent)}`}
      data-today-priority={priority}
    >
      <div className="comet-path-card-head lumen-path-card-head">
        <span className="comet-starburst comet-path-icon lumen-path-icon" aria-hidden="true">
          {icon}
        </span>
        <div className="min-w-0">
          {eyebrow ? <p className="lumen-kicker">{eyebrow}</p> : null}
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

function OverviewChip({
  value,
  tone,
}: {
  value: string;
  tone: "acid" | "cyber" | "flare";
}) {
  return (
    <span className={`comet-chip comet-scan-chip lumen-scan-chip lumen-scan-chip-${tone}`}>
      <strong>{value}</strong>
    </span>
  );
}

function currentSkyOverview(transits: RankedTransit[]) {
  const activeCount = transits.length;
  const loudCount = transits.filter((transit) => transit.score >= 70).length;
  const backgroundCount = Math.max(0, activeCount - loudCount);
  return {
    summary: `The current sky has ${activeCount} active ${plural(activeCount, "influence", "influences")} in the mix.`,
    chips: [
      { label: `${activeCount} active ${plural(activeCount, "influence", "influences")}`, tone: "cyber" as const },
      { label: `${loudCount} loud`, tone: "flare" as const },
      { label: `${backgroundCount} background`, tone: "acid" as const },
    ],
  };
}

function plural(count: number, singular: string, pluralValue: string) {
  return count === 1 ? singular : pluralValue;
}

function dailyItems(text: string, fallback: string[], transits: RankedTransit[]) {
  const cleaned = todayText(text, transits);
  const items = cleaned
    .split(/\n+|[.!?]\s+/)
    .map((item) => item.trim().replace(/[.!?]$/, ""))
    .filter(Boolean)
    .slice(0, 3);
  return items.length > 0 ? items : fallback;
}

function dailyGuideText(report: AstroLoreReport, transits: RankedTransit[]) {
  const move = todayText(report.theMove, transits).trim();
  if (/ask one clear question/i.test(move)) {
    return "Use today for one clean question, not a final verdict.";
  }
  if (/hold/i.test(move)) return "Keep big conclusions on a delay.";
  if (/wait/i.test(move)) return "Let the signal repeat before you act on it.";
  if (/move/i.test(move)) return "Move directly, but keep the verdict open.";
  if (/notice/i.test(move)) return "Good day for noticing the pattern before reacting to it.";
  if (move) return sentenceCase(ensureSentence(move));
  return sentenceCase(ensureSentence(todayText(report.oneLineSummary, transits)));
}

function guideHeadline(report: AstroLoreReport, dailyGuide: string, transits: RankedTransit[]) {
  const move = todayText(report.theMove, transits).trim();
  if (/ask one clear question/i.test(move)) return "Ask once, then wait.";
  if (/hold|wait/i.test(move)) return "Hold the big text.";
  if (/move/i.test(move)) return "Move cleanly.";
  if (/notice/i.test(move)) return "Notice before reacting.";
  const firstSentence = dailyGuide.split(/[.!?]/)[0]?.trim();
  if (firstSentence && firstSentence.length <= 56) return ensureSentence(firstSentence);
  return "Check the signal first.";
}

function goodForListItems(
  report: AstroLoreReport,
  items: string[],
  dailyGuide: string,
  transits: RankedTransit[]
) {
  const move = todayText(report.theMove, transits);
  if (/ask one clear question/i.test(move)) {
    return ["asking directly", "checking the signal", "slowing the reaction down"];
  }
  if (/move/i.test(move)) {
    return ["planning the next small move", "using pressure cleanly", "leaving the final verdict open"];
  }
  if (/hold|wait/i.test(move)) {
    return ["letting the signal repeat", "keeping big conclusions on delay", "checking what actually changes"];
  }
  if (/notice/i.test(move)) {
    return ["tracking the pattern", "slowing the reaction down", "separating signal from noise"];
  }
  const normalizedGuide = normalizeActionText(dailyGuide);
  const unique = items
    .map((item) => sentenceCase(normalizeActionText(item)))
    .filter((item) => normalizeActionText(item) !== normalizedGuide)
    .slice(0, 3);
  return unique.length > 0 ? unique : ["planning the next small move", "checking what has support", "leaving the final verdict open"];
}

function feltTimingLabel(timing: NonNullable<RankedTransit["timing"]>) {
  if (timing.isLongWave) return "long arc";
  const start = Date.parse(timing.activeFrom);
  const end = timing.activeTo ? Date.parse(timing.activeTo) : NaN;
  if (Number.isFinite(start) && Number.isFinite(end)) {
    const days = Math.abs(end - start) / 86_400_000;
    if (days <= 14) return "building now";
    if (days <= 45) return "active for weeks";
    return "active for months";
  }
  if (timing.peakWindows?.length || timing.exactHitDates.length) return "peaks this week";
  return "active now";
}

function guideTimingText(timingLabel: string) {
  if (timingLabel === "long arc") return "long arc, don't rush it";
  if (timingLabel === "building now") return "building now";
  return timingLabel;
}

function ensureSentence(text: string) {
  const trimmed = text.trim();
  if (!trimmed) return "Use today to notice the signal before you react.";
  return /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

function normalizeActionText(text: string) {
  return text.trim().toLowerCase().replace(/[.!?]+$/g, "");
}

function sentenceCase(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function TransitSection({
  title,
  eyebrow,
  icon,
  transits,
  context,
  selectedTransit,
  onSelectChapter,
  chapterSwitchPending,
}: {
  title: string;
  eyebrow?: string;
  icon: string;
  transits: RankedTransit[];
  context: AstrologyContext;
  selectedTransit: RankedTransit;
  onSelectChapter?: (selectionKey: string) => void | Promise<void>;
  chapterSwitchPending?: boolean;
}) {
  const selectedKey = transitSelectionKey(selectedTransit);
  if (transits.length === 0) return null;

  return (
    <DailyPathCard title={title} eyebrow={eyebrow} icon={icon}>
      <ul className="grid gap-3" aria-label={`${title} transits`}>
        {transits.map((transit) => (
          <TransitActivationCard
            key={transitSelectionKey(transit)}
            context={context}
            isSelected={transitSelectionKey(transit) === selectedKey}
            onSelectChapter={onSelectChapter}
            chapterSwitchPending={chapterSwitchPending}
            transit={transit}
          />
        ))}
      </ul>
    </DailyPathCard>
  );
}

function TransitActivationCard({
  context,
  transit,
  isSelected,
  onSelectChapter,
  chapterSwitchPending,
}: {
  context: AstrologyContext;
  transit: RankedTransit;
  isSelected: boolean;
  onSelectChapter?: (selectionKey: string) => void | Promise<void>;
  chapterSwitchPending?: boolean;
}) {
  const housesKnown = knownHouses(context);
  const label = formatPlainTransitLabel(transit);
  const timingLabel = transit.timing ? feltTimingLabel(transit.timing) : null;
  const houseLabel = housesKnown ? transitHouseLabel(transit) : null;
  const rowKey = transitSelectionKey(transit);
  const content = (
    <>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="font-semibold leading-snug">{label}</p>
        {isSelected ? (
          <span className="comet-chip lumen-soft-chip">featured</span>
        ) : null}
      </div>
      <div className="mt-3 flex flex-wrap gap-2 text-xs">
        {timingLabel ? <span className="comet-chip lumen-soft-chip">{timingLabel}</span> : null}
        {houseLabel ? <span className="comet-chip lumen-soft-chip">{houseLabel}</span> : null}
      </div>
    </>
  );

  return (
    <li>
      {onSelectChapter && !isSelected ? (
        <button
          type="button"
          disabled={chapterSwitchPending}
          onClick={() => void onSelectChapter(rowKey)}
          className="lumen-activation-row"
          aria-label={`Open ${label}`}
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
  const housesKnown = knownHouses(context);

  return (
    <div className="space-y-5">
      {housesKnown ? (
        <>
          <SectionNote title="Current sky">
            <Prose text={currentSky} />
          </SectionNote>
          <SectionNote title="Why this is personal">
            <Prose text={whyPersonal} />
          </SectionNote>
        </>
      ) : (
        <div className="lumen-mini-paper-note">
          <p className="font-medium">Precision note</p>
          <p className="mt-1">Birth time is unknown. House details are hidden.</p>
        </div>
      )}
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

function knownHouses(context: AstrologyContext) {
  return context.natal.housesKnown && context.precision.birthTimeKnown;
}

function todayText(text: string, transits: RankedTransit[]) {
  return translateTransitPhrases(cleanStoryLanguage(text), transits);
}

function currentActivations(context: AstrologyContext, selectedTransit: RankedTransit) {
  const ranked = context.rankedTransits.length > 0 ? context.rankedTransits : [selectedTransit];
  const seen = new Set<string>();
  return [selectedTransit, ...ranked].filter((transit) => {
    const key = transitSelectionKey(transit);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function splitTransitsByDuration(transits: RankedTransit[]) {
  return transits.reduce(
    (groups, transit) => {
      if (isLongTermTransit(transit)) {
        groups.longTerm.push(transit);
      } else {
        groups.shortTerm.push(transit);
      }
      return groups;
    },
    { shortTerm: [] as RankedTransit[], longTerm: [] as RankedTransit[] }
  );
}

function isLongTermTransit(transit: RankedTransit) {
  if (transit.timing) return transit.timing.isLongWave;
  if (LONG_TERM_PLANETS.includes(transit.transitPlanet)) return true;
  return !SHORT_TERM_PLANETS.includes(transit.transitPlanet);
}

function transitHouseLabel(transit: RankedTransit) {
  if (typeof transit.transitHouse !== "number" && typeof transit.natalHouse !== "number") {
    return null;
  }
  return `${formatHouse(transit.transitHouse)} sky → ${formatHouse(transit.natalHouse)} natal`;
}

function todayDateLabel(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(date);
}
