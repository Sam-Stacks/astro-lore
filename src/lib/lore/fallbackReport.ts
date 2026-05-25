// Deterministic fallback report. Used when the LLM call fails repeatedly
// (no API key, network error, or two consecutive guard violations).
//
// Copy is composed here — not pasted from workbook hook starters — so the
// fallback matches basic voice rules (no "be like", readable aspect grammar).

import type { AstrologyContext, PlanetName, RankedTransit } from "@/lib/astro/types";
import type { AstroLoreReport, DiscernmentGuide } from "@/lib/lore/types";
import type { AspectName } from "@/lib/data/aspectDrama";
import { houseZoneByNumber, type HouseZone } from "@/lib/data/houseZones";
import { natalTargetByName } from "@/lib/data/natalTargets";
import { timingCardHowLongInstruction } from "@/lib/lore/timingCardInstruction";
import { breakdownAspectMeaningFromSelected } from "@/lib/lore/breakdownAspectMeaning";

const OUTER_WAVE_PLANETS: readonly PlanetName[] = ["Uranus", "Neptune", "Pluto"];
const JUPITER_SATURN_PLANETS: readonly PlanetName[] = ["Jupiter", "Saturn"];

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

function aspectTagLabel(aspect: AspectName): string {
  return aspect.charAt(0).toUpperCase() + aspect.slice(1).toLowerCase();
}

