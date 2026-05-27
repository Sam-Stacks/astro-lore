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

const FEED_GROUPS: readonly NatalPinGroup[] = [
  "Personal Planets",
  "Social / Outer Planets",
  "House Emphasis",
];

const PLANET_GLYPHS: Record<PlanetName, string> = {
  Sun: "☉",
  Moon: "☽",
  Mercury: "☿",
  Venus: "♀",
  Mars: "♂",
  Jupiter: "♃",
  Saturn: "♄",
  Uranus: "♅",
  Neptune: "♆",
  Pluto: "♇",
};

const SIGN_GLYPHS: Record<string, string> = {
  Aries: "♈",
  Taurus: "♉",
  Gemini: "♊",
  Cancer: "♋",
  Leo: "♌",
  Virgo: "♍",
  Libra: "♎",
  Scorpio: "♏",
  Sagittarius: "♐",
  Capricorn: "♑",
  Aquarius: "♒",
  Pisces: "♓",
};

export type MyChartBoardProps = {
  context: AstrologyContext;
};

export function MyChartBoard({ context }: MyChartBoardProps) {
  const pins = deriveNatalPins(context);
  const housesKnown = context.natal.housesKnown && context.precision.birthTimeKnown;
  const bigThreePins = pins.filter((pin) => pin.group === "Big Three");
  const precisionNote = !housesKnown
    ? "Chart angles and houses are hidden because exact clock detail was not provided."
    : null;

  return (
    <article className="lumen-chart-screen space-y-5" data-lumen-screen="your-chart">
      <header className="lumen-screen-header">
        <p className="lumen-kicker">natal board</p>
        <h2 className="lumen-screen-title">Your Chart</h2>
        <p className="lumen-screen-copy">
          Your fixed chart. For what’s moving today, switch to Today.
        </p>
      </header>

      {precisionNote ? (
        <p className="lumen-note lumen-note-warn" data-lumen-state="unknown-time">
          {precisionNote}
        </p>
      ) : null}

      <ChartIdentityModule pins={bigThreePins} housesKnown={housesKnown} />

      <div className="lumen-chart-feed">
        {FEED_GROUPS.map((group) => {
          const groupPins = pins.filter((pin) => pin.group === group);
          if (groupPins.length === 0) return null;
          const id = sectionId(group);
          return (
            <section key={group} aria-labelledby={id} className="lumen-feed-section">
              <div className="lumen-section-row">
                <div>
                  <p className="lumen-kicker">group</p>
                  <h2 id={id} className="lumen-section-title">
                    {groupLabel(group)}
                  </h2>
                </div>
                <span className="lumen-count-badge" aria-label={`${groupPins.length} cards`}>
                  {groupPins.length}
                </span>
              </div>
              <div className="lumen-placement-feed">
                {groupPins.map((pin) => (
                  <NatalPinCard key={pin.id} pin={pin} />
                ))}
              </div>
            </section>
          );
        })}

        <AllPlacementsList context={context} housesKnown={housesKnown} />
      </div>
    </article>
  );
}

function ChartIdentityModule({
  pins,
  housesKnown,
}: {
  pins: NatalPin[];
  housesKnown: boolean;
}) {
  if (pins.length === 0) return null;

  return (
    <section className="lumen-identity-card" aria-labelledby="my-chart-big-three">
      <div className="lumen-identity-glow" aria-hidden="true" />
      <div className="lumen-identity-header">
        <div>
          <p className="lumen-kicker">the whole picture</p>
          <h2 id="my-chart-big-three" className="lumen-identity-title">
            Your sky, in one frame
          </h2>
        </div>
        <span className="lumen-burst-badge" aria-label={`${pins.length} visible big three cards`}>
          {pins.length}
        </span>
      </div>

      <div className="lumen-glyph-strip" aria-label="Big Three placements">
        {pins.map((pin) => (
          <ChartMetric key={pin.id} pin={pin} />
        ))}
      </div>

      <div className="lumen-big-three-feed">
        {pins.map((pin) => (
          <NatalPinCard key={pin.id} pin={pin} featured />
        ))}
      </div>

      {!housesKnown ? (
        <p className="lumen-mini-note">Angles and houses stay hidden without exact clock detail.</p>
      ) : null}
    </section>
  );
}

function ChartMetric({ pin }: { pin: NatalPin }) {
  return (
    <div className="lumen-chart-metric">
      <span className={`lumen-glyph-coin ${elementCoinClass(pin.sign)}`} aria-hidden="true">
        {pinGlyph(pin)}
      </span>
      <span className="min-w-0">
        <span className="block truncate text-[11px] font-semibold lowercase text-[rgba(13,12,16,0.58)]">
          {pin.planet ?? "Rising"}
        </span>
        <span className="block truncate text-[13px] font-bold lowercase text-[var(--lumen-ink)]">
          {pin.sign ?? pin.title}
        </span>
      </span>
    </div>
  );
}

