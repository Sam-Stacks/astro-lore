// Deterministic fallback report. Used when the LLM call fails repeatedly
// (no API key, network error, or two consecutive guard violations).
//
// Pulls voice from the workbook so the fallback still sounds like Astro Lore
// — just less specific than an LLM-generated chapter.

import type { AstrologyContext, RankedTransit } from "@/lib/astro/types";
import type { AstroLoreReport } from "@/lib/lore/types";
import { aspectDramaByName } from "@/lib/data/aspectDrama";
import { comboOverrideByKey } from "@/lib/data/comboOverrides";
import { houseZoneByNumber } from "@/lib/data/houseZones";
import { natalTargetByName } from "@/lib/data/natalTargets";
import { planetPersonaByName } from "@/lib/data/planetPersonas";
import { planetSignComboByKey } from "@/lib/data/planetSignCombos";

export function fallbackReport(
  ctx: AstrologyContext,
  selected: RankedTransit
): AstroLoreReport {
  const persona = planetPersonaByName[selected.transitPlanet];
  const aspect = aspectDramaByName[selected.aspect];
  const natal = natalTargetByName[selected.natalTarget];
  const combo =
    comboOverrideByKey[`${selected.transitPlanet}|${selected.transitSign}`] ??
    null;
  const generic = planetSignComboByKey[`${selected.transitPlanet}|${selected.transitSign}`];
  const houseInfo =
    typeof selected.transitHouse === "number"
      ? houseZoneByNumber[selected.transitHouse]
      : null;

  const hook =
    combo?.beLikeStarter ??
    generic?.hookStarter ??
    `${selected.transitPlanet} ${selected.aspect} your ${selected.natalTarget} be like:`;

  const behavior =
    combo?.behaviorBank ??
    generic?.plainBehavior ??
    `${persona?.doesInOutputs ?? "showing up"} in a way that touches your ${natal?.partOfUserHit ?? selected.natalTarget}.`;

  const truth =
    combo?.underneathTruth ??
    `Underneath: ${aspect?.behaviorCue ?? "the transit is asking for a real reaction, not a clean one."}`;

  const houseLine =
    ctx.precision.birthTimeKnown && houseInfo
      ? `Showing up in your ${houseInfo.house}th house (${houseInfo.genZLabel}) — ${houseInfo.whereItShowsUp}.`
      : ctx.precision.birthTimeKnown
        ? null
        : null;

  return {
    chapterTitle: `${selected.transitPlanet} ${selected.aspect} your ${selected.natalTarget}`,
    oneLineSummary: `${hook} ${behavior}`,
    sourceMaterial: `Your natal ${selected.natalTarget}${selected.natalTargetSign ? ` in ${selected.natalTargetSign}` : ""} is the spot getting touched. ${natal?.genZTranslation ?? ""}`.trim(),
    currentSky: `Today, ${selected.transitPlanet} is moving through ${selected.transitSign}${
      ctx.precision.birthTimeKnown && typeof selected.transitHouse === "number"
        ? ` in your ${selected.transitHouse}th house`
        : ""
    }.`,
    currentChapter: `${hook} ${behavior}`,
    astroLore: `${hook} ${behavior} ${truth}`,
    whyThisIsShowingUp:
      `${selected.transitPlanet} (${persona?.genZLabel ?? "current sky"}) is at a ${selected.aspect} to your natal ${selected.natalTarget}. ` +
      `That contact is what's making this read so specific right now.`,
    astrologyBreakdown: {
      transit: `${selected.transitPlanet} in ${selected.transitSign} is ${selected.aspect} your natal ${selected.natalTarget}${
        selected.natalTargetSign ? ` in ${selected.natalTargetSign}` : ""
      }.`,
      natalActivation: `${selected.natalTarget} is your ${natal?.partOfUserHit ?? "personal point"} — ${natal?.genZTranslation ?? ""}`.trim(),
      houseArea: houseLine,
      aspectMeaning: `${selected.aspect} = ${aspect?.dramaType ?? "drama"}. ${aspect?.behaviorCue ?? ""}`,
    },
    tags: [selected.transitPlanet.toLowerCase(), selected.aspect, String(selected.natalTarget).toLowerCase()],
    intensity: Math.min(10, Math.max(1, Math.round(selected.score / 8))),
    precisionNote: ctx.precision.note,
    isFallback: true,
  };
}
