// AUTO-GENERATED from AstroTweets_Generation_Engine_GenZ.xlsx by
// scripts/ingest-workbook.py. Do not edit by hand; re-run the script.

export type HouseZone = {
  house: number;
  genZLabel: string;
  plainMeaning: string;
  whereItShowsUp: string;
  exampleBehavior: string;
};

export const houseZones: readonly HouseZone[] = [
    { house: 1, genZLabel: "profile pic energy", plainMeaning: "identity, appearance, first impressions", whereItShowsUp: "how the user enters the room", exampleBehavior: "changing the whole vibe because one person perceived them wrong" },
    { house: 2, genZLabel: "self-worth + snacks", plainMeaning: "money, comfort, values, possessions", whereItShowsUp: "what the user clings to for safety", exampleBehavior: "checking the bank account and calling it emotional regulation" },
    { house: 3, genZLabel: "group chat zone", plainMeaning: "texts, siblings, errands, daily thoughts", whereItShowsUp: "communication and small daily chaos", exampleBehavior: "typing, deleting, screenshotting, then sending 'lol'" },
    { house: 4, genZLabel: "bedroom at 1 a.m.", plainMeaning: "home, family, privacy, roots", whereItShowsUp: "the private emotional room", exampleBehavior: "acting normal outside and spiraling where nobody can see" },
    { house: 5, genZLabel: "flirt + creative chaos", plainMeaning: "dating, fun, attention, art", whereItShowsUp: "where the user wants to be chosen", exampleBehavior: "pretending it's casual while checking who viewed the story" },
    { house: 6, genZLabel: "tiny problem department", plainMeaning: "work, health, routine, chores", whereItShowsUp: "the daily system", exampleBehavior: "one small task ruins the whole internal weather" },
    { house: 7, genZLabel: "relationship mirror", plainMeaning: "partners, close people, projection", whereItShowsUp: "one-on-one dynamics", exampleBehavior: "getting mad at someone for reflecting the thing they avoid" },
    { house: 8, genZLabel: "deep end", plainMeaning: "intimacy, secrets, obsession, power", whereItShowsUp: "the emotional basement", exampleBehavior: "acting calm while tracking every shift in tone" },
    { house: 9, genZLabel: "book a flight about it", plainMeaning: "beliefs, travel, meaning, big opinions", whereItShowsUp: "where the user needs a bigger story", exampleBehavior: "turning one bad day into a philosophy" },
    { house: 10, genZLabel: "public reputation mode", plainMeaning: "career, status, ambition, visibility", whereItShowsUp: "how the world sees them", exampleBehavior: "being stressed because the image and the reality do not match" },
    { house: 11, genZLabel: "audience + friends", plainMeaning: "community, friends, internet, hopes", whereItShowsUp: "belonging and social proof", exampleBehavior: "wondering if they are included or just tolerated" },
    { house: 12, genZLabel: "private spiral folder", plainMeaning: "dreams, hidden feelings, isolation", whereItShowsUp: "what the user avoids admitting", exampleBehavior: "disappearing because every ignored feeling pulled up at once" },
  ] as const;

export const houseZoneByNumber: Record<number, HouseZone> =
  Object.fromEntries(houseZones.map((h) => [h.house, h]));
