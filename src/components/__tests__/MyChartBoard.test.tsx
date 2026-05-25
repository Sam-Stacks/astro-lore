import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MyChartBoard } from "@/components/MyChartBoard";
import type { AstrologyContext } from "@/lib/astro/types";

function context(overrides: Partial<AstrologyContext> = {}): AstrologyContext {
  return {
    user: { name: "T", birthTimeKnown: true, outputLanguage: "English" },
    natal: {
      sunSign: "Scorpio",
      moonSign: "Aries",
      risingSign: "Gemini",
      housesKnown: true,
      planets: [
        { planet: "Sun", sign: "Scorpio", house: 6, degreesInSign: 24 },
        { planet: "Moon", sign: "Aries", house: 11, degreesInSign: 3 },
        { planet: "Mercury", sign: "Sagittarius", house: 7, degreesInSign: 2 },
        { planet: "Venus", sign: "Libra", house: 5, degreesInSign: 28 },
        { planet: "Mars", sign: "Scorpio", house: 6, degreesInSign: 19 },
        { planet: "Saturn", sign: "Aquarius", house: 9, degreesInSign: 1 },
        { planet: "Pluto", sign: "Scorpio", house: 6, degreesInSign: 20 },
      ],
    },
    currentSky: { dateTimeISO: "2026-05-24T12:00:00Z", transitingPlanets: [] },
    rankedTransits: [],
    precision: { birthTimeKnown: true, housesReliable: true, note: null },
    ...overrides,
  };
}

describe("MyChartBoard", () => {
  it("renders a mobile-first natal board with expandable placement pins", () => {
    const html = renderToStaticMarkup(<MyChartBoard context={context()} />);

    expect(html).toContain("Your Chart");
    expect(html).toContain("Your fixed chart. For what’s moving today, switch to Today.");
    expect(html).not.toContain("Natal Chart Report");
    expect(html).not.toContain("the placements underneath today’s activations");
    expect(html).toContain("Big Three");
    expect(html).toContain("Sun in Scorpio");
    expect(html).toContain("Moon in Aries");
    expect(html).toContain("Gemini Rising");
    expect(html).toContain("Personal Planets");
    expect(html).toContain("Mercury in Sagittarius");
    expect(html).toContain("Loud houses");
    expect(html).toContain("Loud 6th house");
    expect(html).toContain("All placements");
    expect(html).toContain("<details");
    expect(html).toContain("Read more");
    expect(html).toContain("Close");
    expect(html).not.toContain("Open pin");
    expect(html).not.toContain("Close pin");
    expect(html).toContain("grid-cols-1");
    expect(html).toContain("min-[400px]:grid-cols-2");
    expect(html).toContain("aria-hidden=\"true\"");
    expect(html).not.toContain("stable natal source material");
    expect(html).not.toContain("simple handle");
    expect(html).not.toContain("placement indicates");
  });

  it("hides rising and houses when birth time is unknown", () => {
    const html = renderToStaticMarkup(
      <MyChartBoard
        context={context({
          user: { name: "T", birthTimeKnown: false, outputLanguage: "English" },
          natal: {
            sunSign: "Scorpio",
            moonSign: "Aries",
            risingSign: null,
            housesKnown: false,
            planets: [
              { planet: "Sun", sign: "Scorpio", house: null, degreesInSign: 24 },
              { planet: "Moon", sign: "Aries", house: null, degreesInSign: 3 },
              { planet: "Mercury", sign: "Sagittarius", house: null, degreesInSign: 2 },
            ],
          },
          precision: {
            birthTimeKnown: false,
            housesReliable: false,
            note: "Birth time is unknown.",
          },
        })}
      />
    );

    expect(html).toContain("Sun in Scorpio");
    expect(html).toContain("Moon in Aries");
    expect(html).toContain("Chart angles and houses are hidden because exact clock detail was not provided.");
    expect(html).not.toContain("Birth time is unknown.");
    expect(html).not.toContain("Rising");
    expect(html).not.toContain("Loud houses");
    expect(html).not.toContain("House</th>");
  });
});
