import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import {
  buildNatalCardImageSvg,
  buildNatalCardShareText,
  MyChartBoard,
  natalCardCopyAriaLabel,
  natalCardCopyButtonLabel,
  natalCardImageButtonLabel,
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

    expect(html).not.toContain("You, mapped");
    expect(html).not.toContain("Your Chart");
    expect(html).not.toContain("Your fixed chart. For what’s moving today, switch to Today.");
    expect(html).not.toContain("natal board");
    expect(html).toContain('data-comet-screen="your-chart"');
    expect(html).toContain("comet-chart-board");
    expect(html).toContain("comet-big-three-hero");
    expect(html).toContain("comet-placement-card");
    expect(html).toContain("comet-starburst");
    expect(html).toContain("comet-chip");
    expect(html).toContain("comet-script-hook");
    expect(html).toContain("comet-placement-row-list");
    expect(html).toContain("comet-copy-control");
    expect(html).toContain("comet-image-control");
    expect(html).toContain("lumen-read-control");
    expect(html).not.toContain(">My Chart<");
    expect(html).not.toContain(">mc<");
    expect(html).not.toContain(">chart</span>");
    expect(html).not.toContain("Natal Chart Report");
    expect(html).not.toContain("the placements underneath today’s activations");
    expect(html).not.toContain("Your sky, in one frame");
    expect(html).not.toContain("the whole picture");
    expect(html).toContain("Your Big Three");
    expect(html).toContain("You lead in undercurrents, feel fast, and meet people through curiosity.");
    expect(html).not.toContain(">Big 3</span>");
    expect(html).not.toContain("lumen-burst-badge");
    expect(html).toContain("Sun · Scorpio");
    expect(html).toContain("Clocks subtext fast.");
    expect(html).toContain("Moon · Aries");
    expect(html).toContain("Feelings arrive fast.");
    expect(html).toContain("Rising · Gemini");
    expect(html).toContain("Quick first read.");
    expect(html).toContain(">ASC</span>");
    expect(html).not.toContain(">AC</span>");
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
    expect(html).toContain("comet-starburst-water");
    expect(html).toContain("comet-starburst-fire");
    expect(html).toContain("comet-starburst-earth");
    expect(html).toContain("comet-starburst-air");
    expect(html).toContain("comet-accent-water");
    expect(html).toContain("comet-accent-fire");
    expect(html).toContain("comet-accent-earth");
    expect(html).toContain("comet-accent-air");
    expect(html).not.toContain("Open pin");
    expect(html).not.toContain("Close pin");
    expect(html).toContain("lumen-placement-feed");
    expect(html).toContain("aria-hidden=\"true\"");
    expect(html).not.toContain("stable natal source material");
    expect(html).not.toContain("simple handle");
    expect(html).not.toContain("placement indicates");
    expect(html).not.toContain("visible big three cards");
  });

  it("leads placement cards with the hook before the placement receipt", () => {
    const html = renderToStaticMarkup(<MyChartBoard context={context()} />);
    const sunHook = html.indexOf("You clock subtext before people finish the sentence.");
    const sunReceipt = html.indexOf("Sun in Scorpio");

    expect(sunHook).toBeGreaterThan(-1);
    expect(sunReceipt).toBeGreaterThan(-1);
    expect(sunHook).toBeLessThan(sunReceipt);
  });

  it("does not clamp Big Three meaning rows", () => {
    const css = readFileSync("src/app/globals.css", "utf8");
    const match = css.match(/\.lumen-big-three-hook\s*{(?<body>[^}]+)}/);
    const strip = css.match(/\.lumen-glyph-strip\s*{(?<body>[^}]+)}/);

    expect(match?.groups?.body).toBeDefined();
    expect(match!.groups!.body).not.toContain("-webkit-line-clamp");
    expect(match!.groups!.body).not.toContain("text-overflow");
    expect(match!.groups!.body).not.toContain("white-space: nowrap");
    expect(strip?.groups?.body).toBeDefined();
    expect(strip!.groups!.body).not.toContain("repeat(3");
  });

  it("uses real context data instead of the Comet fixture chart", () => {
    const alternate = context({
      natal: {
        sunSign: "Cancer",
        moonSign: "Scorpio",
        risingSign: "Aries",
        housesKnown: true,
        planets: [
          { planet: "Sun", sign: "Cancer", house: 4, degreesInSign: 12 },
          { planet: "Moon", sign: "Scorpio", house: 8, degreesInSign: 21 },
          { planet: "Mercury", sign: "Cancer", house: 4, degreesInSign: 4 },
          { planet: "Venus", sign: "Leo", house: 5, degreesInSign: 15 },
          { planet: "Mars", sign: "Gemini", house: 3, degreesInSign: 9 },
        ],
      },
    });
    const html = renderToStaticMarkup(<MyChartBoard context={alternate} />);

    expect(html).toContain("Sun in Cancer");
    expect(html).toContain("Moon in Scorpio");
    expect(html).toContain("Aries Rising");
    expect(html).toContain("Loud 4th house");
    expect(html).not.toContain("Sun in Scorpio");
    expect(html).not.toContain("Moon in Aries");
    expect(html).not.toContain("Gemini Rising");
  });

  it("keeps copy visible on closed card faces outside disclosure controls", () => {
    const html = renderToStaticMarkup(<MyChartBoard context={context()} />);
    const pins = deriveNatalPins(context());
    const copyButtons = html.match(/data-card-copy="closed"/g) ?? [];
    const imageButtons = html.match(/data-card-image="closed"/g) ?? [];
    const actionRows = html.match(/data-card-actions="footer"/g) ?? [];
    const firstActionRow = html.indexOf('data-card-actions="footer"');
    const firstCopy = html.indexOf('data-card-copy="closed"');
    const firstImage = html.indexOf('data-card-image="closed"');
    const firstSummary = html.indexOf("<summary");

    expect(copyButtons).toHaveLength(pins.length);
    expect(imageButtons).toHaveLength(pins.length);
    expect(actionRows).toHaveLength(pins.length);
    expect(firstCopy).toBeGreaterThan(-1);
    expect(firstImage).toBeGreaterThan(-1);
    expect(firstActionRow).toBeGreaterThan(firstSummary);
    expect(firstCopy).toBeGreaterThan(firstSummary);
    expect(firstImage).toBeGreaterThan(firstSummary);
    expect(html).toContain("aria-label=\"Save card image for Moon in Aries\"");
    expect(html).toContain("Save image");
  });

  it("uses the actual house number as the loud-house card mark", () => {
    const html = renderToStaticMarkup(<MyChartBoard context={context()} />);

    expect(html).toContain('data-house-mark="6"');
    expect(html).toContain("Loud 6th house");
    expect(html).not.toContain(">H</span>");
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
    expect(natalCardImageButtonLabel("idle")).toBe("Save image");
    expect(natalCardImageButtonLabel("saved")).toBe("Saved");
    expect(natalCardImageButtonLabel("unavailable")).toBe("Save failed");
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
    expect(html).not.toContain("data-house-mark");
  });
});
