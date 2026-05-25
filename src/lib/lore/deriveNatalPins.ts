import type { AstrologyContext, NatalPlanet, PlanetName, ZodiacSign } from "@/lib/astro/types";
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

type NatalPlacementCopy = {
  shortLabel: string;
  body: string;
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
      shortLabel: risingCopy(context.natal.risingSign).shortLabel,
      detailText: risingCopy(context.natal.risingSign).body,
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
  sign: ZodiacSign | null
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
  const copy = placementCopy(placement);
  return {
    id,
    group,
    visualVariant,
    title: `${placement.planet} in ${placement.sign}`,
    shortLabel: copy.shortLabel,
    detailText: copy.body,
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
      detailText: `${formatHouse(house)} is loud here: ${placements.map((placement) => `${placement.planet} in ${placement.sign}`).join(", ")}. This points to ${houseStackDetail(house)}`,
      tags: [`${placements.length} placements`, ...placements.map((placement) => placement.planet)],
      house,
    }));
}

function placementCopy(placement: NatalPlanet): NatalPlacementCopy {
  const specific = SPECIFIC_PLACEMENT_COPY[`${placement.planet}:${placement.sign}`];
  const base = specific ?? genericPlacementCopy(placement.planet, placement.sign);
  const houseText =
    typeof placement.house === "number" ? ` ${housePlacementSentence(placement.house)}` : "";

  return {
    shortLabel: base.shortLabel,
    body: `${base.body}${houseText}`,
  };
}

const SPECIFIC_PLACEMENT_COPY: Partial<Record<`${PlanetName}:${ZodiacSign}`, NatalPlacementCopy>> = {
  "Sun:Scorpio": {
    shortLabel: "You clock subtext fast.",
    body:
      "You notice what is off before anyone says it out loud. You do not trust surface-level anything for long; you read the room, catch the subtext, and quietly track what people reveal by accident.",
  },
  "Moon:Aries": {
    shortLabel: "Fast feelings. Zero patience for weird mixed signals.",
    body:
      "Fast feelings. Zero patience for weird mixed signals. This is the part of you that wants emotional honesty immediately. You would rather know where you stand than sit there pretending the group chat energy is normal.",
  },
  "Mercury:Sagittarius": {
    shortLabel: "You say the thing people were trying to avoid.",
    body:
      "You say the thing people were trying to avoid. Your mind wants the big picture, the blunt truth, and the honest conversation.",
  },
  "Venus:Libra": {
    shortLabel: "Charm, taste, mutual effort.",
    body:
      "You notice imbalance fast. You want beauty, reciprocity, flirting that does not feel embarrassing, and people who know how to meet you halfway.",
  },
  "Mars:Scorpio": {
    shortLabel: "Quiet intensity. No fake moves.",
    body:
      "You do not waste energy loudly. You lock in, observe, and move when it matters.",
  },
  "Jupiter:Virgo": {
    shortLabel: "You expand by making things work better.",
    body:
      "Your luck is not always loud. It comes through fixing the system, noticing the detail, and making your private life feel less chaotic.",
  },
  "Saturn:Aquarius": {
    shortLabel: "You question the whole system.",
    body:
      "You are not here to believe things just because everyone else does. This placement makes you question systems, communities, beliefs, and big ideas.",
  },
  "Uranus:Capricorn": {
    shortLabel: "Stable face. Survival plan rebooting.",
    body:
      "You can look stable while completely reinventing your survival plan. This placement rewires your relationship with control, trust, shared money, secrets, and emotional risk.",
  },
  "Neptune:Capricorn": {
    shortLabel: "Control can start to blur.",
    body:
      "You can romanticize control until it starts controlling you. This placement blurs the line between safety and obsession.",
  },
  "Pluto:Scorpio": {
    shortLabel: "Power lives in what you repeat.",
    body:
      "You do not casually get over it. You metabolize it. This placement gives intensity around the small daily systems that decide whether you feel in control.",
  },
};

