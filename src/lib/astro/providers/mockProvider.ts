// Mock astrology provider — returns one of three pre-built fixtures.
// The fixture is selected deterministically from the user's name + birthDate
// so the same person always gets the same chart in mock mode, and three
// different users see three different transits.

import type {
  AstrologyContext,
  AstrologyContextCurrentSky,
  AstrologyContextNatal,
  BirthFormInput,
  NatalPlanet,
  TransitPlanet,
} from "@/lib/astro/types";
import type { AstrologyProvider, CandidateTransit } from "@/lib/astro/providers/types";
import { rankTransits } from "@/lib/astro/rankTransits";
import { buildContext } from "@/lib/astro/normalizeAstrology";

import jupiterTrinePluto from "@/fixtures/jupiterTrinePluto.json";
import marsSquareMoon from "@/fixtures/marsSquareMoon.json";
import saturnOppositionVenus from "@/fixtures/saturnOppositionVenus.json";

type FixtureFile = {
  fixtureName: string;
  natal: Omit<AstrologyContextNatal, "planets"> & { planets: NatalPlanet[] };
  currentSky: { transitingPlanets: TransitPlanet[] };
  candidateTransits: CandidateTransit[];
};

const FIXTURES: readonly FixtureFile[] = [
  jupiterTrinePluto as FixtureFile,
  marsSquareMoon as FixtureFile,
  saturnOppositionVenus as FixtureFile,
];

function pickFixture(input: BirthFormInput): FixtureFile {
  const seed = `${input.name}|${input.birthDate}`;
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return FIXTURES[hash % FIXTURES.length];
}

export const mockProvider: AstrologyProvider = {
  name: "mock",
  async fetchContext(input: BirthFormInput): Promise<AstrologyContext> {
    const fx = pickFixture(input);

    const natal: AstrologyContextNatal = {
      sunSign: fx.natal.sunSign,
      moonSign: fx.natal.moonSign,
      risingSign: fx.natal.risingSign,
      housesKnown: fx.natal.housesKnown,
      planets: fx.natal.planets,
    };

    const currentSky: AstrologyContextCurrentSky = {
      dateTimeISO: new Date().toISOString(),
      transitingPlanets: fx.currentSky.transitingPlanets,
    };

    const ranked = rankTransits(fx.candidateTransits, 3);
    return buildContext(input, natal, currentSky, ranked, { provider: "mock" });
  },
};
