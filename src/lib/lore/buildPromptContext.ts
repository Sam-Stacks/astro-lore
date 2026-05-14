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
    ? "Birth time IS known. You can reference houses and rising sign only when they appear in the facts above."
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
    "CORE TONE (read the whole report out loud in your head — it should sound like a TikTok confessional voiceover: emotionally specific, raw, self-aware, a little funny, written like someone is inside the transit right now. Gen Z-adjacent but not forced. Raw recognition first; polished mysticism never.)",
    "",
    "REPORT READ ORDER (emotional arc first, mechanics later):",
    "1) chapterTitle → 2) oneLineSummary (hook) → 3) astroLore → 4) currentChapter → 5) theMove → 6) currentSky → 7) whyThisIsShowingUp → 8) astrologyBreakdown (facts table) + sourceMaterial (natal baseline).",
    "",
    "ANTI-REPETITION (each JSON field has a different job — do not generate every box from the same aspect paragraph):",
    "- astroLore = messy inner monologue + concrete social/emotional details (late replies, group chat weirdness, being in the room but feeling outside the glass). No textbook astrology. No \"Neptune represents…\". No planet-as-essay.",
    "- currentChapter = the life chapter / emotional pattern they are in (clearer than astroLore, still lived-in). Answer what this era asks them to feel, notice, or confront — not a recap of astroLore.",
    "- theMove = ONE grounded directive (punchy, memorable). Validate the feeling, then separate feelings from facts. Prefer 2 tight sentences over a lecture.",
    "- currentSky = SHORT: where the transiting planet is in the zodiac + one plain sentence on what that does to instincts/reactions (headline transit only).",
    "- whyThisIsShowingUp = astrology mechanics in simple words: name transit + aspect + natal target + signs; if birth time is known and FACTS include a natal house, say where it shows up. Do NOT paste emotional lines from astroLore/currentChapter.",
    "- astrologyBreakdown.transit / natalActivation / houseArea / theme / coreQuestion = concise fact rows only (table copy). theme = short comma-friendly labels (life-area flavor). coreQuestion = one sharp doubt in quotes if you want.",
    "",
    "TITLE + HOOK (chapterTitle, oneLineSummary):",
    "- chapterTitle: a messy emotional question OR a TikTok-y chapter name (NOT a polished sign headline). Examples: \"Do They Hate Me or Am I Spiraling?\", \"Am I Included or Just Available?\", \"The Group Chat Feels Weird\". Never \"Planet in Sign be like:\". Never \"be like\". Never \"vibes\" in chapterTitle.",
    "- oneLineSummary: ONE sharp hook sentence. Mention the transit lightly (you can weave \"" +
      transitLeadIn +
      "\" in naturally — it does not have to be the first clause). Never \"be like\". No Co-Star polish. No vague filler: avoid \"vibes\", \"things get intense\", \"who even knows\".",
    "- Do not paste rule-pack \"Required hook starter\" / combo \"be like\" lines verbatim anywhere in JSON.",
    "",
    "FORBIDDEN VOICE (any field):",
    "- Clinical / app-template lines like: \"This transit indicates…\", \"You may experience…\", \"Neptune represents…\", \"You are likely to…\".",
    "- Abstract astrology filler unless tied to a specific lived scene: \"emotional landscape\", \"blurred reality\", \"heightened sensitivity\" (if you use a big phrase, pin it to one concrete moment).",
    "- Across astroLore, currentChapter, theMove: at most one slang or metaphor per paragraph; lean on specific scenes. In whyThisIsShowingUp, keep wording plain (mechanics, not poetry).",
    "- Forbidden filler: \"things get intense\", \"who even knows\", empty use of \"vibes\".",
    "",
    "GOOD EXAMPLE — whyThisIsShowingUp (mechanics, not vibes packaging):",
    '"Neptune is conjunct your natal Moon. Your Moon is the part of you that needs belonging and reads rooms fast. Neptune makes edges fuzzy, so certainty about people gets harder. Because your Moon is in the 11th house, the confusion shows up through friendships, group chats, and where you think you stand in the squad."',
    "",
    "CRITICAL FACT RULES:",
    "- You are interpreting astrology facts that are already chosen. Do not invent or substitute a different transit, aspect, planet, sign, or natal target.",
    "- Only name the active transit planet, aspect, and natal target listed in the FACTS section.",
    "- Do not name a planet, sign, or house that is not in the FACTS section.",
    "- ONE TRANSIT ONLY: In chapterTitle, oneLineSummary, currentSky, currentChapter, astroLore, theMove, whyThisIsShowingUp, sourceMaterial, and every astrologyBreakdown field (transit, natalActivation, houseArea, theme, coreQuestion), discuss ONLY the selected headline transit from the FACTS block — except sourceMaterial, which must describe ONLY the activated natal baseline (see below). Do not mention any other ranked transit, other transiting-to-natal aspect, or other sky actors (for example no Saturn/Jupiter lines if the headline is Mars). currentSky describes where the headline transit planet is now — not a weather report of the whole chart.",
    "- sourceMaterial (natal baseline only): Write 1–2 sentences in second person (you/your). Name your natal point being lit up (the natal target from FACTS) and include its sign in plain language when that sign is in the facts (e.g. \"Your natal Sun in Cancer is the source material here: …\"). Explain what that point is in real life — instincts, needs, how you protect yourself — grounded in the natal target line from FACTS, not generic labels. Never output placeholders like \"Astrology Facts\", \"Natal chart\", or \"Source material\" as the whole field. Do not mention other transits here either.",
    `- ${precisionLine}`,
    "",
    "OUTPUT:",
    "Return a single JSON object that exactly matches the AstroLoreReport schema you have been bound to. " +
      "Every required field must be present. astroLore + currentChapter + theMove must feel like three different narrative intents (inner monologue → chapter pattern → advice), not the same paragraph retyped. " +
      "The sourceMaterial field must read like a concrete natal baseline paragraph, not a section title.",
    "",
    bannedListBlock,
  ].join("\n");

  const userParts: string[] = [
    `USER: ${ctx.user.name}. Output language: ${ctx.user.outputLanguage}.`,
    `Current sky time (UTC): ${ctx.currentSky.dateTimeISO}`,
    "",
    "FACTS (selected headline transit only — do not invent or substitute; do not discuss any other transit in the main report fields):",
    `- Lead-in phrase for FACTS (weave "${transitLeadIn}" into oneLineSummary naturally; do not open astroLore with the same sentence as the hook): ${transitLeadIn}`,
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
    comboBlock(top.transitPlanet, top.transitSign),
    "",
    "RULE-PACK NOTE: The lines above are flavor references only. Do not copy hook starters or behavior banks verbatim into your JSON."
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
