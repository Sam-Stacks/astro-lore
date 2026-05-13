import type { AstrologyContext, NatalPlanet, PlanetName } from "@/lib/astro/types";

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

function sortPlanets(planets: NatalPlanet[]): NatalPlanet[] {
  return [...planets].sort(
    (a, b) => PLANET_ORDER.indexOf(a.planet) - PLANET_ORDER.indexOf(b.planet)
  );
}

export type NatalSourcePanelProps = {
  context: AstrologyContext;
  /** Route may mirror precision into the report; use as fallback for the callout. */
  reportPrecisionNote?: string | null;
};

/**
 * Read-only natal snapshot from typed context — not LLM prose.
 * When birth time is unknown, rising and house columns are omitted.
 */
export function NatalSourcePanel({ context, reportPrecisionNote }: NatalSourcePanelProps) {
  const { natal, precision } = context;
  const housesKnown = natal.housesKnown;
  const sorted = sortPlanets(natal.planets);
  const unknownPrecisionNote =
    !housesKnown && (precision.note || reportPrecisionNote)
      ? precision.note ?? reportPrecisionNote ?? null
      : null;

  return (
    <section
      className="rounded-2xl border border-zinc-700/80 bg-zinc-900/60 p-5"
      aria-labelledby="natal-source-heading"
    >
      <h2
        id="natal-source-heading"
        className="mb-4 text-xs font-medium uppercase tracking-wider text-zinc-400"
      >
        Your natal chart
      </h2>

      <dl
        className={`grid grid-cols-1 gap-3 border-b border-zinc-800 pb-4 ${housesKnown && natal.risingSign ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}
      >
        <NatalFact label="Sun" value={natal.sunSign ?? "—"} />
        <NatalFact label="Moon" value={natal.moonSign ?? "—"} />
        {housesKnown && natal.risingSign ? (
          <NatalFact label="Rising" value={natal.risingSign} />
        ) : null}
      </dl>

      {!housesKnown && unknownPrecisionNote ? (
        <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
          <p className="font-medium">Precision note</p>
          <p className="mt-1 text-amber-100/80">{unknownPrecisionNote}</p>
        </div>
      ) : null}

      <div className="mt-4 overflow-x-auto">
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
                  <td className="py-2 pr-3">
                    {typeof row.house === "number" ? row.house : "—"}
                  </td>
                ) : null}
                <td className="py-2 text-zinc-400">
                  {typeof row.degreesInSign === "number"
                    ? `${row.degreesInSign.toFixed(1)}°`
                    : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function NatalFact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wider text-zinc-500">{label}</dt>
      <dd className="mt-1 text-sm font-medium text-zinc-100">{value}</dd>
    </div>
  );
}
