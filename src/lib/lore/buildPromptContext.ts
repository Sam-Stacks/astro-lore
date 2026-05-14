// Compose the system + user prompts for the LLM. This is the place that
// looks up the rule pack entries based on the top-ranked transit and
// hands the model a tight, factual brief.
//
// Lookup precedence (per .cursor/rules/astro-lore.mdc):
//   comboOverrides[planet|sign]   -- authored layer, beats the generic
//   planetSignCombos[planet|sign] -- auto-generated baseline
//
// The model is told: facts cannot be invented, banned phrases cannot appear,
// houses/rising cannot be claimed when birth time is unknown.

import type { AstrologyContext, RankedTransit } from "@/lib/astro/types";
import { aspectDramaByName, type AspectName } from "@/lib/data/aspectDrama";
import { bannedPhraseStrings } from "@/lib/data/bannedPhrases";
import { comboOverrideByKey } from "@/lib/data/comboOverrides";
import { houseZoneByNumber } from "@/lib/data/houseZones";
import { natalTargetByName } from "@/lib/data/natalTargets";
import { planetPersonaByName } from "@/lib/data/planetPersonas";
import { planetSignComboByKey } from "@/lib/data/planetSignCombos";
import { signVibeByName } from "@/lib/data/signVibes";
import { promptTemplate } from "@/lib/lore/rulePack";

export type PromptContext = {
  system: string;
  user: string;
  selectedTransit: RankedTransit;
};

/** Natural wording for the transit lead-in (e.g. Neptune conjunct your Moon). */
function spokenAspectWord(aspect: AspectName): string {
  if (aspect === "conjunction") return "conjunct";
  if (aspect === "opposition") return "opposite";
  return aspect;
}

function comboBlock(planet: string, sign: string): string {
  const key = `${planet}|${sign}`;
  const override = comboOverrideByKey[key];
  if (override) {
    return [
      `Authored archetype: ${override.archetype}`,
      `Required hook starter: ${override.beLikeStarter}`,
      `Behavior bank: ${override.behaviorBank}`,
      `Underneath truth: ${override.underneathTruth}`,
    ].join("\n");
  }
  const combo = planetSignComboByKey[key];
  if (combo) {
    return [
      `Combo personality: ${combo.genZComboPersonality}`,
      `Plain-English behavior: ${combo.plainBehavior}`,
      `Required hook starter: ${combo.hookStarter}`,
    ].join("\n");
  }
  return `Combo personality: (unknown ${planet} in ${sign} — derive from planet persona + sign vibe above)`;
}

