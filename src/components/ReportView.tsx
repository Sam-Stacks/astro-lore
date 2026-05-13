import type { GenerateReportResponse } from "@/lib/lore/types";
import { AstrologyFactsPanel } from "@/components/AstrologyFactsPanel";
import { PrecisionNotice } from "@/components/PrecisionNotice";

export function ReportView({ data }: { data: GenerateReportResponse }) {
  const { report, context, selectedTransit } = data;
  return (
    <article className="w-full max-w-2xl space-y-6">
      <header className="space-y-2">
        <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-fuchsia-400">
          {report.isFallback ? <Badge text="Fallback" tone="amber" /> : null}
          <span>Intensity {report.intensity}/10</span>
        </div>
        <h1 className="text-3xl font-semibold leading-tight tracking-tight text-zinc-50 sm:text-4xl">
          {report.chapterTitle}
        </h1>
        <p className="text-lg leading-snug text-zinc-300">
          {report.oneLineSummary}
        </p>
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

      <PrecisionNotice note={report.precisionNote} />

      <Section title="Your source material">
        <p>{report.sourceMaterial}</p>
      </Section>

      <Section title="Your current sky">
        <p>{report.currentSky}</p>
      </Section>

      <Section title="Your current chapter" highlight>
        <p>{report.currentChapter}</p>
      </Section>

      <Section title="Your Astro Lore" highlight>
        <p>{report.astroLore}</p>
      </Section>

      <Section title="Why this is showing up">
        <p>{report.whyThisIsShowingUp}</p>
      </Section>

      <Section title="Astrology breakdown">
        <dl className="space-y-3 text-sm">
          <Term label="Transit" value={report.astrologyBreakdown.transit} />
          <Term
            label="Natal activation"
            value={report.astrologyBreakdown.natalActivation}
          />
          {report.astrologyBreakdown.houseArea ? (
            <Term
              label="House area"
              value={report.astrologyBreakdown.houseArea}
            />
          ) : null}
          <Term
            label="Aspect meaning"
            value={report.astrologyBreakdown.aspectMeaning}
          />
        </dl>
      </Section>

      <AstrologyFactsPanel context={context} selectedTransit={selectedTransit} />
    </article>
  );
}

function Section({
  title,
  highlight,
  children,
}: {
  title: string;
  highlight?: boolean;
  children: React.ReactNode;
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

function Term({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wider text-zinc-500">
        {label}
      </dt>
      <dd className="mt-1 text-zinc-100">{value}</dd>
    </div>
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
    <span className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] uppercase tracking-wider ${colors}`}>
      {text}
    </span>
  );
}
