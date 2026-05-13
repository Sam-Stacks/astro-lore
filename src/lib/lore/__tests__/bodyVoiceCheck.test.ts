import { describe, it, expect } from "vitest";
import { bodyVoiceCheck, formatBodyVoiceReminder } from "@/lib/lore/bodyVoiceCheck";
import type { AstroLoreReport } from "@/lib/lore/types";

function base(overrides: Partial<AstroLoreReport>): AstroLoreReport {
  return {
    chapterTitle: "t",
    oneLineSummary: "s",
    sourceMaterial: "x",
    currentSky: "x",
    currentChapter: "cc",
    astroLore: "al",
    whyThisIsShowingUp: "w",
    astrologyBreakdown: {
      transit: "x",
      natalActivation: "x",
      houseArea: null,
      aspectMeaning: "am",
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
          currentChapter: "You are pacing before hard conversations.",
          astroLore: "You snap faster when you feel unseen.",
          whyThisIsShowingUp: "Mars squares your Moon, so reactive feelings spike.",
          astrologyBreakdown: {
            transit: "x",
            natalActivation: "x",
            houseArea: null,
            aspectMeaning: "A square is friction between two needs.",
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
        whyThisIsShowingUp: "ok",
        astrologyBreakdown: {
          transit: "x",
          natalActivation: "x",
          houseArea: null,
          aspectMeaning: "ok",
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
    expect(t).toContain("aspectMeaning");
  });
});