/** English ordinal for house numbers 1–12 (and sane fallbacks beyond). */
function houseOrdinal(n: number): string {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

/** Short “where the transit is” line for footnotes — sign + optional transit house, then one plain consequence. */
function currentSkyFallback(selected: RankedTransit, housesKnown: boolean): string {
  const tp = selected.transitPlanet;
  const ts = selected.transitSign;
  const th = housesKnown && typeof selected.transitHouse === "number" ? selected.transitHouse : null;
  const open =
    th !== null
      ? `Right now, ${tp} is moving through ${ts} and your ${houseOrdinal(th)} house.`
      : `Right now, ${tp} is moving through ${ts}.`;

  const zone = th !== null ? houseZoneByNumber[th] : undefined;
  if (tp === "Neptune") {
    if (th === 11) {
      if (selected.natalTarget === "Moon") {
        return `${open} That puts the fog around friendships, group dynamics, social media, and the need to know where you stand.`.trim();
      }
      if (selected.natalTarget === "Venus") {
        return `${open} That can blur the line between attention, chemistry, social validation, and who actually makes you feel chosen.`.trim();
      }
      if (zone) {
        return `${open} That puts the fog around ${zone.plainMeaning.toLowerCase()} — especially ${yourVoice(zone.whereItShowsUp).toLowerCase()}.`.trim();
      }
      return `${open} That tint shows up in how you reach for certainty when the read goes fuzzy.`.trim();
    }
    if (zone) {
      return `${open} That puts the fog around ${zone.plainMeaning.toLowerCase()} — especially ${yourVoice(zone.whereItShowsUp).toLowerCase()}.`.trim();
    }
    return `${open} That tint shows up in how you reach for certainty when the read goes fuzzy.`.trim();
  }
  if (tp === "Saturn" && th === 11) {
    return `${open} That puts pressure on friendships, group dynamics, and the question of who still shows up when you stop carrying the connection.`.trim();
  }
  if (zone) {
    return `${open} That shows up most wherever ${yourVoice(zone.whereItShowsUp).toLowerCase()} touches your week.`.trim();
  }
  return `${open} That shows up in small moments before it shows up as a headline.`.trim();
}

/** "Neptune is conjunct your natal Moon" / "Mars is square your natal Sun" */
function aspectCopulaPhrase(aspect: AspectName): string {
  if (aspect === "conjunction") return "is conjunct";
  if (aspect === "opposition") return "is opposite";
  return `is ${aspect}`;
}

function aspectSceneVoice(aspect: AspectName): string {
  switch (aspect) {
    case "conjunction":
      return "Tiny signals stack fast: a pause, a half-joke, a look away, and your mind fills in the rest before anyone hands you a full sentence.";
    case "square":
      return "Two wants tug at once, so the small friction reads huge and you reach for a verdict before you have the full thread.";
    case "opposition":
      return "The tension keeps walking in through other people or situations before you fully name what you want on your side.";
    case "trine":
      return "The easy groove runs so smooth you might not notice you are rehearsing the same move on autopilot.";
    case "sextile":
      return "There is a workable opening here, but it only becomes real if you move on it instead of waiting for proof.";
    default:
      return "The stakes show up in ordinary moments first, not in a speech.";
  }
}

/** Mechanics line for whyThisIsShowingUp / breakdown only. */
function aspectMechanicSnippet(aspect: AspectName, _tp: string, _ntLabel: string): string {
  switch (aspect) {
    case "conjunction":
      return "So what you feel and how you read a moment can spike together before you get a clean storyline.";
    case "square":
      return "So two needs tug against each other and small friction reads huge.";
    case "opposition":
      return "So the tension keeps showing up through another person or situation before you own your side.";
    case "trine":
      return "So related habits run smooth enough that you might not even notice you are rehearsing the same move.";
    case "sextile":
      return "So there is a small opening, but it only counts if you act instead of waiting for proof.";
    default:
      return "So the headline contact is what is steering the week.";
  }
}

function natalPlainLabel(target: RankedTransit["natalTarget"]): string {
  return target === "Ascendant" ? "Ascendant" : target;
}

function natalTargetPublicTopic(
  selected: RankedTransit,
  natalPartOfUserHit: string | undefined
): string {
  if (selected.natalTarget === "Ascendant") return "how people read you";
  if (natalPartOfUserHit) return yourVoice(natalPartOfUserHit.trim());
  return `how you work with ${natalPlainLabel(selected.natalTarget)}`;
}

function genericSourceMaterial(
  selected: RankedTransit,
  ntLabel: string,
  natalSignClause: string,
  coreTopic: string
): string {
  if (selected.natalTarget === "Ascendant") {
    const sign = selected.natalTargetSign ? ` in ${selected.natalTargetSign}` : "";
    return `Your natal Ascendant${sign} is the version of you people meet first: how you enter the room, what they clock before you explain yourself, and the edge you lead with.`;
  }
  return `Your natal ${ntLabel}${natalSignClause} anchors this read. This transit is about ${coreTopic}.`.trim();
}

function genericWhyThisIsShowingUp(
  selected: RankedTransit,
  tp: string,
  ntLabel: string,
  natalSignClause: string,
  coreTopic: string
): string {
  const mechanic = `${tp} ${aspectCopulaPhrase(selected.aspect)} your natal ${ntLabel}${natalSignClause}. ${aspectMechanicSnippet(selected.aspect, tp, ntLabel)}`;
  if (selected.natalTarget === "Ascendant") {
    return `${mechanic} Your Ascendant is how people read you before the explanation, so this contact can make your public-facing edge feel charged, watched, or harder to keep neutral.`.trim();
  }
  return `${mechanic} The part of you tied to ${coreTopic} is what feels most activated.`.trim();
}

function isSaturnVenusOpposition(selected: RankedTransit): boolean {
  return (
    selected.transitPlanet === "Saturn" &&
    selected.natalTarget === "Venus" &&
    selected.aspect === "opposition"
  );
}

/** Natal Venus house — human “where it lives” clause for Saturn/Venus bridge (natal ≠ transit house). */
function venusNatalHouseWhereClause(house: number): string {
  const byHouse: Record<number, string> = {
    1: "identity, attraction, and how you want to be seen in love matter",
    2: "comfort, values, and what you need to feel emotionally banked matter",
    3: "flirt-in-messages, wit, and the small daily ways warmth shows up matter",
    4: "home tone, family safety, and who gets let into your private room matter",
    5: "love, attention, pleasure, and being chosen matter",
    6: "care in the routine, health, and whether affection survives real life matter",
    7: "one-on-one fairness, contracts, and what you negotiate face to face matter",
    8: "intimacy, truth, power, and what you merge or refuse to merge matter",
    9: "beliefs, travel, meaning-making, and what you still trust as true about love matter",
    10: "reputation, visibility, and how love lines up with who you are in public matter",
    11: "friendships, audiences, and where you look for proof you belong matter",
    12: "private longing, endings, and what you avoid naming out loud matter",
  };
  return byHouse[house] ?? "how you reach for warmth and what you need mirrored back matter";
}

/** Saturn transit house — where the “test” shows up (paired with natal Venus bridge). */
function saturnTransitTestArrivesClause(house: number): string {
  const byHouse: Record<number, string> = {
    1: "the test may arrive through identity shifts, first impressions, and how you show up in your own skin",
    2: "the test may arrive through money, self-worth, and what you can afford to keep giving emotionally",
    3: "the test may arrive through texts, siblings, errands, daily logistics, and what people say in passing",
    4: "the test may arrive through home base, family obligations, and the private vibe people bring into your space",
    5: "the test may arrive through dating, fun, creative risk, and who gets your playful attention",
    6: "the test may arrive through work, health, chores, and the grind that decides if care is sustainable",
    7: "the test may arrive through partners, mirrors, and one person who keeps reflecting the same theme",
    8: "the test may arrive through merging, secrets, obsession, and stakes that do not stay polite",
    9: "the test may arrive through beliefs, travel, hot takes, and stories you tell yourself about what love means",
    10: "the test may arrive through career, status, ambition, and the version of you the world clocks first",
    11: "the test may arrive through friends, groups, social media, or the people you hoped would show up for you",
    12: "the test may arrive through dreams, isolation, and what you have been quietly not saying",
  };
  return byHouse[house] ?? "the test may arrive through ordinary week scenes that suddenly feel weighted";
}

/** Neptune transit house — where the blur lands (paired with natal Venus in Neptune/Venus why). */
function neptuneTransitFogArrivesClause(house: number): string {
  const byHouse: Record<number, string> = {
    1: "the fog may arrive through image, first impressions, and the version of you people think they are flirting with",
    2: "the fog may arrive through money, comfort, and what you tell yourself you can afford to want",
    3: "the fog may arrive through texts, jokes, mixed signals, and threads you keep reopening for a warmer read",
    4: "the fog may arrive through home, family tone, and private scenes where you hope someone means more than they say",
    5: "the fog may arrive through dating, fun, attention, creative risk, and who gets treated like the main character",
    6: "the fog may arrive through routine, work, health, and the crush of real life that makes almost-romance feel like oxygen",
    7: "the fog may arrive through one-on-one mirrors, contracts, and the push-pull of what you want versus what they signal",
    8: "the fog may arrive through intimacy, obsession, secrets, and the stories you tell yourself about what depth means",
    9: "the fog may arrive through beliefs, distance, travel, and the big narrative you build about what this could become",
    10: "the fog may arrive through reputation, visibility, and whether public chemistry matches private follow-through",
    11: "the fog may arrive through friends, social media, group dynamics, or someone who makes public attention feel like private meaning",
    12: "the fog may arrive through private longing, endings, and what you keep rehearsing when nobody is watching",
  };
  return (
    byHouse[house] ??
    "the blur may arrive through everyday scenes where the signal and the wishful read get tangled"
  );
}

function isNeptuneVenusAspect(selected: RankedTransit): boolean {
  return selected.transitPlanet === "Neptune" && selected.natalTarget === "Venus";
}

const NEPTUNE_VENUS_CHAPTER_TITLES: readonly string[] = [
  "Is This Chemistry or Projection?",
  "Did I Make Them Up?",
  "Do They Want Me, or Am I Writing the Script?",
  "When the Fantasy Starts Slipping",
  "Am I in Love, or Just Being Breadcrumbed?",
];

const NEPTUNE_VENUS_ONE_LINE_SUMMARY =
  "One soft look, late reply, or almost-flirt has you wondering if this is real chemistry, or a story you needed to believe.".trim();

const NEPTUNE_VENUS_SCENE = `They like your story but do not text you back.

One late reply lands anyway, and you read it like a cliffhanger ending.

They left you on read after an almost-flirt, then popped back with something just warm enough to keep you checking your phone.

You replay their tone in three variations like you are doing voice work for a movie you did not get cast in.

Not a confession.
Not a plan.

Just a little spark you can replay until it starts looking like proof.

You tell yourself you are being realistic, but you are already building a whole version of them from eye contact, timing, and one message that could mean five different things.

"Do they want me?"
"Was that flirting?"
"Am I feeling chemistry, or did I write the whole scene myself?"

The worst part is that the fantasy feels good until reality asks for a receipt.`.trim();

const NEPTUNE_VENUS_CURRENT_CHAPTER = `This is the page where desire gets blurry.

You are not just asking whether someone likes you. You are asking whether the version of the connection in your head matches what is actually being offered.

A little attention feels like promise.
A vague reply feels like mystery.
A soft moment feels like fate.

What you want from affection needs reciprocity, not only possibility.`.trim();

const NEPTUNE_VENUS_SPIRALING: readonly string[] = [
  "You are treating one like, story view, or soft message as proof of real interest.",
  "You are filling in the blanks because the actual behavior stays vague.",
  "You are more attached to the potential than the pattern.",
  "You feel high when they give attention and confused when they disappear.",
];

const NEPTUNE_VENUS_TRUST: readonly string[] = [
  "Their attention keeps showing up only when it costs them nothing.",
  "They flirt, imply, or orbit, but do not make anything clear.",
  "You ask for clarity and they keep things vague.",
  "The fantasy feels intense, but the real-life effort stays inconsistent.",
];

const NEPTUNE_VENUS_MOVE =
  "Do not chase the almost.\n\nEnjoy the spark, but ask what the behavior is actually offering. If they cannot meet you clearly, do not build a love story out of crumbs.".trim();

function neptuneVenusWhyThisIsShowingUp(
  selected: RankedTransit,
  housesKnown: boolean,
  natalHouseInfo: HouseZone | null
): string {
  const signClause = selected.natalTargetSign ? ` in ${selected.natalTargetSign}` : "";
  const p1 = `Neptune ${aspectCopulaPhrase(selected.aspect)} your natal Venus${signClause}.`.trim();
  const p2 =
    "Venus describes attraction, affection, beauty, pleasure, and how you receive love. Neptune blurs certainty, fantasy, longing, and projection.".trim();

  if (!housesKnown || typeof selected.natalHouse !== "number" || !natalHouseInfo) {
    return `${p1}\n\n${p2}`.trim();
  }

  const nh = selected.natalHouse;
  const th = typeof selected.transitHouse === "number" ? selected.transitHouse : null;
  if (th !== null && nh !== th) {
    const bridge =
      `Your natal Venus lives in your ${houseOrdinal(nh)} house, where ${venusNatalHouseWhereClause(nh)}. Neptune is moving through your ${houseOrdinal(th)} house, so ${neptuneTransitFogArrivesClause(th)}.`.trim();
    return `${p1}\n\n${p2}\n\n${bridge}`.trim();
  }

  const tail = `Because this is happening in your ${houseOrdinal(nh)} house, the theme shows up through ${natalHouseInfo.plainMeaning.toLowerCase()} — especially ${yourVoice(natalHouseInfo.whereItShowsUp).toLowerCase()}.`;
  return `${p1}\n\n${p2}\n\n${yourVoice(tail)}`.trim();
}

function neptuneVenusSourceMaterial(selected: RankedTransit): string {
  const sign = selected.natalTargetSign;
  if (sign === "Libra") {
    return "Your natal Venus in Libra wants symmetry: warmth that comes back, tone that matches tone, and proof you are not the only one investing. When someone keeps things pretty but vague, your system keeps translating charm into proof.".trim();
  }
  if (sign === "Virgo") {
    return "Your natal Venus in Virgo does not want chaos — it wants care that shows up in the details. You notice effort, tone, follow-through, and fairness. When affection gets vague or one-sided, your system does not relax; it starts translating crumbs into a whole storyline.".trim();
  }
  if (sign) {
    return `Your natal Venus in ${sign} is the baseline here: what you find beautiful, who you soften for, and what you need spelled clearly so fantasy cannot quietly take the wheel.`.trim();
  }
  return "Your natal Venus is the baseline here: what you find beautiful, who you soften for, and what you need spelled clearly so fantasy cannot quietly take the wheel.".trim();
}

function isMarsNatalMercury(selected: RankedTransit): boolean {
  return selected.transitPlanet === "Mars" && selected.natalTarget === "Mercury";
}

function isMercuryNatalMars(selected: RankedTransit): boolean {
  return selected.transitPlanet === "Mercury" && selected.natalTarget === "Mars";
}

function isMercuryMarsCommunicationAxis(selected: RankedTransit): boolean {
  return isMarsNatalMercury(selected) || isMercuryNatalMars(selected);
}

const MARS_MERCURY_CHAPTER_TITLES: readonly string[] = [
  "Why Did I Say It Like That?",
  "Why Am I Ready to Argue?",
];

const MARS_MERCURY_ONE_LINE_SUMMARY =
  "One sentence you regret sending has you replaying tone like evidence, while your nervous system waits for the next ping.".trim();

const MARS_MERCURY_SCENE = `I said it too fast.

My tone got sharper than I meant.

I sent the message before I had a real point — then sat there acting like that was always the plan.

You meant tone B. It landed as tone A.

You type a real paragraph, delete it down to five words, and send those five words anyway.

One late reply lands and your brain files it under something worse than boredom.

You get left on read just long enough to invent three backstories, then the typing bubble appears.

You replay someone's tone in every version until each version sounds personal.

"Why did I send that?"
"Why does that read hostile when I was joking?"

You are one notification away from saying the thing you will have to apologize for later.`.trim();

const MARS_MERCURY_CURRENT_CHAPTER = `This is the page where your mouth gets faster than your filter.

Heat shows up as wit, then wit shows up as a poke, then you are stuck explaining what you obviously meant.

The story here is not destiny. It is latency: the gap between impulse and send.`.trim();

const MARS_MERCURY_SPIRALING: readonly string[] = [
  "You are treating tone like a final verdict before you ask what they meant.",
  "You are refreshing the thread like speed will change the subtext.",
  "You are drafting a lecture in your head while they are still typing hello.",
  "You are one misunderstood word away from torching the whole vibe on principle.",
];

const MARS_MERCURY_TRUST: readonly string[] = [
  "The same poke keeps landing from different people — you are not inventing the pattern.",
  "You feel calmer after you do not send the second paragraph.",
  "They escalate when you ask for a straight read, then act confused when you match their tone.",
  "They keep using jokes to take shots, then act surprised when you do not laugh.",
];

const MARS_MERCURY_MOVE =
  "Do not let the first draft send.\n\nPause before the second text. If you still want to be right after one breath, you are not done editing.".trim();

function marsMercurySourceMaterial(selected: RankedTransit): string {
  const sign = selected.natalTargetSign;
  if (sign === "Gemini") {
    return "Your natal Mercury in Gemini moves fast: jokes, pivots, receipts, and half-irony that does not always survive copy-paste. When someone pushes back, your brain treats it like a debate round instead of a feelings talk.".trim();
  }
  if (sign) {
    return `Your natal Mercury in ${sign} is how you think in public: word choice, timing, and the story you tell when you are pressed. Under heat, the smartest version of you is not always the one holding the keyboard.`.trim();
  }
  return "Your natal Mercury is how you think in public: word choice, timing, and the story you tell when you are pressed. Under heat, the smartest version of you is not always the one holding the keyboard.".trim();
}

const MERCURY_MARS_CHAPTER_TITLES: readonly string[] = [
  "Why Did That Set Me Off?",
  "Why Am I Typing Like This?",
  "One Text and Now I'm Ready to Fight",
  "Did I Need to Say It Like That?",
];

const MERCURY_MARS_ONE_LINE_SUMMARY =
  "One message, tone shift, or throwaway comment has you ready to respond before you have even decided what you actually mean.".trim();

const MERCURY_MARS_SCENE = `Someone says one small thing.

Not even a full insult.
Not even enough to explain why your whole body is suddenly online.

One late reply lands anyway — not rude, just late — and the first line suddenly reads louder than it did an hour ago.

But now you are rereading the sentence like it picked a fight with you personally.

You type. Delete. Type again.

They leave you on read just long enough for your brain to upgrade their intent.

You replay someone's tone until the version in your head is worse than what they actually sent, but your hands are already trying to answer it.

"Was that a dig?"
"Why did they say it like that?"
"Do I need to clear this up right now?"

The problem is not that you are wrong to react.

It is that your reaction is moving faster than your read.`.trim();

const MERCURY_MARS_CURRENT_CHAPTER = `This is the page where words arrive with heat on them.

A text feels like a challenge.
A tone shift feels like disrespect.
A small comment becomes something you need to handle immediately.

The lesson is not to swallow the reaction. It is to slow it down enough that your response belongs to you.`.trim();

const MERCURY_MARS_SPIRALING: readonly string[] = [
  "You are replying to the version of the message in your head, not the one they actually sent.",
  "You are treating tone as proof before you ask what they meant.",
  "You are trying to win the conversation instead of understand it.",
  "You feel urgent, charged, and convinced it has to be handled right now.",
];

const MERCURY_MARS_TRUST: readonly string[] = [
  "The same person keeps using jokes to take shots at you.",
  "You ask for clarity and they keep escalating or twisting your words.",
  "The conversation only works when you make yourself smaller.",
  "Your body calms down after you name the issue directly.",
];

const MERCURY_MARS_MOVE =
  "Do not let the first draft send.\n\nWait until your body is not writing the message for you. Then answer the actual sentence, not the fight your nervous system predicted.".trim();

function mercuryMarsSourceMaterial(selected: RankedTransit): string {
  const sign = selected.natalTargetSign;
  if (sign === "Aries") {
    return "Your natal Mars in Aries does not love sitting in ambiguity — it wants forward motion, a clean lane, and a straight read on where the line is. When words feel like a poke, your first instinct is to push back hard before you have fully named what you are defending.".trim();
  }
  if (sign) {
    return `Your natal Mars in ${sign} is your heat signature: where you push, protect, compete, and draw a line. When a message lands wrong, that part of you can move before your calmer editor gets a vote.`.trim();
  }
  return "Your natal Mars is your heat signature: where you push, protect, compete, and draw a line. When a message lands wrong, that part of you can move before your calmer editor gets a vote.".trim();
}

const SATURN_VENUS_OPPOSITION_SCENE = `You stop texting first for one day.

Not as a test. Not officially. You just get tired.

And then the silence tells on everyone.

No check-in.
No "are you okay?"
No one noticing that the person who usually keeps the thread alive has gone quiet.

You get left on read with no follow-up — not a fight, just a quiet thread that used to stay warm.

They used to answer fast. Now the late reply lands like a shrug.

You replay someone's tone in the last few messages and realize how little warmth made it through.

You tell yourself not to make it dramatic, but your chest already knows the question:
"Do they miss me, or just what I do for them?"
"What would change if I stopped auditioning?"`.trim();

const SATURN_VENUS_OPPOSITION_CURRENT_CHAPTER = `This is the page where affection starts feeling measured.

You are noticing where love feels warm and where it feels transactional.

The hard part is realizing that some bonds only feel stable when you are over-functioning inside them.`.trim();

const SATURN_VENUS_OPPOSITION_SPIRALING: readonly string[] = [
  "You are treating one dry text like proof you are unwanted.",
  "You are assuming rejection before anyone has actually said no.",
  "You are comparing yourself to everyone they seem to choose faster.",
  "You are making yourself smaller to see if they will finally make room.",
];

const SATURN_VENUS_OPPOSITION_TRUST: readonly string[] = [
  "You are always the one initiating repair, plans, or closeness.",
  "Their affection shows up only when you are useful, easy, or available.",
  "You ask for consistency and they act like you are asking for too much.",
  "The relationship feels peaceful only when you stop having needs.",
];

const SATURN_VENUS_OPPOSITION_MOVE =
  "Stop auditioning for care.\n\nAsk for what you need once, clearly. Then watch whether their behavior can meet you without you managing the whole connection.".trim();

function saturnVenusOppositionWhyThisIsShowingUp(
  selected: RankedTransit,
  housesKnown: boolean,
  natalHouseInfo: HouseZone | null
): string {
  const signClause = selected.natalTargetSign ? ` in ${selected.natalTargetSign}` : "";
  const p1 = `Saturn ${aspectCopulaPhrase(selected.aspect)} your natal Venus${signClause}.`.trim();
  const p2 =
    "Saturn brings weight: consequences, pacing, and what still stands when the easy part wears off. Venus is where you reach for warmth, attraction, reciprocity, and the feeling that you are chosen — not just useful.".trim();

  if (!housesKnown || typeof selected.natalHouse !== "number" || !natalHouseInfo) {
    return `${p1}\n\n${p2}`.trim();
  }

  const nh = selected.natalHouse;
  const th = typeof selected.transitHouse === "number" ? selected.transitHouse : null;
  if (th !== null && nh !== th) {
    const bridge = `Your natal Venus lives in your ${houseOrdinal(nh)} house, where ${venusNatalHouseWhereClause(nh)}. Saturn is moving through your ${houseOrdinal(th)} house, so ${saturnTransitTestArrivesClause(th)}.`.trim();
    return `${p1}\n\n${p2}\n\n${bridge}`.trim();
  }

  const tail = `Because this is happening in your ${houseOrdinal(nh)} house, the theme shows up through ${natalHouseInfo.plainMeaning.toLowerCase()} — especially ${yourVoice(natalHouseInfo.whereItShowsUp).toLowerCase()}.`;
  return `${p1}\n\n${p2}\n\n${yourVoice(tail)}`.trim();
}

function saturnVenusOppositionSourceMaterial(selected: RankedTransit): string {
  const sign = selected.natalTargetSign;
  if (sign === "Virgo") {
    return "Your natal Venus in Virgo does not want chaos — it wants care that shows up in the details. You notice effort, tone, follow-through, and fairness. When affection gets vague or one-sided, your system does not relax; it starts quietly tallying.".trim();
  }
  if (sign) {
    return `Your natal Venus in ${sign} is the baseline here: what you find beautiful, who you soften for, and what you need reciprocated so love does not feel like a performance review.`.trim();
  }
  return "Your natal Venus is the baseline here: what you find beautiful, who you soften for, and what you need reciprocated so love does not feel like a performance review.".trim();
}

function neptuneMoonWhyThisIsShowingUp(
  selected: RankedTransit,
  housesKnown: boolean,
  natalHouseInfo: HouseZone | null
): string {
  const signClause = selected.natalTargetSign ? ` in ${selected.natalTargetSign}` : "";
  const asp = aspectCopulaPhrase(selected.aspect);
  const opener =
    `Neptune ${asp} your natal Moon${signClause}, so the part of you that feels, reacts, and seeks emotional safety is picking up blur: half-reads, projection, and storylines that layer on top of the facts. Your Moon is instincts and belonging; Neptune dissolves clean edges when you try to name what is true.`.trim();

  if (!housesKnown || typeof selected.natalHouse !== "number" || !natalHouseInfo) {
    return opener;
  }

  const nh = selected.natalHouse;
  const th = typeof selected.transitHouse === "number" ? selected.transitHouse : null;
  if (th !== null && nh !== th) {
    const bridge =
      `Your natal Moon lives in your ${houseOrdinal(nh)} house, while the transit is moving through your ${houseOrdinal(th)} house, so this can connect both life areas.`.trim();
    return `${opener}\n\n${bridge}`.trim();
  }

  if (nh === 11) {
    return `${opener}\n\nBecause this is happening in your 11th house, the theme shows up through friendships, group dynamics, social media, and the question of where you belong.`.trim();
  }
  const tail = `Because this is happening in your ${houseOrdinal(nh)} house, the theme shows up through ${natalHouseInfo.plainMeaning.toLowerCase()} — especially ${yourVoice(natalHouseInfo.whereItShowsUp).toLowerCase()}.`;
  return `${opener}\n\n${yourVoice(tail)}`.trim();
}

function neptuneMoonSourceMaterial(selected: RankedTransit): string {
  const sign = selected.natalTargetSign;
  if (sign === "Aries") {
    return "Your natal Moon in Aries reacts fast. Emotionally, you want direct signals: yes, no, we are good, you are included. When people get vague, your system starts filling in the blanks.".trim();
  }
  if (sign) {
    return `Your natal Moon in ${sign} anchors how you read safety and belonging. You still want a straight answer about where you stand — and when the signal goes fuzzy, your mind starts drafting one anyway.`.trim();
  }
  return "Your natal Moon anchors how you read safety and belonging. When the signal goes fuzzy, you still want a straight answer about where you stand — and your mind starts drafting one anyway.".trim();
}

function transitingRow(ctx: AstrologyContext, planet: PlanetName) {
  return ctx.currentSky.transitingPlanets.find((p) => p.planet === planet);
}

function howLongSaturnVenusOpposition(ctx: AstrologyContext, selected: RankedTransit): string {
  const tm = selected.timing;
  const hasPeaks = Boolean(tm?.peakWindows && tm.peakWindows.length > 0);
  const base = hasPeaks
    ? "Saturn is not a quick hit. This is a pressure chapter, not a passing mood. It may feel heavier around the plot points, but the point is not punishment. It is clarity: what can hold weight, and what only worked when you were carrying it.".trim()
    : "Saturn is not a quick hit. This is a pressure chapter, not a passing mood. It may feel heavier when the contact tightens again, but the point is not punishment. It is clarity: what can hold weight, and what only worked when you were carrying it.".trim();
  const timingLine = tm ? timingCardHowLongInstruction(tm) : null;
  const retroRow = transitingRow(ctx, selected.transitPlanet);
  const retroNote =
    retroRow?.retrograde === true
      ? "While Saturn is retrograde in the sky, the same theme can loop instead of closing in one conversation."
      : "";

  if (timingLine) {
    return [base, timingLine, retroNote].filter(Boolean).join(" ").trim();
  }
  return [base, retroNote].filter(Boolean).join(" ").trim();
}

/** Mercury–Mars communication axis: fast spikes, not long-wave “life chapter” copy. */
function howLongMercuryMarsAxis(ctx: AstrologyContext, selected: RankedTransit): string {
  const row = transitingRow(ctx, selected.transitPlanet);
  const retroNote =
    row?.retrograde === true
      ? "While this planet is retrograde in the sky, the same ping can loop until you clock the pattern."
      : row?.retrograde === false
        ? ""
        : "";

  const tm = selected.timing;
  const quick = selected.activeWindowLabel === "quick_hit";

  const base = quick
    ? "Your facts mark a genuinely short active window here — treat the spike like a flare, not a new era of your personality."
    : "Mercury and Mars together usually read as a quick fuse: sharp hours or a few hot days when words meet heat, not a months-long spiritual chapter — even if the calendar span on your Timing card looks wider than the feeling on the ground.";

  const tail: string[] = [];
  if (tm) {
    const line = timingCardHowLongInstruction(tm);
    if (line) tail.push(line);
    if (tm.timingConfidence === "partial") {
      tail.push("Some edges of the window are estimated from the ephemeris scan.");
    }
  }

  return [base, ...tail, retroNote].filter(Boolean).join(" ").trim();
}

function howLongThisLastsFromFacts(ctx: AstrologyContext, selected: RankedTransit): string {
  const tp = selected.transitPlanet;
  const row = transitingRow(ctx, tp);
  const quick = selected.activeWindowLabel === "quick_hit";

  const retroNote =
    row?.retrograde === true
      ? "While this planet is retrograde in the sky, the same theme can loop instead of vanishing in one scene."
      : row?.retrograde === false
        ? ""
        : "";

  const tm = selected.timing;
  if (tm) {
    const cardLine = timingCardHowLongInstruction(tm);
    return [
      tm.isLongWave
        ? "This is a longer chapter, not one bad mood. The feeling will not be this sharp every day, but it can come in waves when the same nerve gets touched again."
        : "This chapter has a shape: intensity climbs and dips — it is not one flat mood every day.",
      cardLine,
      retroNote,
      tm.timingConfidence === "partial"
        ? "Some edges of the window are estimated from the ephemeris scan."
        : "",
    ]
      .filter(Boolean)
      .join(" ")
      .trim();
  }

  if (quick) {
    return [
      "Your facts label this headline as a quick active window, so treat the spike as shorter-lived while it lasts.",
      retroNote,
    ]
      .filter(Boolean)
      .join(" ")
      .trim();
  }

  if (OUTER_WAVE_PLANETS.includes(tp)) {
    return [
      "This is not a random two-day mood.",
      "Slow sky actors mean a longer chapter that can revisit — direct motion does not mean the chapter is automatically tiny.",
      retroNote,
      "The loudest stretches often show up when everyday scenes keep poking the same question (belonging, trust, what you are allowed to believe).",
    ]
      .filter(Boolean)
      .join(" ")
      .trim();
  }

  if (JUPITER_SATURN_PLANETS.includes(tp)) {
    return [
      "Think weeks-to-months, not a single weekend glitch.",
      "The story can keep echoing while life keeps testing the same theme.",
      retroNote,
    ]
      .filter(Boolean)
      .join(" ")
      .trim();
  }

  return [
    "This behaves more like moving weather than a permanent verdict — often days up to a few weeks unless your facts show a longer hold.",
    retroNote,
  ]
    .filter(Boolean)
    .join(" ")
    .trim();
}

function discernmentFromTransit(
  selected: RankedTransit,
  housesKnown: boolean
): DiscernmentGuide {
  const tp = selected.transitPlanet;
  const nh = housesKnown ? selected.natalHouse : null;
  const social =
    nh === 11
      ? "friendships, group chats, and where you think you stand when invites feel unclear"
      : nh === 7
        ? "close one-on-one dynamics and what you mirror back and forth"
        : nh === 5
          ? "who picks you, who watches, and who gets the storyline"
          : nh === 3
            ? "daily texts, siblings, and the small chaos in your threads"
            : "the people and scenes where this transit is loudest";

  if (tp === "Neptune" && selected.natalTarget !== "Venus") {
    return {
      spiralingIf: [
        "You are building a whole rejection story off one late reply.",
        "You are checking who viewed your story and making it mean something.",
        "You are replaying someone's tone, but nothing actually happened.",
        "You want to leave the group chat just to see if anyone notices.",
      ],
      trustIntuitionIf: [
        "You keep finding out about plans after they happen.",
        "They say you are included, but their actions keep placing you outside the circle.",
        "You ask directly and they dodge, minimize, or make you feel dramatic.",
        "The pattern repeats even when you stop over-explaining it away.",
      ],
    };
  }

  if (tp === "Mars" && selected.natalTarget !== "Mercury") {
    return {
      spiralingIf: [
        "You send the sharp text first, then look for a reason you were “allowed” to.",
        "You treat a slow reply like a duel invitation.",
        "You keep refreshing the thread like speed will fix the fear underneath.",
        "You pick a fight with the easiest target because the real issue feels too big to say.",
        "You rewrite history so your reaction looks inevitable instead of chosen.",
      ],
      trustIntuitionIf: [
        "The same boundary gets crossed again after you already said it clearly.",
        "You feel safer after you pause — not after you escalate.",
        "Someone keeps poking you and acts shocked when you finally snap.",
        "Your body unclenches when you leave the room, not when you win the point.",
        "A neutral third party would agree the pattern shows up in behaviors, not only in your interpretation.",
      ],
    };
  }

  if (tp === "Saturn") {
    return {
      spiralingIf: [
        "You treat one awkward moment like it is branded into your permanent record.",
        "You rehearse worst-case outcomes like they are already facts.",
        "You read discipline as punishment when it might just be a boundary.",
        "You assume “not now” secretly means “never,” with no second check.",
        "You shrink first so nobody else gets the chance to reject you.",
      ],
      trustIntuitionIf: [
        "The same limit shows up from different people — that is information, not bad luck.",
        "You feel steadier after you name the fear out loud, not more doomed.",
        "You can point to dates, receipts, or repeated behaviors — not guesswork only.",
        "You are tired in a specific way that tracks a real workload or dynamic.",
        "Someone’s “no” is consistent, not chaotic — you are not misreading mixed signals.",
      ],
    };
  }

  if (tp === "Uranus") {
    return {
      spiralingIf: [
        "You crave a jolt so badly you confuse chaos with truth.",
        "You threaten to quit the whole thing because one part feels stale.",
        "You change your entire stance overnight and call it authenticity.",
        "You pick fights with stability because slow feels the same as stuck.",
        "You narrate your life like you need a plot twist every week.",
      ],
      trustIntuitionIf: [
        "The pattern was unsustainable before the sudden urge showed up.",
        "You feel relief after a real conversation, not only after a dramatic exit.",
        "You can separate “this is boring” from “this is unsafe.”",
        "You have been editing yourself down for months and your body noticed first.",
        "A small experiment (not a detonation) already changes how you feel.",
      ],
    };
  }

  if (tp === "Pluto") {
    return {
      spiralingIf: [
        "You assign tests nobody agreed to play, then tally who failed.",
        "You keep digging for a secret like certainty will soothe you.",
        "You monitor closeness like a scoreboard.",
        "You escalate to see if they will chase, then call it proof.",
        "You confuse intensity with intimacy and call the spiral “depth.”",
      ],
      trustIntuitionIf: [
        "Power moves repeat — it is not one weird day.",
        "You feel smaller after contact, not more honest.",
        "They punish honesty with withdrawal, drama, or rewriting what happened.",
        "You have receipts that line up across multiple weeks, not one screenshot.",
        "Naming the dynamic out loud makes the room feel clearer, not fuzzier.",
      ],
    };
  }

  return {
    spiralingIf: [
      `You turn half-signals in ${social} into a full screenplay before anything new happens.`,
      "You keep checking for proof you are safe instead of naming what you need.",
      "You treat anxiety like a psychic download instead of a body alarm.",
      "You rehearse confrontations in your head until they feel like they already happened.",
      "You punish yourself for feeling messy, then call that “being realistic.”",
    ],
    trustIntuitionIf: [
      "The weird feeling tracks a repeated behavior, not a single ambiguous moment.",
      "You get clearer when you write three facts down — not when you spiral harder.",
      "Someone else can see the pattern without you feeding them every line.",
      "You feel steadier after a direct question, not after more surveillance.",
      "The story stays the same when you step away and come back later.",
    ],
  };
}

/** Stable pick so the same user+sky+houses gets the same fallback variant for the session. */
function fallbackContentVariantIndex(ctx: AstrologyContext, selected: RankedTransit, modulo: number): number {
  const key = `${ctx.user.name}|${ctx.currentSky.dateTimeISO}|${String(selected.natalHouse ?? "")}|${String(selected.transitHouse ?? "")}`;
  let h = 2166136261;
  for (let i = 0; i < key.length; i += 1) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h) % modulo;
}

