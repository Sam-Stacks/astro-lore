// AUTO-GENERATED from AstroTweets_Generation_Engine_GenZ.xlsx by
// scripts/ingest-workbook.py. Do not edit by hand; re-run the script.

export type ComboOverride = {
  planet: string;
  sign: string;
  archetype: string;
  beLikeStarter: string;
  behaviorBank: string;
  underneathTruth: string;
};

export const comboOverrides: readonly ComboOverride[] = [
    { planet: "Moon", sign: "Aries", archetype: "emotional first responder", beLikeStarter: "Moon in Aries be like:", behaviorBank: "saying 'I'm fine' while already walking faster, texting drier, and turning the vibe into a competition", underneathTruth: "The feeling moves fast because sitting with it feels worse than reacting." },
    { planet: "Moon", sign: "Taurus", archetype: "comfort-locked feeler", beLikeStarter: "Moon in Taurus be like:", behaviorBank: "needing food, silence, a hoodie, and full control of the aux before processing anything", underneathTruth: "The body has to believe it is safe before the heart says one word." },
    { planet: "Moon", sign: "Gemini", archetype: "group-chat processor", beLikeStarter: "Moon in Gemini be like:", behaviorBank: "explaining the feeling to three people, making it funny, then realizing they still have not felt it", underneathTruth: "Language is the warm-up; vulnerability is the actual workout." },
    { planet: "Mercury", sign: "Aries", archetype: "thoughts with no turn signal", beLikeStarter: "Mercury in Aries be like:", behaviorBank: "answering before the question is finished and acting like everyone else is moving in slow motion", underneathTruth: "The thought arrived loud, fast, and allergic to a waiting room." },
    { planet: "Mercury", sign: "Virgo", archetype: "receipt collector", beLikeStarter: "Mercury in Virgo be like:", behaviorBank: "finding the typo, the flaw, the missing step, and the emotional subtext nobody asked for", underneathTruth: "Control feels safer when the details are behaving." },
    { planet: "Venus", sign: "Aries", archetype: "romantic instigator", beLikeStarter: "Venus in Aries be like:", behaviorBank: "wanting the chase, the spark, the dare, and the text back immediately", underneathTruth: "Desire gets bored when it has to wait in line." },
    { planet: "Venus", sign: "Scorpio", archetype: "soft threat romantic", beLikeStarter: "Venus in Scorpio be like:", behaviorBank: "acting mysterious because asking 'do you actually like me?' feels too vulnerable", underneathTruth: "Intensity is easier than admitting they want reassurance." },
    { planet: "Mars", sign: "Libra", archetype: "polite menace", beLikeStarter: "Mars in Libra be like:", behaviorBank: "saying 'no worries' in a tone that starts the trial", underneathTruth: "Peacekeeping can become a weapon when honesty waits too long." },
    { planet: "Mars", sign: "Cancer", archetype: "defensive side quest", beLikeStarter: "Mars in Cancer be like:", behaviorBank: "getting mad about the thing next to the thing because the real thing is too tender", underneathTruth: "The anger is protecting a softer feeling from being touched." },
    { planet: "Saturn", sign: "Pisces", archetype: "boundaries for the delulu era", beLikeStarter: "Saturn in Pisces be like:", behaviorBank: "realizing 'going with the flow' still needs boundaries, receipts, and a calendar invite", underneathTruth: "The dream only survives when it stops leaking everywhere." },
    { planet: "Pluto", sign: "Aquarius", archetype: "friend-group power scanner", beLikeStarter: "Pluto in Aquarius be like:", behaviorBank: "noticing the weird hierarchy in the group chat before anyone says it out loud", underneathTruth: "Detachment does not mean they missed the power dynamic." },
  ] as const;

export const comboOverrideByKey: Record<string, ComboOverride> =
  Object.fromEntries(comboOverrides.map((c) => [`${c.planet}|${c.sign}`, c]));
