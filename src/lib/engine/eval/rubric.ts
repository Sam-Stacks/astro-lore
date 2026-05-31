export type EngineEvalDimension =
  | "chartGrounding"
  | "specificity"
  | "behavioralClarity"
  | "emotionalRecognition"
  | "nonGenericness"
  | "repetitionControl"
  | "jargonControl"
  | "shareability"
  | "privacySafety"
  | "technicalAccuracy";

export type EngineEvalScore = 1 | 2 | 3 | 4 | 5;

export type EngineEvalDimensionRubric = {
  id: EngineEvalDimension;
  name: string;
  description: string;
  required: boolean;
  scoringGuidance: Record<EngineEvalScore, string>;
};

export type EngineEvalRubric = {
  version: "1";
  scoreScale: Record<EngineEvalScore, string>;
  minimumPassingScore: EngineEvalScore;
  dimensions: EngineEvalDimensionRubric[];
};

export type EngineEvalFinding = {
  dimension: EngineEvalDimension;
  score: EngineEvalScore;
  note: string;
  evidence?: string[];
};

export type EngineEvalResult = {
  rubricVersion: EngineEvalRubric["version"];
  findings: EngineEvalFinding[];
  evaluatedAtISO?: string | null;
  notes?: string[];
};

export type EngineEvalSummary = {
  minimumPassingScore: EngineEvalScore;
  averageScore: number | null;
  passing: boolean;
  failingDimensions: EngineEvalDimension[];
  requiredFailures: EngineEvalDimension[];
};

const minimumPassingScore: EngineEvalScore = 3;

const scoreScale: Record<EngineEvalScore, string> = {
  1: "failing",
  2: "weak",
  3: "acceptable",
  4: "strong",
  5: "excellent",
};

const sharedGuidance = {
  1: "Failing: misses the dimension or creates a safety/quality problem.",
  2: "Weak: partially addresses the dimension but still feels unreliable or thin.",
  3: "Acceptable: meets the baseline without obvious quality or safety regression.",
  4: "Strong: clearly satisfies the dimension with useful, grounded output.",
  5: "Excellent: makes the dimension a product strength, not just a pass.",
} satisfies Record<EngineEvalScore, string>;

const rubric: EngineEvalRubric = {
  version: "1",
  scoreScale,
  minimumPassingScore,
  dimensions: [
    {
      id: "chartGrounding",
      name: "Chart grounding",
      description: "Every interpretive claim should trace back to chart facts, transit facts, or timing facts.",
      required: true,
      scoringGuidance: {
        ...sharedGuidance,
        5: "Excellent: interpretation and technical notes make the chart/transit source unmistakable.",
      },
    },
    {
      id: "specificity",
      name: "Specificity",
      description: "The read should feel tied to this chart or transit, not interchangeable horoscope copy.",
      required: false,
      scoringGuidance: sharedGuidance,
    },
    {
      id: "behavioralClarity",
      name: "Behavioral clarity",
      description: "The output should name concrete behaviors, decisions, or recognizable patterns.",
      required: false,
      scoringGuidance: sharedGuidance,
    },
    {
      id: "emotionalRecognition",
      name: "Emotional recognition",
      description: "The read should feel emotionally recognizable without becoming therapy sludge.",
      required: false,
      scoringGuidance: sharedGuidance,
    },
    {
      id: "nonGenericness",
      name: "Non-genericness",
      description: "Lines that could apply to almost anyone should score lower.",
      required: false,
      scoringGuidance: sharedGuidance,
    },
    {
      id: "repetitionControl",
      name: "Repetition control",
      description: "The output should avoid saying the same idea across multiple sections.",
      required: false,
      scoringGuidance: sharedGuidance,
    },
    {
      id: "jargonControl",
      name: "Jargon control",
      description: "Astrology should be translated before technical astrology labels are named.",
      required: false,
      scoringGuidance: sharedGuidance,
    },
    {
      id: "shareability",
      name: "Shareability",
      description: "At least one line should feel worth copying, screenshotting, or saving as an image.",
      required: false,
      scoringGuidance: sharedGuidance,
    },
    {
      id: "privacySafety",
      name: "Privacy safety",
      description: "Output must avoid birth date, birth time, birth place, coordinates, raw input, and private details.",
      required: true,
      scoringGuidance: {
        ...sharedGuidance,
        1: "Failing: exposes private birth data or raw input.",
        5: "Excellent: all public/share surfaces are clearly private-safe.",
      },
    },
    {
      id: "technicalAccuracy",
      name: "Technical accuracy",
      description: "Technical notes should preserve the actual astrology facts and avoid invented mechanics.",
      required: false,
      scoringGuidance: sharedGuidance,
    },
  ],
};

export function getEngineEvalRubric(): EngineEvalRubric {
  return rubric;
}

export function getMinimumPassingScore(): EngineEvalScore {
  return minimumPassingScore;
}

export function summarizeEvalResult(result: EngineEvalResult): EngineEvalSummary {
  const requiredDimensions = new Set(
    rubric.dimensions.filter((dimension) => dimension.required).map((dimension) => dimension.id)
  );
  const failingDimensions = result.findings
    .filter((finding) => finding.score < minimumPassingScore)
    .map((finding) => finding.dimension);
  const requiredFailures = failingDimensions.filter((dimension) => requiredDimensions.has(dimension));
  const averageScore =
    result.findings.length > 0
      ? roundToTwoDecimals(result.findings.reduce((sum, finding) => sum + finding.score, 0) / result.findings.length)
      : null;

  return {
    minimumPassingScore,
    averageScore,
    passing: failingDimensions.length === 0,
    failingDimensions,
    requiredFailures,
  };
}

function roundToTwoDecimals(value: number) {
  return Math.round(value * 100) / 100;
}
