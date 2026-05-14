import { describe, it, expect } from "vitest";
import { bodyVoiceCheck, formatBodyVoiceReminder } from "@/lib/lore/bodyVoiceCheck";
import type { AstroLoreReport } from "@/lib/lore/types";

function base(overrides: Partial<AstroLoreReport>): AstroLoreReport {
  return {
    chapterTitle: "t",
    oneLineSummary: "s",
    astroLore: "al",
    currentChapter: "cc",
    howLongThisLasts: "hl",
    discernmentGuide: {
      spiralingIf: ["s1", "s2", "s3", "s4"],
      trustIntuitionIf: ["t1", "t2", "t3", "t4"],
    },
    theMove: "mv",
    currentSky: "x",
    whyThisIsShowingUp: "w",
    sourceMaterial: "x",
    astrologyBreakdown: {
      transit: "x",
      natalActivation: "x",
      houseArea: null,
      aspectMeaning: "Conjunction means the two symbols sit together by degree.",
      theme: "t",
      coreQuestion: "cq",
    },
    tags: ["a"],
    intensity: 5,
    precisionNote: null,
    isFallback: false,
    ...overrides,
  };
}

describe("bodyVoiceCheck", () => {
  it("passes clean body fields", () => {
    expect(
      bodyVoiceCheck(
        base({
          astroLore: "You snap faster when you feel unseen.",
          currentChapter: "You are pacing before hard conversations.",
          theMove: "Pause before you send.",
          whyThisIsShowingUp: "Mars squares your Moon, so reactive feelings spike.",
          astrologyBreakdown: {
            transit: "x",
            natalActivation: "x",
            houseArea: null,
            aspectMeaning: "Conjunction means the two symbols sit together by degree.",
            theme: "t",
            coreQuestion: "cq",
          },
        })
      ).ok
    ).toBe(true);
  });

  it("fails when astroLore has vibes", () => {
    const c = bodyVoiceCheck(
      base({
        currentChapter: "ok",
        astroLore: "Weird vibes everywhere.",
        theMove: "ok",
        whyThisIsShowingUp: "ok",
        astrologyBreakdown: {
          transit: "x",
          natalActivation: "x",
          houseArea: null,
          aspectMeaning: "Conjunction means the two symbols sit together by degree.",
          theme: "t",
          coreQuestion: "cq",
        },
      })
    );
    expect(c.ok).toBe(false);
    if (c.ok) return;
    expect(c.reasons.some((r) => r.includes("astroLore"))).toBe(true);
  });

  it("formatBodyVoiceReminder mentions rewrite targets", () => {
    const t = formatBodyVoiceReminder(["currentChapter: remove"]);
    expect(t).toContain("currentChapter");
    expect(t).toContain("theMove");
    expect(t).toContain("theme");
    expect(t).toContain("coreQuestion");
  });
});
