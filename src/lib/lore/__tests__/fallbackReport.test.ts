import { describe, it, expect } from "vitest";
import { fallbackReport } from "@/lib/lore/fallbackReport";
import { contentQualityCheck } from "@/lib/lore/contentQualityCheck";
import { astrologyFactGuard } from "@/lib/lore/astrologyFactGuard";
import type { AstrologyContext, RankedTransit } from "@/lib/astro/types";

function minimalCtx(overrides: Partial<AstrologyContext> = {}): AstrologyContext {
  const birthTimeKnown = overrides.user?.birthTimeKnown ?? true;
  const housesKnown =
    overrides.natal?.housesKnown ?? (birthTimeKnown ? true : false);
  return {
    user: {
      name: "T",
      birthTimeKnown,
      outputLanguage: "en",
      ...overrides.user,
    },
    natal: {
      sunSign: "Scorpio",
      moonSign: "Libra",
      risingSign: birthTimeKnown ? "Leo" : null,
      housesKnown,
      planets: [],
      ...overrides.natal,
    },
    currentSky: {
      dateTimeISO: "2026-01-01T00:00:00Z",
      transitingPlanets: [],
      ...overrides.currentSky,
    },
    precision: {
      birthTimeKnown,
      housesReliable: housesKnown,
      note: birthTimeKnown ? null : "Birth time is unknown.",
      ...overrides.precision,
    },
    rankedTransits: overrides.rankedTransits ?? [],
  };
}

const neptuneMoonConjunction: RankedTransit = {
  transitPlanet: "Neptune",
  transitSign: "Aries",
  transitHouse: 11,
  aspect: "conjunction",
  natalTarget: "Moon",
  natalTargetSign: "Libra",
  natalHouse: 4,
  orbDegrees: 1,
  applying: true,
  score: 64,
  scoreReasons: [],
};

const neptuneOppositeVenus: RankedTransit = {
  transitPlanet: "Neptune",
  transitSign: "Aries",
  transitHouse: 11,
  aspect: "opposition",
  natalTarget: "Venus",
  natalTargetSign: "Libra",
  natalHouse: 5,
  orbDegrees: 1.2,
  applying: true,
  score: 70,
  scoreReasons: [],
};

const NEPTUNE_VENUS_FALLBACK_TITLES = [
  "Is This Chemistry or Projection?",
  "Did I Make Them Up?",
  "Do They Want Me, or Am I Writing the Script?",
  "When the Fantasy Starts Slipping",
  "Am I in Love, or Just Being Breadcrumbed?",
] as const;

const saturnOppositeVenus: RankedTransit = {
  transitPlanet: "Saturn",
  transitSign: "Pisces",
  transitHouse: 3,
  aspect: "opposition",
  natalTarget: "Venus",
  natalTargetSign: "Virgo",
  natalHouse: 9,
  orbDegrees: 1,
  applying: true,
  score: 58,
  scoreReasons: [],
};

const marsSquareMercury: RankedTransit = {
  transitPlanet: "Mars",
  transitSign: "Leo",
  transitHouse: 8,
  aspect: "square",
  natalTarget: "Mercury",
  natalTargetSign: "Gemini",
  natalHouse: 3,
  orbDegrees: 1.1,
  applying: true,
  score: 72,
  scoreReasons: [],
};

const mercurySquareMars: RankedTransit = {
  transitPlanet: "Mercury",
  transitSign: "Gemini",
  transitHouse: 3,
  aspect: "square",
  natalTarget: "Mars",
  natalTargetSign: "Leo",
  natalHouse: 8,
  orbDegrees: 1.0,
  applying: true,
  score: 71,
  scoreReasons: [],
};

const plutoSquareAscendant: RankedTransit = {
  transitPlanet: "Pluto",
  transitSign: "Aquarius",
  transitHouse: 4,
  aspect: "square",
  natalTarget: "Ascendant",
  natalTargetSign: "Gemini",
  natalHouse: 1,
  orbDegrees: 1.4,
  applying: true,
  score: 82,
  scoreReasons: [],
};

