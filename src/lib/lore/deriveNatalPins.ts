import type { AstrologyContext, NatalPlanet, PlanetName } from "@/lib/astro/types";
import { formatHouse } from "@/lib/lore/deriveLorePins";

export type NatalPinGroup =
  | "Big Three"
  | "Personal Planets"
  | "Social / Outer Planets"
  | "House Emphasis";

export type NatalPinVisualVariant = "luminary" | "rising" | "personal" | "outer" | "house";

export type NatalPin = {
  id: string;
  group: NatalPinGroup;
  visualVariant: NatalPinVisualVariant;
  title: string;
  shortLabel: string;
  detailText: string;
  tags: string[];
  planet?: PlanetName;
  sign?: string;
  house?: number | null;
};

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

const PERSONAL_PLANETS: readonly PlanetName[] = ["Mercury", "Venus", "Mars"];
const SOCIAL_OUTER_PLANETS: readonly PlanetName[] = [
  "Jupiter",
  "Saturn",
  "Uranus",
  "Neptune",
  "Pluto",
];

export function deriveNatalPins(context: AstrologyContext): NatalPin[] {
  const housesKnown = knownHouses(context);
  const placements = new Map(sortPlanets(context.natal.planets).map((planet) => [planet.planet, planet]));
  const pins: NatalPin[] = [];

  const sun = placements.get("Sun") ?? fallbackPlanet("Sun", context.natal.sunSign);
  const moon = placements.get("Moon") ?? fallbackPlanet("Moon", context.natal.moonSign);

  if (sun) pins.push(planetPin(sun, "Big Three", "luminary", "big-three-sun"));
  if (moon) pins.push(planetPin(moon, "Big Three", "luminary", "big-three-moon"));

  if (housesKnown && context.natal.risingSign) {
    pins.push({
      id: "big-three-rising",
      group: "Big Three",
      visualVariant: "rising",
      title: `${context.natal.risingSign} Rising`,
      shortLabel: "how people read you",
      detailText:
        "Your Rising sign is the chart doorway: first impressions, first reactions, and the version of you people meet before the explanation.",
      tags: ["1st house", context.natal.risingSign],
      sign: context.natal.risingSign,
      house: 1,
    });
  }

  for (const planet of PERSONAL_PLANETS) {
    const placement = placements.get(planet);
    if (placement) pins.push(planetPin(placement, "Personal Planets", "personal", `personal-${planet.toLowerCase()}`));
  }

  for (const planet of SOCIAL_OUTER_PLANETS) {
    const placement = placements.get(planet);
    if (placement) pins.push(planetPin(placement, "Social / Outer Planets", "outer", `outer-${planet.toLowerCase()}`));
  }

  if (housesKnown) {
    pins.push(...houseEmphasisPins(context.natal.planets));
  }

  return pins;
}

export function sortPlanets(planets: NatalPlanet[]): NatalPlanet[] {
  return [...planets].sort(
    (a, b) => PLANET_ORDER.indexOf(a.planet) - PLANET_ORDER.indexOf(b.planet)
  );
}

function knownHouses(context: AstrologyContext) {
  return context.natal.housesKnown && context.precision.birthTimeKnown;
}

function fallbackPlanet(
  planet: PlanetName,
  sign: AstrologyContext["natal"]["sunSign"]
): NatalPlanet | null {
  if (!sign) return null;
  return { planet, sign, house: null, degreesInSign: null };
}

function planetPin(
  placement: NatalPlanet,
  group: NatalPinGroup,
  visualVariant: NatalPinVisualVariant,
  id: string
): NatalPin {
  const houseTag = typeof placement.house === "number" ? formatHouse(placement.house) : null;
  return {
    id,
    group,
    visualVariant,
    title: `${placement.planet} in ${placement.sign}`,
    shortLabel: placementLabel(placement.planet),
    detailText: placementDetail(placement),
    tags: [placement.sign, ...(houseTag ? [houseTag] : [])],
    planet: placement.planet,
    sign: placement.sign,
    house: placement.house,
  };
}

function houseEmphasisPins(planets: NatalPlanet[]): NatalPin[] {
  const grouped = new Map<number, NatalPlanet[]>();
  for (const planet of planets) {
    if (typeof planet.house !== "number") continue;
    const current = grouped.get(planet.house) ?? [];
    current.push(planet);
    grouped.set(planet.house, current);
  }

  return [...grouped.entries()]
    .filter(([, placements]) => placements.length > 1)
    .sort(([a], [b]) => a - b)
    .map(([house, placements]) => ({
      id: `house-${house}`,
      group: "House Emphasis" as const,
      visualVariant: "house" as const,
      title: `${formatHouse(house)} stack`,
      shortLabel: houseLabel(house),
      detailText: `${formatHouse(house)} has ${placements.map((placement) => `${placement.planet} in ${placement.sign}`).join(", ")}. This makes the ${houseLabel(house)} area more visible in the natal chart.`,
      tags: [`${placements.length} placements`, ...placements.map((placement) => placement.planet)],
      house,
    }));
}

function placementLabel(planet: PlanetName): string {
  const labels: Record<PlanetName, string> = {
    Sun: "core signal",
    Moon: "fast feelings",
    Mercury: "thought pattern",
    Venus: "relationship style",
    Mars: "drive and friction",
    Jupiter: "growth style",
    Saturn: "pressure pattern",
    Uranus: "change pattern",
    Neptune: "dream or fog line",
    Pluto: "power pattern",
  };
  return labels[planet];
}

function placementDetail(placement: NatalPlanet): string {
  const houseText = typeof placement.house === "number" ? ` in your ${formatHouse(placement.house)}` : "";
  return `${placement.planet} in ${placement.sign}${houseText} is one piece of your stable natal source material. The simple handle for this placement is ${placementLabel(placement.planet)}.`;
}

function houseLabel(house: number): string {
  const labels: Record<number, string> = {
    1: "identity and first impressions",
    2: "money and self-worth",
    3: "texts and local life",
    4: "home and private life",
    5: "desire, play, and being seen",
    6: "routine, body, and work",
    7: "relationships and mirrors",
    8: "shared stakes and hidden stuff",
    9: "beliefs and escape plans",
    10: "reputation and direction",
    11: "friends, mutuals, and belonging",
    12: "private loops and recovery",
  };
  return labels[house] ?? "life area";
}
