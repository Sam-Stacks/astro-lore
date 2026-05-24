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
import { comboOverrideByKey } from "@/lib/data/comboOverrides";
import { houseZoneByNumber } from "@/lib/data/houseZones";
import { natalTargetByName } from "@/lib/data/natalTargets";
import { planetPersonaByName } from "@/lib/data/planetPersonas";
import { planetSignComboByKey } from "@/lib/data/planetSignCombos";
import { signVibeByName } from "@/lib/data/signVibes";
import { promptTemplate } from "@/lib/lore/rulePack";
import { timingCardHowLongInstruction } from "@/lib/lore/timingCardInstruction";
import { allBannedPhraseStrings } from "@/lib/lore/voiceArtifactRules";

/** Scene-first teaching slice: structure + density, not copy-paste when FACTS differ. */
const GOOD_EXAMPLE_SCENE_FIRST_FULL_STACK = [
  "GOOD EXAMPLE — scene-first full stack (headline: Neptune conjunct natal Moon; match STRUCTURE, scene density, and field jobs; adapt every fact to THIS user's FACTS block):",
  "",
  "chapterTitle: Am I Included or Just Tolerated?",
  "",
  "oneLineSummary: One tiny social moment has you wondering if your friends actually want you there, or if you have just been reading the room too carefully.",
  "",
  "astroLore (scene only — no transit planet, natal planet name, aspect, house, or chart-system lines):",
  "It starts small.",
  "Someone replies later than usual.",
  "Someone mentions a plan you did not know about.",
  "Everyone laughs at something that clearly happened when you were not there.",
  "And suddenly you are not just standing there.",
  "You are scanning the whole room.",
  "Who looked at you.",
  "Who did not explain the joke.",
  'Who said "wait, you did not know?" a little too casually.',
  "Who made you feel like you were technically invited, but not really included.",
  "You are trying to act normal, but inside it is giving:",
  '"Did I miss something?"',
  '"Are we still close?"',
  '"Am I wanted here, or just allowed here?"',
  '"Would they notice if I stopped showing up?"',
  "And the worst part is that you cannot tell if you are picking up on a real shift, or if your fear of being left out is writing the whole script.",
  "",
  "currentChapter (pattern this page reveals — still no planet/aspect names):",
  "This is the page where belonging gets blurry.",
  "Not in a dramatic, everyone-hates-you way. More like tiny social details start feeling louder than they should.",
  "A late reply feels like a clue.",
  "A group photo feels like evidence.",
  "A missed invite feels like a verdict.",
  "The real fear is not just being left out. It is realizing you may have been caring louder than everyone else.",
  "",
  "howLongThisLasts (short; dates live in the Timing card when timing JSON exists):",
  "This is a longer chapter, not one bad mood.",
  "The feeling will not be this sharp every day, but it can come in waves when the same theme gets triggered again. Use the Timing card under this section for the chapter arc, plot points, and exact-hit dates — only when the timing JSON actually includes peakWindows and exactHitDates; otherwise match what the UI shows (chapter arc only, or arc + plot points, or arc + exact-hit dates).",
  "",
  "discernmentGuide.spiralingIf (thin evidence / projection — write 4 bullets in JSON):",
  "- You are building a whole rejection story off one late reply.",
  "- You are checking who viewed your story and making it mean something.",
  "- You are replaying someone's tone, but nothing actually happened.",
  "- You want to disappear just to see if anyone notices.",
  "",
  "discernmentGuide.trustIntuitionIf (repeated real-world behavior — write 4 bullets in JSON):",
  "- You keep finding out about plans after they happen.",
  "- They say you are included, but their actions keep placing you outside the circle.",
  "- You ask directly and they dodge, minimize, or make you feel dramatic.",
  "- The pattern repeats even when you stop trying to explain it away.",
  "",
  "theMove (one clean action):",
  "Do not send the paragraph from inside the fog.",
  "Name the feeling. Check the pattern. Ask one clear question before you decide what the whole story means.",
  "",
  "currentSky (mechanics OK here — short; weave sign + transit house into one opening sentence when FACTS include transitHouse):",
  "Right now, Neptune is moving through Aries and your 11th house. That puts the fog around friendships, group dynamics, social media, and the need to know where you stand.",
  "",
  "whyThisIsShowingUp (mechanics — name transit, natal target, aspect, signs, houses only when in FACTS):",
  "Neptune is conjunct your natal Moon in Libra. Your Moon is the part of you that needs belonging and reads rooms fast. Neptune blurs edges, so small social signals balloon. With your Moon in the 11th house, the plot shows up in friendships, group threads, and where you think you stand when the invite list is ambiguous.",
  "",
  "astrologyBreakdown + sourceMaterial: keep these as tight fact rows and a short natal baseline paragraph tied to the natal target from FACTS — not a repeat of astroLore.",
].join("\n");

