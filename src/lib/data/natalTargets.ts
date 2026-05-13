// AUTO-GENERATED from AstroTweets_Generation_Engine_GenZ.xlsx by
// scripts/ingest-workbook.py. Do not edit by hand; re-run the script.

export type NatalTargetEntry = {
  target: string;
  partOfUserHit: string;
  genZTranslation: string;
};

export const natalTargets: readonly NatalTargetEntry[] = [
    { target: "Sun", partOfUserHit: "identity, pride, confidence", genZTranslation: "their main character setting" },
    { target: "Moon", partOfUserHit: "feelings, safety, instincts", genZTranslation: "their emotional Wi-Fi" },
    { target: "Mercury", partOfUserHit: "thoughts, words, texts", genZTranslation: "their group chat brain" },
    { target: "Venus", partOfUserHit: "love, attraction, taste", genZTranslation: "their romance + validation system" },
    { target: "Mars", partOfUserHit: "anger, action, desire", genZTranslation: "their crash-out button" },
    { target: "Jupiter", partOfUserHit: "belief, expansion, risk", genZTranslation: "their more-is-more button" },
    { target: "Saturn", partOfUserHit: "limits, responsibility, fear", genZTranslation: "their reality check" },
    { target: "Uranus", partOfUserHit: "freedom, rebellion, shocks", genZTranslation: "their plot twist button" },
    { target: "Neptune", partOfUserHit: "dreams, confusion, longing", genZTranslation: "their delulu fog" },
    { target: "Pluto", partOfUserHit: "power, control, obsession", genZTranslation: "their shadow boss fight" },
  ] as const;

export const natalTargetByName: Record<string, NatalTargetEntry> =
  Object.fromEntries(natalTargets.map((t) => [t.target, t]));
