import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { NatalSourcePanel } from "@/components/NatalSourcePanel";
import type { AstrologyContext } from "@/lib/astro/types";

function baseContext(overrides: Partial<AstrologyContext> = {}): AstrologyContext {
  return {
    user: { name: "T", birthTimeKnown: true, outputLanguage: "English" },
    natal: {
      sunSign: "Scorpio",
      moonSign: "Pisces",
      risingSign: "Scorpio",
      housesKnown: true,
      planets: [
        { planet: "Sun", sign: "Scorpio", house: 1, degreesInSign: 11 },
        { planet: "Moon", sign: "Pisces", house: 5, degreesInSign: 19 },
      ],
    },
    currentSky: { dateTimeISO: "2026-05-20T00:00:00Z", transitingPlanets: [] },
    rankedTransits: [],
    precision: { birthTimeKnown: true, housesReliable: true, note: null },
    ...overrides,
  };
}

describe("NatalSourcePanel", () => {
  it("shows the big three and keeps the full placement table collapsed", () => {
    const html = renderToStaticMarkup(<NatalSourcePanel context={baseContext()} />);
    expect(html).toContain("Your natal snapshot");
    expect(html).toContain("Sun");
    expect(html).toContain("Moon");
    expect(html).toContain("Rising");
    expect(html).toContain("View full natal placements");
    expect(html).toContain("<details");
    expect(html).not.toContain("<details open");
  });

  it("hides rising and house column when birth time is unknown", () => {
    const html = renderToStaticMarkup(
      <NatalSourcePanel
        context={baseContext({
          natal: {
            sunSign: "Scorpio",
            moonSign: "Pisces",
            risingSign: null,
            housesKnown: false,
            planets: [{ planet: "Sun", sign: "Scorpio", house: null }],
          },
          precision: {
            birthTimeKnown: false,
            housesReliable: false,
            note: "Birth time is unknown.",
          },
        })}
      />
    );
    expect(html).not.toContain("Rising");
    expect(html).not.toContain("<th class=\"py-2 pr-3 font-medium\">House</th>");
    expect(html).toContain("Birth time is unknown.");
  });
});
