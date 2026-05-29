import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import Home from "@/app/page";

describe("Home landing copy", () => {
  it("frames Astro Lore as chart-first instead of transit-first", () => {
    const html = renderToStaticMarkup(<Home />);

    expect(html).toContain("Your birth chart, translated.");
    expect(html).toContain("Build your chart first. Then check what today is activating.");
    expect(html).toContain("Start with your birth sky");
    expect(html).toContain("Name, date, time, and place — just enough to build your chart.");
    expect(html).toContain("Build my chart");
    expect(html).toContain("lumen-app-bg");
    expect(html).toContain("lumen-chrome-text");
    expect(html).toContain("lumen-paper");
    expect(html).toContain("lumen-sticker-button");

    expect(html).not.toContain("One transit at a time");
    expect(html).not.toContain("Read my chapter");
    expect(html).not.toContain("Get your chapter");
    expect(html.toLowerCase()).not.toContain("chapter");
  });
});
