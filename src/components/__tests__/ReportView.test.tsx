import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { ReportView } from "@/components/ReportView";
import type { AstrologyContext, RankedTransit } from "@/lib/astro/types";
import type {
  AstroLoreReport,
  GenerateChartResponse,
  GenerateReportResponse,
} from "@/lib/lore/types";

const report: AstroLoreReport = {
  chapterTitle: "Do They Even See Me?",
  oneLineSummary: "One group-chat detail has you checking the same clue twice.",
  astroLore: "You close the app, reopen it, and check who liked it.",
  currentChapter: "This page is about one small social cue getting too loud.",
  howLongThisLasts: "This is a longer chapter that comes in waves.",
  discernmentGuide: {
    spiralingIf: ["You build a story from one late reply."],
    trustIntuitionIf: ["The same exclusion repeats after you ask directly."],
  },
  theMove: "Ask one clear question before you decide what it means.",
  currentSky: "Right now, Neptune is moving through Aries and your 11th house.",
  whyThisIsShowingUp: "Neptune is conjunct your natal Moon in Aries.",
  sourceMaterial: "Your natal Moon in Aries reacts fast.",
  astrologyBreakdown: {
    transit: "Neptune conjunct natal Moon",
    natalActivation: "Moon in Aries",
    houseArea: "11th house — friends, groups, belonging",
    aspectMeaning: "Conjunction stacks the two symbols together.",
    theme: "belonging blur",
    coreQuestion: "Am I included?",
  },
  tags: ["Neptune", "Conjunction", "Moon"],
  intensity: 3,
  precisionNote: null,
  isFallback: false,
};

const selectedTransit: RankedTransit = {
  transitPlanet: "Neptune",
  transitSign: "Aries",
  transitHouse: 11,
  aspect: "conjunction",
  natalTarget: "Moon",
  natalTargetSign: "Aries",
  natalHouse: 11,
  orbDegrees: 0.4,
  applying: true,
  score: 77,
  scoreReasons: [],
  timing: null,
};

function data(): GenerateReportResponse {
  const context: AstrologyContext = {
    user: { name: "T", birthTimeKnown: true, outputLanguage: "English" },
    natal: {
      sunSign: "Scorpio",
      moonSign: "Aries",
      risingSign: "Gemini",
      housesKnown: true,
      planets: [
        { planet: "Sun", sign: "Scorpio", house: 6, degreesInSign: 24 },
        { planet: "Moon", sign: "Aries", house: 11, degreesInSign: 3 },
      ],
    },
    currentSky: {
      dateTimeISO: "2026-05-24T12:00:00Z",
      transitingPlanets: [{ planet: "Neptune", sign: "Aries", house: 11 }],
    },
    rankedTransits: [selectedTransit],
    precision: { birthTimeKnown: true, housesReliable: true, note: null },
  };
  return { report, context, selectedTransit };
}

function chartData(): GenerateChartResponse {
  const reportData = data();
  return {
    context: reportData.context,
    selectedTransit: reportData.selectedTransit,
    chartSignature: "signed-chart-context",
    chartFactsHash: "0".repeat(64),
  };
}

describe("ReportView", () => {
  it("renders My Chart as the default post-submit view with the transit switcher still available", () => {
    const html = renderToStaticMarkup(<ReportView data={data()} />);

    expect(html).toContain('role="tablist"');
    expect(html).toContain('data-comet-shell="post-submit"');
    expect(html).toContain('data-mobile-frame="native"');
    expect(html).toContain("comet-app-shell");
    expect(html).toContain("lumen-status-bar");
    expect(html).toContain("lumen-app-header");
    expect(html).toContain("lumen-screen-body");
    expect(html).toContain("comet-mode-control");
    expect(html).toContain('role="tab"');
    expect(html).toContain('role="tabpanel"');
    expect(html).toContain('aria-selected="true"');
    expect(html).toContain('aria-selected="false"');
    expect(html).toContain('aria-controls="my-chart-panel"');
    expect(html).toContain('aria-controls="today-panel"');
    expect(html).toContain(">Your Chart</button>");
    expect(html).toContain(">Today</button>");
    expect(html).toContain("Your Chart");
    expect(html).not.toContain('class="lumen-mode-chip">fixed chart</span>');
    expect(html).not.toContain(">My Chart</button>");
    expect(html).not.toContain("Today’s Activations</button>");
    expect(html).not.toContain("Natal Chart Report");
    expect(html).toContain("Sun in Scorpio");
    expect(html).toContain("Moon in Aries");
    expect(html).toContain("Gemini Rising");
    expect(html).not.toContain("Today’s active chapter");
  });

  it("renders Your Chart from chart-only data while Today is still loading", () => {
    const html = renderToStaticMarkup(
      <ReportView chart={chartData()} today={{ kind: "loading" }} />
    );

    expect(html).toContain(">Your Chart</button>");
    expect(html).toContain(">Today</button>");
    expect(html).toContain("Sun in Scorpio");
    expect(html).toContain("Moon in Aries");
    expect(html).toContain("Gemini Rising");
    expect(html).not.toContain("Do They Even See Me?");
  });

  it("shows a themed Today loading state without removing the chart shell", () => {
    const html = renderToStaticMarkup(
      <ReportView
        chart={chartData()}
        today={{ kind: "loading" }}
        initialMode="activations"
      />
    );

    expect(html).toContain("comet-app-shell");
    expect(html).toContain('aria-selected="true"');
    expect(html).not.toContain('class="lumen-mode-chip">current sky</span>');
    expect(html).toContain("Today is loading");
    expect(html).toContain("Your Chart is ready");
    expect(html).not.toContain("Do They Even See Me?");
  });

  it("shows a themed Today error without removing the chart shell", () => {
    const html = renderToStaticMarkup(
      <ReportView
        chart={chartData()}
        today={{ kind: "error", message: "Today timed out." }}
        initialMode="activations"
      />
    );

    expect(html).toContain("comet-app-shell");
    expect(html).toContain("Your Chart is still here");
    expect(html).toContain("Today timed out.");
  });
});