const NEPTUNE_MOON_SCENE_VARIANTS: readonly string[] = [
  `It starts small.

Someone replies a little later than usual.
Someone mentions a plan you did not know about.
Everyone laughs at something that clearly happened without you.

And suddenly you are not just standing there.

You are scanning the whole room.

Who looked at you.
Who did not explain the joke.
Who said "wait, you did not know?" a little too casually.
Who made you feel like you were technically invited, but not really included.

You are trying to act normal, but inside you start asking:
"Did I miss something?"
"Are we still close?"
"Am I wanted here, or just allowed here?"
"Would they notice if I stopped showing up?"

And the worst part is that you cannot tell if you are picking up on a real shift, or if your fear of being left out just grabbed the mic.`.trim(),

  `The group chat goes quiet right after you send a normal question.

Someone leaves you on read for half a day.
Someone posts "who is free Saturday?" like you did not already ask what everyone was doing.
Everyone piles onto an inside joke with the same word, and you are the only one not in on it.

You open the thread and scroll it like evidence.

You keep checking who viewed your story like it is a scoreboard.

"Did I miss an invite?"
"Was I supposed to know already?"
"Would they tell me if I did something wrong?"

You want one straight answer. Instead you get half-signals and a stomach full of maybes.`.trim(),

  `It starts with one photo you were not in.

Someone tags everyone except you.
Someone says "we thought you knew" about the plan while they are already on the sidewalk.
A late reply lands after everyone else already said yes.

You smile like it is fine, but your brain is doing math on who got invited, who answered first, and who left you on read.

"What changed?"
"Am I still in the group?"
"Would they care if I stopped reaching first?"

You cannot tell if you are being dramatic or if the pattern finally showed its face.`.trim(),

  `You walk up mid-conversation.

Someone replies later than usual when you ask a simple question.
Everyone shifts a little — not dramatically, but enough that your body clocks it.
Someone mentions a plan you did not know about while they are already making the next move.
Everyone laughs at something that clearly happened without you.

You replay the last ten seconds like footage: who glanced away, who softened their voice, who changed the subject.

"Are they mad at me?"
"Was that about me?"
"Would anyone notice if I just went quiet?"

You hate that "you are being paranoid" and "unless you are not" both feel equally true.`.trim(),

  `Someone posts a list of names and yours is missing.

Someone replies "love this" to a joke about a night you were not there.
Everyone laughs at something that clearly happened without you.
You get left on read after you ask a simple question.
You keep checking who viewed your story, but nobody taps through to actually talk to you.

A group photo goes up and you are not in the frame.

"Is this intentional?"
"Am I being phased out slowly?"
"Would one more try make me look desperate?"

You want one clean fact. Instead you keep getting soft exclusions and a head full of storylines.`.trim(),
];

