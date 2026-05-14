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

function aspectMeaningPlain(
  aspect: AspectName,
  transitPlanet: string,
  natalLabel: string
): string {
  switch (aspect) {
    case "conjunction":
      return (
        "Conjunction means the two symbols are stacked together. " +
        `${transitPlanet} is not observing your ${natalLabel} from a distance; it is sitting directly on that natal point.`
      );
    case "square":
      return (
        "A square is friction between two needs. " +
        `${transitPlanet} and your ${natalLabel} are pulling in different directions, so compromise can feel like a cost, not a relief.`
      );
    case "opposition":
      return (
        "An opposition stretches one theme across another person or outside event. " +
        `${transitPlanet} opposite your ${natalLabel} can read as push–pull, projection, or a fight you keep replaying.`
      );
    case "trine":
      return (
        "A trine is flow with little resistance. " +
        `${transitPlanet} trine your ${natalLabel} makes related moves feel easy — which can also mean you barely notice you are doing them.`
      );
    case "sextile":
      return (
        "A sextile is a small, usable opening. " +
        `${transitPlanet} sextile your ${natalLabel} is a green light that still needs you to act, not just notice.`
      );
    default:
      return `${transitPlanet} and your ${natalLabel} are tied by a ${aspect} aspect — same headline transit as your chart facts.`;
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

  const tp = selected.transitPlanet;
  const ts = selected.transitSign;
  const nt = selected.natalTarget;
  const ntLabel = natalPlainLabel(nt);
  const spoken = spokenAspectWord(selected.aspect);
  const lead = `${tp} ${spoken} your ${ntLabel}`;
  const natalSignClause = selected.natalTargetSign ? ` in ${selected.natalTargetSign}` : "";

  const chapterTitle = `When ${tp} meets your ${ntLabel}`;
  const coreTopic = natal?.partOfUserHit
    ? yourVoice(natal.partOfUserHit.trim())
    : `how you work with ${ntLabel}`;
  const plainMeaning = yourVoice((aspect?.plainMeaning ?? "this contact is active in your chart right now.").trim());

  const oneLineSummary = `${lead} is turning the volume up on ${coreTopic}. ${plainMeaning.charAt(0).toUpperCase() + plainMeaning.slice(1)}${plainMeaning.endsWith(".") ? "" : "."}`.trim();

  const astroLore = `${yourVoice(`This chapter keeps tightening on one question: what reads as real when ${lead} has the floor?`)} ${behaviorPlainSecondPerson(selected.aspect)} You clock it in small tells, the stories you tell yourself after silence, and how fast you swap between acting fine and scanning for proof.`.trim();

  const currentChapter = `This is the stretch you are living: ordinary moments carry extra weight because your needs are not neutral right now. ${yourVoice(`You want a clean read the sky will not hand over, and every half-signal tests whether you can stay honest instead of racing ahead of the facts.`)}`.trim();

  const theMove =
    "Do not send the long message while you are still spun up. Say the smallest true thing first, or wait until you have at least one detail you did not invent to stand on.".trim();

  const whyThisIsShowingUp = `${tp} ${aspectCopulaPhrase(selected.aspect)} your natal ${ntLabel}${natalSignClause}, so the part of you tied to ${coreTopic} is under direct sky pressure right now.`.trim();

  const houseLine =
    housesKnown && houseInfo
      ? yourVoice(
          `You feel this loudest in your ${houseInfo.house}th house (${houseInfo.genZLabel}) — ${houseInfo.whereItShowsUp}.`
        )
      : null;

  const sourceMaterial = `Your natal ${ntLabel}${natalSignClause} anchors this read. This transit is about ${coreTopic}.`.trim();

  const currentSky = `Right now ${tp} is in ${ts}${
    housesKnown && typeof selected.transitHouse === "number"
      ? `, moving through your ${selected.transitHouse}th house`
      : ""
  }.`.trim();

  const transitBreakdown = `${tp} in ${ts} ${aspectCopulaPhrase(selected.aspect)} your natal ${ntLabel}${natalSignClause}.`.trim();

  const natalActivation = `${ntLabel} is your ${natal?.partOfUserHit ?? "personal point"}.`.trim();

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
      aspectMeaning: aspectMeaningPlain(selected.aspect, tp, ntLabel),
    },
    tags: [tp.toLowerCase(), selected.aspect, String(nt).toLowerCase()],
    intensity: Math.min(10, Math.max(1, Math.round(selected.score / 8))),
    precisionNote: ctx.precision.note,
    isFallback: true,
  };
}
