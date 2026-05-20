"use client";

import { useState } from "react";
import type { AstrologyContext, RankedTransit } from "@/lib/astro/types";

export type AstrologyFactsPanelProps = {
  context: AstrologyContext;
  selectedTransit: RankedTransit;
  /** For tests / deep links: start with facts expanded. */
  defaultOpen?: boolean;
};

export function AstrologyFactsPanel({
  context,
  selectedTransit,
  defaultOpen = false,
}: AstrologyFactsPanelProps) {
  const [open, setOpen] = useState(defaultOpen);
  const t = selectedTransit;
  const birthTimeKnown = context.precision.birthTimeKnown;

  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-950/25">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
      >
        <span>
          <span className="block text-sm font-medium uppercase tracking-wider text-zinc-400">
            Raw astrology facts
          </span>
          <span className="mt-1 block text-xs normal-case tracking-normal text-zinc-500">
            Technical backup for the selected transit
          </span>
        </span>
        <span className="shrink-0 rounded-full border border-zinc-800 bg-zinc-900/70 px-3 py-1 text-xs text-zinc-400">
          {open ? "Hide" : "Show"}
        </span>
      </button>
      {open ? (
        <div className="border-t border-zinc-800 px-5 py-4 text-sm text-zinc-300">
          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Fact label="Transit planet" value={t.transitPlanet} />
            <Fact label="Transit sign" value={t.transitSign} />
            <Fact
              label="Transit house"
              value={
                birthTimeKnown && typeof t.transitHouse === "number"
                  ? String(t.transitHouse)
                  : "—"
              }
            />
            <Fact label="Aspect" value={t.aspect} />
            <Fact label="Natal target" value={t.natalTarget} />
            <Fact
              label="Natal target sign"
              value={t.natalTargetSign ?? "—"}
            />
            <Fact
              label="Natal target house"
              value={
                birthTimeKnown && typeof t.natalHouse === "number"
                  ? String(t.natalHouse)
                  : "—"
              }
            />
            <Fact
              label="Orb"
              value={
                typeof t.orbDegrees === "number"
                  ? `${t.orbDegrees.toFixed(1)}°`
                  : "—"
              }
            />
            <Fact
              label="Applying"
              value={
                t.applying === true
                  ? "yes"
                  : t.applying === false
                    ? "no"
                    : "—"
              }
            />
            <Fact label="Score" value={String(t.score)} />
          </dl>

          {t.scoreReasons.length > 0 ? (
            <details className="mt-4 text-xs text-zinc-500">
              <summary className="cursor-pointer">Score breakdown</summary>
              <ul className="mt-2 list-disc space-y-1 pl-4">
                {t.scoreReasons.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </details>
          ) : null}

          {context.rankedTransits.length > 1 ? (
            <div className="mt-4 border-t border-zinc-800 pt-3">
              <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
                Other ranked transits
              </p>
              <ul className="mt-2 space-y-1 text-xs text-zinc-400">
                {context.rankedTransits.slice(1).map((r, i) => (
                  <li key={i}>
                    {r.transitPlanet} {r.aspect} {r.natalTarget}
                    {typeof r.orbDegrees === "number"
                      ? ` (orb ${r.orbDegrees.toFixed(1)}°)`
                      : ""}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {!birthTimeKnown ? (
            <p className="mt-4 text-xs italic text-amber-300/80">
              Houses and rising sign are hidden because birth time is unknown.
            </p>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wider text-zinc-500">{label}</dt>
      <dd className="mt-0.5 text-zinc-100">{value}</dd>
    </div>
  );
}
