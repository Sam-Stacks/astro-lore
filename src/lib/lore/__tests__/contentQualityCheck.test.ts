import { describe, it, expect } from "vitest";
import {
  contentQualityCheck,
  formatContentQualityReminder,
  ASTRO_LORE_SCENE_DENSITY_RETRY_HINT,
} from "@/lib/lore/contentQualityCheck";
import { buildPromptContext } from "@/lib/lore/buildPromptContext";
import type { AstrologyContext } from "@/lib/astro/types";
import type { AstroLoreReport } from "@/lib/lore/types";
import type { RankedTransit } from "@/lib/astro/types";

const MIN_SCENE_ASTRO_LORE = `Someone left you on read all afternoon.
A group photo went up and you were not in the frame.
Someone said "we thought you knew" about last night.
"Did I do something wrong?"
"Would anyone text if I went quiet?"`;

function baseReport(overrides: Partial<AstroLoreReport>): AstroLoreReport {
  return {
    chapterTitle: "T",
    oneLineSummary: "S",
    astroLore: MIN_SCENE_ASTRO_LORE,
    currentChapter: "cc",
    howLongThisLasts: "hl",
    discernmentGuide: {
      spiralingIf: ["s1", "s2", "s3", "s4"],
      trustIntuitionIf: ["t1", "t2", "t3", "t4"],
    },
    theMove: "mv",
    currentSky: "x",
    whyThisIsShowingUp: "w",
    sourceMaterial: "Your natal Moon in Libra is the baseline.",
    astrologyBreakdown: {
      transit: "x",
      natalActivation: "x",
      houseArea: null,
      aspectMeaning: "Conjunction means the two symbols sit together by degree.",
      theme: "th",
      coreQuestion: "cq",
    },
    tags: ["a"],
    intensity: 5,
    precisionNote: null,
    isFallback: false,
    ...overrides,
  };
}

const neptuneSelected: RankedTransit = {
  transitPlanet: "Neptune",
  transitSign: "Aries",
  transitHouse: 11,
  aspect: "conjunction",
  natalTarget: "Moon",
  natalTargetSign: "Aries",
  natalHouse: 11,
  orbDegrees: 1,
  applying: true,
  score: 50,
  scoreReasons: [],
};

const saturnMarsSelected: RankedTransit = {
  transitPlanet: "Saturn",
  transitSign: "Aries",
  transitHouse: 7,
  aspect: "conjunction",
  natalTarget: "Mars",
  natalTargetSign: "Aries",
  natalHouse: 7,
  orbDegrees: 0.5,
  applying: true,
  score: 50,
  scoreReasons: [],
};

const plutoAscendantSelected: RankedTransit = {
  transitPlanet: "Pluto",
  transitSign: "Aquarius",
  transitHouse: 4,
  aspect: "square",
  natalTarget: "Ascendant",
  natalTargetSign: "Gemini",
  natalHouse: 1,
  orbDegrees: 1,
  applying: true,
  score: 80,
  scoreReasons: [],
};

const context: AstrologyContext = {
  user: {
    name: "Test",
    birthTimeKnown: true,
    outputLanguage: "en",
  },
  natal: {
    sunSign: "Cancer",
    moonSign: "Libra",
    risingSign: "Aries",
    housesKnown: true,
    planets: [{ planet: "Mars", sign: "Aries", house: 7 }],
  },
  currentSky: {
    dateTimeISO: "2026-05-20T12:00:00.000Z",
    transitingPlanets: [{ planet: "Saturn", sign: "Aries", house: 7, retrograde: false }],
  },
  rankedTransits: [saturnMarsSelected],
  precision: {
    birthTimeKnown: true,
    housesReliable: true,
    note: null,
  },
};

