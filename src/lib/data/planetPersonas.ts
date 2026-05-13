// AUTO-GENERATED from AstroTweets_Generation_Engine_GenZ.xlsx by
// scripts/ingest-workbook.py. Do not edit by hand; re-run the script.

export type PlanetPersona = {
  planet: string;
  genZLabel: string;
  plainMeaning: string;
  voice: string;
  doesInOutputs: string;
  behaviorStarter: string;
};

export const planetPersonas: readonly PlanetPersona[] = [
    { planet: "Sun", genZLabel: "main character setting", plainMeaning: "identity, ego, confidence, being seen", voice: "bold, exposed, proud, slightly dramatic", doesInOutputs: "makes the user care how they are perceived", behaviorStarter: "acts normal but absolutely wants the moment to be about them" },
    { planet: "Moon", genZLabel: "emotional reflex", plainMeaning: "feelings, moods, needs, safety", voice: "private, reactive, soft, moody, real", doesInOutputs: "shows what the user does before they can explain why", behaviorStarter: "says 'I'm fine' while their whole vibe changes" },
    { planet: "Mercury", genZLabel: "brain + group chat", plainMeaning: "thinking, texting, talking, jokes, overthinking", voice: "fast, clever, messy, restless", doesInOutputs: "turns feelings into words, tabs, theories, or screenshots", behaviorStarter: "has already explained it but somehow has not processed it" },
    { planet: "Venus", genZLabel: "romance + taste", plainMeaning: "love, attraction, beauty, approval, pleasure", voice: "smooth, selective, flirty, aesthetic", doesInOutputs: "shows how the user wants to be wanted", behaviorStarter: "pretends not to need validation while checking for it" },
    { planet: "Mars", genZLabel: "crash-out engine", plainMeaning: "anger, drive, desire, conflict, action", voice: "direct, impatient, physical, reactive", doesInOutputs: "shows what the user does when they cannot sit still", behaviorStarter: "acts first and names the emotion later" },
    { planet: "Jupiter", genZLabel: "more-is-more button", plainMeaning: "growth, luck, belief, exaggeration, confidence", voice: "big, funny, risky, generous", doesInOutputs: "makes everything louder, bigger, and more possible", behaviorStarter: "turns one idea into a whole life philosophy" },
    { planet: "Saturn", genZLabel: "reality check", plainMeaning: "limits, pressure, maturity, consequences", voice: "dry, heavy, strict, unavoidable", doesInOutputs: "shows where the user has to stop playing", behaviorStarter: "makes the ignored problem send a calendar invite" },
    { planet: "Uranus", genZLabel: "plot twist", plainMeaning: "change, rebellion, surprise, weirdness", voice: "unpredictable, detached, chaotic, electric", doesInOutputs: "breaks the pattern suddenly", behaviorStarter: "does something random but somehow necessary" },
    { planet: "Neptune", genZLabel: "delulu fog machine", plainMeaning: "dreams, fantasy, confusion, longing, escape", voice: "soft, blurry, romantic, avoidant", doesInOutputs: "makes the user feel everything and question what is real", behaviorStarter: "romanticizes the warning sign" },
    { planet: "Pluto", genZLabel: "shadow boss fight", plainMeaning: "power, obsession, control, transformation", voice: "intense, private, ruthless, magnetic", doesInOutputs: "shows where the user cannot stay fake", behaviorStarter: "notices the power dynamic before anyone says it" },
  ] as const;

export const planetPersonaByName: Record<string, PlanetPersona> =
  Object.fromEntries(planetPersonas.map((p) => [p.planet, p]));