const OUTER_WAVE_PLANETS: readonly RankedTransit["transitPlanet"][] = ["Uranus", "Neptune", "Pluto"];
const JUPITER_SATURN_PLANETS: readonly RankedTransit["transitPlanet"][] = ["Jupiter", "Saturn"];

const VOICE_ARTIFACT_DIRECTION = [
  "VOICE STRATEGY (artifact integration):",
  "- Astrology is source data, not the public voice. The main read should feel like a personal file, not an astrology report.",
  "- Make it more specific, not more Gen Z. The win is pattern recognition, real-life examples, timing, and receipts — not slang density.",
  "- Public read first: what changed, what happened, what they keep checking, what the room feels like, what pattern keeps repeating.",
  "- Astrology terms are receipts. Keep planet/aspect/house mechanics mostly in currentSky, whyThisIsShowingUp, astrologyBreakdown, tags, and Raw facts.",
  "- If it sounds clever, flatten it. If it sounds like a horoscope, translate it. If it explains too much, compress it.",
  "- Less impressive writing. More accurate noticing. Target small private recognition, specific behavior, and low-drama accuracy.",
  "- Write like someone is privately admitting something small, not delivering a monologue. Show the feeling through behavior before you name it.",
  "- Keep astroLore under 120 words. Use one concrete situation only, not a stitched-together essay of every possible feeling.",
  "- Concrete micro-behavior bank: zooming in on your own face, rereading the caption, checking who liked it, hesitating before untagging, pretending not to care, closing the app and reopening it, checking the group chat twice, looking at the photo again later, noticing who did not respond, waiting before answering.",
  "- Allow plain unfinished recognition: \"It is annoying because it is not even that deep.\" / \"You know it is just a photo. Still, it bothers you.\" / \"Nothing happened exactly. That is the problem.\"",
  "- Avoid therapy-poetic abstraction: public persona, hidden chaos, shadows of self-doubt, walking a tightrope, the contrast is loud, project confidence, emotional truth, authenticity, inner chaos, deep transformation.",
  "- Prefer low-abstraction labels when they fit: aura, money, gc, home, attention, routine, relationships, weird secrets, escape plans, reputation, mutuals, hidden stuff, pressure, random chaos, crashout, power weirdness. Do not force slang everywhere.",
  "- If the natal target is Ascendant / Rising, translate it as checking how you came across, wondering if that is how people read you, replaying the first impression, noticing your face in a photo before anyone else's, deciding whether to untag yourself, acting normal while monitoring yourself, how you enter the room, or the version of you people meet first. Never write \"how you work with Ascendant\", public persona, identity, authenticity, shadow, confidence, or private chaos.",
] as const;

function durationScaleHint(selected: RankedTransit): string {
  if (selected.activeWindowLabel === "quick_hit") {
    return "Headline timing (facts): activeWindowLabel=quick_hit — a genuinely short active window is allowed in howLongThisLasts.";
  }
  if (
    (selected.transitPlanet === "Mars" && selected.natalTarget === "Mercury") ||
    (selected.transitPlanet === "Mercury" && selected.natalTarget === "Mars")
  ) {
    return "Headline is the Mercury–Mars communication heat axis (Mars on Mercury OR Mercury on Mars): howLongThisLasts must read as a fast spike (sharp hours to a few hot days) unless facts explicitly show quick_hit — never Neptune/Saturn-style long spiritual chapter language.";
  }
  const tp = selected.transitPlanet;
  if (OUTER_WAVE_PLANETS.includes(tp)) {
    return `Headline transit actor ${tp}: OUTER WAVE — howLongThisLasts must describe a longer chapter that can revisit (waves), never "a few days" unless activeWindowLabel is quick_hit. Direct motion does not mean quick.`;
  }
  if (JUPITER_SATURN_PLANETS.includes(tp)) {
    return `Headline transit actor ${tp}: JUPITER/SATURN SPEED — weeks-to-months chapter language; do not shrink to "a few days" unless activeWindowLabel is quick_hit.`;
  }
  return "Headline transit actor is Sun/Moon/Mercury/Venus/Mars — shorter windows (days to few weeks) can be appropriate when supported by orb/applying facts.";
}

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

