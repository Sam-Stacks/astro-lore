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
    <article
      className="comet-chart-board lumen-chart-screen space-y-5"
      data-lumen-screen="your-chart"
      data-comet-screen="your-chart"
    >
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
  const synthesis = bigThreeSynthesis(pins);

  return (
    <section className="comet-big-three-hero lumen-identity-card" aria-labelledby="my-chart-big-three">
      <div className="lumen-identity-glow" aria-hidden="true" />
      <div className="lumen-identity-header">
        <div>
          <h2 id="my-chart-big-three" className="lumen-identity-title">
            Your Big Three
          </h2>
          <p className="lumen-identity-copy">{synthesis}</p>
        </div>
      </div>

      <div className="comet-glyph-strip lumen-glyph-strip" aria-label="Big Three placements">
        {pins.map((pin) => (
          <ChartMetric key={pin.id} pin={pin} />
        ))}
      </div>

      <div className="comet-big-three-feed lumen-big-three-feed">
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
    <div className="comet-chart-metric lumen-chart-metric">
      <span className={`comet-starburst lumen-glyph-coin ${elementCoinClass(pin.sign)}`} aria-hidden="true">
        {pinGlyph(pin)}
      </span>
      <span className="min-w-0">
        <span className="lumen-big-three-receipt">
          {bigThreeReceipt(pin)}
        </span>
        <span className="lumen-big-three-hook">
          {bigThreeMeaning(pin)}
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
    <details className="comet-placement-row-list lumen-placement-list-card">
      <summary className="comet-list-summary lumen-list-summary">
        <span>
          <span className="lumen-kicker block">raw chart data</span>
          <span className="text-base font-semibold leading-none">All placements</span>
        </span>
        <span aria-hidden="true" className="lumen-summary-chevron">
          ▾
        </span>
      </summary>
      <div className="comet-raw-row-list lumen-placement-list" role="list">
        {rows.map((row) => (
          <div key={row.planet} className="comet-raw-row lumen-placement-row" role="listitem">
            <span className={`comet-starburst comet-starburst-sm lumen-glyph-coin lumen-glyph-coin-sm ${elementCoinClass(row.sign)}`} aria-hidden="true">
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
type NatalCardImageState = "idle" | "saved" | "unavailable";
type NatalCardImageSaveResult = {
  method: "png" | "svg" | "unavailable";
  success: boolean;
};

function NatalPinCard({ pin, featured = false }: { pin: NatalPin; featured?: boolean }) {
  const [isOpen, setIsOpen] = useState(false);
  const [copyState, setCopyState] = useState<NatalCardCopyState>("idle");
  const [imageState, setImageState] = useState<NatalCardImageState>("idle");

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

  async function handleSaveImage() {
    const result = await saveNatalCardImage(pin);
    trackEvent("card_image_saved", {
      cardType: pin.group === "House Emphasis" ? "houseEmphasis" : "natalPlacement",
      planet: pin.planet,
      success: result.success,
    });
    setImageState(result.success ? "saved" : "unavailable");
    window.setTimeout(() => setImageState("idle"), 1800);
  }

  return (
    <div
      className={`comet-placement-card ${pin.group === "House Emphasis" ? "comet-house-card" : ""} ${featured ? "comet-placement-card-featured lumen-placement-card-featured" : ""} ${isOpen ? "comet-placement-card-open lumen-placement-card-open" : ""} lumen-placement-card ${pinShell(pin)} ${elementAccentClass(pin)}`}
      data-natal-pin-type={pinType(pin)}
    >
      <PinTexture />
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
        <summary className="comet-placement-summary lumen-placement-summary [&::-webkit-details-marker]:hidden">
          <div className="comet-placement-face lumen-placement-face">
            <span
              className={`comet-starburst lumen-glyph-coin ${elementCoinClass(pin.sign)}`}
              data-house-mark={pin.visualVariant === "house" ? pin.house : undefined}
              aria-hidden="true"
            >
              {pinGlyph(pin)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="comet-script-hook lumen-placement-hook">
                {pin.shortLabel}
              </p>
              <p className="comet-placement-title lumen-placement-title lumen-placement-receipt">
                <span>{pin.title}</span>
              </p>
            </div>
          </div>
          <div className="comet-placement-footer lumen-placement-footer">
            <div className="comet-card-meta lumen-card-meta">
              {pin.tags.slice(0, 2).map((tag) => (
                <span className="comet-chip" key={tag}>{tag}</span>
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
        <div className="comet-detail-note lumen-detail-panel">
          <p>{pin.detailText}</p>
          <PlacementFacts pin={pin} />
        </div>
      </details>
      <div className="comet-card-actions lumen-card-actions" data-card-actions="footer">
        <button
          type="button"
          aria-label={natalCardCopyAriaLabel(pin, copyState)}
          data-card-copy="closed"
          data-copy-state={copyState}
          onClick={(event) => {
            event.stopPropagation();
            void handleCopy();
          }}
          className="comet-copy-control lumen-copy-control"
        >
          <span aria-hidden="true">⧉</span>
          <span aria-live="polite">{natalCardCopyButtonLabel(copyState)}</span>
        </button>
        <button
          type="button"
          aria-label={natalCardImageAriaLabel(pin, imageState)}
          data-card-image="closed"
          data-image-state={imageState}
          onClick={(event) => {
            event.stopPropagation();
            void handleSaveImage();
          }}
          className="comet-image-control lumen-save-control"
        >
          <span aria-hidden="true">▣</span>
          <span aria-live="polite">{natalCardImageButtonLabel(imageState)}</span>
        </button>
      </div>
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

export function buildNatalCardImageSvg(pin: NatalPin) {
  const width = 1080;
  const height = 1920;
  const accent = svgAccentForSign(pin.sign);
  const title = escapeXml(pin.title);
  const titleLines = wrapSvgText(pin.title.toUpperCase(), 18, 2).map(escapeXml);
  const hookLines = wrapSvgText(pin.shortLabel, 22, 4).map(escapeXml);
  const house = typeof pin.house === "number" ? escapeXml(formatHouse(pin.house)) : null;
  const sign = pin.sign ? escapeXml(pin.sign) : null;
  const glyph = escapeXml(pinGlyph(pin));
  const url = "astro-lore.onrender.com";

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title desc">`,
    "<title id=\"title\">Astro Lore natal card</title>",
    `<desc id="desc">${title}: ${escapeXml(pin.shortLabel)}</desc>`,
    "<defs>",
    "<linearGradient id=\"bg\" x1=\"0\" x2=\"1\" y1=\"0\" y2=\"1\">",
    "<stop offset=\"0%\" stop-color=\"#140917\"/>",
    "<stop offset=\"48%\" stop-color=\"#0d0c10\"/>",
    "<stop offset=\"100%\" stop-color=\"#052923\"/>",
    "</linearGradient>",
    "<linearGradient id=\"chrome\" x1=\"0\" x2=\"1\" y1=\"0\" y2=\"1\">",
    "<stop offset=\"0%\" stop-color=\"#00e0c6\"/>",
    "<stop offset=\"42%\" stop-color=\"#ff3ea5\"/>",
    "<stop offset=\"100%\" stop-color=\"#d9ff3e\"/>",
    "</linearGradient>",
    "<filter id=\"softGlow\" x=\"-20%\" y=\"-20%\" width=\"140%\" height=\"140%\">",
    "<feGaussianBlur stdDeviation=\"30\" result=\"blur\"/>",
    "<feMerge><feMergeNode in=\"blur\"/><feMergeNode in=\"SourceGraphic\"/></feMerge>",
    "</filter>",
    "</defs>",
    "<rect width=\"1080\" height=\"1920\" fill=\"url(#bg)\"/>",
    `<circle cx="900" cy="210" r="260" fill="${accent}" opacity="0.22" filter="url(#softGlow)"/>`,
    "<circle cx=\"160\" cy=\"320\" r=\"210\" fill=\"#7c4bff\" opacity=\"0.16\" filter=\"url(#softGlow)\"/>",
    "<rect x=\"78\" y=\"134\" width=\"924\" height=\"1652\" rx=\"72\" fill=\"rgba(251,247,238,0.06)\" stroke=\"rgba(251,247,238,0.28)\" stroke-width=\"6\"/>",
    "<text x=\"132\" y=\"238\" fill=\"#d9ff3e\" font-family=\"monospace\" font-size=\"38\" font-weight=\"800\" letter-spacing=\"13\">ASTRO LORE</text>",
    "<rect x=\"132\" y=\"374\" width=\"816\" height=\"980\" rx=\"58\" fill=\"#fbf7ee\" stroke=\"#0d0c10\" stroke-width=\"8\"/>",
    `<rect x="132" y="374" width="816" height="32" rx="16" fill="${accent}"/>`,
    `<circle cx="250" cy="548" r="86" fill="${accent}" stroke="#0d0c10" stroke-width="8"/>`,
    `<text x="250" y="574" text-anchor="middle" fill="#0d0c10" font-family="Georgia, serif" font-size="70" font-weight="900">${glyph}</text>`,
    ...titleLines.map(
      (line, index) =>
        `<text x="386" y="${520 + index * 46}" fill="#0d0c10" font-family="monospace" font-size="32" font-weight="900" letter-spacing="5">${line}</text>`
    ),
    ...hookLines.map(
      (line, index) =>
        `<text x="184" y="${790 + index * 92}" fill="#0d0c10" font-family="Arial, Helvetica, sans-serif" font-size="76" font-weight="900">${line}</text>`
    ),
    house
      ? `<text x="184" y="1238" fill="rgba(13,12,16,0.68)" font-family="monospace" font-size="36" font-weight="800">${house}</text>`
      : "",
    sign
      ? `<text x="184" y="1302" fill="rgba(13,12,16,0.54)" font-family="monospace" font-size="30" font-weight="800">${sign}</text>`
      : "",
    "<rect x=\"132\" y=\"1410\" width=\"816\" height=\"156\" rx=\"42\" fill=\"#0d0c10\" stroke=\"#00e0c6\" stroke-width=\"5\"/>",
    `<text x="174" y="1508" fill="#fbf7ee" font-family="Arial, Helvetica, sans-serif" font-size="44" font-weight="800">${url}</text>`,
    "</svg>",
  ].join("");
}

async function saveNatalCardImage(pin: NatalPin): Promise<NatalCardImageSaveResult> {
  if (typeof document === "undefined" || typeof URL === "undefined") {
    return { method: "unavailable", success: false };
  }

  const svg = buildNatalCardImageSvg(pin);
  const svgBlob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
  const baseName = `${slugify(pin.title)}-astro-lore`;

  try {
    const pngBlob = await svgToPngBlob(svgBlob);
    if (pngBlob) {
      downloadBlob(pngBlob, `${baseName}.png`);
      return { method: "png", success: true };
    }
  } catch {
    // Fall back to the SVG image below.
  }

  try {
    downloadBlob(svgBlob, `${baseName}.svg`);
    return { method: "svg", success: true };
  } catch {
    return { method: "unavailable", success: false };
  }
}

async function svgToPngBlob(svgBlob: Blob): Promise<Blob | null> {
  if (typeof Image === "undefined") return null;
  const url = URL.createObjectURL(svgBlob);
  try {
    const image = await loadImage(url);
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1920;
    const context = canvas.getContext("2d");
    if (!context) return null;
    context.drawImage(image, 0, 0);
    return await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png", 0.92));
  } finally {
    URL.revokeObjectURL(url);
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Image export failed"));
    image.src = src;
  });
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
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

export function natalCardImageButtonLabel(state: NatalCardImageState) {
  if (state === "saved") return "Saved";
  if (state === "unavailable") return "Save failed";
  return "Save image";
}

function natalCardImageAriaLabel(pin: NatalPin, state: NatalCardImageState) {
  if (state === "saved") return `Saved card image for ${pin.title}`;
  if (state === "unavailable") return `Save failed for ${pin.title}`;
  return `Save card image for ${pin.title}`;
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
    return "lumen-accent-fire comet-accent-fire";
  }
  if (element === "earth") {
    return "lumen-accent-earth comet-accent-earth";
  }
  if (element === "air") {
    return "lumen-accent-air comet-accent-air";
  }
  if (element === "water") {
    return "lumen-accent-water comet-accent-water";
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
  if (pin.visualVariant === "house" && typeof pin.house === "number") {
    return String(pin.house);
  }
  if (pin.planet) return planetGlyph(pin.planet);
  return pin.sign ? signGlyph(pin.sign) : "✦";
}

function bigThreeSynthesis(pins: NatalPin[]) {
  const sun = pins.find((pin) => pin.planet === "Sun");
  const moon = pins.find((pin) => pin.planet === "Moon");
  const rising = pins.find((pin) => pin.visualVariant === "rising");
  if (sun?.sign === "Scorpio" && moon?.sign === "Aries" && rising?.sign === "Gemini") {
    return "You lead in undercurrents, feel fast, and meet people through curiosity.";
  }
  const parts = [
    sun?.sign ? `lead with ${identityTone(sun.sign, "sun")}` : null,
    moon?.sign ? `feel with ${identityTone(moon.sign, "moon")}` : null,
    rising?.sign ? `meet people through ${identityTone(rising.sign, "rising")}` : null,
  ].filter(Boolean);
  return parts.length > 0
    ? `You ${parts.join(", ")}.`
    : "Your core pattern, first reactions, and first impression in one frame.";
}

function identityTone(sign: string, role: "sun" | "moon" | "rising") {
  const tones: Record<string, { sun: string; moon: string; rising: string }> = {
    Aries: { sun: "direct heat", moon: "quick fire", rising: "momentum" },
    Taurus: { sun: "steady taste", moon: "grounded needs", rising: "calm presence" },
    Gemini: { sun: "fast pattern-reading", moon: "restless curiosity", rising: "curiosity" },
    Cancer: { sun: "protective feeling", moon: "deep sensitivity", rising: "care" },
    Leo: { sun: "bright conviction", moon: "warm pride", rising: "spark" },
    Virgo: { sun: "sharp noticing", moon: "careful sorting", rising: "precision" },
    Libra: { sun: "relational intelligence", moon: "social weather", rising: "grace" },
    Scorpio: { sun: "undercurrents", moon: "intensity", rising: "magnetism" },
    Sagittarius: { sun: "wide-angle truth", moon: "restless honesty", rising: "openness" },
    Capricorn: { sun: "control and structure", moon: "private discipline", rising: "composure" },
    Aquarius: { sun: "outsider clarity", moon: "distance and perspective", rising: "unusual signal" },
    Pisces: { sun: "soft perception", moon: "porous feeling", rising: "dream logic" },
  };
  return tones[sign]?.[role] ?? sign.toLowerCase();
}

function bigThreeReceipt(pin: NatalPin) {
  const role = pin.visualVariant === "rising" ? "Rising" : pin.planet;
  return `${role ?? "Placement"} · ${pin.sign ?? pin.title}`;
}

function bigThreeMeaning(pin: NatalPin) {
  if (pin.planet === "Sun" && pin.sign === "Scorpio") return "Clocks subtext fast.";
  if (pin.planet === "Moon" && pin.sign === "Aries") return "Feelings arrive fast.";
  if (pin.visualVariant === "rising" && pin.sign === "Gemini") return "Quick first read.";
  return sentenceCase(pin.shortLabel);
}

function sentenceCase(value: string) {
  if (!value) return value;
  return `${value.charAt(0).toUpperCase()}${value.slice(1)}`;
}

function planetGlyph(planet: PlanetName) {
  return PLANET_GLYPHS[planet];
}

function signGlyph(sign?: string | null) {
  return sign ? SIGN_GLYPHS[sign] ?? "✦" : "✦";
}

function svgAccentForSign(sign?: string | null) {
  const element = signElement(sign);
  if (element === "fire") return "#ff6a13";
  if (element === "earth") return "#d9ff3e";
  if (element === "air") return "#c7b6ff";
  if (element === "water") return "#00e0c6";
  return "#ff3ea5";
}

function wrapSvgText(text: string, maxChars: number, maxLines: number) {
  const words = text.replace(/\s+/g, " ").trim().split(" ");
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length > maxChars && current) {
      lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    } else {
      current = next;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  const remainingWords = words.slice(lines.join(" ").split(" ").filter(Boolean).length);
  if (remainingWords.length > 0 && lines.length > 0) {
    lines[lines.length - 1] = `${lines[lines.length - 1]!.replace(/[.,;:!?]*$/, "")}...`;
  }
  return lines.length > 0 ? lines : [text.slice(0, maxChars)];
}

function escapeXml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function slugify(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "card";
}

function elementCoinClass(sign?: string | null) {
  const element = signElement(sign);
  if (element === "fire") return "lumen-glyph-fire comet-starburst-fire";
  if (element === "earth") return "lumen-glyph-earth comet-starburst-earth";
  if (element === "air") return "lumen-glyph-air comet-starburst-air";
  if (element === "water") return "lumen-glyph-water comet-starburst-water";
  return "lumen-glyph-neutral comet-starburst-neutral";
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
