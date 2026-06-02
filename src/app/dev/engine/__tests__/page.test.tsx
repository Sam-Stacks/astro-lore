import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import Home from "@/app/page";
import { EngineWorkbenchClient } from "@/app/dev/engine/EngineWorkbenchClient";
import { isEngineWorkbenchEnabled } from "@/lib/engine/workbenchAccess";

describe("internal engine workbench", () => {
  it("is enabled in development and test but disabled in production", () => {
    expect(isEngineWorkbenchEnabled("development")).toBe(true);
    expect(isEngineWorkbenchEnabled("test")).toBe(true);
    expect(isEngineWorkbenchEnabled("production")).toBe(false);
  });

  it("renders the development workbench shell and engine panels", () => {
    const html = renderToStaticMarkup(<EngineWorkbenchClient />);

    expect(html).toContain("Engine workbench");
    expect(html).toContain("Input");
    expect(html).toContain("Chart facts");
    expect(html).toContain("Adapter-backed FullNatalReport");
    expect(html).toContain("Native FullNatalReport");
    expect(html).toContain("Native vs adapter natal comparison");
    expect(html).toContain("Adapter-backed FullTransitReport");
    expect(html).toContain("Native FullTransitReport");
    expect(html).toContain("Native vs adapter transit comparison");
    expect(html).toContain("Timing");
    expect(html).toContain("Safety / privacy");
    expect(html).toContain("Run engine inspection");
  });

  it("does not link the internal workbench from the public app", () => {
    const html = renderToStaticMarkup(<Home />);

    expect(html).not.toContain("/dev/engine");
    expect(html).not.toContain("Engine workbench");
  });

  it("uses future-facing report builders instead of direct current adapters", () => {
    const source = readFileSync(
      join(process.cwd(), "src/app/dev/engine/EngineWorkbenchClient.tsx"),
      "utf8"
    );

    expect(source).toContain("@/lib/engine/reports/buildFullNatalReport");
    expect(source).toContain("@/lib/engine/reports/buildFullTransitReport");
    expect(source).toContain('source: "adapter"');
    expect(source).toContain('source: "native"');
    expect(source).not.toContain("@/lib/engine/adapters/currentNatalReportAdapter");
    expect(source).not.toContain("@/lib/engine/adapters/currentTransitReportAdapter");
  });

  it("renders a native natal comparison summary in the workbench shell", () => {
    const html = renderToStaticMarkup(<EngineWorkbenchClient />);

    expect(html).toContain("Native vs adapter natal comparison");
    expect(html).toContain("chartFactsIdMatches");
    expect(html).toContain("placementCount");
    expect(html).toContain("loudHouseCount");
    expect(html).toContain("shareLineCount");
    expect(html).toContain("safetyFlags");
    expect(html).toContain("styleProfiles");
  });

  it("renders a native transit comparison summary in the workbench shell", () => {
    const html = renderToStaticMarkup(<EngineWorkbenchClient />);

    expect(html).toContain("Native vs adapter transit comparison");
    expect(html).toContain("selectedTransitKey");
    expect(html).toContain("featuredInfluence");
    expect(html).toContain("shortTermInfluences");
    expect(html).toContain("longTermInfluences");
    expect(html).toContain("shareLines");
    expect(html).toContain("safetyFlags");
    expect(html).toContain("styleProfiles");
  });
});
