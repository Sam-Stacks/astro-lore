import { describe, it, expect } from "vitest";
import { timingCardHowLongInstruction } from "@/lib/lore/timingCardInstruction";
import type { RankedTransitTiming } from "@/lib/astro/types";

function tm(partial: Partial<RankedTransitTiming>): RankedTransitTiming {
  return {
    orbUsed: 1,
    peakOrbUsed: 1,
    aspectAngle: 0,
    activeFrom: "2026-05-01T00:00:00Z",
    activeTo: "2026-09-15T00:00:00Z",
    exactHitDates: [],
    peakWindows: null,
    isLongWave: true,
    timingConfidence: "computed",
    ...partial,
  };
}

describe("timingCardHowLongInstruction", () => {
  it("chapter arc only when no peaks and no exact hits", () => {
    const s = timingCardHowLongInstruction(tm({ exactHitDates: [], peakWindows: null }));
    expect(s).toBe("Use the Timing card under this section for the chapter arc.");
    expect(s).not.toContain("plot points");
    expect(s).not.toContain("exact-hit");
  });

  it("arc + plot points when peakWindows exist but no exact hits", () => {
    const s = timingCardHowLongInstruction(
      tm({
        exactHitDates: [],
        peakWindows: [{ start: "2026-06-01T00:00:00Z", end: "2026-06-15T00:00:00Z" }],
      })
    );
    expect(s).toBe("Use the Timing card under this section for the chapter arc and plot points.");
    expect(s).not.toContain("exact-hit");
  });

  it("arc + exact-hit dates when exact hits exist but no peaks", () => {
    const s = timingCardHowLongInstruction(
      tm({
        exactHitDates: ["2026-07-01T00:00:00Z"],
        peakWindows: null,
      })
    );
    expect(s).toBe("Use the Timing card under this section for the chapter arc and exact-hit dates.");
    expect(s).not.toContain("plot points");
  });

  it("full wording when both peaks and exact hits exist", () => {
    const s = timingCardHowLongInstruction(
      tm({
        exactHitDates: ["2026-07-01T00:00:00Z"],
        peakWindows: [{ start: "2026-06-01T00:00:00Z", end: "2026-06-15T00:00:00Z" }],
      })
    );
    expect(s).toBe(
      "Use the Timing card under this section for the chapter arc, plot points, and exact-hit dates."
    );
  });

  it("returns null when timing is absent", () => {
    expect(timingCardHowLongInstruction(null)).toBeNull();
    expect(timingCardHowLongInstruction(undefined)).toBeNull();
  });
});
