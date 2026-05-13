// AUTO-GENERATED from AstroTweets_Generation_Engine_GenZ.xlsx by
// scripts/ingest-workbook.py. Do not edit by hand; re-run the script.

export type SignVibe = {
  sign: string;
  genZLabel: string;
  plainMeaning: string;
  howItActs: string;
  socialRead: string;
  defaultBeLikeFlavor: string;
};

export const signVibes: readonly SignVibe[] = [
    { sign: "Aries", genZLabel: "no brakes", plainMeaning: "fast, bold, reactive, competitive", howItActs: "does it before thinking", socialRead: "says 'I'm chill' while emotionally sprinting", defaultBeLikeFlavor: "instant reaction, immediate action, zero waiting room" },
    { sign: "Taurus", genZLabel: "comfort locked", plainMeaning: "stubborn, sensual, steady, resistant to change", howItActs: "needs the body to feel safe first", socialRead: "acts unbothered because moving would be too much", defaultBeLikeFlavor: "slow to start, impossible to move" },
    { sign: "Gemini", genZLabel: "six tabs open", plainMeaning: "curious, funny, scattered, verbal", howItActs: "talks around the feeling until it has a punchline", socialRead: "processed it in the group chat but not in the body", defaultBeLikeFlavor: "turns emotions into screenshots, jokes, and theories" },
    { sign: "Cancer", genZLabel: "private archive", plainMeaning: "sensitive, protective, nostalgic, moody", howItActs: "remembers the tone forever", socialRead: "says it's fine but saved the whole interaction", defaultBeLikeFlavor: "soft inside, armored outside" },
    { sign: "Leo", genZLabel: "main character lighting", plainMeaning: "dramatic, warm, proud, expressive", howItActs: "needs the feeling to be witnessed", socialRead: "not asking for attention, just somehow requires a scene", defaultBeLikeFlavor: "emotion with stage presence" },
    { sign: "Virgo", genZLabel: "fix-it spiral", plainMeaning: "precise, anxious, useful, critical", howItActs: "fixes the problem instead of admitting it hurt", socialRead: "has notes, receipts, and a better system", defaultBeLikeFlavor: "turns feelings into tasks" },
    { sign: "Libra", genZLabel: "pretty peacekeeping", plainMeaning: "charming, relational, balanced, conflict-avoidant", howItActs: "keeps it cute while keeping score", socialRead: "says 'no worries' in a tone that creates worries", defaultBeLikeFlavor: "soft voice, hard subtext" },
    { sign: "Scorpio", genZLabel: "knows too much", plainMeaning: "intense, private, suspicious, loyal", howItActs: "feels deeply and reveals strategically", socialRead: "already knows and is testing whether you lie", defaultBeLikeFlavor: "quiet intensity, emotional x-ray" },
    { sign: "Sagittarius", genZLabel: "escape-route philosopher", plainMeaning: "blunt, restless, funny, freedom-seeking", howItActs: "turns discomfort into a joke or a plan to leave", socialRead: "calls it honesty when it needed a filter", defaultBeLikeFlavor: "big truth, bad timing" },
    { sign: "Capricorn", genZLabel: "scheduled breakdown", plainMeaning: "controlled, ambitious, dry, serious", howItActs: "handles the crisis now and feels it later", socialRead: "emotionally unavailable because there are deliverables", defaultBeLikeFlavor: "private stress, public competence" },
    { sign: "Aquarius", genZLabel: "weird on purpose", plainMeaning: "detached, original, principled, unpredictable", howItActs: "turns feelings into concepts before admitting they are personal", socialRead: "intellectualizes the wound like a thesis", defaultBeLikeFlavor: "cool distance with a secret soft spot" },
    { sign: "Pisces", genZLabel: "soft launch into the void", plainMeaning: "dreamy, porous, romantic, avoidant", howItActs: "absorbs the vibe and disappears to recover", socialRead: "does not know if it's intuition or projection, but it is vivid", defaultBeLikeFlavor: "feelings with no container" },
  ] as const;

export const signVibeByName: Record<string, SignVibe> =
  Object.fromEntries(signVibes.map((s) => [s.sign, s]));
