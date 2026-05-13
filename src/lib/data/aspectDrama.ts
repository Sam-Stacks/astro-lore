// AUTO-GENERATED from AstroTweets_Generation_Engine_GenZ.xlsx by
// scripts/ingest-workbook.py. Do not edit by hand; re-run the script.

export type AspectName = "conjunction" | "square" | "opposition" | "trine" | "sextile";

export type AspectDrama = {
  aspect: AspectName;
  genZLabel: string;
  plainMeaning: string;
  dramaType: string;
  behaviorCue: string;
};

export const aspectDrama: readonly AspectDrama[] = [
    { aspect: "conjunction", genZLabel: "same room, too loud", plainMeaning: "two energies merge and amplify", dramaType: "unavoidable intensity", behaviorCue: "the two characters become one loud thing" },
    { aspect: "square", genZLabel: "beef", plainMeaning: "friction, pressure, irritation", dramaType: "internal conflict", behaviorCue: "something rubs the user the wrong way until they react" },
    { aspect: "opposition", genZLabel: "mirror fight", plainMeaning: "tension through another person or outside event", dramaType: "projection", behaviorCue: "the user sees it outside themselves before owning it" },
    { aspect: "trine", genZLabel: "easy mode", plainMeaning: "flow, natural talent, smooth expression", dramaType: "low resistance", behaviorCue: "the behavior happens so easily it feels automatic" },
    { aspect: "sextile", genZLabel: "soft opportunity", plainMeaning: "useful opening, supportive connection", dramaType: "chance to use it", behaviorCue: "something clicks if the user actually acts on it" },
  ] as const;

export const aspectDramaByName: Record<string, AspectDrama> =
  Object.fromEntries(aspectDrama.map((a) => [a.aspect, a]));
