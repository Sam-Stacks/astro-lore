import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { AstrologyFactsPanel } from "@/components/AstrologyFactsPanel";
import type { AstrologyContext, RankedTransit } from "@/lib/astro/types";

const baseCtx = (): AstrologyContext => ({
  user: { name: "T", birthTimeKnown: true, outputLanguage: "en" },
  natal: {
    sunSign: "Scorpio",
    moonSign: "Aries",
    risingSign: "Gemini",
    housesKnown: true,
    planets: [],
  },
  currentSky: { dateTimeISO: "2026-01-01T00:00:00Z", transitingPlanets: [] },
  precision: { birthTimeKnown: true, housesReliable: true, note: null },
  rankedTransits: [],
});

const transit: RankedTransit = {
  transitPlanet: "Neptune",
  transitSign: "Aries",
  transitHouse: 11,
  aspect: "conjunction",
  natalTarget: "Moon",
  natalTargetSign: "Aries",
  natalHouse: 4,
  orbDegrees: 1,
  applying: true,
  score: 64,
  scoreReasons: [],
};

describe("AstrologyFactsPanel", () => {
  it("shows transit house and natal target house when birth time is known", () => {
    const html = renderToStaticMarkup(
      <AstrologyFactsPanel context={baseCtx()} selectedTransit={transit} defaultOpen />
    );
    expect(html).toContain("Transit house");
    expect(html).toContain("Natal target house");
    expect(html).toMatch(/Transit house[\s\S]*?11/);
    expect(html).toMatch(/Natal target house[\s\S]*?4/);
  });
});