function ctxSaturnOppositeVenus(): AstrologyContext {
  return minimalCtx({
    natal: {
      planets: [{ planet: "Venus", sign: "Virgo", house: 9 }],
    },
    currentSky: {
      dateTimeISO: "2026-06-01T12:00:00.000Z",
      transitingPlanets: [{ planet: "Saturn", sign: "Pisces", house: 3 }],
    },
  });
}

function reportBlob(r: ReturnType<typeof fallbackReport>): string {
  return [
    r.chapterTitle,
    r.oneLineSummary,
    r.sourceMaterial,
    r.currentSky,
    r.currentChapter,
    r.astroLore,
    r.howLongThisLasts,
    ...r.discernmentGuide.spiralingIf,
    ...r.discernmentGuide.trustIntuitionIf,
    r.theMove,
    r.whyThisIsShowingUp,
    r.astrologyBreakdown.transit,
    r.astrologyBreakdown.natalActivation,
    r.astrologyBreakdown.houseArea ?? "",
    r.astrologyBreakdown.aspectMeaning,
    r.astrologyBreakdown.theme,
    r.astrologyBreakdown.coreQuestion,
  ].join(" ");
}

const NEPTUNE_MOON_FALLBACK_TITLES = [
  "The Friendship Fog Chapter",
  "When Belonging Feels Unclear",
  "Am I Included or Just Tolerated?",
  "Hard to Read Where You Stand",
] as const;

