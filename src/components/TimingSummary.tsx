import type { RankedTransitTiming } from "@/lib/astro/types";

export type TimingSummaryProps = {
  timing: RankedTransitTiming;
};

/** Format an ISO instant as a calendar date in UTC (user-facing). */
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

function formatPeakWindow(startIso: string, endIso: string): string {
  return `${formatTimingUtcDate(startIso)}–${formatTimingUtcDate(endIso)}`;
}

export function TimingSummary({ timing }: TimingSummaryProps) {
  const broadEnd =
    timing.activeTo === null
      ? "Still active beyond scan window"
      : formatTimingUtcDate(timing.activeTo);
  const broadLine = `${formatTimingUtcDate(timing.activeFrom)} → ${broadEnd}`;

  const wavesLine =
    timing.peakWindows && timing.peakWindows.length > 0
      ? timing.peakWindows.map((w) => formatPeakWindow(w.start, w.end)).join(", ")
      : null;

  const exactLine =
    timing.exactHitDates.length > 0
      ? timing.exactHitDates.map((iso) => formatTimingUtcDate(iso)).join(", ")
      : null;

  const confidenceLine =
    timing.timingConfidence === "partial"
      ? "Partial — estimated from available ephemeris scan."
      : "Computed";

  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 text-sm text-zinc-300 sm:p-6">
      <h2 className="text-xs font-medium uppercase tracking-wider text-zinc-400">Timing</h2>
      {timing.isLongWave ? (
        <p className="mt-2 text-sm leading-relaxed text-zinc-400">
          This is not the same intensity every day. The timing window shows the full span. Plot points are when
          it may feel the loudest.
        </p>
      ) : null}
      <dl className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <SummaryRow label="Timing window" value={broadLine} />
        {wavesLine ? <SummaryRow label="Plot points" value={wavesLine} /> : null}
        {exactLine ? <SummaryRow label="Exact hits" value={exactLine} /> : null}
      </dl>
      <details className="mt-4 rounded-lg border border-zinc-800/80 bg-zinc-950/40 px-3 py-2 text-zinc-300 open:border-zinc-700/90">
        <summary className="cursor-pointer select-none text-[11px] font-medium uppercase tracking-wider text-zinc-500 marker:text-zinc-500">
          More timing details
        </summary>
        <dl className="mt-3 grid grid-cols-1 gap-3 border-t border-zinc-800/60 pt-3 sm:grid-cols-2">
          <SummaryRow label="Orb used" value={`${timing.orbUsed}°`} />
          <SummaryRow label="Peak intensity orb" value={`${timing.peakOrbUsed}°`} />
          <SummaryRow label="Timing confidence" value={confidenceLine} />
        </dl>
      </details>
    </section>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 sm:col-span-2">
      <dt className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">{label}</dt>
      <dd className="mt-1 text-sm leading-snug text-zinc-200">{value}</dd>
    </div>
  );
}
