import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { TimingSummary } from "@/components/TimingSummary";
import type { RankedTransitTiming } from "@/lib/astro/types";

const baseTiming = (): RankedTransitTiming => ({
  orbUsed: 6,
  peakOrbUsed: 1,
  aspectAngle: 0,
  activeFrom: "2026-03-01T00:00:00Z",
  activeTo: "2027-04-15T00:00:00Z",
  exactHitDates: ["2026-06-20T00:00:00Z"],
  peakWindows: [{ start: "2026-05-26T00:00:00Z", end: "2026-07-15T00:00:00Z" }],
  isLongWave: false,
  timingConfidence: "computed",
});

describe("TimingSummary", () => {
  it("renders chapter arc when activeFrom and activeTo exist", () => {
    const html = renderToStaticMarkup(<TimingSummary timing={baseTiming()} />);
    expect(html).toContain("Chapter arc");
    expect(html).toContain("Mar 1, 2026");
    expect(html).toContain("Apr 15, 2027");
    expect(html).toContain("→");
    expect(html).toContain("More timing details");
    expect(html).toContain("<details");
    const orbIdx = html.indexOf("Orb used");
    const chapterIdx = html.indexOf("Chapter arc");
    expect(chapterIdx).toBeGreaterThanOrEqual(0);
    expect(orbIdx).toBeGreaterThan(chapterIdx);
  });

  it("renders plot points when peakWindows are provided", () => {
    const html = renderToStaticMarkup(<TimingSummary timing={baseTiming()} />);
    expect(html).toContain("Plot points");
    expect(html).toContain("May 26, 2026");
    expect(html).toContain("Jul 15, 2026");
  });

  it("renders exact hits when exactHitDates are provided", () => {
    const html = renderToStaticMarkup(<TimingSummary timing={baseTiming()} />);
    expect(html).toContain("Exact hits");
    expect(html).toContain("Jun 20, 2026");
  });

  it("shows open-ended copy when activeTo is null", () => {
    const timing: RankedTransitTiming = {
      ...baseTiming(),
      activeTo: null,
    };
    const html = renderToStaticMarkup(<TimingSummary timing={timing} />);
    expect(html).toContain("Still active beyond scan window");
  });

  it("shows long-wave note only when isLongWave is true", () => {
    const long = renderToStaticMarkup(
      <TimingSummary timing={{ ...baseTiming(), isLongWave: true }} />
    );
    expect(long).toContain("not the same intensity every day");
    expect(long).toContain("full window");

    const short = renderToStaticMarkup(
      <TimingSummary timing={{ ...baseTiming(), isLongWave: false }} />
    );
    expect(short).not.toContain("not the same intensity every day");
  });

  it("shows ephemeris scan note when timingConfidence is partial", () => {
    const html = renderToStaticMarkup(
      <TimingSummary timing={{ ...baseTiming(), timingConfidence: "partial" }} />
    );
    expect(html).toContain("estimated from available ephemeris scan");
  });
});

describe("ReportView timing wiring", () => {
  it("only mounts TimingSummary when selectedTransit.timing is present", async () => {
    const fs = await import("node:fs/promises");
    const path = await import("node:path");
    const src = await fs.readFile(path.join(process.cwd(), "src/components/ReportView.tsx"), "utf8");
    expect(src).toMatch(/selectedTransit\.timing\s*\?\s*</);
    expect(src).toMatch(/TimingSummary/);
    expect(src).toContain("How To Read This Page");
    expect(src).toContain("The Astrology Behind It");
  });
});
