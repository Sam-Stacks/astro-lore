// Deterministic fallback report. Used when the LLM call fails repeatedly
// (no API key, network error, or two consecutive guard violations).
//
// Pulls voice from the workbook so the fallback still sounds like Astro Lore
// — just less specific than an LLM-generated chapter.

import type { AstrologyContext, RankedTransit } from "@/lib/astro/types";
import type { AstroLoreReport } from "@/lib/lore/types";
import type { PlanetSignCombo } from "@/lib/data/planetSignCombos";
import { aspectDramaByName } from "@/lib/data/aspectDrama";
import { comboOverrideByKey } from "@/lib/data/comboOverrides";
import { houseZoneByNumber } from "@/lib/data/houseZones";
import { natalTargetByName } from "@/lib/data/natalTargets";
import { planetPersonaByName } from "@/lib/data/planetPersonas";
import { planetSignComboByKey } from "@/lib/data/planetSignCombos";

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

function comboBody(combo: PlanetSignCombo | null): string {
  if (!combo) return "";
  // `plainBehavior` often repeats the hook's "Planet in Sign" and has awkward grammar;
  // `genZComboPersonality` is the readable one-liner from the workbook.
  return combo.genZComboPersonality.trim();
}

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
  const generic = planetSignComboByKey[`${selected.transitPlanet}|${selected.transitSign}`] ?? null;
  const houseInfo =
    typeof selected.transitHouse === "number"
      ? houseZoneByNumber[selected.transitHouse]
      : null;

  const hook =
    combo?.beLikeStarter ??
    generic?.hookStarter ??
    `${selected.transitPlanet} ${selected.aspect} your ${selected.natalTarget} be like:`;

  let behavior: string;
  if (combo?.behaviorBank?.trim()) {
    behavior = yourVoice(combo.behaviorBank.trim());
  } else if (generic) {
    behavior = yourVoice(comboBody(generic));
  } else {
    const raw = `${persona?.doesInOutputs ?? "showing up"} in a way that hits your ${natal?.partOfUserHit ?? String(selected.natalTarget).toLowerCase()}.`;
    behavior = yourVoice(raw);
  }

  const truth = yourVoice(
    (
      combo?.underneathTruth ??
      `${aspect?.behaviorCue ?? "The pattern wants a real reaction, not a clean one."}`
    ).trim()
  );

  const houseLine =
    ctx.precision.birthTimeKnown && houseInfo
      ? yourVoice(
          `You feel this loudest in your ${houseInfo.house}th house (${houseInfo.genZLabel}) — ${houseInfo.whereItShowsUp}.`
        )
      : null;

  const natalFlavor = yourVoice(
    (natal?.genZTranslation ?? "").trim()
  );

  const chapterBody = `${hook} ${behavior}`.replace(/\s+/g, " ").trim();
  const loreBlock = `${chapterBody} ${truth}`.replace(/\s+/g, " ").trim();

  return {
    chapterTitle: `${selected.transitPlanet} ${selected.aspect} your ${selected.natalTarget}`,
    oneLineSummary: chapterBody,
    sourceMaterial: `Your natal ${selected.natalTarget}${
      selected.natalTargetSign ? ` in ${selected.natalTargetSign}` : ""
    } is what this transit is pressing on. ${natalFlavor}`.trim(),
    currentSky: `Right now ${selected.transitPlanet} is in ${selected.transitSign}${
      ctx.precision.birthTimeKnown && typeof selected.transitHouse === "number"
        ? `, crossing your ${selected.transitHouse}th house`
        : ""
    }.`,
    currentChapter: chapterBody,
    astroLore: loreBlock,
    whyThisIsShowingUp:
      `${selected.transitPlanet} (${persona?.genZLabel ?? "the sky"}) is ${selected.aspect} your natal ${selected.natalTarget}. ` +
      `That exact contact is why this chapter is yours right now.`,
    astrologyBreakdown: {
      transit: `${selected.transitPlanet} in ${selected.transitSign} is ${selected.aspect} your natal ${selected.natalTarget}${
        selected.natalTargetSign ? ` in ${selected.natalTargetSign}` : ""
      }.`,
      natalActivation: `${selected.natalTarget} is your ${natal?.partOfUserHit ?? "personal point"}${natalFlavor ? ` — ${natalFlavor}` : ""}`.trim(),
      houseArea: houseLine,
      aspectMeaning: yourVoice(
        `${selected.aspect}: ${aspect?.dramaType ?? "drama"}. ${aspect?.behaviorCue ?? ""}`.trim()
      ),
    },
    tags: [selected.transitPlanet.toLowerCase(), selected.aspect, String(selected.natalTarget).toLowerCase()],
    intensity: Math.min(10, Math.max(1, Math.round(selected.score / 8))),
    precisionNote: ctx.precision.note,
    isFallback: true,
  };
}
