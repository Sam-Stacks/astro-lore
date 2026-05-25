import { describe, expect, it } from "vitest";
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
        { planet: "Jupiter", sign: "Virgo", house: 4, degreesInSign: 12 },
        { planet: "Saturn", sign: "Aquarius", house: 9, degreesInSign: 1 },
        { planet: "Uranus", sign: "Capricorn", house: 8, degreesInSign: 11 },
        { planet: "Neptune", sign: "Capricorn", house: 8, degreesInSign: 14 },
        { planet: "Pluto", sign: "Scorpio", house: 6, degreesInSign: 20 },
      ],
    },
    currentSky: {
      dateTimeISO: "2026-05-24T12:00:00Z",
      transitingPlanets: [],
    },
    rankedTransits: [],
    precision: { birthTimeKnown: true, housesReliable: true, note: null },
    ...overrides,
  };
}

describe("deriveNatalPins", () => {
  it("creates a natal board from chart placements instead of transit report sections", () => {
    const pins = deriveNatalPins(context());

    expect(pins.map((pin) => pin.id)).toEqual(
      expect.arrayContaining([
        "big-three-sun",
        "big-three-moon",
        "big-three-rising",
        "personal-mercury",
        "personal-venus",
        "personal-mars",
        "outer-jupiter",
        "outer-saturn",
        "outer-uranus",
        "outer-neptune",
        "outer-pluto",
        "house-6",
        "house-8",
      ])
    );
    expect(pins.find((pin) => pin.id === "big-three-moon")).toMatchObject({
      title: "Moon in Aries",
      shortLabel: "Fast feelings. Zero patience for weird mixed signals.",
      group: "Big Three",
    });
    expect(pins.find((pin) => pin.id === "big-three-rising")).toMatchObject({
      title: "Gemini Rising",
      shortLabel: "People meet the quick version first.",
    });
    expect(pins.find((pin) => pin.id === "house-6")).toMatchObject({
      title: "6th house stack",
      group: "House Emphasis",
    });
  });

  it("hides rising and house pins when birth time is unknown", () => {
    const pins = deriveNatalPins(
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
            { planet: "Mercury", sign: "Sagittarius", house: null, degreesInSign: 2 },
          ],
        },
        precision: {
          birthTimeKnown: false,
          housesReliable: false,
          note: "Birth time is unknown.",
        },
      })
    );

    expect(pins.map((pin) => pin.id)).toContain("big-three-sun");
    expect(pins.map((pin) => pin.id)).toContain("big-three-moon");
    expect(pins.map((pin) => pin.id)).not.toContain("big-three-rising");
    expect(pins.some((pin) => pin.group === "House Emphasis")).toBe(false);
    expect(pins.map((pin) => pin.title).join(" ")).not.toMatch(/Rising|house/i);
  });

  it("keeps private birth data out of natal pin text", () => {
    const text = deriveNatalPins(context())
      .map((pin) => [pin.title, pin.shortLabel, pin.detailText, ...(pin.tags ?? [])].join(" "))
      .join(" ");

    expect(text).not.toMatch(/birth date|birth time|birth place|coordinates|latitude|longitude/i);
    expect(text).not.toMatch(/1991|17:29|Rahway|40\.608|-74\.277/i);
  });

  it("uses Astro Lore natal copy instead of debug placement prose", () => {
    const pins = deriveNatalPins(context());
    const text = pins.map((pin) => [pin.shortLabel, pin.detailText].join(" ")).join(" ");

    expect(pins.find((pin) => pin.id === "big-three-sun")).toMatchObject({
      shortLabel: "You clock subtext before people finish the sentence.",
    });
    expect(pins.find((pin) => pin.id === "big-three-moon")).toMatchObject({
      shortLabel: "Fast feelings. Zero patience for weird mixed signals.",
    });
    expect(pins.find((pin) => pin.id === "big-three-rising")).toMatchObject({
      shortLabel: "People meet the quick version first.",
    });
    expect(pins.find((pin) => pin.id === "personal-venus")).toMatchObject({
      shortLabel: "You can tell when the effort is not mutual.",
    });

    expect(text).toContain("This is the part of you that does not trust surface-level anything for long.");
    expect(text).toContain("This is your fast-reaction self.");
    expect(text).toContain("Fast feelings. Zero patience for weird mixed signals.");
    expect(text).toContain("You say the thing people were trying to avoid.");
    expect(text).toContain("Power lives in what you repeat.");
    expect(pins.every((pin) => pin.shortLabel.length <= 68 && !pin.shortLabel.includes("\n"))).toBe(true);
    expect(text).not.toMatch(/one piece of your stable natal source material/i);
    expect(text).not.toMatch(/simple handle/i);
    expect(text).not.toMatch(/placement indicates/i);
    expect(text).not.toMatch(/placement represents/i);
    expect(text).not.toMatch(/natal .* suggests/i);
    expect(text).not.toMatch(/the native may/i);
    expect(text).not.toMatch(/This makes the .* area more visible/i);
  });

  it("keeps generic fallback copy compressed instead of jargon-first", () => {
    const pins = deriveNatalPins(
      context({
        natal: {
          sunSign: "Leo",
          moonSign: "Taurus",
          risingSign: "Cancer",
          housesKnown: true,
          planets: [
            { planet: "Sun", sign: "Leo", house: 2, degreesInSign: 8 },
            { planet: "Moon", sign: "Taurus", house: 12, degreesInSign: 9 },
            { planet: "Mercury", sign: "Cancer", house: 1, degreesInSign: 10 },
          ],
        },
      })
    );
    const text = pins.map((pin) => [pin.shortLabel, pin.detailText].join(" ")).join(" ");

    expect(pins.find((pin) => pin.id === "big-three-sun")?.shortLabel).toBe(
      "You want to be seen without performing for scraps."
    );
    expect(text).not.toMatch(/Sun in Leo is/i);
    expect(text).not.toMatch(/Moon in Taurus is/i);
    expect(text).not.toMatch(/Mercury in Cancer is/i);
    expect(text).not.toMatch(/placement indicates|placement represents|natal .* suggests/i);
  });
});
