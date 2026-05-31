import { describe, expect, it } from "vitest";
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
    expect(html).toContain("FullNatalReport");
    expect(html).toContain("FullTransitReport");
    expect(html).toContain("Timing");
    expect(html).toContain("Safety / privacy");
    expect(html).toContain("Run engine inspection");
  });

  it("does not link the internal workbench from the public app", () => {
    const html = renderToStaticMarkup(<Home />);

    expect(html).not.toContain("/dev/engine");
    expect(html).not.toContain("Engine workbench");
  });
});
