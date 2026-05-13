// AUTO-GENERATED from AstroTweets_Generation_Engine_GenZ.xlsx by
// scripts/ingest-workbook.py. Do not edit by hand; re-run the script.

export type BannedPhrase = {
  phrase: string;
  whyBasic: string;
  replacementDirection: string;
};

export const bannedPhrases: readonly BannedPhrase[] = [
    { phrase: "you may feel", whyBasic: "hedgy horoscope language", replacementDirection: "name the behavior directly" },
    { phrase: "this is a time to", whyBasic: "sounds like every astrology app", replacementDirection: "say what the placement does" },
    { phrase: "consider", whyBasic: "advice mode", replacementDirection: "make an observation instead" },
    { phrase: "be mindful", whyBasic: "therapy handout energy", replacementDirection: "show the messy behavior" },
    { phrase: "lean into", whyBasic: "overused wellness phrase", replacementDirection: "say what they are actually doing" },
    { phrase: "the universe is asking", whyBasic: "generic mystical filler", replacementDirection: "make the transit a character" },
    { phrase: "embrace", whyBasic: "soft advice cliché", replacementDirection: "use a concrete action" },
    { phrase: "journey", whyBasic: "too vague", replacementDirection: "use a specific scene" },
    { phrase: "energy", whyBasic: "can mean anything", replacementDirection: "name the planet/sign/behavior" },
    { phrase: "alignment", whyBasic: "generic app-speak", replacementDirection: "say what clicks or clashes" },
  ] as const;

export const bannedPhraseStrings: readonly string[] =
  bannedPhrases.map((b) => b.phrase);