export function buildPromptContext(ctx: AstrologyContext): PromptContext {
  if (ctx.rankedTransits.length === 0) {
    throw new Error("buildPromptContext: no ranked transits provided");
  }
  const top = ctx.rankedTransits[0];

  const persona = planetPersonaByName[top.transitPlanet];
  const vibe = signVibeByName[top.transitSign];
  const aspectInfo = aspectDramaByName[top.aspect];
  const natal = natalTargetByName[top.natalTarget];
  const houseInfo =
    typeof top.transitHouse === "number" ? houseZoneByNumber[top.transitHouse] : null;
  const natalHouseInfo =
    typeof top.natalHouse === "number" ? houseZoneByNumber[top.natalHouse] : null;

  const transitLeadIn = `${top.transitPlanet} ${spokenAspectWord(top.aspect)} your ${top.natalTarget}`;

  const transitSummary =
    `${top.transitPlanet} in ${top.transitSign}` +
    (typeof top.transitHouse === "number" ? ` (in your ${top.transitHouse}th house)` : "") +
    ` is ${top.aspect} natal ${top.natalTarget}` +
    (top.natalTargetSign ? ` in ${top.natalTargetSign}` : "") +
    (typeof top.natalHouse === "number" ? ` (your ${top.natalHouse}th house)` : "") +
    (typeof top.orbDegrees === "number" ? ` — orb ${top.orbDegrees.toFixed(1)}°` : "") +
    (top.applying === true ? ", applying" : top.applying === false ? ", separating" : "");

  const bannedListBlock = [
    "BANNED PHRASES — verbatim forbidden in EVERY JSON string value (chapterTitle, summaries, paragraphs, breakdown lines, tags, precisionNote if you write one, etc.):",
    ...bannedPhraseStrings.map((p) => `  - "${p}"`),
    "",
    "HARD RULE: Do not use any banned phrase verbatim anywhere in the JSON values. Do not sneak the same cliché back with light rewording.",
  ].join("\n");

  const precisionLine = ctx.precision.birthTimeKnown
    ? "Birth time IS known. You may reference houses and rising sign IF they appear in the facts above."
    : "Birth time is UNKNOWN. Do NOT mention rising sign, ascendant, or any specific house. Set precisionNote in the output.";

  const system = [
    promptTemplate.system,
    "",
    "STYLE:",
    promptTemplate.style,
    "",
    "FORMULA:",
    promptTemplate.formula,
    "",
    "A verbatim-forbidden banned phrase list is printed at the END of this system message (under OUTPUT). Read it before you write. Those substrings must never appear in any JSON string value.",
    "",
    "QUALITY BAR:",
    promptTemplate.qualityBar,
    "",
    "REPORT READ ORDER (write so the JSON fields read in this emotional → support arc):",
    "1) chapterTitle → 2) oneLineSummary (hook) → 3) astroLore (emotional theme / inner-pattern collage) → 4) currentChapter (live scene + stakes) → 5) theMove (what to do / not do — short) → 6) currentSky (transit-in-sign context) → 7) whyThisIsShowingUp → 8) astrologyBreakdown + sourceMaterial (natal baseline).",
    "",
    "VOICE — TITLE + HOOK (chapterTitle, oneLineSummary):",
    "- chapterTitle: a short, memorable chapter name (like a TV episode title). Never use \"Planet in Sign be like:\". Never use the phrase \"be like\" in chapterTitle. Never use \"vibes\" in chapterTitle.",
    "- oneLineSummary is the HOOK under the title: name the real transit in plain English early in the sentence. Never use \"be like\" in oneLineSummary. Use this lead pattern (adjust words as needed): \"" +
      transitLeadIn +
      " is …\" where the rest is a clear behavioral sting. No vague filler: avoid \"vibes\", \"things get intense\", \"who even knows\".",
    "- Do not paste rule-pack hook starters or combo \"be like\" lines verbatim into chapterTitle or oneLineSummary if they would break the rules above.",
    "",
    "VOICE — EMOTIONAL BODY (astroLore, currentChapter, theMove) then SUPPORT (currentSky, whyThisIsShowingUp, astrologyBreakdown.aspectMeaning):",
    "- astroLore (first long read after the hook): emotional theme / chapter vibe — inner monologue, recognizable behaviors, how the pattern shows up in life. Must NOT repeat the hook sentence verbatim or restate the same core beat as oneLineSummary; add texture, consequence, and specificity.",
    "- currentChapter: the LIVE chapter — scene + stakes + what is tense right now. A NEW layer versus astroLore (not the same thesis restated). Name the transit relationship plainly once if it helps clarity.",
    "- theMove: what to do / not do — 2–4 short sentences, second person, directive but not preachy. Must not copy-paste whole sentences from astroLore or currentChapter.",
    "- currentSky: supporting sky context — where the headline transit planet is in the zodiac now, plus one plain sentence on how that colors instincts/needs relevant to the natal target. Not a weather report of the whole chart.",
    "- whyThisIsShowingUp: plain-English astrology. State transit planet + how the aspect hits + natal target, then one sentence on what that means in real life. Avoid generic therapy cadence.",
    "- aspectMeaning: explain the aspect dynamic in plain English (what the geometry does to two chart factors). You may add one vivid clause after the clear explanation; avoid meme-only labels.",
    "- Across astroLore, currentChapter, theMove, whyThisIsShowingUp, aspectMeaning: at most one slang or metaphor per paragraph; prefer emotionally specific plain English.",
    "- Forbidden filler in those fields: \"things get intense\", \"who even knows\", empty use of \"vibes\".",
    "",
    "GOOD EXAMPLE — whyThisIsShowingUp:",
    '"Saturn is conjunct your natal Mars, so the part of you that acts, defends, pushes, and reacts is meeting pressure, delay, or consequence. That can make ordinary conflict feel heavier because the chart is describing friction around action itself."',
    "",
    "GOOD EXAMPLE — aspectMeaning:",
    '"Conjunction means the two symbols are stacked together. Saturn is not politely observing your Mars; it is sitting directly on the action point, making impulse, anger, drive, and restraint harder to separate."',
    "",
    "CRITICAL FACT RULES:",
    "- You are interpreting astrology facts that are already chosen. Do not invent or substitute a different transit, aspect, planet, sign, or natal target.",
    "- Only name the active transit planet, aspect, and natal target listed in the FACTS section.",
    "- Do not name a planet, sign, or house that is not in the FACTS section.",
    "- ONE TRANSIT ONLY: In chapterTitle, oneLineSummary, currentSky, currentChapter, astroLore, theMove, whyThisIsShowingUp, sourceMaterial, and every astrologyBreakdown field (transit, natalActivation, houseArea, aspectMeaning), discuss ONLY the selected headline transit from the FACTS block — except sourceMaterial, which must describe ONLY the activated natal baseline (see below). Do not mention any other ranked transit, other transiting-to-natal aspect, or other sky actors (for example no Saturn/Jupiter lines if the headline is Mars). currentSky describes where the headline transit planet is now — not a weather report of the whole chart.",
    "- sourceMaterial (natal baseline only): Write 1–2 sentences in second person (you/your). Name your natal point being lit up (the natal target from FACTS) and include its sign in plain language when that sign is in the facts (e.g. \"Your natal Sun in Cancer is the source material here: …\"). Explain what that point is in real life — instincts, needs, how you protect yourself — grounded in the natal target line from FACTS, not generic labels. Never output placeholders like \"Astrology Facts\", \"Natal chart\", or \"Source material\" as the whole field. Do not mention other transits here either.",
    `- ${precisionLine}`,
    "",
    "OUTPUT:",
    "Return a single JSON object that exactly matches the AstroLoreReport schema you have been bound to. " +
      "Every required field must be present. astroLore + currentChapter + theMove should feel like a tight emotional arc (theme → live stakes → move), not horoscope filler. " +
      "The sourceMaterial field must read like a concrete natal baseline paragraph, not a section title.",
    "",
    bannedListBlock,
  ].join("\n");

  const userParts: string[] = [
    `USER: ${ctx.user.name}. Output language: ${ctx.user.outputLanguage}.`,
    `Current sky time (UTC): ${ctx.currentSky.dateTimeISO}`,
    "",
    "FACTS (selected headline transit only — do not invent or substitute; do not discuss any other transit in the main report fields):",
    `- Lead-in phrase (open the HOOK in oneLineSummary early; do not paste verbatim into astroLore as the opening line): ${transitLeadIn}`,
    `- ${transitSummary}`,
    `- Natal target ${top.natalTarget} (${natal?.partOfUserHit ?? "personal point"}): ${natal?.genZTranslation ?? ""}`,
    `- Aspect "${top.aspect}" = ${aspectInfo?.dramaType ?? ""} — ${aspectInfo?.behaviorCue ?? ""}`,
  ];
  if (houseInfo) {
    userParts.push(
      `- Transit house ${houseInfo.house} (${houseInfo.genZLabel}): ${houseInfo.exampleBehavior}`
    );
  }
  if (natalHouseInfo) {
    userParts.push(
      `- Natal house ${natalHouseInfo.house} (${natalHouseInfo.genZLabel}): ${natalHouseInfo.whereItShowsUp}`
    );
  }
  userParts.push(
    "",
    "RULE-PACK VOICE (use this to shape tone — but never override the facts above):",
    `Transit planet ${top.transitPlanet}:`,
    persona
      ? `  - Gen Z label: ${persona.genZLabel}\n  - Voice/vibe: ${persona.voice}\n  - What they do in outputs: ${persona.doesInOutputs}`
      : "  - (no persona entry)",
    "",
    `Transit sign ${top.transitSign}:`,
    vibe
      ? `  - Gen Z label: ${vibe.genZLabel}\n  - How it acts: ${vibe.howItActs}\n  - Default flavor: ${vibe.defaultBeLikeFlavor}`
      : "  - (no vibe entry)",
    "",
    `Planet-in-sign combo for ${top.transitPlanet} in ${top.transitSign}:`,
    comboBlock(top.transitPlanet, top.transitSign)
  );

  userParts.push(
    "",
    "FINAL JSON SAFETY CHECK — these exact substrings must not appear in any string field of your JSON (same list as the end of the system prompt):",
    bannedListBlock,
    "",
    "Write the AstroLoreReport now."
  );

  return {
    system,
    user: userParts.join("\n"),
    selectedTransit: top,
  };
}
