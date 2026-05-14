import { describe, it, expect } from "vitest";
import { headlineVoiceCheck, formatHeadlineVoiceReminder } from "@/lib/lore/headlineVoiceCheck";
import type { AstroLoreReport } from "@/lib/lore/types";

function minimalReport(overrides: Partial<AstroLoreReport>): AstroLoreReport {
  return {
    chapterTitle: "T",
    oneLineSummary: "S",
    astroLore: "x",
    currentChapter: "x",
    howLongThisLasts: "x",
    discernmentGuide: {
      spiralingIf: ["a", "b", "c", "d"],
      trustIntuitionIf: ["w", "x", "y", "z"],
    },
    theMove: "x",
    currentSky: "x",
    whyThisIsShowingUp: "x",
    sourceMaterial: "x",
    astrologyBreakdown: {
      transit: "x",
      natalActivation: "x",
      houseArea: null,
      aspectMeaning: "Conjunction means the two symbols sit together by degree.",
      theme: "x",
      coreQuestion: "x",
    },
    tags: ["a"],
    intensity: 5,
    precisionNote: null,
    isFallback: false,
    ...overrides,
  };
}

describe("headlineVoiceCheck", () => {
  it("passes clean headline and summary", () => {
    const r = minimalReport({
      chapterTitle: "The Friendship Fog Chapter",
      oneLineSummary: "Neptune conjunct your Moon is blurring how you read the group chat.",
    });
    expect(headlineVoiceCheck(r).ok).toBe(true);
  });

  it("fails chapterTitle with be like", () => {
    const r = minimalReport({
      chapterTitle: "Neptune in Aries be like: chaos",
      oneLineSummary: "Fine line here.",
    });
    const c = headlineVoiceCheck(r);
    expect(c.ok).toBe(false);
    if (c.ok) return;
    expect(c.reasons.some((x) => x.includes("be like"))).toBe(true);
  });

  it("fails oneLineSummary with be like", () => {
    const r = minimalReport({
      chapterTitle: "Ok",
      oneLineSummary: "Mars in Leo be like: yelling at the group chat.",
    });
    expect(headlineVoiceCheck(r).ok).toBe(false);
  });

  it("fails oneLineSummary with things get intense", () => {
    const r = minimalReport({
      chapterTitle: "Ok",
      oneLineSummary: "When things get intense you spiral.",
    });
    expect(headlineVoiceCheck(r).ok).toBe(false);
  });

  it("fails oneLineSummary with this transit indicates", () => {
    const r = minimalReport({
      chapterTitle: "Ok",
      oneLineSummary: "This transit indicates you will feel emotional.",
    });
    expect(headlineVoiceCheck(r).ok).toBe(false);
  });

  it("formatHeadlineVoiceReminder includes reasons", () => {
    const t = formatHeadlineVoiceReminder(['chapterTitle must not contain "vibes".']);
    expect(t).toContain("vibes");
    expect(t).toContain("TikTok");
  });
});
