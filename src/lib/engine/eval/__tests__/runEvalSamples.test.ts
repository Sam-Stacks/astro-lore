import { describe, expect, test, vi } from "vitest";
import type { FullNatalReport } from "@/lib/engine/types";
import { sampleFullNatalReport, sampleFullTransitReport } from "@/lib/engine/eval/sampleReports";
import {
  getDefaultEngineEvalSampleEntries,
  runEngineEvalSamples,
} from "@/lib/engine/eval/runEvalSamples";

describe("engine eval sample CLI helper", () => {
  test("produces readable output from sample evals", () => {
    const run = runEngineEvalSamples();

    expect(run.passing).toBe(true);
    expect(run.exitCode).toBe(0);
    expect(run.output).toContain("Engine Eval Findings");
    expect(run.output).toContain("Ideal Sample Reports");
    expect(run.output).toContain("FullNatalReport sample: PASS");
    expect(run.output).toContain("FullTransitReport sample: PASS");
    expect(run.output).toContain("Native Natal Report");
    expect(run.output).toContain("Native natal report: INFO");
    expect(run.output).toContain("Average score: 4.10");
    expect(run.output).toContain("Weak dimensions: none");
    expect(run.output).toContain("privacySafety: 5");
    expect(run.output).toContain("chartGrounding: 4");
    expect(run.output).toContain("Native Transit Report");
    expect(run.output).toContain("Native transit report: INFO");
    expect(run.output).toContain("Key transit: Mars meets your Sun");
    expect(run.output).toContain("Native vs Adapter Transit Comparison");
    expect(run.output).toContain("Native transit vs adapter-backed transit: INFO");
    expect(run.output).toContain("FullTransitReport compatible: native yes / adapter yes");
    expect(run.output).toContain("selectedTransitKey match: yes");
    expect(run.output).toContain("featuredInfluence label: native Mars meets your Sun / adapter Mars meets your Sun");
    expect(run.output).toContain("shortTermInfluence count: native 1 / adapter 1");
    expect(run.output).toContain("longTermInfluence count: native 1 / adapter 1");
    expect(run.output).toContain("Native vs Adapter Natal Comparison");
    expect(run.output).toContain("Native natal vs adapter-backed natal: INFO");
    expect(run.output).toContain("FullNatalReport compatible: native yes / adapter yes");
    expect(run.output).toContain("chartFactsId match: yes");
    expect(run.output).toContain("identitySynthesis present: native yes / adapter yes");
    expect(run.output).toContain("Big Three present: native Sun/Moon/Rising / adapter Sun/Moon/Rising");
    expect(run.output).toContain("placement count: native 11 / adapter 11");
    expect(run.output).toContain("loudHouse count: native 2 / adapter 2");
    expect(run.output).toContain("shareLine count: native 1 / adapter 1");
    expect(run.output).toContain("safety flags match: yes");
    expect(run.output).toContain("style profiles: native astro-engine-native / adapter astro-lore");
    expect(run.output).toContain("Current Adapter Fixtures");
    expect(run.output).toContain("Informational only");
    expect(run.output).toContain("Known birth time natal:");
    expect(run.output).toContain("Unknown birth time transit:");
    expect(run.output).toContain("Long-term transit transit:");
    expect(run.output).toContain("chartGrounding:");
    expect(run.output).toContain("privacySafety:");
  });

  test("default entries include the sample natal and transit reports", () => {
    expect(getDefaultEngineEvalSampleEntries()).toEqual([
      { label: "FullNatalReport sample", report: sampleFullNatalReport },
      { label: "FullTransitReport sample", report: sampleFullTransitReport },
    ]);
  });

  test("failing sample produces a failing summary and nonzero exit code", () => {
    const unsafeReport = {
      ...sampleFullNatalReport,
      birthTime: "07:42",
    } as FullNatalReport;

    const run = runEngineEvalSamples([{ label: "Unsafe natal sample", report: unsafeReport }]);

    expect(run.passing).toBe(false);
    expect(run.exitCode).toBe(1);
    expect(run.output).toContain("Unsafe natal sample: FAIL");
    expect(run.output).toContain("Required failures: privacySafety");
  });

  test("does not make network or OpenAI calls", () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    runEngineEvalSamples();

    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });
});
