import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import {
  buildNatalCardImageSvg,
  buildNatalCardShareText,
  MyChartBoard,
  natalCardCopyAriaLabel,
  natalCardCopyButtonLabel,
} from "@/components/MyChartBoard";
import type { AstrologyContext } from "@/lib/astro/types";
import { deriveNatalPins } from "@/lib/lore/deriveNatalPins";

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
        { planet: "Jupiter", sign: "Virgo", house: 4, degreesInSign: 11 },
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
    expect(html).toContain('data-lumen-screen="your-chart"');
    expect(html).toContain("lumen-chart-screen");
    expect(html).toContain("lumen-identity-card");
    expect(html).toContain("lumen-placement-card");
    expect(html).toContain("lumen-glyph-coin");
    expect(html).toContain("lumen-placement-list-card");
    expect(html).toContain("lumen-copy-control");
    expect(html).toContain("lumen-read-control");
    expect(html).not.toContain(">My Chart<");
    expect(html).not.toContain(">mc<");
    expect(html).not.toContain(">chart</span>");
    expect(html).not.toContain("Natal Chart Report");
    expect(html).not.toContain("the placements underneath today’s activations");
    expect(html).toContain("Your sky, in one frame");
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
    expect(html).toContain("Copy");
    expect(html).toContain("aria-label=\"Copy card text for Moon in Aries\"");
    expect(html).toContain("data-card-copy=\"closed\"");
    expect(html).toContain("lumen-glyph-water");
    expect(html).toContain("lumen-glyph-fire");
    expect(html).toContain("lumen-glyph-earth");
    expect(html).toContain("lumen-glyph-air");
    expect(html).toContain("lumen-accent-water");
    expect(html).toContain("lumen-accent-fire");
    expect(html).toContain("lumen-accent-earth");
    expect(html).toContain("lumen-accent-air");
    expect(html).not.toContain("Open pin");
    expect(html).not.toContain("Close pin");
    expect(html).toContain("lumen-placement-feed");
    expect(html).toContain("aria-hidden=\"true\"");
    expect(html).not.toContain("stable natal source material");
    expect(html).not.toContain("simple handle");
    expect(html).not.toContain("placement indicates");
  });

  it("keeps copy visible on closed card faces outside disclosure controls", () => {
    const html = renderToStaticMarkup(<MyChartBoard context={context()} />);
    const pins = deriveNatalPins(context());
    const copyButtons = html.match(/data-card-copy="closed"/g) ?? [];
    const imageButtons = html.match(/data-card-image="closed"/g) ?? [];
    const firstCopy = html.indexOf('data-card-copy="closed"');
    const firstImage = html.indexOf('data-card-image="closed"');
    const firstDetails = html.indexOf("<details");
    const firstSummary = html.indexOf("<summary");

    expect(copyButtons).toHaveLength(pins.length);
    expect(imageButtons).toHaveLength(pins.length);
    expect(firstCopy).toBeGreaterThan(-1);
    expect(firstImage).toBeGreaterThan(-1);
    expect(firstCopy).toBeLessThan(firstDetails);
    expect(firstCopy).toBeLessThan(firstSummary);
    expect(firstImage).toBeLessThan(firstDetails);
    expect(firstImage).toBeLessThan(firstSummary);
    expect(html).toContain("aria-label=\"Save card image for Moon in Aries\"");
  });

  it("builds compact public-safe share text for a natal card", () => {
    const moon = deriveNatalPins(context()).find((pin) => pin.title === "Moon in Aries");
    expect(moon).toBeDefined();

    const text = buildNatalCardShareText(moon!);

    expect(text).toBe(
      [
        "Astro Lore",
        "",
        "Moon in Aries",
        "Fast feelings. Zero patience for weird mixed signals.",
        "",
        "11th house",
        "https://astro-lore.onrender.com",
      ].join("\n")
    );
    expect(text).not.toMatch(/birth date|birth time|birth place|coordinates|full natal|2001|03:14|Exampleville|12\.345|-67\.89/i);
  });

  it("builds a story-safe SVG image for a natal card", () => {
    const moon = deriveNatalPins(context()).find((pin) => pin.title === "Moon in Aries");
    expect(moon).toBeDefined();

    const svg = buildNatalCardImageSvg(moon!);

    expect(svg).toContain("<svg");
    expect(svg).toContain("Astro Lore");
    expect(svg).toContain("Moon in Aries");
    expect(svg).toContain("Fast feelings. Zero patience for weird mixed signals.");
    expect(svg).toContain("11th house");
    expect(svg).toContain("astro-lore.onrender.com");
    expect(svg).not.toMatch(/birth date|birth time|birth place|coordinates|full natal|2001|03:14|Exampleville|12\.345|-67\.89/i);
  });

  it("uses short success and failure feedback labels for card copy", () => {
    const moon = deriveNatalPins(context()).find((pin) => pin.title === "Moon in Aries")!;

    expect(natalCardCopyButtonLabel("idle")).toBe("Copy");
    expect(natalCardCopyButtonLabel("copied")).toBe("Copied");
    expect(natalCardCopyButtonLabel("unavailable")).toBe("Copy failed");
    expect(natalCardCopyAriaLabel(moon, "idle")).toBe("Copy card text for Moon in Aries");
    expect(natalCardCopyAriaLabel(moon, "copied")).toBe("Copied card text for Moon in Aries");
    expect(natalCardCopyAriaLabel(moon, "unavailable")).toBe("Copy failed for Moon in Aries");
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

    const sun = deriveNatalPins(
      context({
        user: { name: "T", birthTimeKnown: false, outputLanguage: "English" },
        natal: {
          sunSign: "Scorpio",
          moonSign: "Aries",
          risingSign: null,
          housesKnown: false,
          planets: [
            { planet: "Sun", sign: "Scorpio", house: null, degreesInSign: 24 },
            { planet: "Moon", sign: "Aries", house: null, degreesInSign: 3 },
          ],
        },
        precision: {
          birthTimeKnown: false,
          housesReliable: false,
          note: "Birth time is unknown.",
        },
      })
    ).find((pin) => pin.title === "Sun in Scorpio");
    expect(buildNatalCardShareText(sun!)).not.toMatch(/Rising|house|birth time|birth place|coordinates/i);
    expect(buildNatalCardImageSvg(sun!)).not.toMatch(/Rising|house|birth time|birth place|coordinates/i);
  });
});
