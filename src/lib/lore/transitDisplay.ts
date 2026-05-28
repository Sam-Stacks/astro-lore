import type { RankedTransit } from "@/lib/astro/types";

const TECHNICAL_ASPECT_WORDS: Record<RankedTransit["aspect"], string[]> = {
  conjunction: ["conjunct", "conjunction"],
  square: ["square"],
  opposition: ["opposition", "opposite"],
  trine: ["trine"],
  sextile: ["sextile"],
};

export function formatPlainTransitLabel(transit: RankedTransit) {
  return `${transit.transitPlanet} ${plainAspectVerb(transit.aspect)} your ${transit.natalTarget}`;
}

export function plainAspectVerb(aspect: RankedTransit["aspect"]) {
  if (aspect === "conjunction") return "meets";
  if (aspect === "square") return "pushes against";
  if (aspect === "opposition") return "pulls against";
  if (aspect === "trine") return "flows with";
  return "opens a door for";
}

export function translateTransitPhrases(text: string, transits: RankedTransit[]) {
  return transits.reduce((current, transit) => replaceTransitPhrase(current, transit), text);
}

function replaceTransitPhrase(text: string, transit: RankedTransit) {
  return TECHNICAL_ASPECT_WORDS[transit.aspect].reduce((current, word) => {
    const pattern = new RegExp(
      `\\b${escapeRegExp(transit.transitPlanet)}\\s+(?:is\\s+)?${word}s?\\s+(?:your\\s+|natal\\s+)?${escapeRegExp(transit.natalTarget)}\\b`,
      "gi"
    );
    return current.replace(pattern, formatPlainTransitLabel(transit));
  }, text);
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