function AllPlacementsList({
  context,
  housesKnown,
}: {
  context: AstrologyContext;
  housesKnown: boolean;
}) {
  const rows = sortPlanets(context.natal.planets);

  return (
    <details className="lumen-placement-list-card">
      <summary className="lumen-list-summary">
        <span>
          <span className="lumen-kicker block">raw chart data</span>
          <span className="text-base font-semibold leading-none">All placements</span>
        </span>
        <span aria-hidden="true" className="lumen-summary-chevron">
          ▾
        </span>
      </summary>
      <div className="lumen-placement-list" role="list">
        {rows.map((row) => (
          <div key={row.planet} className="lumen-placement-row" role="listitem">
            <span className={`lumen-glyph-coin lumen-glyph-coin-sm ${elementCoinClass(row.sign)}`} aria-hidden="true">
              {planetGlyph(row.planet)}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-bold lowercase text-[var(--lumen-bone)]">
                {row.planet.toLowerCase()}
              </span>
              <span className="block truncate text-xs lowercase text-[rgba(251,247,238,0.58)]">
                {signGlyph(row.sign)} {row.sign.toLowerCase()}
                {housesKnown && typeof row.house === "number" ? ` · ${formatHouse(row.house)}` : ""}
              </span>
            </span>
            <span className="font-mono text-[11px] tabular-nums text-[rgba(251,247,238,0.5)]">
              {typeof row.degreesInSign === "number" ? `${row.degreesInSign.toFixed(1)}°` : "—"}
            </span>
          </div>
        ))}
      </div>
    </details>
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
      className={`lumen-placement-card ${featured ? "lumen-placement-card-featured" : ""} ${isOpen ? "lumen-placement-card-open" : ""} ${pinShell(pin)} ${elementAccentClass(pin)}`}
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
        className="lumen-copy-control"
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
        <summary className="lumen-placement-summary [&::-webkit-details-marker]:hidden">
          <div className="lumen-placement-face">
            <span className={`lumen-glyph-coin ${elementCoinClass(pin.sign)}`} aria-hidden="true">
              {pinGlyph(pin)}
            </span>
            <div className="min-w-0 flex-1 pr-14">
              <p className="lumen-placement-title">
                <span>{pin.title}</span>
              </p>
              <p className="lumen-placement-hook">
                {pin.shortLabel}
              </p>
            </div>
          </div>
          <div className="lumen-placement-footer">
            <div className="lumen-card-meta">
              {pin.tags.slice(0, 2).map((tag) => (
                <span key={tag}>{tag}</span>
              ))}
            </div>
            <span className="lumen-read-control">
              <span className="group-open:hidden">Read more</span>
              <span className="hidden group-open:inline">Close</span>
              <span aria-hidden="true" className="ml-1 transition group-open:rotate-180">
                ▾
              </span>
            </span>
          </div>
        </summary>
        <div className="lumen-detail-panel">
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
    <dl className="lumen-data-grid">
      {pin.planet ? <FactRow label="Planet" value={pin.planet} /> : null}
      {pin.sign ? <FactRow label="Sign" value={pin.sign} /> : null}
      {typeof pin.house === "number" ? <FactRow label="House" value={formatHouse(pin.house)} /> : null}
      <FactRow label="Group" value={groupLabel(pin.group)} />
    </dl>
  );
}

function FactRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="lumen-data-row">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function pinShell(pin: NatalPin) {
  if (pin.visualVariant === "luminary") {
    return "lumen-pin-luminary";
  }
  if (pin.visualVariant === "rising") {
    return "lumen-pin-rising";
  }
  if (pin.visualVariant === "personal") {
    return "lumen-pin-personal";
  }
  if (pin.visualVariant === "outer") {
    return "lumen-pin-outer";
  }
  return "lumen-pin-house";
}

function elementAccentClass(pin: NatalPin) {
  const element = signElement(pin.sign);
  if (element === "fire") {
    return "lumen-accent-fire";
  }
  if (element === "earth") {
    return "lumen-accent-earth";
  }
  if (element === "air") {
    return "lumen-accent-air";
  }
  if (element === "water") {
    return "lumen-accent-water";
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
  if (pin.visualVariant === "rising") return "AC";
  if (pin.visualVariant === "house") return "H";
  if (pin.planet) return planetGlyph(pin.planet);
  return pin.sign ? signGlyph(pin.sign) : "✦";
}

function planetGlyph(planet: PlanetName) {
  return PLANET_GLYPHS[planet];
}

function signGlyph(sign?: string | null) {
  return sign ? SIGN_GLYPHS[sign] ?? "✦" : "✦";
}

function elementCoinClass(sign?: string | null) {
  const element = signElement(sign);
  if (element === "fire") return "lumen-glyph-fire";
  if (element === "earth") return "lumen-glyph-earth";
  if (element === "air") return "lumen-glyph-air";
  if (element === "water") return "lumen-glyph-water";
  return "lumen-glyph-neutral";
}

function groupLabel(group: NatalPinGroup) {
  if (group === "House Emphasis") return "Loud houses";
  return group;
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
