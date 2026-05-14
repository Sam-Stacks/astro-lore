import type { ReactNode } from "react";
import type { GenerateReportResponse } from "@/lib/lore/types";
import type { AstrologyContext } from "@/lib/astro/types";
import { AstrologyFactsPanel } from "@/components/AstrologyFactsPanel";
import { NatalSourcePanel } from "@/components/NatalSourcePanel";

export function ReportView({ data }: { data: GenerateReportResponse }) {
  const { report, context, selectedTransit } = data;
  const houseDisplay = report.astrologyBreakdown.houseArea?.trim()
    ? report.astrologyBreakdown.houseArea
    : "—";

  return (
    <article className="w-full max-w-2xl space-y-6">
      <header className="space-y-3">
        <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-fuchsia-400">
          {report.isFallback ? <Badge text="Fallback" tone="amber" /> : null}
          <span>Intensity {report.intensity}/10</span>
        </div>
        <h1 className="text-3xl font-semibold leading-tight tracking-tight text-zinc-50 sm:text-4xl">
          {report.chapterTitle}
        </h1>
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">Hook</p>
          <p className="mt-1 text-lg leading-snug text-zinc-300">{report.oneLineSummary}</p>
        </div>
        {report.tags.length > 0 ? (
          <div className="flex flex-wrap gap-2 pt-1">
            {report.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-zinc-700 bg-zinc-900 px-3 py-1 text-xs text-zinc-300"
              >
                {tag}
              </span>
            ))}
          </div>
        ) : null}
      </header>

      <Section title="Astro Lore" highlight>
        <Prose text={report.astroLore} />
      </Section>

      <Section title="Current chapter" highlight>
        <Prose text={report.currentChapter} />
      </Section>

      <Section title="The move">
        <Prose text={report.theMove} />
      </Section>

      <div className="border-t border-zinc-800" role="presentation" />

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

      <UpcomingTransitsPeek context={context} />

      <AstrologyFactsPanel context={context} selectedTransit={selectedTransit} />
    </article>
  );
}

function Prose({ text }: { text: string }) {
  return <p className="whitespace-pre-line">{text}</p>;
}

function BreakdownRow({ label, value }: { label: string; value: string }) {
  return (
    <tr className="border-b border-zinc-800/80 last:border-0">
      <td className="py-2.5 pr-4 align-top font-medium text-zinc-400">{label}</td>
      <td className="py-2.5 align-top text-zinc-100">{value}</td>
    </tr>
  );
}

function UpcomingTransitsPeek({ context }: { context: AstrologyContext }) {
  const rest = context.rankedTransits.slice(1);
  if (rest.length === 0) return null;
  const housesKnown = context.natal.housesKnown;
  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-900/30 p-5">
      <h2 className="mb-3 text-xs font-medium uppercase tracking-wider text-zinc-500">
        Other active chapters we can read next
      </h2>
      <ul className="space-y-3 text-sm text-zinc-300">
        {rest.map((t, i) => (
          <li
            key={`${t.transitPlanet}-${t.aspect}-${t.natalTarget}-${i}`}
            className="border-b border-zinc-800/60 pb-3 last:border-0 last:pb-0"
          >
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
          </li>
        ))}
      </ul>
    </section>
  );
}

function Section({
  title,
  highlight,
  children,
}: {
  title: string;
  highlight?: boolean;
  children: ReactNode;
}) {
  return (
    <section
      className={
        highlight
          ? "rounded-2xl border border-fuchsia-500/30 bg-fuchsia-500/5 p-5"
          : "rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5"
      }
    >
      <h2 className="mb-2 text-xs font-medium uppercase tracking-wider text-zinc-400">
        {title}
      </h2>
      <div className="text-base leading-relaxed text-zinc-100">{children}</div>
    </section>
  );
}

function Badge({
  text,
  tone,
}: {
  text: string;
  tone: "amber" | "fuchsia";
}) {
  const colors =
    tone === "amber"
      ? "border-amber-500/40 bg-amber-500/10 text-amber-200"
      : "border-fuchsia-500/40 bg-fuchsia-500/10 text-fuchsia-200";
  return (
    <span
      className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] uppercase tracking-wider ${colors}`}
    >
      {text}
    </span>
  );
}