function natalPlacementLine(
  ctx: AstrologyContext,
  natalTarget: RankedTransit["natalTarget"]
): string | null {
  if (natalTarget === "Ascendant") {
    return ctx.natal.risingSign ? `Rising / Ascendant sign in facts: ${ctx.natal.risingSign}` : null;
  }
  const p = ctx.natal.planets.find((pl) => pl.planet === natalTarget);
  if (!p) return null;
  const deg =
    typeof p.degreesInSign === "number" && Number.isFinite(p.degreesInSign)
      ? ` (~${p.degreesInSign.toFixed(1)}° inside ${p.sign})`
      : "";
  return `${p.planet} in ${p.sign}${deg}`;
}

function transitNowLine(
  ctx: AstrologyContext,
  planet: RankedTransit["transitPlanet"]
): string | null {
  const t = ctx.currentSky.transitingPlanets.find((p) => p.planet === planet);
  if (!t) return null;
  const r =
    t.retrograde === true
      ? "retrograde in facts"
      : t.retrograde === false
        ? "direct in facts"
        : "retrograde state not supplied in facts";
  return `${t.planet} transiting ${t.sign} (${r}). Direct vs retrograde is motion direction, not how long the chapter lasts — never use "direct" to mean "only a few days" for slow planets.`;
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

export function buildPromptContext(ctx: AstrologyContext, selected: RankedTransit): PromptContext {
  if (ctx.rankedTransits.length === 0) {
    throw new Error("buildPromptContext: no ranked transits provided");
  }
  const top = selected;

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
    ...allBannedPhraseStrings.map((p) => `  - "${p}"`),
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
    ...VOICE_ARTIFACT_DIRECTION,
    "",
    "CORE TONE (read the whole report out loud in your head — it should sound like a private notes-app file that catches a small thing accurately: specific, restrained, behavior-first, self-aware, a little funny, written like someone is inside the transit right now. Less impressive writing. More accurate noticing. Internet-native but not slang-stuffed. Raw recognition first; polished mysticism never.)",
    "",
    "REPORT READ ORDER (emotional arc first, mechanics later):",
    "1) chapterTitle → 2) oneLineSummary (hook) → 3) astroLore → 4) currentChapter → 5) howLongThisLasts → 6) discernmentGuide → 7) theMove (short) → 8) currentSky → 9) whyThisIsShowingUp → 10) astrologyBreakdown (facts table) → 11) sourceMaterial (natal baseline).",
    "",
    "TODAY'S PAGE (product metaphor — not fate, not a finished story):",
    "- Natal chart = character lore. Transit = today's page. Active window = chapter arc (Timing card). Plot points and exact-hit rows appear in the Timing card only when the timing JSON includes peakWindows and/or exactHitDates. astroLore = the scene you are inside right now.",
    "- Each section advances the same scene like the next page — do not restart the same explanation in every box.",
    "",
    "ANTI-REPETITION (each JSON field has a different job — advance the scene, do not paste the same transit essay into every box):",
    "- astroLore = ONLY lived scene: one small, concrete recognition moment (late reply, plan you did not know about, inside joke you missed, who got tagged, checking who liked it, zooming in on your own face, typing a reply and deleting it). Keep astroLore under 120 words. Write like someone is privately admitting something small, not delivering a monologue. HARD BAN in this field: the transit planet name, the natal target planet name, aspect words (conjunction/square/…), and chart-system lines like \"two chart themes\" / \"same switch\" / \"before you have language for them.\" No \"Neptune represents…\". Open with a moment, not astrology. End on a plain sentence, not a dramatic insight. When the headline is Neptune + natal Venus, lead with romantic projection, chemistry vs fantasy, mixed signals, almost-flirts, and wanting to be chosen — not Neptune/Moon friendship-exclusion scenes (group chat invites, being left out of the circle). When the headline is Mars + natal Mercury, lead with sending too fast, sharp tone, regret-send spirals. When the headline is Mercury + natal Mars, lead with one line that lights your fuse, rereading tone, and replying before you have decided what you mean — not the same scene copy as Mars-on-Mercury, but the same axis with the trigger flipped.",
    "- astroLore SCENE DENSITY (hard requirement, every headline): include at least 2 short quoted inner-thought lines or first-person questions (e.g. \"Did I…?\" / \"Would they…?\"), at least 1 concrete observable micro-moment, and at least 4 total scene beats across concrete moments plus inner thoughts. Aim for the GOOD EXAMPLE's 4 quoted thoughts when it fits, but the checker uses a low concrete floor plus combined floor so non-friendship headlines are not forced into friendship-detail vocabulary. The GOOD EXAMPLE below is a friendship headline — copy its DENSITY, not its theme. Match the moments to THIS headline: an anger / drive headline (e.g. Saturn or Mars contacting natal Mars) uses a reply you typed and deleted, a clipped \"fine\", a one-word answer, biting your tongue, a conversation that turned — not group-photo / left-on-read friendship details unless the headline is genuinely a friendship transit.",
    "- currentChapter = what this page of life is revealing (emotional pattern / what keeps recurring). Answer: what page am I on right now? Still no planet names or aspect names — pattern language only.",
    "- howLongThisLasts = short human duration copy only. NEVER leak internal instructions (\"the facts do not spell out\", \"cannot clock to the day\", \"whether it is still tightening\", \"your facts pin this contact\"). Say chapter vs waves in plain language; the Timing card carries dates when timing JSON exists. When you tell the user to use the Timing card, match what the UI renders: if only activeFrom/activeTo exist (no peakWindows, no exactHitDates), say the chapter arc only; add plot points only if peakWindows exist; add exact-hit dates only if exactHitDates exist; mention all three only when both lists exist (see TIMING_CARD_POINTER in the user brief when present). Still follow TIMING FACTS duration scale: personal planets can be shorter windows; Jupiter/Saturn weeks-to-months; outer planets long waves — never \"a few days\" for outers unless activeWindowLabel=quick_hit. Direct motion is not shorthand for \"short\" for slow planets.",
    "- discernmentGuide: spiralingIf = thin or single-point \"evidence\" (one late reply, story views, tone replay). trustIntuitionIf = repeated real-world behaviors a neutral third party would still clock (left out of plans, dodged questions, same exclusion pattern). Spiraling = one-off clue, no pattern. Signal = pattern + direct evidence. Do NOT write reassurance bullets in trustIntuitionIf.",
    "- theMove = 1–2 SHORT sentences, grounding not dismissive. Never invalidate (no \"all in your head\", no \"if your friends text you back then you are making it up\"). Example tone: \"Do not send the paragraph from inside the fog. Name the feeling, check the pattern, and ask one clear question before you decide what it means.\"",
    "- currentSky = 1–2 SHORT sentences: open with \"Right now, [transit planet] is moving through [sign]\" and, if FACTS include transitHouse, continue \"and your [N]th house\" in the same sentence. Then one plain sentence on what that does to instincts/reactions for THIS transit (headline transit only). Example when Neptune is in Aries in the 11th: \"Right now, Neptune is moving through Aries and your 11th house. That puts the fog around friendships, group dynamics, social media, and the need to know where you stand.\" When Saturn is in the 11th, prefer consequence over generic \"belonging\" tails, e.g. \"Right now, Saturn is moving through Aries and your 11th house. That puts pressure on friendships, group dynamics, and the question of who still shows up when you stop carrying the connection.\" Avoid keyword-list tails (e.g. \"community, friends, internet, hopes — especially belonging\").",
    "- whyThisIsShowingUp = astrology mechanics in simple words: name transit + aspect + natal target + signs; if birth time is known and FACTS include natalHouse for the natal target, say where that point lives. Do NOT paste emotional lines from astroLore/currentChapter. If the natal target is Ascendant, explain it as how people read you / the version of you people meet first, not as an abstract chart point. If FACTS include BOTH natalHouse (natal target) AND transitHouse and they are different numbers, add TWO short human sentences after the mechanics (not a dry \"connect both life areas\" bridge): first sentence = natal target in natal house with what that life area is about in plain English; second sentence = headline transit planet moving through transit house + where the test shows up (e.g. Venus in 5th vs Saturn in 11th: \"Your natal Venus lives in your 5th house, where love, attention, pleasure, and being chosen matter. Saturn is moving through your 11th house, so the test may arrive through friends, groups, social media, or the people you hoped would show up for you.\"). If natalHouse equals transitHouse, do not duplicate that bridge.",
    "- astrologyBreakdown = tight fact rows only: transit (short contact line), natalActivation (natal point + sign), houseArea = the NATAL TARGET's house from FACTS (e.g. \"11th house — friends, groups, social media, belonging\"), NOT the transit house — transit house belongs in currentSky and is also listed in the product's Astrology facts panel. aspectMeaning = 1–2 sentences of clean plain English on what the aspect is doing (no workbook shorthand like \"two characters become one loud thing\"). theme and coreQuestion = short scan-friendly strings.",
    "",
    "TITLE + HOOK (chapterTitle, oneLineSummary):",
    "- chapterTitle: a messy emotional question OR a TikTok-y chapter name (NOT a polished sign headline). Examples: \"Do They Hate Me or Am I Spiraling?\", \"Am I Included or Just Available?\", \"The Group Chat Feels Weird\". Never \"Planet in Sign be like:\". Never \"be like\". Never \"vibes\" in chapterTitle.",
    "- oneLineSummary: ONE sharp hook sentence in plain human language (the \"page summary\" at the top). Do NOT open with a bare mechanic lead like \"Neptune conjunct your Moon…\" — save transit + aspect naming for Footnotes (why / breakdown / tags). You may omit planet names entirely in this field if the hook is stronger without them.",
    "- Do not paste rule-pack \"Required hook starter\" / combo \"be like\" lines verbatim anywhere in JSON.",
    "",
    "FORBIDDEN VOICE (any field):",
    "- Clinical / app-template lines like: \"This transit indicates…\", \"You may experience…\", \"Neptune represents…\", \"You are likely to…\".",
    "- Abstract astrology filler unless tied to a specific lived scene: \"emotional landscape\", \"blurred reality\", \"heightened sensitivity\" (if you use a big phrase, pin it to one concrete moment).",
    "- Across astroLore, currentChapter, howLongThisLasts, discernmentGuide bullets, theMove: at most one slang or metaphor per paragraph/bullet where possible; lean on specific scenes. In whyThisIsShowingUp, keep wording plain (mechanics, not poetry).",
    "- Forbidden filler: \"things get intense\", \"who even knows\", empty use of \"vibes\".",
    "- Forbidden canned \"Gen Z app\" slang (reads generated): delulu, fog machine, emotional Wi-Fi/WiFi, vibing with you/your crew, background character, dreamy mess, murky waters, your pals, this vibe, \"the crew\" / \"your crew\" / \"in your crew\", squad. Prefer observable behaviors: late replies, story views, finding out about plans after, inside jokes you missed, weird tone, group photos, \"we thought you knew.\"",
    "",
    GOOD_EXAMPLE_SCENE_FIRST_FULL_STACK,
    "",
    "CRITICAL FACT RULES:",
    "- You are interpreting astrology facts that are already chosen. Do not invent or substitute a different transit, aspect, planet, sign, or natal target.",
    "- Only name the active transit planet, aspect, and natal target listed in the FACTS section.",
    "- Do not name a planet, sign, or house that is not in the FACTS section.",
    "- ONE TRANSIT ONLY: In chapterTitle, oneLineSummary, currentSky, currentChapter, astroLore, howLongThisLasts, discernmentGuide, theMove, whyThisIsShowingUp, sourceMaterial, and every astrologyBreakdown field (transit, natalActivation, houseArea, aspectMeaning, theme, coreQuestion), discuss ONLY the selected headline transit from the FACTS block — except sourceMaterial, which must describe ONLY the activated natal baseline (see below). Do not mention any other ranked transit, other transiting-to-natal aspect, or other sky actors (for example no Saturn/Jupiter lines if the headline is Mars). currentSky describes where the headline transit planet is now — not a weather report of the whole chart.",
    "- sourceMaterial (natal baseline only): Write 1–2 sentences in second person (you/your). Name your natal point being lit up (the natal target from FACTS) and include its sign in plain language when that sign is in the facts (e.g. \"Your natal Sun in Cancer is the source material here: …\"). Explain what that point is in real life — instincts, needs, how you protect yourself — grounded in the natal target line from FACTS, not generic labels. For Ascendant, use the version of you people meet first / how you enter the room / how people read you. Never output placeholders like \"Astrology Facts\", \"Natal chart\", or \"Source material\" as the whole field. Do not mention other transits here either.",
    `- ${precisionLine}`,
    "",
    "OUTPUT:",
    "Return a single JSON object that exactly matches the AstroLoreReport schema you have been bound to. " +
      "Every required field must be present. astroLore + currentChapter + howLongThisLasts + discernmentGuide + theMove must each feel like a different job (inner monologue → chapter pattern → timeline → discernment lists → short move), not the same paragraph retyped. " +
      "The sourceMaterial field must read like a concrete natal baseline paragraph, not a section title. " +
      "tags must be exactly three chips for the headline transit: transit planet (capitalized, e.g. Neptune), aspect (capitalized, e.g. Conjunction), natal target (capitalized, e.g. Moon or Ascendant). " +
      "Do not paste the GOOD EXAMPLE verbatim — keep the same structure and scene density, but vary concrete moments and wording to match this user's FACTS.",
    "",
    bannedListBlock,
  ].join("\n");

  const userParts: string[] = [
    `USER: ${ctx.user.name}. Output language: ${ctx.user.outputLanguage}.`,
    `Current sky time (UTC): ${ctx.currentSky.dateTimeISO}`,
    "",
    "FACTS (selected headline transit only — do not invent or substitute; do not discuss any other transit in the main report fields):",
    `- Lead-in phrase for FACTS (optional in oneLineSummary — use in whyThisIsShowingUp / breakdown / tags if it crowds the hook): ${transitLeadIn}`,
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
    "TIMING FACTS (for howLongThisLasts ONLY — do not invent station dates, retrograde arcs, or calendar months unless inferable from these lines):"
  );
  const npl = natalPlacementLine(ctx, top.natalTarget);
  if (npl) userParts.push(`- ${npl}`);
  const tnl = transitNowLine(ctx, top.transitPlanet);
  if (tnl) userParts.push(`- ${tnl}`);
  userParts.push(
    `- Chart calculation timestamp: ${ctx.currentSky.dateTimeISO}`,
    `- ${durationScaleHint(top)}`,
    "If timing facts are thin, give an honest time-scale without fake ephemeris numbers — for outer planets say waves/long chapter, not a tight day count."
  );
  if (top.timing) {
    const timingCardPointer = timingCardHowLongInstruction(top.timing);
    userParts.push(
      "",
      "HEADLINE TRANSIT TIMING (ephemeris — the product shows this JSON in a Timing card under How long this lasts; users read dates there):",
      JSON.stringify(top.timing),
      ""
    );
    if (timingCardPointer) {
      userParts.push(`TIMING_CARD_POINTER (use this exact sentence when nudging users to the Timing card in howLongThisLasts): ${timingCardPointer}`);
    }
    userParts.push(
      "",
      "howLongThisLasts when this JSON exists: keep the paragraph interpretive (chapter feel, waves, sharpest stretches as a concept). Do not paste long date lists or ISO strings into howLongThisLasts unless a single date is truly necessary for voice — the UI carries the calendar.",
      "",
      "Chapter arc vs plot points (mental model; prose should align without duplicating the Timing card):",
      "- Chapter arc ≈ activeFrom→activeTo with orbUsed.",
      "- Plot points ≈ peakWindows + exactHitDates + peakOrbUsed.",
      "- isLongWave: not identical intensity every day across the span.",
      "- timingConfidence=partial: softer calendar confidence only."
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