const NEPTUNE_MOON_CURRENT_CHAPTER_VARIANTS: readonly string[] = [
  `This is the page where belonging gets blurry.

Not in a dramatic, everyone-hates-you way. More like the tiny social details start feeling louder than they should.

A late reply feels like a clue.
A group photo feels like evidence.
A missed invite feels like a verdict.

You want friendship to be direct. If we are good, say we are good. If I am included, make it obvious. Do not make me decode my place in your life through tone, timing, and who got tagged.

The real fear is not just being left out.

It is realizing you may have been caring louder than everyone else.`.trim(),

  `This is the page where you keep trying to earn a read that should not need decoding.

You want people to say what they mean, show up how they mean it, and stop making you guess your rank in their life.

Instead you get soft maybes: late answers, half-invites, jokes you were not there for, and closeness that looks like closeness until you need proof.

The fear underneath is not only being left out.

It is realizing you might be the one holding the whole thing together while everyone else acts casual.`.trim(),

  `This is the page where your nervous system treats social noise like a verdict.

A shrug reads like distance.
A slow text reads like a downgrade.
A plan you find out about after reads like you were optional the whole time.

You are not asking for drama. You are asking for clarity.

The hard part is you keep getting mixed signals, and your mind keeps trying to turn them into a final answer anyway.`.trim(),

  `This is the page where your body clocks the shift before your mouth knows what to call it.

You are not inventing drama on purpose. You are trying to be fair while your stomach keeps filing timestamps: who softened, who looked away, who changed the subject.

The scary part is not only that something might be wrong.

It is that "you are overreacting" and "unless you are not" can both sound true at the same time.`.trim(),

  `This is the page where exclusion wears a polite face.

Nobody hands you a memo that says you are out. You get soft edges: missing names, late answers, jokes about nights you were not there, closeness that looks fine until you need proof.

You are not asking for a fight. You are asking for a straight answer about whether you still count.

The fear underneath is not only being left out.

It is realizing the downgrade might be slow enough that you are supposed to pretend you do not notice.`.trim(),
];

