// Deterministic fallback report. Used when the LLM call fails repeatedly
// (no API key, network error, or two consecutive guard violations).
//
// Copy is composed here — not pasted from workbook hook starters — so the
// fallback matches basic voice rules (no "be like", readable aspect grammar).

import type { AstrologyContext, RankedTransit } from "@/lib/astro/types";
import type { AstroLoreReport } from "@/lib/lore/types";
import type { AspectName } from "@/lib/data/aspectDrama";
import { aspectDramaByName } from "@/lib/data/aspectDrama";
import { houseZoneByNumber } from "@/lib/data/houseZones";
import { natalTargetByName } from "@/lib/data/natalTargets";

/** Workbook strings often use third person — user-facing fallback stays second person. */
function yourVoice(s: string): string {
  return s
    .replace(/\bthe user\b/gi, "you")
    .replace(/\btheir\b/gi, "your")
    .replace(/\bthem\b/gi, "you")
    .replace(/\bthey're\b/gi, "you're")
    .replace(/\bthey are\b/gi, "you are")
    .replace(/\bthey\b/gi, "you");
}

function spokenAspectWord(aspect: AspectName): string {
  if (aspect === "conjunction") return "conjunct";
  if (aspect === "opposition") return "opposite";
  return aspect;
}

/** "Neptune is conjunct your natal Moon" / "Mars is square your natal Sun" */
function aspectCopulaPhrase(aspect: AspectName): string {
  if (aspect === "conjunction") return "is conjunct";
  if (aspect === "opposition") return "is opposite";
  return `is ${aspect}`;
}

function behaviorPlainSecondPerson(aspect: AspectName): string {
  switch (aspect) {
    case "conjunction":
      return "Two chart themes sit on the same switch, so reactions and instincts can spike together before you have language for them.";
    case "square":
      return "Two needs disagree under pressure, so small irritations can feel bigger than the moment that triggered them.";
    case "opposition":
      return "A theme keeps showing up through another person or situation before you fully own it on your side.";
    case "trine":
      return "Related habits run with low friction, which can make the pattern feel automatic — even when you should still choose it on purpose.";
    case "sextile":
      return "There is a workable opening here, but it only becomes real if you move on it instead of waiting for proof.";
    default:
      return "This contact is asking for a clearer read on what you do when the stakes rise.";
  }
}

function aspectMechanicSnippet(aspect: AspectName, tp: string, ntLabel: string): string {
  switch (aspect) {
    case "conjunction":
      return `${tp} is stacked on your ${ntLabel}, so instincts and reactions can spike together before you have language for them.`;
    case "square":
      return `${tp} is squaring your ${ntLabel}, so two needs tug against each other and small friction reads huge.`;
    case "opposition":
      return `${tp} is opposite your ${ntLabel}, so the tension keeps showing up through another person or situation before you own your side.`;
    case "trine":
      return `${tp} is trine your ${ntLabel}, so related habits run smooth enough that you might not even notice you are rehearsing the same move.`;
    case "sextile":
      return `${tp} is sextile your ${ntLabel}, so there is a small opening, but it only counts if you act instead of waiting for proof.`;
    default:
      return `${tp} is tied to your ${ntLabel} by this aspect, so the headline contact is what is steering the week.`;
  }
}

function natalPlainLabel(target: RankedTransit["natalTarget"]): string {
  return target === "Ascendant" ? "Ascendant" : target;
}

export function fallbackReport(
  ctx: AstrologyContext,
  selected: RankedTransit
): AstroLoreReport {
  const aspect = aspectDramaByName[selected.aspect];
  const natal = natalTargetByName[selected.natalTarget];
  const housesKnown = ctx.natal.housesKnown && ctx.precision.birthTimeKnown;
  const houseInfo =
    housesKnown && typeof selected.transitHouse === "number"
      ? houseZoneByNumber[selected.transitHouse]
      : null;
  const natalHouseInfo =
    housesKnown && typeof selected.natalHouse === "number"
      ? houseZoneByNumber[selected.natalHouse]
      : null;

  const tp = selected.transitPlanet;
  const ts = selected.transitSign;
  const nt = selected.natalTarget;
  const ntLabel = natalPlainLabel(nt);
  const spoken = spokenAspectWord(selected.aspect);
  const lead = `${tp} ${spoken} your ${ntLabel}`;
  const natalSignClause = selected.natalTargetSign ? ` in ${selected.natalTargetSign}` : "";

  const chapterTitle = `Wait — Is This Actually About Your ${ntLabel}?`;
  const coreTopic = natal?.partOfUserHit
    ? yourVoice(natal.partOfUserHit.trim())
    : `how you work with ${ntLabel}`;
  const plainMeaning = yourVoice((aspect?.plainMeaning ?? "this contact is active in your chart right now.").trim());

  const oneLineSummary = `${lead} is turning the volume up on ${coreTopic}. ${plainMeaning.charAt(0).toUpperCase() + plainMeaning.slice(1)}${plainMeaning.endsWith(".") ? "" : "."}`.trim();

  const astroLore = [
    "Not you acting unbothered while your brain runs a full investigation.",
    `${yourVoice(`With ${lead} lit, one weird detail becomes a whole storyline.`)}`,
    behaviorPlainSecondPerson(selected.aspect),
    "You feel it when you clock silence, late replies, and who got looped in last.",
  ]
    .join(" ")
    .trim();

  const currentChapter = `This is what this stretch is asking you to notice: ordinary scenes read high-stakes because your system is loud about safety and belonging. ${yourVoice(`You want a clean read the sky will not hand over, so you keep scanning for proof you are not the side plot.`)}`.trim();

  const theMove =
    "Do not send the paragraph while you are still spun up. Your feelings are real; they are not automatically evidence. Wait for one straight fact before you turn a weird vibe into a full verdict.".trim();

  let whyThisIsShowingUp = `${tp} ${aspectCopulaPhrase(selected.aspect)} your natal ${ntLabel}${natalSignClause}. ${aspectMechanicSnippet(selected.aspect, tp, ntLabel)} The part of you tied to ${coreTopic} is what is getting squeezed.`.trim();
  if (housesKnown && typeof selected.natalHouse === "number" && natalHouseInfo) {
    whyThisIsShowingUp += ` Because your ${ntLabel} is in your ${selected.natalHouse}th house (${natalHouseInfo.genZLabel}), the plot shows up wherever ${natalHouseInfo.whereItShowsUp}.`.trim();
  }

  const natalActivation = selected.natalTargetSign
    ? `${ntLabel} in ${selected.natalTargetSign}`
    : `${ntLabel} as your anchor point in the chart`;

  const theme = `${spoken} ${tp} on ${ntLabel}: ${coreTopic}, signals, and filling in blanks too fast.`.trim();

  const coreQuestion = "Are you clocking something real, or building a case from thin air?".trim();

  const houseLine =
    housesKnown && houseInfo
      ? yourVoice(
          `You feel this loudest in your ${houseInfo.house}th house (${houseInfo.genZLabel}) — ${houseInfo.whereItShowsUp}.`
        )
      : null;

  const sourceMaterial = `Your natal ${ntLabel}${natalSignClause} anchors this read. This transit is about ${coreTopic}.`.trim();

  const currentSky = `Right now ${tp} is in ${ts}. That tint shows up in how you reach for certainty when the read goes fuzzy.${housesKnown && typeof selected.transitHouse === "number" ? ` Transit-wise it is moving through your ${selected.transitHouse}th house.` : ""}`.trim();

  const transitBreakdown = `${tp} in ${ts} ${aspectCopulaPhrase(selected.aspect)} your natal ${ntLabel}${natalSignClause}.`.trim();

  return {
    chapterTitle,
    oneLineSummary,
    astroLore,
    currentChapter,
    theMove,
    currentSky,
    whyThisIsShowingUp,
    sourceMaterial,
    astrologyBreakdown: {
      transit: transitBreakdown,
      natalActivation,
      houseArea: houseLine,
      theme,
      coreQuestion,
    },
    tags: [tp.toLowerCase(), selected.aspect, String(nt).toLowerCase()],
    intensity: Math.min(10, Math.max(1, Math.round(selected.score / 8))),
    precisionNote: ctx.precision.note,
    isFallback: true,
  };
}