function genericPlacementCopy(planet: PlanetName, sign: ZodiacSign): NatalPlacementCopy {
  const labels: Record<PlanetName, string> = {
    Sun: "the part of you people notice first",
    Moon: "what hits before you can edit it",
    Mercury: "how your brain makes the leap",
    Venus: "what you want to feel chosen by",
    Mars: "how you move when it matters",
    Jupiter: "where life gets bigger",
    Saturn: "where you stop taking shortcuts",
    Uranus: "where you refuse the default",
    Neptune: "where the signal gets blurry",
    Pluto: "where you do not stay casual",
  };
  const bodies: Record<PlanetName, string> = {
    Sun: `Sun in ${sign} is the part of you that tries to move through life without feeling fake.`,
    Moon: `Moon in ${sign} is the reaction that gets there before the explanation does.`,
    Mercury: `Mercury in ${sign} is how your mind sorts the room, catches the pattern, and decides what needs to be said.`,
    Venus: `Venus in ${sign} is what makes attraction, taste, effort, and reciprocity feel real to you.`,
    Mars: `Mars in ${sign} is how you push, protect your energy, and decide what is worth the fight.`,
    Jupiter: `Jupiter in ${sign} is where growth gets practical enough to actually change your life.`,
    Saturn: `Saturn in ${sign} is where you get serious because winging it stopped working.`,
    Uranus: `Uranus in ${sign} is where you keep surprising people, even when you look calm from the outside.`,
    Neptune: `Neptune in ${sign} is where longing, fantasy, and intuition can blur into one messy signal.`,
    Pluto: `Pluto in ${sign} is where you notice the power dynamics no one wants to name first.`,
  };

  return {
    shortLabel: labels[planet],
    body: bodies[planet],
  };
}

function risingCopy(sign: ZodiacSign): NatalPlacementCopy {
  if (sign === "Gemini") {
    return {
      shortLabel: "Quick, observant, hard to pin down.",
      body:
        "This is how people read you first: quick, observant, hard to pin down. People may think you are casual when really you are processing everything in real time.",
    };
  }

  return {
    shortLabel: "how people read you first",
    body: `${sign} Rising is the version of you people meet before the explanation. It shapes the first read, the first reaction, and how you enter the room.`,
  };
}

function housePlacementSentence(house: number): string {
  const sentences: Record<number, string> = {
    1: "In the 1st house, this shows up through first impressions, how people read you, and the way you enter the room.",
    2: "In the 2nd house, this shows up through money, self-worth, stability, and what makes life feel secure.",
    3: "In the 3rd house, this shows up through texts, local life, siblings, and the conversations that set the tone.",
    4: "In the 4th house, this shows up through home, family patterns, privacy, and what actually makes you feel safe.",
    5: "In the 5th house, this shows up through romance, attention, creativity, aesthetics, and the part of you that wants to feel chosen without begging for it.",
    6: "In the 6th house, this hits routines, work habits, body stuff, and the systems that keep you from spiraling.",
    7: "In the 7th house, this comes out through one-on-one dynamics: partners, close friends, clients, and anyone you have to actually talk things through with.",
    8: "In the 8th house, this shows up around trust, intimacy, shared stakes, private fears, and the stuff people usually avoid saying out loud.",
    9: "In the 9th house, this shows up around education, faith, distance, travel, worldview, and whether your future actually belongs to you.",
    10: "In the 10th house, this shows up through reputation, public direction, ambition, and the version of you people can see from far away.",
    11: "In the 11th house, this shows up around friends, mutuals, audience, belonging, and whether you feel genuinely included.",
    12: "In the 12th house, this shows up in private loops, recovery, dreams, and the stuff you process before anyone else sees it.",
  };

  return sentences[house] ?? "This house shows where the pattern gets louder in real life.";
}

function houseStackDetail(house: number): string {
  const details: Record<number, string> = {
    1: "first impressions, self-presentation, and how quickly people form a read on you.",
    2: "money, self-worth, appetite, and the little choices that make life feel secure.",
    3: "texts, errands, siblings, neighbors, and the daily conversations that get louder than expected.",
    4: "home, family patterns, privacy, and the emotional weather you return to.",
    5: "romance, attention, creativity, play, and the part of you that wants to be picked on purpose.",
    6: "routines, work habits, body stuff, and the systems that keep the week from eating you alive.",
    7: "partners, close friends, clients, and the mirrors you cannot really avoid.",
    8: "trust, shared stakes, private fears, money entanglements, and the topics people dodge.",
    9: "beliefs, education, distance, travel, and the future you are trying to make room for.",
    10: "reputation, direction, ambition, and what people think you are becoming.",
    11: "friends, mutuals, audience, belonging, and the groups that decide whether you feel seen.",
    12: "privacy, recovery, dreams, and the loops you handle before they become public.",
  };

  return details[house] ?? "one life area getting more volume than the others.";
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