const HOUSE_BREAKDOWN_LINE: Record<number, string> = {
  1: "1st house — self-presentation, first impressions, how you show up",
  2: "2nd house — money, values, security, what steadies you",
  3: "3rd house — daily texts, siblings, errands, close circles",
  4: "4th house — home, family, privacy, emotional roots",
  5: "5th house — dating, fun, attention, creative risk",
  6: "6th house — routine, health, work rhythm, small fixes",
  7: "7th house — one-on-one bonds, mirrors, agreements with people",
  8: "8th house — trust, merging, shared stakes, what you do not say out loud",
  9: "9th house — beliefs, travel, meaning, big-picture stakes",
  10: "10th house — career, reputation, visibility, what you build toward",
  11: "11th house — friends, groups, social media, belonging",
  12: "12th house — rest, subconscious, what you process alone",
};

const NEPTUNE_MOON_CHAPTER_TITLES: readonly string[] = [
  "The Friendship Fog Chapter",
  "When Belonging Feels Unclear",
  "Am I Included or Just Tolerated?",
  "Hard to Read Where You Stand",
];

function compactTransitBreakdown(selected: RankedTransit): string {
  const sw = spokenAspectWord(selected.aspect);
  const nt = natalPlainLabel(selected.natalTarget);
  return `${selected.transitPlanet} ${sw} natal ${nt}`;
}

