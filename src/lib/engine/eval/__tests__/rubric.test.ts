import { describe, expect, test, vi } from "vitest";
import {
  getEngineEvalRubric,
  getMinimumPassingScore,
  summarizeEvalResult,
  type EngineEvalDimension,
  type EngineEvalResult,
} from "@/lib/engine/eval/rubric";

const requiredDimensions: EngineEvalDimension[] = [
  "chartGrounding",
  "specificity",
  "behavioralClarity",
  "emotionalRecognition",
  "nonGenericness",
  "repetitionControl",
  "jargonControl",
  "shareability",
  "privacySafety",
  "technicalAccuracy",
];

describe("engine eval rubric", () => {
  test("exposes all required dimensions in a stable order", () => {
    const rubric = getEngineEvalRubric();

    expect(rubric.version).toBe("1");
    expect(rubric.dimensions.map((dimension) => dimension.id)).toEqual(requiredDimensions);
  });

  test("each dimension has a name, description, and scoring guidance", () => {
    const rubric = getEngineEvalRubric();

    for (const dimension of rubric.dimensions) {
      expect(dimension.name.length).toBeGreaterThan(0);
      expect(dimension.description.length).toBeGreaterThan(0);
      expect(dimension.scoringGuidance[1]).toContain("Failing");
      expect(dimension.scoringGuidance[3]).toContain("Acceptable");
      expect(dimension.scoringGuidance[5]).toContain("Excellent");
    }
  });

  test("defines the minimum passing score and required safety dimensions", () => {
    const rubric = getEngineEvalRubric();
    const required = rubric.dimensions.filter((dimension) => dimension.required).map((dimension) => dimension.id);

    expect(getMinimumPassingScore()).toBe(3);
    expect(required).toContain("privacySafety");
    expect(required).toContain("chartGrounding");
  });

  test("summarizeEvalResult identifies failing dimensions", () => {
    const result: EngineEvalResult = {
      rubricVersion: "1",
      findings: [
        { dimension: "chartGrounding", score: 2, note: "Claim is not tied to a transit fact." },
        { dimension: "specificity", score: 4, note: "Chart-specific enough." },
        { dimension: "privacySafety", score: 5, note: "No private birth details." },
      ],
    };

    expect(summarizeEvalResult(result)).toEqual({
      minimumPassingScore: 3,
      averageScore: 3.67,
      passing: false,
      failingDimensions: ["chartGrounding"],
      requiredFailures: ["chartGrounding"],
    });
  });

  test("does not make network or OpenAI calls", () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    getEngineEvalRubric();
    summarizeEvalResult({
      rubricVersion: "1",
      findings: [{ dimension: "privacySafety", score: 5, note: "Safe." }],
    });

    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });
});
