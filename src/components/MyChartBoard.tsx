"use client";

import { useState } from "react";
import type { AstrologyContext, PlanetName } from "@/lib/astro/types";
import {
  deriveNatalPins,
  sortPlanets,
  type NatalPin,
  type NatalPinGroup,
} from "@/lib/lore/deriveNatalPins";
import { formatHouse } from "@/lib/lore/deriveLorePins";
import { trackEvent } from "@/lib/analytics/trackEvent";
import { copyShareText } from "@/components/ShareChapterCard";

const SITE_URL = "https://astro-lore.onrender.com";

const GROUPS: readonly NatalPinGroup[] = [
  "Big Three",
  "Personal Planets",
  "Social / Outer Planets",
  "House Emphasis",
];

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

export type MyChartBoardProps = {
  context: AstrologyContext;
};

export function MyChartBoard({ context }: MyChartBoardProps) {
  const pins = deriveNatalPins(context);
  const housesKnown = context.natal.housesKnown && context.precision.birthTimeKnown;
  const precisionNote = !housesKnown
    ? "Chart angles and houses are hidden because exact clock detail was not provided."
    : null;

  return (
    <article className="lumen-phone-shell mx-auto w-full max-w-[520px] rounded-[2rem] border border-white/10 bg-[radial-gradient(circle_at_50%_0%,rgba(34,211,238,0.11),transparent_32%),radial-gradient(circle_at_18%_18%,rgba(168,85,247,0.13),transparent_34%),linear-gradient(180deg,rgba(18,17,28,0.88),rgba(7,7,12,0.94))] p-3 shadow-2xl shadow-cyan-950/20 sm:p-4">
      <header className="mb-4 space-y-3 px-1 pt-1">
        <div>
          <p className="lumen-chrome-text text-sm font-semibold tracking-tight">Your Chart</p>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-zinc-300/80">
            Your fixed chart. For what’s moving today, switch to Today.
          </p>
        </div>
        {precisionNote ? (
          <p className="lumen-notice rounded-2xl border border-amber-300/25 bg-amber-300/10 px-3 py-2 text-sm leading-relaxed text-amber-100/90">
            {precisionNote}
          </p>
        ) : null}
      </header>

      <div className="space-y-4">
        {GROUPS.map((group) => {
          const groupPins = pins.filter((pin) => pin.group === group);
          if (groupPins.length === 0) return null;
          const id = sectionId(group);
          const isBigThree = group === "Big Three";
          return (
            <section key={group} aria-labelledby={id} className={sectionClass(group)}>
              <div className="flex items-center justify-between gap-3 px-1">
                <h2 id={id} className={sectionHeadingClass(group)}>
                  {groupLabel(group)}
                </h2>
                <span className="text-[11px] text-zinc-500">
                  {groupPins.length} {groupPins.length === 1 ? "card" : "cards"}
                </span>
              </div>
              <div className={pinGridClass(group)}>
                {groupPins.map((pin) => (
                  <NatalPinCard key={pin.id} pin={pin} featured={isBigThree} />
                ))}
              </div>
            </section>
          );
        })}

        <details className="lumen-paper-panel rounded-2xl border border-white/10 bg-zinc-950/35 px-4 py-3 text-sm text-zinc-300">
          <summary className="lumen-read-control cursor-pointer select-none rounded-full border px-3 py-2 text-xs font-semibold tracking-wide marker:text-zinc-500">
            All placements
          </summary>
          <div className="mt-4 overflow-x-auto border-t border-zinc-800/80 pt-3">
            <table className="w-full min-w-[280px] border-collapse text-left">
              <caption className="sr-only">Natal planet placements</caption>
              <thead>
                <tr className="border-b border-zinc-700 text-xs tracking-wide text-zinc-500">
                  <th className="py-2 pr-3 font-medium">Planet</th>
                  <th className="py-2 pr-3 font-medium">Sign</th>
                  {housesKnown ? <th className="py-2 pr-3 font-medium">House</th> : null}
                  <th className="py-2 font-medium">° in sign</th>
                </tr>
              </thead>
              <tbody className="text-zinc-200">
                {sortPlanets(context.natal.planets).map((row) => (
                  <tr key={row.planet} className="border-b border-zinc-800/80 last:border-0">
                    <td className="py-2 pr-3 font-medium text-zinc-100">{row.planet}</td>
                    <td className="py-2 pr-3">{row.sign}</td>
                    {housesKnown ? (
                      <td className="py-2 pr-3">{typeof row.house === "number" ? row.house : "-"}</td>
                    ) : null}
                    <td className="py-2 text-zinc-400">
                      {typeof row.degreesInSign === "number" ? `${row.degreesInSign.toFixed(1)}°` : "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </div>
    </article>
  );
}

type NatalCardCopyState = "idle" | "copied" | "unavailable";

function NatalPinCard({ pin, featured = false }: { pin: NatalPin; featured?: boolean }) {
  const [isOpen, setIsOpen] = useState(false);
  const [copyState, setCopyState] = useState<NatalCardCopyState>("idle");

  async function handleCopy() {
    const result = await copyShareText(buildNatalCardShareText(pin));
    trackEvent("card_copied", {
      cardType: pin.group === "House Emphasis" ? "houseEmphasis" : "natalPlacement",
      planet: pin.planet,
      success: result.success,
    });
    setCopyState(result.success ? "copied" : "unavailable");
    window.setTimeout(() => setCopyState("idle"), 1800);
  }

  return (
    <div
      className={`lumen-natal-card relative isolate overflow-hidden rounded-[1.35rem] border p-3 shadow-lg shadow-black/10 sm:p-4 ${featured ? "min-h-[10rem] shadow-xl shadow-black/20" : "min-h-[9rem]"} ${isOpen ? "col-span-full" : ""} ${pinShell(pin)} ${elementAccentClass(pin)}`}
      data-natal-pin-type={pinType(pin)}
    >
      <PinTexture />
      <button
        type="button"
        aria-label={natalCardCopyAriaLabel(pin, copyState)}
        data-card-copy="closed"
        data-copy-state={copyState}
        onClick={(event) => {
          event.stopPropagation();
          void handleCopy();
        }}
        className="lumen-copy-control absolute right-3 top-3 z-20 inline-flex min-h-7 items-center gap-1 rounded-full border border-white/12 bg-black/15 px-2 text-[10px] font-medium tracking-wide text-zinc-300 shadow-sm shadow-black/10 backdrop-blur-sm transition"
      >
        <span aria-hidden="true">⧉</span>
        <span aria-live="polite">{natalCardCopyButtonLabel(copyState)}</span>
      </button>
      <details
        className="group"
        onToggle={(event) => {
          const open = event.currentTarget.open;
          setIsOpen(open);
          if (open) {
            trackEvent("pin_opened", {
              pinType: pin.group === "House Emphasis" ? "houseEmphasis" : "natalPlacement",
            });
          }
        }}
      >
        <summary className="relative z-10 list-none cursor-pointer rounded-[1rem] pr-16 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-200 [&::-webkit-details-marker]:hidden">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 pr-2">
              <p className="lumen-card-title flex items-center gap-1.5 text-[11px] font-semibold text-zinc-100">
                <span
                  aria-hidden="true"
                  className="grid h-5 min-w-5 place-items-center rounded-full border border-white/15 bg-white/[0.055] px-1.5 text-[9px] font-semibold text-zinc-300 shadow-inner shadow-white/10"
                >
                  {pinGlyph(pin)}
                </span>
                <span>{pin.title}</span>
              </p>
              <p className="lumen-hook-line mt-3 text-base font-semibold leading-tight text-zinc-50 min-[400px]:text-lg">
                {pin.shortLabel}
              </p>
            </div>
          </div>
          <div className="lumen-card-meta mt-4 flex flex-wrap gap-1.5">
            {pin.tags.slice(0, 2).map((tag) => (
              <span key={tag} className="rounded-full border border-white/10 bg-white/[0.045] px-2 py-0.5 text-[10px] text-zinc-300">
                {tag}
              </span>
            ))}
          </div>
          <span className="lumen-read-control mt-4 inline-flex min-h-7 items-center rounded-full border border-white/10 bg-white/[0.045] px-2.5 text-[10px] font-semibold tracking-wide text-zinc-400 shadow-inner shadow-white/5 transition group-open:border-cyan-300/35 group-open:text-cyan-100">
            <span className="group-open:hidden">Read more</span>
            <span className="hidden group-open:inline">Close</span>
            <span aria-hidden="true" className="ml-1 transition group-open:rotate-180">
              ▾
            </span>
          </span>
        </summary>
        <div className="lumen-detail-panel relative z-10 mt-3 rounded-2xl border border-white/10 p-3 text-sm leading-relaxed text-zinc-200">
          <p>{pin.detailText}</p>
          <PlacementFacts pin={pin} />
        </div>
      </details>
    </div>
  );
}

export function buildNatalCardShareText(pin: NatalPin) {
  const lines = ["Astro Lore", "", pin.title, pin.shortLabel, ""];
  if (typeof pin.house === "number") {
    lines.push(formatHouse(pin.house));
  }
  lines.push(SITE_URL);
  return lines.join("\n");
}

export function natalCardCopyButtonLabel(state: NatalCardCopyState) {
  if (state === "copied") return "Copied";
  if (state === "unavailable") return "Copy failed";
  return "Copy";
}

export function natalCardCopyAriaLabel(pin: NatalPin, state: NatalCardCopyState) {
  if (state === "copied") return `Copied card text for ${pin.title}`;
  if (state === "unavailable") return `Copy failed for ${pin.title}`;
  return `Copy card text for ${pin.title}`;
}

function PlacementFacts({ pin }: { pin: NatalPin }) {
  return (
    <dl className="lumen-data-table mt-4 grid gap-2 rounded-xl border border-white/10 bg-zinc-950/30 p-3">
      {pin.planet ? <FactRow label="Planet" value={pin.planet} /> : null}
      {pin.sign ? <FactRow label="Sign" value={pin.sign} /> : null}
      {typeof pin.house === "number" ? <FactRow label="House" value={formatHouse(pin.house)} /> : null}
      <FactRow label="Group" value={groupLabel(pin.group)} />
    </dl>
  );
}

function FactRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid gap-1 text-xs sm:grid-cols-[5rem_1fr] sm:gap-3">
      <dt className="font-medium tracking-wide text-zinc-500">{label}</dt>
      <dd className="font-medium text-zinc-200">{value}</dd>
    </div>
  );
}

function pinShell(pin: NatalPin) {
  if (pin.visualVariant === "luminary") {
    return "border-fuchsia-200/20 bg-[radial-gradient(circle_at_80%_12%,rgba(244,114,182,0.15),transparent_34%),linear-gradient(145deg,rgba(38,25,54,0.82),rgba(12,11,20,0.84))]";
  }
  if (pin.visualVariant === "rising") {
    return "border-cyan-200/20 bg-[radial-gradient(circle_at_20%_12%,rgba(34,211,238,0.15),transparent_34%),linear-gradient(145deg,rgba(18,34,48,0.82),rgba(12,11,20,0.84))]";
  }
  if (pin.visualVariant === "personal") {
    return "border-violet-200/15 bg-[radial-gradient(circle_at_78%_12%,rgba(168,85,247,0.13),transparent_34%),linear-gradient(150deg,rgba(25,20,40,0.82),rgba(11,11,18,0.76))]";
  }
  if (pin.visualVariant === "outer") {
    return "border-indigo-200/15 bg-[radial-gradient(circle_at_78%_12%,rgba(99,102,241,0.12),transparent_34%),linear-gradient(150deg,rgba(17,24,39,0.82),rgba(11,11,18,0.76))]";
  }
  return "border-amber-200/15 bg-[radial-gradient(circle_at_85%_5%,rgba(250,204,21,0.10),transparent_34%),rgba(17,15,18,0.80)]";
}

function elementAccentClass(pin: NatalPin) {
  const element = signElement(pin.sign);
  if (element === "fire") {
    return "shadow-orange-950/20 before:pointer-events-none before:absolute before:inset-0 before:rounded-[1.35rem] before:border before:border-orange-300/10";
  }
  if (element === "earth") {
    return "shadow-emerald-950/20 before:pointer-events-none before:absolute before:inset-0 before:rounded-[1.35rem] before:border before:border-lime-300/10";
  }
  if (element === "air") {
    return "shadow-violet-950/20 before:pointer-events-none before:absolute before:inset-0 before:rounded-[1.35rem] before:border before:border-yellow-200/10";
  }
  if (element === "water") {
    return "shadow-cyan-950/20 before:pointer-events-none before:absolute before:inset-0 before:rounded-[1.35rem] before:border before:border-sky-300/12";
  }
  return "";
}

function signElement(sign?: string | null): "fire" | "earth" | "air" | "water" | null {
  if (!sign) return null;
  if (["Aries", "Leo", "Sagittarius"].includes(sign)) return "fire";
  if (["Taurus", "Virgo", "Capricorn"].includes(sign)) return "earth";
  if (["Gemini", "Libra", "Aquarius"].includes(sign)) return "air";
  if (["Cancer", "Scorpio", "Pisces"].includes(sign)) return "water";
  return null;
}

function pinGlyph(pin: NatalPin) {
  if (pin.visualVariant === "rising") return "ASC";
  if (pin.visualVariant === "house") return "H";
  return pin.planet ? PLANET_ORDER.indexOf(pin.planet) + 1 : "P";
}

function groupLabel(group: NatalPinGroup) {
  if (group === "House Emphasis") return "Loud houses";
  return group;
}

function sectionClass(group: NatalPinGroup) {
  if (group === "Big Three") {
    return "lumen-paper-panel space-y-3 rounded-[1.6rem] border border-white/10 bg-white/[0.025] p-2.5 shadow-inner shadow-white/5";
  }
  return "space-y-2.5";
}

function sectionHeadingClass(group: NatalPinGroup) {
  if (group === "Big Three") {
    return "text-sm font-semibold tracking-tight text-zinc-100";
  }
  return "text-xs font-semibold tracking-wide text-zinc-400";
}

function pinGridClass(group: NatalPinGroup) {
  const base = "grid grid-cols-1 items-start gap-2.5 min-[400px]:grid-cols-2 sm:gap-3";
  if (group === "Big Three") return `${base} sm:gap-3.5`;
  return base;
}

function pinType(pin: NatalPin) {
  if (pin.group === "House Emphasis") return "house-emphasis";
  return pin.group.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function sectionId(group: NatalPinGroup) {
  return `my-chart-${group.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
}

function PinTexture() {
  return (
    <>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-[0.28rem] rounded-[1rem] border border-white/[0.07]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.035] [background-image:radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.72)_1px,transparent_0)] [background-size:18px_18px]"
      />
    </>
  );
}
