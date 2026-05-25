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
      astroLore: "Please lean into this and lean into the shift.",
      oneLineSummary: "clean",
    });
    const c = bannedPhraseCheck(r);
    expect(c.ok).toBe(false);
    if (c.ok) return;
    expect(c.matchedPhrases).toEqual(["lean into"]);
    expect(c.violations.length).toBeGreaterThanOrEqual(1);
    expect(c.violations.every((v) => v.phrase === "lean into")).toBe(true);
    expect(c.violations[0]?.excerpt).toContain("[lean into]");
  });

  it("does not hard-fail mild style drift terms that should stay soft", () => {
    const r = baseReport({
      astroLore: "The energy changes once the journey gets specific.",
      whyThisIsShowingUp: "The alignment is not elegant, but the behavior is clear.",
    });

    expect(bannedPhraseCheck(r).ok).toBe(true);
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

  it("formatBannedPhraseReminder names phrases and fields", () => {
    const reminder = formatBannedPhraseReminder([
      { field: "astroLore", phrase: "lean into", excerpt: "Please [lean into] this." },
      { field: "currentChapter", phrase: "divine timing", excerpt: "Trust the [divine timing]." },
    ]);
    expect(reminder).toContain('"lean into"');
    expect(reminder).toContain('"divine timing"');
    expect(reminder).toContain("astroLore");
    expect(reminder).toContain("currentChapter");
    expect(reminder).toContain("Please [lean into] this.");
    expect(reminder).toContain("Trust the [divine timing].");
    expect(reminder).toContain("Your previous response used banned phrase(s):");
  });
});
