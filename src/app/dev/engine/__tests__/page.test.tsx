import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import Home from "@/app/page";
import {
  compareChartFactsIdentity,
  EngineWorkbenchClient,
  formatWorkbenchScoreReasons,
  orderReportPathPanels,
} from "@/app/dev/engine/EngineWorkbenchClient";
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

  it("renders a preferred report path toggle in the workbench shell", () => {
    const html = renderToStaticMarkup(<EngineWorkbenchClient />);

    expect(html).toContain("Preferred report path");
    expect(html).toContain("Adapter-backed");
    expect(html).toContain("Native");
  });

  it("defaults to native reports first in the workbench", () => {
    const html = renderToStaticMarkup(<EngineWorkbenchClient />);

    expect(html.indexOf("Native FullNatalReport")).toBeLessThan(
      html.indexOf("Adapter-backed FullNatalReport")
    );
    expect(html.indexOf("Native FullTransitReport")).toBeLessThan(
      html.indexOf("Adapter-backed FullTransitReport")
    );
  });

  it("can order adapter-backed reports first when adapter-backed is selected internally", () => {
    const [firstNatal, secondNatal] = orderReportPathPanels("adapter", {
      adapterBacked: { title: "Adapter-backed FullNatalReport", value: null },
      native: { title: "Native FullNatalReport", value: null },
    });
    const [firstTransit, secondTransit] = orderReportPathPanels("adapter", {
      adapterBacked: { title: "Adapter-backed FullTransitReport", value: null },
      native: { title: "Native FullTransitReport", value: null },
    });

    expect(firstNatal.title).toBe("Adapter-backed FullNatalReport");
    expect(secondNatal.title).toBe("Native FullNatalReport");
    expect(firstTransit.title).toBe("Adapter-backed FullTransitReport");
    expect(secondTransit.title).toBe("Native FullTransitReport");
  });

  it("can order native reports first when native is selected internally", () => {
    const [firstNatal, secondNatal] = orderReportPathPanels("native", {
      adapterBacked: { title: "Adapter-backed FullNatalReport", value: null },
      native: { title: "Native FullNatalReport", value: null },
    });
    const [firstTransit, secondTransit] = orderReportPathPanels("native", {
      adapterBacked: { title: "Adapter-backed FullTransitReport", value: null },
      native: { title: "Native FullTransitReport", value: null },
    });

    expect(firstNatal.title).toBe("Native FullNatalReport");
    expect(secondNatal.title).toBe("Adapter-backed FullNatalReport");
    expect(firstTransit.title).toBe("Native FullTransitReport");
    expect(secondTransit.title).toBe("Adapter-backed FullTransitReport");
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
    expect(source).toContain("chartFactsId: chart.body.chartFactsHash");
    expect(source).toContain('source: "adapter"');
    expect(source).toContain('source: "native"');
    expect(source).not.toContain("@/lib/engine/adapters/currentNatalReportAdapter");
    expect(source).not.toContain("@/lib/engine/adapters/currentTransitReportAdapter");
  });

  it("renders a native natal comparison summary in the workbench shell", () => {
    const html = renderToStaticMarkup(<EngineWorkbenchClient />);

    expect(html).toContain("Native vs adapter natal comparison");
    expect(html).toContain("chartFactsIdentity");
    expect(html).toContain("unavailable");
    expect(html).toContain("placementCount");
    expect(html).toContain("loudHouseCount");
    expect(html).toContain("shareLineCount");
    expect(html).toContain("safetyFlags");
    expect(html).toContain("styleProfiles");
  });

  it("renders a native transit comparison summary in the workbench shell", () => {
    const html = renderToStaticMarkup(<EngineWorkbenchClient />);

    expect(html).toContain("Native vs adapter transit comparison");
    expect(html).toContain("chartFactsIdentity");
    expect(html).toContain("selectedTransitKey");
    expect(html).toContain("featuredInfluence");
    expect(html).toContain("shortTermInfluences");
    expect(html).toContain("longTermInfluences");
    expect(html).toContain("shareLines");
    expect(html).toContain("safetyFlags");
    expect(html).toContain("styleProfiles");
  });

  it("treats non-empty matching chart facts identity as meaningful evidence", () => {
    expect(compareChartFactsIdentity("abc123", "abc123")).toEqual({
      adapterBacked: "abc123",
      native: "abc123",
      status: "matched",
      meaningfulMatch: true,
      warning: null,
    });
  });

  it("reports null chart facts identity as unavailable instead of matched", () => {
    expect(compareChartFactsIdentity(null, undefined)).toEqual({
      adapterBacked: null,
      native: null,
      status: "unavailable",
      meaningfulMatch: false,
      warning: "Chart facts identity is unavailable for both report paths.",
    });
    expect(compareChartFactsIdentity("", " ")).toEqual({
      adapterBacked: null,
      native: null,
      status: "unavailable",
      meaningfulMatch: false,
      warning: "Chart facts identity is unavailable for both report paths.",
    });
  });

  it("reports mismatched chart facts identity clearly", () => {
    expect(compareChartFactsIdentity("adapter-id", "native-id")).toEqual({
      adapterBacked: "adapter-id",
      native: "native-id",
      status: "mismatch",
      meaningfulMatch: false,
      warning: "Chart facts identity differs between adapter-backed and native report paths.",
    });
  });

  it("hides house-known score reasons when birth time is unknown", () => {
    expect(
      formatWorkbenchScoreReasons(
        ["transit Mars +16", "transit house known +2", "natal house known +2"],
        false
      )
    ).toEqual({
      scoreReasons: ["transit Mars +16"],
      scoreReasonNotes: ["2 house-based score reasons hidden because birth time is unknown."],
    });
  });

  it("keeps house-known score reasons when houses are reliable", () => {
    expect(
      formatWorkbenchScoreReasons(
        ["transit Mars +16", "transit house known +2", "natal house known +2"],
        true
      )
    ).toEqual({
      scoreReasons: ["transit Mars +16", "transit house known +2", "natal house known +2"],
      scoreReasonNotes: [],
    });
  });
});
