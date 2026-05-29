import { afterEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import {
  buildShareText,
  copyShareText,
  copyShareTextToClipboard,
  ShareChapterCard,
} from "@/components/ShareChapterCard";
import type { AstroLoreReport } from "@/lib/lore/types";
import type { RankedTransit } from "@/lib/astro/types";

const report: AstroLoreReport = {
  chapterTitle: "The Friendship Fog Chapter",
  oneLineSummary:
    "Neptune conjunct your Moon is making belonging, emotional safety, and group dynamics harder to read.",
  astroLore: "A scene.",
  currentChapter: "Current chapter.",
  howLongThisLasts: "This is a longer chapter.",
  discernmentGuide: { spiralingIf: [], trustIntuitionIf: [] },
  theMove: "Ask one clean question.",
  currentSky: "Current sky.",
  whyThisIsShowingUp: "Why.",
  sourceMaterial: "Source.",
  astrologyBreakdown: {
    transit: "Neptune conjunct natal Moon",
    natalActivation: "Moon in Aries",
    houseArea: "4th house",
    aspectMeaning: "Conjunction stacks the symbols together.",
    theme: "Belonging fog.",
    coreQuestion: "Is this signal or static?",
  },
  tags: ["Neptune", "Conjunction", "Moon"],
  intensity: 8,
  precisionNote: null,
  isFallback: false,
};

const transit: RankedTransit = {
  transitPlanet: "Neptune",
  transitSign: "Aries",
  transitHouse: 11,
  aspect: "conjunction",
  natalTarget: "Moon",
  natalTargetSign: "Aries",
  natalHouse: 4,
  orbDegrees: 1,
  applying: true,
  score: 64,
  scoreReasons: [],
  timing: {
    orbUsed: 6,
    peakOrbUsed: 1,
    aspectAngle: 0,
    activeFrom: "2026-01-30T12:00:00Z",
    activeTo: "2026-08-24T12:00:00Z",
    exactHitDates: [],
    peakWindows: null,
    isLongWave: true,
    timingConfidence: "computed",
  },
};

describe("ShareChapterCard", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("builds public-safe share text without birth data or raw chart details", () => {
    const text = buildShareText({
      report,
      selectedTransit: transit,
      guideText: "Use today for one clean question, not a final verdict.",
      timingLabel: "long arc until April",
    });

    expect(text).toContain("Astro Lore");
    expect(text).toContain("Use today for one clean question, not a final verdict.");
    expect(text).toContain("Transit: Neptune meets your Moon");
    expect(text).toContain("Timing: long arc until April");
    expect(text).not.toContain("Intensity");
    expect(text).not.toContain("Jan 30, 2026 - Aug 24, 2026");
    expect(text).toContain("astro-lore.onrender.com");
    expect(text).not.toMatch(/birth date|birth time|birth place|Exampleville|2001|03:14|12\.345|-67\.89/i);
    expect(text).not.toContain("Moon in Aries");
    expect(text).not.toContain("4th house");
  });

  it("renders a compact screenshot-friendly card with a copy action", () => {
    const html = renderToStaticMarkup(
      <ShareChapterCard
        report={report}
        selectedTransit={transit}
        guideText="Use today for one clean question, not a final verdict."
        timingLabel="long arc until April"
      />
    );

    expect(html).toContain("Share");
    expect(html).toContain("Use today for one clean question, not a final verdict.");
    expect(html).toContain("Neptune meets your Moon");
    expect(html).toContain("long arc until April");
    expect(html).toContain("lumen-share-preview-readable");
    expect(html).toContain("lumen-share-chip");
    expect(html).not.toContain("Intensity 8/10");
    expect(html).not.toContain("Jan 30, 2026 - Aug 24, 2026");
    expect(html).toContain("Copy share text");
    expect(html).not.toMatch(/birth date|birth time|birth place|Exampleville|2001|03:14|12\.345|-67\.89/i);
  });

  it("writes exactly the compact share text to navigator.clipboard", async () => {
    const text = buildShareText({ report, selectedTransit: transit });
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });

    await expect(copyShareTextToClipboard(text)).resolves.toBe(true);

    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText).toHaveBeenCalledWith(text);
    expect(writeText.mock.calls[0]?.[0]).not.toContain(report.astroLore);
    expect(writeText.mock.calls[0]?.[0]).not.toContain("Moon in Aries");
    expect(writeText.mock.calls[0]?.[0]).not.toContain("4th house");
  });

  it("reports which copy method succeeded without exposing share text", async () => {
    const text = buildShareText({ report, selectedTransit: transit });
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });

    await expect(copyShareText(text)).resolves.toEqual({
      method: "clipboard",
      success: true,
    });

    expect(writeText).toHaveBeenCalledWith(text);
  });

  it("falls back to a hidden textarea when navigator.clipboard is unavailable", async () => {
    const text = buildShareText({ report, selectedTransit: transit });
    const textarea = {
      value: "",
      style: {} as Record<string, string>,
      setAttribute: vi.fn(),
      select: vi.fn(),
    };
    const appendChild = vi.fn();
    const removeChild = vi.fn();
    const execCommand = vi.fn().mockReturnValue(true);
    vi.stubGlobal("navigator", {});
    vi.stubGlobal("document", {
      createElement: vi.fn(() => textarea),
      body: { appendChild, removeChild },
      execCommand,
    });

    await expect(copyShareTextToClipboard(text)).resolves.toBe(true);

    expect(textarea.value).toBe(text);
    expect(textarea.select).toHaveBeenCalledTimes(1);
    expect(execCommand).toHaveBeenCalledWith("copy");
    expect(appendChild).toHaveBeenCalledWith(textarea);
    expect(removeChild).toHaveBeenCalledWith(textarea);
  });
});
