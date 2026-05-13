// AUTO-GENERATED from AstroTweets_Generation_Engine_GenZ.xlsx by
// scripts/ingest-workbook.py. Do not edit by hand; re-run the script.

// Prompt_Template + OpenAI_Schema captured from the workbook.
// These strings inform the system prompt assembled in buildPromptContext.ts.

export const promptTemplate = {
  system: "You write AstroTweets: astrology outputs that sound like TikTok placement callouts, not generic horoscopes.",
  style: "Funny, specific, behavior-based, emotionally accurate, screenshot-worthy. Use Gen Z language, but do not overdo slang.",
  hardNo: "Never say: you may, this is a time to, consider, be mindful, lean into, the universe is asking, embrace.",
  formula: "Planet = character. Sign = personality. House = where they act out. Aspect = drama. Natal planet = what part of the user gets hit.",
  returns: "Return JSON with title, hook, behavior, truth, tags, intensity, is_fallback.",
  qualityBar: "The user should think: 'why is this app reading me like that?'",
} as const;

export type AstroTweetSchemaDoc = {
  field: string;
  plainMeaning: string;
  example: string;
};

export const astroTweetSchemaDoc: readonly AstroTweetSchemaDoc[] = [
    { field: "title", plainMeaning: "short transit name", example: "Mars square Moon" },
    { field: "hook", plainMeaning: "the TikTok-style opener", example: "Mars square your Moon be like:" },
    { field: "behavior", plainMeaning: "the specific thing they do", example: "someone breathes wrong and suddenly your whole body wants to send a message you should not send" },
    { field: "truth", plainMeaning: "the emotional reason underneath", example: "The anger is protecting a feeling that moved faster than your words." },
    { field: "tags", plainMeaning: "3 short vibe tags", example: "reactive, private spiral, emotional pressure" },
    { field: "intensity", plainMeaning: "1-10 drama score", example: "8" },
    { field: "is_fallback", plainMeaning: "true if OpenAI failed", example: "false" },
  ] as const;