describe("fallbackReport", () => {
  it("meets basic voice rules for a typical conjunction", () => {
    const r = fallbackReport(minimalCtx(), neptuneMoonConjunction);
    const blob = reportBlob(r).toLowerCase();

    expect(r.isFallback).toBe(true);
    expect(NEPTUNE_MOON_FALLBACK_TITLES.includes(r.chapterTitle as (typeof NEPTUNE_MOON_FALLBACK_TITLES)[number])).toBe(
      true
    );
    expect(r.astroLore.toLowerCase()).not.toMatch(/\bneptune\b/);
    expect(r.astroLore.toLowerCase()).not.toMatch(/\bmoon\b/);
    expect(r.astroLore.toLowerCase()).not.toMatch(/\bconjunction\b/);
    expect(blob).not.toContain("be like");
    expect(blob).not.toContain("things get intense");
    expect(blob).not.toContain("the user");
    expect(blob).not.toMatch(/conjunction your/);
    expect(r.chapterTitle.toLowerCase()).not.toContain("vibes");

    const words = r.chapterTitle.trim().split(/\s+/).filter(Boolean);
    expect(words.length).toBeGreaterThanOrEqual(3);
    expect(words.length).toBeLessThanOrEqual(8);

    expect(r.astrologyBreakdown.transit).toBe("Neptune conjunct natal Moon");
    expect(r.astrologyBreakdown.aspectMeaning.toLowerCase()).toContain("conjunction means");
    expect(r.astrologyBreakdown.aspectMeaning.toLowerCase()).toContain("not observing your moon");
    expect(r.astrologyBreakdown.theme).toContain("Blurry signals");
    expect(r.astrologyBreakdown.houseArea).toContain("4th house");
    expect(r.currentSky).toMatch(/Right now, Neptune is moving through Aries and your 11th house/i);
    expect(r.currentSky.toLowerCase()).toContain(
      "that puts the fog around friendships, group dynamics, social media, and the need to know where you stand"
    );
    expect(r.currentSky.toLowerCase()).not.toContain("community, friends, internet, hopes");
    expect(r.oneLineSummary.toLowerCase()).not.toMatch(/^neptune\b/);
    expect(r.oneLineSummary.toLowerCase()).toContain("neptune is conjunct your moon");
    expect(r.oneLineSummary.toLowerCase()).toContain("belonging");
    expect(r.whyThisIsShowingUp.toLowerCase()).toContain("neptune is conjunct your natal moon");
    expect(r.whyThisIsShowingUp.toLowerCase()).toContain("picking up blur");
    expect(r.whyThisIsShowingUp.toLowerCase()).toContain("lives in your 4th house");
    expect(r.whyThisIsShowingUp.toLowerCase()).toContain("moving through your 11th house");
    expect(r.sourceMaterial.toLowerCase()).toContain("anchors how you read safety");
    expect(r.tags).toEqual(["Neptune", "Conjunction", "Moon"]);
    expect(r.discernmentGuide.spiralingIf.length).toBeGreaterThanOrEqual(4);
    expect(r.discernmentGuide.trustIntuitionIf.length).toBeGreaterThanOrEqual(4);
    expect(r.howLongThisLasts.toLowerCase()).not.toMatch(/\bfew\s+days\b/);
    expect(r.howLongThisLasts.toLowerCase()).not.toMatch(/\bthis\s+vibe\b/);
    expect(r.howLongThisLasts.toLowerCase()).not.toMatch(/\bsoak\s+it\s+up\b/);
    expect(contentQualityCheck(r, neptuneMoonConjunction).ok).toBe(true);
  });

  it("unknown birth time: does not mention houses, rising, or ascendant", () => {
    const selected: RankedTransit = {
      ...neptuneMoonConjunction,
      transitHouse: null,
      natalHouse: null,
    };
    const r = fallbackReport(
      minimalCtx({
        user: { name: "T", birthTimeKnown: false, outputLanguage: "en" },
        natal: {
          sunSign: "Scorpio",
          moonSign: "Libra",
          risingSign: null,
          housesKnown: false,
          planets: [],
        },
        precision: {
          birthTimeKnown: false,
          housesReliable: false,
          note: "Birth time is unknown.",
        },
      }),
      selected
    );
    const blob = reportBlob(r).toLowerCase();
    expect(blob).not.toMatch(/\brising\b/);
    expect(blob).not.toMatch(/\bascendant\b/);
    expect(blob).not.toMatch(/\d+th house/);
    expect(r.astrologyBreakdown.houseArea).toBeNull();
  });

  it("Ascendant fallback uses public-facing language instead of internal chart labels", () => {
    const r = fallbackReport(minimalCtx(), plutoSquareAscendant);
    const blob = reportBlob(r).toLowerCase();

    expect(r.oneLineSummary.toLowerCase()).toContain("how people read you");
    expect(r.sourceMaterial.toLowerCase()).toContain("version of you people meet first");
    expect(blob).not.toContain("how you work with ascendant");
    expect(blob).not.toContain("part of you tied to ascendant");
    expect(blob).not.toContain("part of you tied to how you work with");
    expect(contentQualityCheck(r, plutoSquareAscendant).ok).toBe(true);
    expect(astrologyFactGuard(r, minimalCtx(), plutoSquareAscendant).ok).toBe(true);
  });

  it("uses spoken aspect wording for opposition", () => {
    const selected: RankedTransit = {
      ...neptuneMoonConjunction,
      aspect: "opposition",
    };
    const r = fallbackReport(minimalCtx(), selected);
    expect(r.whyThisIsShowingUp.toLowerCase()).toContain("is opposite your natal moon");
    expect(reportBlob(r).toLowerCase()).not.toMatch(/conjunction your/);
    expect(r.astrologyBreakdown.houseArea).toContain("4th house");
    expect(r.currentSky.toLowerCase()).toContain("11th house");
  });

  it("when natal and transit houses match, why does not add a duplicate bridge", () => {
    const selected: RankedTransit = {
      ...neptuneMoonConjunction,
      natalHouse: 11,
      transitHouse: 11,
    };
    const r = fallbackReport(minimalCtx(), selected);
    expect(r.astrologyBreakdown.houseArea).toContain("11th house");
    expect(r.currentSky.toLowerCase()).toContain("11th house");
    const why = r.whyThisIsShowingUp.toLowerCase();
    expect(why).not.toContain("connect both life areas");
    expect(why).toContain("11th house");
  });

  it("Neptune opposite Venus: romantic projection lane (not Neptune/Moon friendship copy)", () => {
    const ctx = minimalCtx({
      natal: {
        planets: [{ planet: "Venus", sign: "Libra", house: 5 }],
      },
      currentSky: {
        dateTimeISO: "2026-05-13T12:00:00.000Z",
        transitingPlanets: [{ planet: "Neptune", sign: "Aries", house: 11 }],
      },
    });
    const r = fallbackReport(ctx, neptuneOppositeVenus);
    const titles = NEPTUNE_VENUS_FALLBACK_TITLES as readonly string[];
    const blob = reportBlob(r).toLowerCase();

    expect(titles.includes(r.chapterTitle)).toBe(true);
    expect(r.chapterTitle.toLowerCase()).not.toContain("included or just tolerated");
    expect(r.chapterTitle.toLowerCase()).not.toContain("spiraling");
    expect(r.oneLineSummary.toLowerCase()).toContain("almost-flirt");
    expect(r.oneLineSummary.toLowerCase()).not.toMatch(/^neptune\s+/);
    expect(r.oneLineSummary.toLowerCase()).not.toContain("neptune opposite");
    expect(r.astroLore.toLowerCase()).toContain("they like your story");
    expect(r.astroLore.toLowerCase()).not.toMatch(/\bneptune\b|\bvenus\b/);
    expect(r.currentChapter.toLowerCase()).toContain("desire gets blurry");
    const disc = [...r.discernmentGuide.spiralingIf, ...r.discernmentGuide.trustIntuitionIf]
      .join(" ")
      .toLowerCase();
    expect(disc).not.toContain("group chat");
    expect(disc).not.toContain("who viewed your story");
    expect(disc).not.toContain("outside the circle");
    expect(r.discernmentGuide.spiralingIf[0]!.toLowerCase()).toContain("one like, story view");
    expect(r.whyThisIsShowingUp).toMatch(/\. Neptune is moving through your 11th house/);
    expect(r.whyThisIsShowingUp.toLowerCase()).not.toContain("connect both life areas");
    expect(r.whyThisIsShowingUp.toLowerCase()).not.toContain("activated.your");
    expect(r.currentSky.toLowerCase()).toContain("who actually makes you feel chosen");
    expect(r.astrologyBreakdown.theme).toBe("romantic projection, mixed signals, fantasy vs reciprocity");
    expect(r.astrologyBreakdown.coreQuestion).toBe(
      "Is this real chemistry, or am I writing the story for them?"
    );
    expect(r.theMove.toLowerCase()).toContain("do not chase the almost");
    expect(contentQualityCheck(r, neptuneOppositeVenus).ok).toBe(true);
    expect(astrologyFactGuard(r, ctx, neptuneOppositeVenus).ok).toBe(true);

    // Neptune/Moon friendship lane must not leak into Neptune/Venus fallback.
    expect(blob).not.toContain("group chat");
    expect(blob).not.toContain("friend group");
    expect(blob).not.toContain("outside the circle");
    expect(blob).not.toContain("plans after they happen");
    expect(blob).not.toContain("part of the group");
    expect(blob).not.toMatch(/\bam i included\b/);
    expect(blob).not.toContain("you are included, but their actions");
  });

  it("Mars square Mercury: short reactive communication lane", () => {
    const ctx = minimalCtx({
      natal: {
        planets: [{ planet: "Mercury", sign: "Gemini", house: 3 }],
      },
      currentSky: {
        dateTimeISO: "2026-06-01T12:00:00.000Z",
        transitingPlanets: [{ planet: "Mars", sign: "Leo", house: 8 }],
      },
    });
    const r = fallbackReport(ctx, marsSquareMercury);

    expect(["Why Did I Say It Like That?", "Why Am I Ready to Argue?"]).toContain(r.chapterTitle);
    expect(r.oneLineSummary.toLowerCase()).toContain("regret sending");
    expect(r.astroLore.toLowerCase()).not.toMatch(/\bmars\b|\bmercury\b/);
    expect(r.astroLore.toLowerCase()).toContain("meant tone");
    expect(
      r.astroLore
        .trim()
        .split("\n")
        .find((l) => l.trim().length > 0)!
        .trim()
        .toLowerCase()
    ).toContain("i said it too fast");
    expect(r.currentChapter.toLowerCase()).toContain("faster than your filter");
    expect(r.astrologyBreakdown.theme).toBe("verbal friction, reactive mind, sharp sends");
    expect(r.astrologyBreakdown.coreQuestion).toBe("Why did I say it like that?");
    expect(r.theMove.toLowerCase()).toContain("first draft send");
    expect(r.theMove.toLowerCase()).toContain("pause before the second text");
    expect(r.howLongThisLasts.length).toBeLessThan(420);
    expect(r.howLongThisLasts.toLowerCase()).toContain("quick fuse");
    expect(r.howLongThisLasts.toLowerCase()).not.toContain("longer chapter");
    expect(r.discernmentGuide.spiralingIf[0]!.toLowerCase()).toContain("tone");
    expect(r.discernmentGuide.trustIntuitionIf[3]!.toLowerCase()).toContain("jokes");
    expect(contentQualityCheck(r, marsSquareMercury).ok).toBe(true);
    expect(astrologyFactGuard(r, ctx, marsSquareMercury).ok).toBe(true);
  });

  it("Mercury square Mars: message lights the fuse (mirror of Mars-on-Mercury)", () => {
    const ctx = minimalCtx({
      natal: {
        planets: [{ planet: "Mars", sign: "Leo", house: 8 }],
      },
      currentSky: {
        dateTimeISO: "2026-06-01T12:00:00.000Z",
        transitingPlanets: [{ planet: "Mercury", sign: "Gemini", house: 3 }],
      },
    });
    const r = fallbackReport(ctx, mercurySquareMars);

    expect([
      "Why Did That Set Me Off?",
      "Why Am I Typing Like This?",
      "One Text and Now I'm Ready to Fight",
      "Did I Need to Say It Like That?",
    ]).toContain(r.chapterTitle);
    expect(r.oneLineSummary.toLowerCase()).toContain("throwaway comment");
    expect(r.astroLore.toLowerCase()).not.toMatch(/\bmars\b|\bmercury\b/);
    expect(r.astroLore.toLowerCase()).toContain("someone says one small thing");
    expect(r.currentChapter.toLowerCase()).toContain("words arrive with heat");
    expect(r.astrologyBreakdown.theme).toBe("provoked heat, fast reactions, words before action");
    expect(r.astrologyBreakdown.coreQuestion).toBe("Why did that one sentence set me off?");
    expect(r.theMove.toLowerCase()).toContain("first draft send");
    expect(r.howLongThisLasts.toLowerCase()).toContain("quick fuse");
    expect(r.howLongThisLasts.toLowerCase()).not.toContain("longer chapter");
    expect(r.discernmentGuide.spiralingIf[0]!.toLowerCase()).toContain("version of the message");
    expect(contentQualityCheck(r, mercurySquareMars).ok).toBe(true);
    expect(astrologyFactGuard(r, ctx, mercurySquareMars).ok).toBe(true);
  });

  it("Mercury–Mars axis: both directions stay fast, distinct opens, first-draft move, spiral vs signal split", () => {
    const ctxMars = minimalCtx({
      natal: { planets: [{ planet: "Mercury", sign: "Gemini", house: 3 }] },
      currentSky: {
        dateTimeISO: "2026-06-01T12:00:00.000Z",
        transitingPlanets: [{ planet: "Mars", sign: "Leo", house: 8 }],
      },
    });
    const ctxMerc = minimalCtx({
      natal: { planets: [{ planet: "Mars", sign: "Leo", house: 8 }] },
      currentSky: {
        dateTimeISO: "2026-06-01T12:00:00.000Z",
        transitingPlanets: [{ planet: "Mercury", sign: "Gemini", house: 3 }],
      },
    });
    const rMars = fallbackReport(ctxMars, marsSquareMercury);
    const rMerc = fallbackReport(ctxMerc, mercurySquareMars);

    const firstLine = (s: string) =>
      s
        .trim()
        .split("\n")
        .find((l) => l.trim().length > 0)!
        .trim()
        .toLowerCase();

    expect(firstLine(rMars.astroLore)).toContain("i said it too fast");
    expect(firstLine(rMerc.astroLore)).toContain("someone says one small thing");
    expect(firstLine(rMars.astroLore)).not.toBe(firstLine(rMerc.astroLore));

    for (const r of [rMars, rMerc]) {
      const how = r.howLongThisLasts.toLowerCase();
      expect(how).not.toContain("longer chapter");
      expect(how).toMatch(/quick fuse|sharp hours|hot days|flare/);
      expect(r.theMove.toLowerCase()).toContain("first draft send");
    }

    const marsSp = rMars.discernmentGuide.spiralingIf.join(" ").toLowerCase();
    const marsTr = rMars.discernmentGuide.trustIntuitionIf.join(" ").toLowerCase();
    expect(marsSp).toMatch(/tone|thread|misunderstood/);
    expect(marsTr).toMatch(/jokes|escalat|poke/);

    const mercSp = rMerc.discernmentGuide.spiralingIf.join(" ").toLowerCase();
    const mercTr = rMerc.discernmentGuide.trustIntuitionIf.join(" ").toLowerCase();
    expect(mercSp).toContain("version of the message");
    expect(mercTr).toContain("jokes");
  });

  it("Saturn opposite Venus: sober affection / worth lane (not Neptune fog)", () => {
    const ctx = ctxSaturnOppositeVenus();
    const r = fallbackReport(ctx, saturnOppositeVenus);
    const blob = reportBlob(r).toLowerCase();

    expect(r.chapterTitle).toBe("Do I Have to Earn Being Loved?");
    expect(r.oneLineSummary.toLowerCase()).toContain("one small moment");
    expect(r.oneLineSummary.toLowerCase()).toContain("value you for who you are");
    expect(r.astroLore.toLowerCase()).not.toMatch(/\bneptune\b|\bmoon\b|\bvenus\b|\bsaturn\b/);
    expect(r.astroLore.toLowerCase()).not.toContain("fog");
    expect(r.astroLore.toLowerCase()).not.toContain("group chat");
    expect(r.currentChapter.toLowerCase()).toContain("affection starts feeling measured");
    expect(r.howLongThisLasts.toLowerCase()).toContain("pressure chapter");
    expect(r.howLongThisLasts.toLowerCase()).not.toMatch(/\bfew\s+days\b/);
    expect(r.discernmentGuide.spiralingIf).toHaveLength(4);
    expect(r.discernmentGuide.trustIntuitionIf).toHaveLength(4);
    expect(r.discernmentGuide.spiralingIf[0]!.toLowerCase()).toContain("dry text");
    expect(r.discernmentGuide.trustIntuitionIf[0]!.toLowerCase()).toContain("initiating");
    expect(r.theMove.toLowerCase()).toContain("stop auditioning");
    expect(r.astrologyBreakdown.theme).toBe(
      "conditional affection, worth pressure, relationship reality check"
    );
    expect(r.astrologyBreakdown.coreQuestion).toBe("Am I being loved, or am I being useful?");
    expect(r.astrologyBreakdown.transit).toBe("Saturn opposite natal Venus");
    expect(r.currentSky.toLowerCase()).toContain("saturn");
    expect(r.currentSky.toLowerCase()).toContain("3rd house");
    expect(r.whyThisIsShowingUp.toLowerCase()).toContain("opposite");
    expect(r.whyThisIsShowingUp.toLowerCase()).toContain("9th house");
    expect(r.whyThisIsShowingUp.toLowerCase()).toContain("3rd house");
    expect(r.whyThisIsShowingUp.toLowerCase()).not.toContain("connect both life areas");
    expect(r.whyThisIsShowingUp.toLowerCase()).toContain("natal venus lives in your 9th house");
    expect(r.whyThisIsShowingUp.toLowerCase()).toContain("saturn is moving through your 3rd house");
    expect(r.whyThisIsShowingUp.toLowerCase()).toContain("texts, siblings");
    expect(r.sourceMaterial.toLowerCase()).toContain("venus in virgo");
    expect(contentQualityCheck(r, saturnOppositeVenus).ok).toBe(true);
    expect(astrologyFactGuard(r, ctx, saturnOppositeVenus).ok).toBe(true);
    expect(blob).not.toContain("be like");
  });

  it("Saturn in 11th: currentSky uses friendship-pressure copy, not generic belonging line", () => {
    const selected: RankedTransit = {
      ...saturnOppositeVenus,
      transitSign: "Aries",
      transitHouse: 11,
      natalHouse: 5,
      natalTargetSign: "Libra",
    };
    const r = fallbackReport(
      minimalCtx({
        natal: {
          planets: [{ planet: "Venus", sign: "Libra", house: 5 }],
        },
        currentSky: {
          dateTimeISO: "2026-06-01T12:00:00.000Z",
          transitingPlanets: [{ planet: "Saturn", sign: "Aries", house: 11 }],
        },
      }),
      selected
    );
    expect(r.currentSky).toMatch(/Right now, Saturn is moving through Aries and your 11th house/i);
    expect(r.currentSky.toLowerCase()).toContain(
      "who still shows up when you stop carrying the connection"
    );
    expect(r.currentSky.toLowerCase()).not.toContain("belonging and social proof");
    const why = r.whyThisIsShowingUp.toLowerCase();
    expect(why).toContain("love, attention, pleasure");
    expect(why).toContain("friends, groups, social media");
  });

  it("howLongThisLasts stays interpretive when timing facts are present (dates live in Timing card)", () => {
    const selected: RankedTransit = {
      ...neptuneMoonConjunction,
      timing: {
        orbUsed: 6,
        peakOrbUsed: 1,
        aspectAngle: 0,
        activeFrom: "2026-03-01T00:00:00Z",
        activeTo: "2027-04-15T00:00:00Z",
        exactHitDates: [
          "2026-06-20T00:00:00Z",
          "2026-09-15T00:00:00Z",
          "2027-02-10T00:00:00Z",
        ],
        peakWindows: [
          { start: "2026-05-26T00:00:00Z", end: "2026-07-15T00:00:00Z" },
          { start: "2026-08-21T00:00:00Z", end: "2026-10-10T00:00:00Z" },
          { start: "2027-01-16T00:00:00Z", end: "2027-03-07T00:00:00Z" },
        ],
        isLongWave: true,
        timingConfidence: "computed",
      },
    };
    const r = fallbackReport(minimalCtx(), selected);
    const how = r.howLongThisLasts.toLowerCase();

    expect(how).toMatch(/timing card|waves|constant state/);
    expect(how).toContain("plot points");
    expect(how).toContain("exact-hit");
    expect(how).not.toMatch(/\b2026-03-01\b/);
    expect(how).not.toMatch(/\bmax-orb\b|\bnearest-exact\b/);
    expect(how).not.toMatch(/\bfew\s+days\b/);
    expect(contentQualityCheck(r, selected).ok).toBe(true);
  });

  it("howLongThisLasts timing card line is chapter arc only when no peaks or exact hits", () => {
    const selected: RankedTransit = {
      ...neptuneMoonConjunction,
      timing: {
        orbUsed: 6,
        peakOrbUsed: 1,
        aspectAngle: 0,
        activeFrom: "2026-05-01T00:00:00Z",
        activeTo: "2026-09-15T00:00:00Z",
        exactHitDates: [],
        peakWindows: null,
        isLongWave: true,
        timingConfidence: "computed",
      },
    };
    const r = fallbackReport(minimalCtx(), selected);
    const how = r.howLongThisLasts.toLowerCase();
    expect(how).toContain("for the chapter arc.");
    expect(how).not.toContain("plot points");
    expect(how).not.toContain("exact-hit");
  });
});