describe("contentQualityCheck", () => {
  it("fails Neptune howLongThisLasts that shrinks to a few days", () => {
    const r = baseReport({
      howLongThisLasts: "This vibe is here for a few days, so soak it up while Neptune is direct.",
    });
    const c = contentQualityCheck(r, neptuneSelected);
    expect(c.ok).toBe(false);
    if (c.ok) return;
    expect(c.reasons.some((x) => x.includes("howLongThisLasts"))).toBe(true);
  });

  it("allows Neptune long-wave copy", () => {
    const r = baseReport({
      howLongThisLasts:
        "This is not a random two-day mood. Neptune moves slowly, so this chapter can come in waves.",
    });
    expect(contentQualityCheck(r, neptuneSelected).ok).toBe(true);
  });

  it("fails reassurance bullets in trustIntuitionIf", () => {
    const r = baseReport({
      discernmentGuide: {
        spiralingIf: ["a", "b", "c", "d"],
        trustIntuitionIf: [
          "You notice a pattern of your friends being consistent in their support.",
          "t2",
          "t3",
          "t4",
        ],
      },
    });
    const c = contentQualityCheck(r, neptuneSelected);
    expect(c.ok).toBe(false);
    if (c.ok) return;
    expect(c.reasons.some((x) => x.includes("trustIntuitionIf"))).toBe(true);
  });

  it("fails theMove that invalidates with all in your head", () => {
    const r = baseReport({
      theMove: "If your pals are messaging back, maybe it is all in your head.",
    });
    const c = contentQualityCheck(r, neptuneSelected);
    expect(c.ok).toBe(false);
    if (c.ok) return;
    expect(c.reasons.some((x) => x.includes("theMove"))).toBe(true);
  });

  it("fails fake slang in astroLore", () => {
    const r = baseReport({
      astroLore: "Neptune is basically your delulu fog machine this week.",
    });
    const c = contentQualityCheck(r, neptuneSelected);
    expect(c.ok).toBe(false);
    if (c.ok) return;
    expect(c.reasons.some((x) => x.includes("delulu"))).toBe(true);
  });

  it("respects activeWindowLabel quick_hit for Jupiter", () => {
    const jupiter: RankedTransit = {
      ...neptuneSelected,
      transitPlanet: "Jupiter",
      activeWindowLabel: "quick_hit",
    };
    const r = baseReport({ howLongThisLasts: "A tight few days of intensity, then it lifts." });
    expect(contentQualityCheck(r, jupiter).ok).toBe(true);
  });

  it("fails internal mechanic leak in narrative fields", () => {
    const r = baseReport({
      howLongThisLasts: "Whether it is still tightening is not spelled out in the facts.",
    });
    const c = contentQualityCheck(r, neptuneSelected);
    expect(c.ok).toBe(false);
    if (c.ok) return;
    expect(c.reasons.some((x) => x.includes("howLongThisLasts"))).toBe(true);
  });

  it("fails aspect mechanic words in astroLore", () => {
    const r = baseReport({
      astroLore: `It starts small.
Someone replies later than usual.
Everyone laughs at something you missed.
A group photo goes up without you.
"Did I miss something?"
"Would they notice if I stopped showing up?"
It feels like a square between what you want and what you said.`,
    });
    const c = contentQualityCheck(r, neptuneSelected);
    expect(c.ok).toBe(false);
    if (c.ok) return;
    expect(c.reasons.some((x) => x.includes("astroLore"))).toBe(true);
  });

  it("fails squad slang", () => {
    const r = baseReport({
      astroLore: `${MIN_SCENE_ASTRO_LORE}\nYour squad is acting weird.`,
    });
    const c = contentQualityCheck(r, neptuneSelected);
    expect(c.ok).toBe(false);
    if (c.ok) return;
    expect(c.reasons.some((x) => x.includes("squad"))).toBe(true);
  });

  it("fails astroLore scene density when concrete details are too thin", () => {
    const r = baseReport({
      astroLore: `"Did I miss something?"
"Would they notice?"
You keep staring at your phone.
You keep staring at your phone again.
This is a lot.`,
    });
    const c = contentQualityCheck(r, neptuneSelected);
    expect(c.ok).toBe(false);
    if (c.ok) return;
    expect(c.reasons.some((x) => x.includes("scene density"))).toBe(true);
  });

  it("fails astroLore scene density on abstract opening", () => {
    const r = baseReport({
      astroLore: `This is about belonging and fear.
Someone left you on read.
A group photo went up without you.
Someone said "we thought you knew" about the plan.
"Did I miss something?"
"Would they notice if I went quiet?"`,
    });
    const c = contentQualityCheck(r, neptuneSelected);
    expect(c.ok).toBe(false);
    if (c.ok) return;
    expect(c.reasons.some((x) => x.includes("scene density") && x.includes("abstract"))).toBe(true);
  });

  it("allows a thought-rich non-friendship astroLore with few allowlist details (combined scene-richness)", () => {
    const r = baseReport({
      astroLore: `It lands wrong the second you read it.
You typed the whole reply, then deleted it.
"Did they mean it like that?"
"Why am I the one always smoothing this over?"
"Am I allowed to be this annoyed?"
"Would they even notice if I pushed back?"`,
    });
    expect(contentQualityCheck(r, saturnMarsSelected).ok).toBe(true);
  });

  it("allows typed and deleted detail split across lines", () => {
    const r = baseReport({
      astroLore: `It lands wrong the second you read it.
You typed the whole reply.
Then deleted it before anyone saw it.
"Did they mean it like that?"
"Am I allowed to be this annoyed?"
"Would they even notice if I pushed back?"`,
    });

    expect(contentQualityCheck(r, saturnMarsSelected).ok).toBe(true);
  });

  it("allows an Ascendant scene with concrete photo and tag behavior", () => {
    const r = baseReport({
      astroLore: `Your friend tags you in a group photo, and you zoom in on yourself before looking at anyone else.
It is not even a terrible picture. That is what makes it annoying.
You leave it alone, maybe even like the post, but later you check it again.
"Is that how people read me?"
"Did I seem weird?"
You know it is just a photo. Still, it bothers you.`,
    });

    expect(contentQualityCheck(r, plutoAscendantSelected).ok).toBe(true);
  });

  it("allows a private-recognition scene with one concrete micro-behavior", () => {
    const r = baseReport({
      astroLore: `You close the app, reopen it, and check who liked it.
Nothing changed. That is what makes it worse.
You pretend not to care, then reread the caption anyway.
"Did I make it weird?"
"Would they have tagged me if I looked normal?"
You know it is not that deep. Still, you checked.`,
    });

    expect(contentQualityCheck(r, plutoAscendantSelected).ok).toBe(true);
  });

  it("fails therapy-poetic abstraction in astroLore", () => {
    const r = baseReport({
      astroLore: `Your public persona is clashing with hidden chaos.
Shadows of self-doubt rise while you are walking a tightrope between identity and authenticity.
The contrast is loud, and you try to project confidence while your inner chaos asks for emotional truth.`,
    });
    const c = contentQualityCheck(r, plutoAscendantSelected);
    expect(c.ok).toBe(false);
    if (c.ok) return;
    expect(c.reasons.some((x) => x.includes("therapy-poetic abstraction"))).toBe(true);
  });

  it("fails Ascendant astroLore that uses abstract identity labels instead of behavior", () => {
    const r = baseReport({
      astroLore: `Your public persona starts fighting with your private chaos.
Everyone sees your confidence while your identity shifts under the surface.
"Am I authentic enough?"
"Would they see the shadow underneath?"
The contrast is loud.`,
    });
    const c = contentQualityCheck(r, plutoAscendantSelected);
    expect(c.ok).toBe(false);
    if (c.ok) return;
    expect(c.reasons.some((x) => x.includes("Ascendant"))).toBe(true);
  });

  it("fails astroLore over the private-recognition word limit", () => {
    const r = baseReport({
      astroLore: `You close the app, reopen it, and check who liked it.
"Did I make it weird?"
"Would they have tagged me if I looked normal?"
You keep trying to convince yourself it is only a photo, but then you start replaying the whole night, the joke you made too quickly, the moment nobody answered, the face you made when someone pointed the camera at you, and the way you suddenly felt like everyone else knew how to be seen without making it a whole thing. You leave the post alone, then look again later, annoyed that such a small detail has taken up this much room in your head. You check it one more time before bed, then get annoyed at yourself for checking, then check whether anyone new liked it anyway.`,
    });
    const c = contentQualityCheck(r, plutoAscendantSelected);
    expect(c.ok).toBe(false);
    if (c.ok) return;
    expect(c.reasons.some((x) => x.includes("under 120 words"))).toBe(true);
  });

  it("fails thought-only astroLore with no concrete observable moment", () => {
    const r = baseReport({
      astroLore: `It lands wrong the second you read it.
"Did they mean it like that?"
"Why am I the one always smoothing this over?"
"Am I allowed to be this annoyed?"
"Would they even notice if I pushed back?"`,
    });
    const c = contentQualityCheck(r, saturnMarsSelected);
    expect(c.ok).toBe(false);
    if (c.ok) return;
    expect(c.reasons.some((x) => x.includes("at least 1 concrete observable moment"))).toBe(true);
  });

  it("fails astroLore that names a house", () => {
    const r = baseReport({
      astroLore: `You saw a late reply in the group chat.
A missed invite showed up in email.
You were not in the group photo.
They said "we thought you knew."
You keep thinking about your 11th house drama like it is a courtroom.
"Did I miss something?"
"Would they notice?"`,
    });
    const c = contentQualityCheck(r, neptuneSelected);
    expect(c.ok).toBe(false);
    if (c.ok) return;
    expect(c.reasons.some((x) => x.includes("houses"))).toBe(true);
  });

  it("fails footnote clunk in whyThisIsShowingUp", () => {
    const r = baseReport({
      whyThisIsShowingUp:
        "Mars is stacked on your Moon before you have language for them. The part of you tied to heat is getting squeezed.",
    });
    const c = contentQualityCheck(r, neptuneSelected);
    expect(c.ok).toBe(false);
    if (c.ok) return;
    expect(c.reasons.some((x) => x.includes("whyThisIsShowingUp"))).toBe(true);
  });

  it("formatContentQualityReminder mentions outer planets, trust list rules, scene-only astroLore, and scene-density retry", () => {
    const t = formatContentQualityReminder(["test"]);
    expect(t).toContain("Uranus");
    expect(t).toContain("trustIntuitionIf");
    expect(t).toContain("scene only");
    expect(t).toContain("not spelled out in the facts");
    expect(t).toContain(ASTRO_LORE_SCENE_DENSITY_RETRY_HINT);
    expect(t).toContain("at least 2 quoted or question-style inner thoughts");
    expect(t).toContain("at least 1 concrete observable moment");
    expect(t).toContain("at least 4 total scene beats");
    expect(t).not.toContain("plus at least 3 concrete");
  });

  it("buildPromptContext describes the same combined scene-density floor as the checker", () => {
    const prompt = buildPromptContext(context, saturnMarsSelected);

    expect(prompt.system).toContain("at least 2 short quoted inner-thought lines");
    expect(prompt.system).toContain("at least 1 concrete observable micro-moment");
    expect(prompt.system).toContain("at least 4 total scene beats");
    expect(prompt.system).toContain("low concrete floor plus combined floor");
    expect(prompt.system).not.toContain("plus at least 3 concrete");
  });

  it("buildPromptContext integrates the voice-artifact public/private split", () => {
    const prompt = buildPromptContext(context, saturnMarsSelected);

    expect(prompt.system).toContain("Astrology is source data, not the public voice");
    expect(prompt.system).toContain("personal file");
    expect(prompt.system).toContain("If it sounds like a horoscope, translate it");
    expect(prompt.system).toContain("Make it more specific, not more Gen Z");
    expect(prompt.system).toContain("Astrology terms are receipts");
    expect(prompt.system).toContain("If the natal target is Ascendant");
    expect(prompt.system).toContain("how people read you");
    expect(prompt.system).toContain("the version of you people meet first");
  });

  it("buildPromptContext targets specific recognition over therapy-poetic prose", () => {
    const prompt = buildPromptContext(context, saturnMarsSelected);

    expect(prompt.system).toContain("Less impressive writing. More accurate noticing.");
    expect(prompt.system).toContain("privately admitting something small");
    expect(prompt.system).toContain("Keep astroLore under 120 words");
    expect(prompt.system).toContain("zooming in on your own face");
    expect(prompt.system).toContain("public persona");
    expect(prompt.system).toContain("checking how you came across");
  });
});
