import { describe, it, expect } from "vitest";
import {
  repetitionCheck,
  formatRepetitionReminder,
  transitLeadInFromSelected,
} from "@/lib/lore/repetitionCheck";
import type { AstroLoreReport } from "@/lib/lore/types";
import type { RankedTransit } from "@/lib/astro/types";

function minimalReport(overrides: Partial<AstroLoreReport>): AstroLoreReport {
  return {
    chapterTitle: "T",
    oneLineSummary: "S",
    astroLore: "A".repeat(80) + " unique astro tail.",
    currentChapter: "B".repeat(80) + " unique chapter tail.",
    howLongThisLasts: "C".repeat(80) + " unique how long tail.",
    discernmentGuide: {
      spiralingIf: ["spiral-a", "spiral-b", "spiral-c", "spiral-d"],
      trustIntuitionIf: ["trust-a", "trust-b", "trust-c", "trust-d"],
    },
    theMove: "Pause before you send.",
    currentSky: "Mars is in Cancer today.",
    whyThisIsShowingUp: "Mars is square your natal Moon, so reactions spike.",
    sourceMaterial: "Your natal Moon is the baseline here.",
    astrologyBreakdown: {
      transit: "Mars square Moon",
      natalActivation: "Moon in Libra",
      houseArea: null,
      aspectMeaning: "A square is friction between two needs that both feel urgent.",
      theme: "reactivity",
      coreQuestion: "Real threat or fast fuse?",
    },
    tags: ["mars"],
    intensity: 5,
    precisionNote: null,
    isFallback: false,
    ...overrides,
  };
}

const selected: RankedTransit = {
  transitPlanet: "Mars",
  transitSign: "Cancer",
  transitHouse: 3,
  aspect: "square",
  natalTarget: "Moon",
  natalTargetSign: "Libra",
  natalHouse: 7,
  orbDegrees: 2,
  applying: true,
  score: 50,
  scoreReasons: [],
};

describe("repetitionCheck", () => {
  it("passes when sections diverge", () => {
    const lead = transitLeadInFromSelected(selected);
    expect(repetitionCheck(minimalReport({}), lead).ok).toBe(true);
  });

  it("fails when astroLore and currentChapter share the same long opening", () => {
    const open = "Y".repeat(72);
    const r = minimalReport({
      astroLore: `${open} part one`,
      currentChapter: `${open} part two`,
    });
    const c = repetitionCheck(r, transitLeadInFromSelected(selected));
    expect(c.ok).toBe(false);
    if (c.ok) return;
    expect(c.reasons.length).toBeGreaterThan(0);
  });

  it("fails when the transit lead is pasted into both astroLore and currentChapter", () => {
    const lead = transitLeadInFromSelected(selected);
    const r = minimalReport({
      astroLore: `${lead} is making you twitchy.`,
      currentChapter: `${lead} keeps showing up in your reactions.`,
    });
    const c = repetitionCheck(r, lead);
    expect(c.ok).toBe(false);
    if (c.ok) return;
    expect(c.reasons.some((x) => x.includes("transit lead"))).toBe(true);
  });

  it("fails when abstract phrase is echoed across sections", () => {
    const r = minimalReport({
      astroLore: "The emotional landscape here is messy.",
      currentChapter: "Your emotional landscape shifts weekly.",
    });
    const c = repetitionCheck(r, transitLeadInFromSelected(selected));
    expect(c.ok).toBe(false);
    if (c.ok) return;
    expect(c.reasons.some((x) => x.includes("emotional landscape"))).toBe(true);
  });

  it("formatRepetitionReminder lists distinct jobs", () => {
    const t = formatRepetitionReminder(["test"]);
    expect(t).toContain("inner monologue");
    expect(t).toContain("mechanics");
  });
});