function fallbackChapterTitle(ctx: AstrologyContext, selected: RankedTransit): string {
  if (isSaturnVenusOpposition(selected)) {
    return "Do I Have to Earn Being Loved?";
  }
  if (isNeptuneVenusAspect(selected)) {
    const idx = fallbackContentVariantIndex(ctx, selected, NEPTUNE_VENUS_CHAPTER_TITLES.length);
    return NEPTUNE_VENUS_CHAPTER_TITLES[idx % NEPTUNE_VENUS_CHAPTER_TITLES.length]!;
  }
  if (isMarsNatalMercury(selected)) {
    const idx = fallbackContentVariantIndex(ctx, selected, MARS_MERCURY_CHAPTER_TITLES.length);
    return MARS_MERCURY_CHAPTER_TITLES[idx % MARS_MERCURY_CHAPTER_TITLES.length]!;
  }
  if (isMercuryNatalMars(selected)) {
    const idx = fallbackContentVariantIndex(ctx, selected, MERCURY_MARS_CHAPTER_TITLES.length);
    return MERCURY_MARS_CHAPTER_TITLES[idx % MERCURY_MARS_CHAPTER_TITLES.length]!;
  }
  if (selected.transitPlanet === "Neptune" && selected.natalTarget === "Moon") {
    const idx = fallbackContentVariantIndex(ctx, selected, NEPTUNE_MOON_CHAPTER_TITLES.length);
    return NEPTUNE_MOON_CHAPTER_TITLES[idx]!;
  }
  if (selected.transitPlanet === "Neptune") return "When Did Certainty Get This Loud?";
  if (selected.transitPlanet === "Pluto") return "Why Does This Feel Like a Test You Did Not Sign Up For?";
  if (selected.transitPlanet === "Uranus") return "Is This Restlessness or a Real Wake-Up Call?";
  return "What Is This Actually Doing to You?";
}

