import { describe, it, expect } from "vitest";
import { bannedPhraseCheck, formatBannedPhraseReminder } from "@/lib/lore/bannedPhraseCheck";
import type { AstroLoreReport } from "@/lib/lore/types";

function baseReport(overrides: Partial<AstroLoreReport>): AstroLoreReport {
  return {
    chapterTitle: "t",
    oneLineSummary: "t",
    astroLore: "t",
    currentChapter: "t",
    howLongThisLasts: "t",
    discernmentGuide: {
      spiralingIf: ["a", "b", "c", "d"],
      trustIntuitionIf: ["w", "x", "y", "z"],
    },
    theMove: "t",
    currentSky: "t",
    whyThisIsShowingUp: "t",
    sourceMaterial: "t",
    astrologyBreakdown: {
      transit: "t",
      natalActivation: "t",
      houseArea: null,
      aspectMeaning: "Conjunction means the two symbols sit together by degree.",
      theme: "t",
      coreQuestion: "t",
    },
    tags: ["a"],
    intensity: 5,
    precisionNote: null,
    isFallback: false,
    ...overrides,
  };
}

describe("bannedPhraseCheck", () => {
  it("returns matchedPhrases sorted unique when violations exist", () => {
    const r = baseReport({
      astroLore: "The vibe has energy and also energy here.",
      oneLineSummary: "clean",
    });
    const c = bannedPhraseCheck(r);
    expect(c.ok).toBe(false);
    if (c.ok) return;
    expect(c.matchedPhrases).toEqual(["energy"]);
    expect(c.violations.length).toBeGreaterThanOrEqual(1);
    expect(c.violations.every((v) => v.phrase === "energy")).toBe(true);
    expect(c.violations[0]?.excerpt).toContain("[energy]");
  });

  it("does not flag single-word ban inside longer tokens (word boundary)", () => {
    const r = baseReport({
      astroLore: "You reconsidered the whole thing and moved on.",
      oneLineSummary: "clean",
    });
    expect(bannedPhraseCheck(r).ok).toBe(true);
  });

  it("flags voice-artifact phrases that make the report sound generic or engine-exposed", () => {
    const r = baseReport({
      oneLineSummary: "This chapter invites you to honor your needs.",
      astroLore: "The emotional operating system is revealing hidden mechanics.",
      currentChapter: "Trust the divine timing of this healing journey.",
    });

    const c = bannedPhraseCheck(r);

    expect(c.ok).toBe(false);
    if (c.ok) return;
    expect(c.matchedPhrases).toEqual(
      expect.arrayContaining([
        "divine timing",
        "emotional operating system",
        "healing journey",
        "hidden mechanic",
        "honor your needs",
        "this chapter invites you",
      ])
    );
  });

  it("flags therapy-poetic abstraction phrases from the specific-recognition voice pass", () => {
    const r = baseReport({
      oneLineSummary: "Your public persona is fighting hidden chaos.",
      astroLore:
        "Shadows of self-doubt show up while you are walking a tightrope and trying to project confidence.",
      currentChapter: "The contrast is loud, and inner chaos wants emotional truth.",
    });

    const c = bannedPhraseCheck(r);

    expect(c.ok).toBe(false);
    if (c.ok) return;
    expect(c.matchedPhrases).toEqual(
      expect.arrayContaining([
        "emotional truth",
        "hidden chaos",
        "inner chaos",
        "project confidence",
        "public persona",
        "shadows of self-doubt",
        "the contrast is loud",
        "walking a tightrope",
      ])
    );
  });

  it("formatBannedPhraseReminder names phrases and fields", () => {
    const reminder = formatBannedPhraseReminder([
      { field: "astroLore", phrase: "journey", excerpt: "This is a [journey] now." },
      { field: "currentChapter", phrase: "alignment", excerpt: "The [alignment] is clear." },
    ]);
    expect(reminder).toContain('"journey"');
    expect(reminder).toContain('"alignment"');
    expect(reminder).toContain("astroLore");
    expect(reminder).toContain("currentChapter");
    expect(reminder).toContain("This is a [journey] now.");
    expect(reminder).toContain("The [alignment] is clear.");
    expect(reminder).toContain("Your previous response used banned phrase(s):");
  });
});