export function fallbackReport(
  ctx: AstrologyContext,
  selected: RankedTransit
): AstroLoreReport {
  const natal = natalTargetByName[selected.natalTarget];
  const housesKnown = ctx.natal.housesKnown && ctx.precision.birthTimeKnown;
  const natalHouseInfo =
    housesKnown && typeof selected.natalHouse === "number"
      ? houseZoneByNumber[selected.natalHouse]
      : null;

  const tp = selected.transitPlanet;
  const nt = selected.natalTarget;
  const ntLabel = natalPlainLabel(nt);
  const spoken = spokenAspectWord(selected.aspect);
  const lead = `${tp} ${spoken} your ${ntLabel}`;
  const natalSignClause = selected.natalTargetSign ? ` in ${selected.natalTargetSign}` : "";

  const chapterTitle = fallbackChapterTitle(ctx, selected);
  const coreTopic = natalTargetPublicTopic(selected, natal?.partOfUserHit);
  const plainHook = `${lead} is turning up sensitivity around ${coreTopic}. Ordinary moments can feel loaded while you try to spot what changed.`.trim();

  const neptuneMoon = selected.transitPlanet === "Neptune" && selected.natalTarget === "Moon";
  const saturnVenusOpp = isSaturnVenusOpposition(selected);
  const neptuneVenus = isNeptuneVenusAspect(selected);
  const mercuryHitsMars = isMercuryNatalMars(selected);
  const mercuryMarsAxis = isMercuryMarsCommunicationAxis(selected);

  const oneLineSummary = neptuneMoon
    ? selected.aspect === "conjunction"
      ? "Belonging, emotional safety, and group dynamics get harder to read while Neptune is conjunct your Moon, so small social cues start carrying extra weight.".trim()
      : `Belonging, emotional safety, and group dynamics get harder to read while Neptune is ${spoken} your Moon, so small social cues start carrying extra weight.`.trim()
    : saturnVenusOpp
      ? "One small moment has you wondering if people value you for who you are, or for what you keep giving.".trim()
      : neptuneVenus
        ? NEPTUNE_VENUS_ONE_LINE_SUMMARY
        : mercuryMarsAxis
          ? mercuryHitsMars
            ? MERCURY_MARS_ONE_LINE_SUMMARY
            : MARS_MERCURY_ONE_LINE_SUMMARY
          : plainHook;

  const neptuneMoonPick = neptuneMoon ? fallbackContentVariantIndex(ctx, selected, 9973) : 0;
  const neptuneSceneIdx = neptuneMoon
    ? neptuneMoonPick % NEPTUNE_MOON_SCENE_VARIANTS.length
    : 0;

  const astroLore = neptuneMoon
    ? NEPTUNE_MOON_SCENE_VARIANTS[neptuneSceneIdx]!
    : saturnVenusOpp
      ? SATURN_VENUS_OPPOSITION_SCENE
      : neptuneVenus
        ? NEPTUNE_VENUS_SCENE
        : mercuryMarsAxis
          ? mercuryHitsMars
            ? MERCURY_MARS_SCENE
            : MARS_MERCURY_SCENE
          : [
                "It starts as a detail that should not matter.",
                "You typed the reply, then deleted it before anyone saw how fast your mood changed.",
                aspectSceneVoice(selected.aspect),
                '"Did they mean it like that?"',
                '"Why does this feel bigger than it should?"',
                "Your body reacts first. Your brain builds the closing argument second.",
              ].join("\n\n")
                .trim();

  const currentChapter = neptuneMoon
    ? NEPTUNE_MOON_CURRENT_CHAPTER_VARIANTS[neptuneSceneIdx % NEPTUNE_MOON_CURRENT_CHAPTER_VARIANTS.length]!
    : saturnVenusOpp
      ? SATURN_VENUS_OPPOSITION_CURRENT_CHAPTER
      : neptuneVenus
        ? NEPTUNE_VENUS_CURRENT_CHAPTER
        : mercuryMarsAxis
          ? mercuryHitsMars
            ? MERCURY_MARS_CURRENT_CHAPTER
            : MARS_MERCURY_CURRENT_CHAPTER
          : `This is what this stretch keeps putting in front of you: ordinary scenes read high-stakes because your system wants a clean read before you feel safe. You keep scanning for proof you are not the side plot — even when the room is not handing you a verdict.`.trim();

  const howLongThisLasts = saturnVenusOpp
    ? howLongSaturnVenusOpposition(ctx, selected)
    : mercuryMarsAxis
      ? howLongMercuryMarsAxis(ctx, selected)
      : howLongThisLastsFromFacts(ctx, selected);
  const discernmentGuide: DiscernmentGuide = saturnVenusOpp
    ? { spiralingIf: [...SATURN_VENUS_OPPOSITION_SPIRALING], trustIntuitionIf: [...SATURN_VENUS_OPPOSITION_TRUST] }
    : neptuneVenus
      ? { spiralingIf: [...NEPTUNE_VENUS_SPIRALING], trustIntuitionIf: [...NEPTUNE_VENUS_TRUST] }
      : mercuryMarsAxis
        ? mercuryHitsMars
          ? { spiralingIf: [...MERCURY_MARS_SPIRALING], trustIntuitionIf: [...MERCURY_MARS_TRUST] }
          : { spiralingIf: [...MARS_MERCURY_SPIRALING], trustIntuitionIf: [...MARS_MERCURY_TRUST] }
        : discernmentFromTransit(selected, housesKnown);

  const theMove = saturnVenusOpp
    ? SATURN_VENUS_OPPOSITION_MOVE
    : neptuneVenus
      ? NEPTUNE_VENUS_MOVE
      : mercuryMarsAxis
        ? mercuryHitsMars
          ? MERCURY_MARS_MOVE
          : MARS_MERCURY_MOVE
        : "Do not send the paragraph from inside the fog. Name the feeling, check the pattern, and ask one clear question before you decide what it means.".trim();

  let whyThisIsShowingUp = neptuneMoon
    ? neptuneMoonWhyThisIsShowingUp(selected, housesKnown, natalHouseInfo)
    : saturnVenusOpp
      ? saturnVenusOppositionWhyThisIsShowingUp(selected, housesKnown, natalHouseInfo)
      : neptuneVenus
        ? neptuneVenusWhyThisIsShowingUp(selected, housesKnown, natalHouseInfo)
        : genericWhyThisIsShowingUp(selected, tp, ntLabel, natalSignClause, coreTopic);
  if (!neptuneMoon && !saturnVenusOpp && !neptuneVenus) {
    if (housesKnown && typeof selected.natalHouse === "number" && natalHouseInfo) {
      const nh = selected.natalHouse;
      const th = typeof selected.transitHouse === "number" ? selected.transitHouse : null;
      if (th !== null && nh !== th) {
        whyThisIsShowingUp +=
          "\n\n" +
          `Your natal ${ntLabel} lives in your ${houseOrdinal(nh)} house, while the transit is moving through your ${houseOrdinal(th)} house, so this can connect both life areas.`.trim();
      } else {
        whyThisIsShowingUp +=
          "\n\n" +
          `Because your ${ntLabel} is in your ${houseOrdinal(nh)} house, the theme shows up wherever ${yourVoice(natalHouseInfo.whereItShowsUp)}.`.trim();
      }
    }
  }

  const natalActivation = selected.natalTargetSign
    ? `${ntLabel} in ${selected.natalTargetSign}`
    : `${ntLabel} as your anchor point in the chart`;

  const theme = neptuneMoon
    ? "Blurry signals, emotional projection, belonging anxiety"
    : saturnVenusOpp
      ? "conditional affection, worth pressure, relationship reality check"
      : neptuneVenus
        ? "romantic projection, mixed signals, fantasy vs reciprocity"
        : mercuryMarsAxis
          ? mercuryHitsMars
            ? "provoked heat, fast reactions, words before action"
            : "verbal friction, reactive mind, sharp sends"
          : `${tp} ${spoken} ${ntLabel} contact — ${coreTopic}, fast reads, thin margins.`.trim();

  const coreQuestion = neptuneMoon
    ? "Am I clocking something real, or building a case from thin air?"
    : saturnVenusOpp
      ? "Am I being loved, or am I being useful?"
      : neptuneVenus
        ? "Is this real chemistry, or am I writing the story for them?"
        : mercuryMarsAxis
          ? mercuryHitsMars
            ? "Why did that one sentence set me off?"
            : "Why did I say it like that?"
          : "Are you clocking something real, or building a case from thin air?".trim();

  /** Breakdown "House area" = natal target's house (where the lit-up point lives). Transit house stays in currentSky + facts. */
  const houseLine =
    housesKnown && natalHouseInfo && HOUSE_BREAKDOWN_LINE[natalHouseInfo.house]
      ? HOUSE_BREAKDOWN_LINE[natalHouseInfo.house]!
      : housesKnown && natalHouseInfo
        ? `${houseOrdinal(natalHouseInfo.house)} house — ${natalHouseInfo.plainMeaning}`
        : null;

  const sourceMaterial = neptuneMoon
    ? neptuneMoonSourceMaterial(selected)
    : saturnVenusOpp
      ? saturnVenusOppositionSourceMaterial(selected)
      : neptuneVenus
        ? neptuneVenusSourceMaterial(selected)
        : mercuryMarsAxis
          ? mercuryHitsMars
            ? mercuryMarsSourceMaterial(selected)
            : marsMercurySourceMaterial(selected)
          : genericSourceMaterial(selected, ntLabel, natalSignClause, coreTopic);

  const currentSky = currentSkyFallback(selected, housesKnown);

  const transitBreakdown = compactTransitBreakdown(selected);

  return {
    chapterTitle,
    oneLineSummary,
    astroLore,
    currentChapter,
    howLongThisLasts,
    discernmentGuide,
    theMove,
    currentSky,
    whyThisIsShowingUp,
    sourceMaterial,
    astrologyBreakdown: {
      transit: transitBreakdown,
      natalActivation,
      houseArea: houseLine,
      aspectMeaning: breakdownAspectMeaningFromSelected(selected),
      theme,
      coreQuestion,
    },
    tags: [tp, aspectTagLabel(selected.aspect), nt === "Ascendant" ? "Ascendant" : nt],
    intensity: Math.min(10, Math.max(1, Math.round(selected.score / 8))),
    precisionNote: ctx.precision.note,
    isFallback: true,
  };
}
