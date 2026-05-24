// Product guardrails: fake “Gen Z app” slang, wrong duration scale for slow planets,
// reassurance bullets in trustIntuitionIf, and invalidating theMove copy.

import type { AstroLoreReport } from "@/lib/lore/types";
import type { PlanetName, RankedTransit } from "@/lib/astro/types";

export type ContentQualityCheck =
  | { ok: true }
  | { ok: false; reasons: string[] };

const OUTER_WAVE: readonly PlanetName[] = ["Uranus", "Neptune", "Pluto"];
const JUPITER_SATURN: readonly PlanetName[] = ["Jupiter", "Saturn"];

/** “Few days” style windows — forbidden for Jupiter+ unless facts set quick_hit. */
const SHORT_DAY_WINDOW =
  /\b(a\s+few|few|a\s+couple|couple\s+of|one|two|three|four|five)\s+days\b|\btwo\s+days\b|\bfor\s+(just\s+)?(a\s+few|a\s+couple|two|three)\s+days\b/i;

/** Outer planets: do not tie direct motion to a short visit. */
const SOAK_OR_VIBE = /\bsoak\s+it\s+up\b|\bthis\s+vibe\b/i;

const FAKE_SLANG: { re: RegExp; label: string }[] = [
  { re: /\bdelulu\b/i, label: "delulu" },
  { re: /fog\s+machine/i, label: "fog machine" },
  { re: /emotional\s*wi-?fi/i, label: "emotional Wi-Fi" },
  { re: /\bvibing\s+with\s+you\b/i, label: "vibing with you" },
  { re: /\bvibing\s+with\s+your\s+crew\b/i, label: "vibing with your crew" },
  { re: /\bbackground\s+character\b/i, label: "background character" },
  { re: /\bdreamy\s+mess\b/i, label: "dreamy mess" },
  { re: /\bmurky\s+waters\b/i, label: "murky waters" },
  { re: /\byour\s+pals\b/i, label: "your pals" },
  { re: /\bthis\s+vibe\b/i, label: "this vibe" },
  { re: /\bthe\s+crew\b/i, label: "the crew" },
  { re: /\byour\s+crew\b/i, label: "your crew" },
  { re: /\bin\s+your\s+crew\b/i, label: "in your crew" },
  { re: /\bsquad\b/i, label: "squad" },
];

/** trustIntuitionIf must describe repeated real-world evidence, not “you’re fine” reassurance. */
const TRUST_REASSURANCE: { re: RegExp; label: string }[] = [
  { re: /consistent\s+in\s+their\s+support/i, label: "consistent support reassurance" },
  { re: /friends\s+being\s+consistent/i, label: "friends being consistent (reassurance)" },
  { re: /clear\s+evidence\s+of\s+your\s+friends\s+reaching/i, label: "friends reaching out reassurance" },
  { re: /clear\s+evidence\s+of\s+friends\s+reaching/i, label: "friends reaching reassurance" },
  { re: /reaching\s+out\s+or\s+inviting\s+you/i, label: "reaching out or inviting you (reassurance)" },
  { re: /friends\s+reaching\s+out/i, label: "friends reaching out (reassurance)" },
  { re: /probably\s+not\s+being\s+excluded/i, label: "probably not excluded (reassurance)" },
  { re: /you\s+are\s+included\b.*\bfeel\s+better/i, label: "included so you feel better (reassurance)" },
];

const MOVE_INVALIDATES = [
  /\ball\s+in\s+your\s+head\b/i,
  /\bjust\s+in\s+your\s+head\b/i,
  /\bif\s+your\s+pals\b/i,
];

/** Model-instruction or mechanic phrasing that must not leak into user-facing narrative. */
const INTERNAL_OR_MECHANIC_LEAKS: { re: RegExp; label: string }[] = [
  { re: /\btwo\s+chart\s+themes\b/i, label: "two chart themes (mechanic dump)" },
  { re: /\bsame\s+switch\b/i, label: "same switch (mechanic metaphor)" },
  { re: /\bbefore\s+you\s+have\s+language\b/i, label: "before you have language for them" },
  { re: /\bnot\s+spelled\s+out\s+in\s+the\s+facts\b/i, label: "not spelled out in the facts" },
  { re: /\bwhat\s+you\s+cannot\s+clock\b/i, label: "cannot clock (internal caveat)" },
  { re: /\bcannot\s+clock\s+to\s+the\s+day\b/i, label: "cannot clock to the day" },
  { re: /\byour\s+facts\s+pin\s+this\s+contact\b/i, label: "your facts pin this contact" },
];

/** Awkward / internal phrasing in footnote fields (why / sky / natal baseline). */
const FOOTNOTE_VOICE_CLUNK: { re: RegExp; label: string }[] = [
  { re: /\bstacked\s+on\s+your\b/i, label: "stacked on your" },
  { re: /\bgetting\s+squeezed\b/i, label: "getting squeezed" },
  { re: /\baudience\s*\+\s*friends\b/i, label: "audience + friends (workbook label)" },
  { re: /\bbefore\s+you\s+have\s+language\b/i, label: "before you have language" },
  { re: /\bhow\s+you\s+work\s+with\s+ascendant\b/i, label: "how you work with Ascendant" },
  { re: /\bthe\s+part\s+of\s+you\s+tied\s+to\s+ascendant\b/i, label: "part of you tied to Ascendant" },
  { re: /\bthe\s+part\s+of\s+you\s+tied\s+to\s+how\s+you\s+work\s+with\b/i, label: "part of you tied to how you work with" },
];

const THERAPY_POETIC_ABSTRACTIONS: { re: RegExp; label: string }[] = [
  { re: /\bpublic\s+persona\b/i, label: "public persona" },
  { re: /\bhidden\s+chaos\b/i, label: "hidden chaos" },
  { re: /\bshadows?\s+of\s+self-doubt\b/i, label: "shadows of self-doubt" },
  { re: /\bwalking\s+a\s+tightrope\b/i, label: "walking a tightrope" },
  { re: /\bthe\s+contrast\s+is\s+loud\b/i, label: "the contrast is loud" },
  { re: /\bproject\s+confidence\b/i, label: "project confidence" },
  { re: /\bemotional\s+truth\b/i, label: "emotional truth" },
  { re: /\bauthenticity\b/i, label: "authenticity" },
  { re: /\binner\s+chaos\b/i, label: "inner chaos" },
  { re: /\bdeep\s+transformation\b/i, label: "deep transformation" },
];

const ASCENDANT_ABSTRACT_LABELS: { re: RegExp; label: string }[] = [
  { re: /\bpublic\s+persona\b/i, label: "public persona" },
  { re: /\bprivate\s+chaos\b/i, label: "private chaos" },
  { re: /\bhidden\s+chaos\b/i, label: "hidden chaos" },
  { re: /\bidentity\b/i, label: "identity" },
  { re: /\bauthenticity\b/i, label: "authenticity" },
  { re: /\bshadow\b/i, label: "shadow" },
  { re: /\bconfidence\b/i, label: "confidence" },
];

const ASPECT_MECHANIC_WORDS = /\b(conjunction|conjunct|square|opposition|opposite|trine|sextile)\b/i;

/** Shown to the model when astroLore fails scene-density checks. */
export const ASTRO_LORE_SCENE_DENSITY_RETRY_HINT =
  "Rewrite Astro Lore as a concrete scene. Less impressive writing. More accurate noticing. Do not explain the astrology. Start with one small thing that happened, keep it under 120 words, and write like someone is privately admitting something small. Include at least 2 quoted or question-style inner thoughts, at least 1 concrete observable moment, and at least 4 total scene beats across concrete moments plus inner thoughts.";

const ABSTRACT_ASTRO_LORE_OPENERS =
  /^(This is about|You're feeling|You are feeling|It(?:'| i)s about|This transit|When you feel|Right now, you(?:'| a)re feeling|You feel like you(?:'| a)re)\b/i;

const CONCRETE_SCENE_DETAIL_PATTERNS: RegExp[] = [
  /\blater\s+than\s+usual\b/i,
  /\bleft\s+(you\s+)?on\s+read\b/i,
  /\b(a\s+)?late\s+repl/i,
  /\bmissed\s+invite/i,
  /\bgroup\s+photo/i,
  /\binside\s+joke/i,
  /\bplan\b.*\b(did\s+not|didn't)\s+know\b/i,
  /\b(did\s+not|didn't)\s+know\s+about\b/i,
  /\bheard\s+about.*\bafter\b/i,
  /\bafter\s+they\s+happened\b/i,
  /\bwe\s+thought\s+you\s+knew\b/i,
  /\bview(ed|ing)?\s+your\s+stor/i,
  /\bcheck(ing)?\s+who\s+viewed\b/i,
  /\bstor(y|ies)\b.*\bview/i,
  /\bscanning\b.*\broom\b/i,
  /\bwho\s+looked\s+at\s+you\b/i,
  /\bwho\s+got\s+tagged\b/i,
  /\blaugh(s|ed|ing)\s+at\b/i,
  /\bhappened\s+when\s+you\s+weren'?t\b/i,
  /\byou\s+were\s+not\s+there\b/i,
  /\bhappened\s+without\s+you\b/i,
  /\b(?:the\s+)?group\s+chat\b/i,
  /\bone\s+late\s+reply\b/i,
  /\breplay(ing)?\s+someone'?s\s+tone\b/i,
  /\bmentions?\s+a\s+plan\b/i,
  // Anger / conflict / drive scenes (Mars-, Saturn-Mars-, 7th-house axis). The block
  // above is friendship-exclusion only; non-friendship headlines need their own moments.
  /\bbit\s+(?:your\s+)?(?:tongue|lip)\b/i,
  /\bsnapp(?:ed|ing)\b/i,
  /\bclipped\s+(?:repl|text|tone|answer|response|word|")/i,
  /\bone[-\s]word\s+(?:answer|reply|text|response)\b/i,
  /\btyped\b[\s\S]{0,80}?\bdelet(?:e|ed|ing)\b/i,
  /\bdeleted\s+(?:it|that|the\s+(?:text|message|reply|paragraph))\b/i,
  /\bsent\s+(?:it|that|the\s+(?:text|message))\s+(?:too\s+fast|before\s+you)/i,
  /\btalk(?:ed|ing)?\s+over\s+(?:you|each\s+other|me)\b/i,
  /\b(?:had|wanted|got)\s+the\s+last\s+word\b/i,
  /\bchang(?:ed|ing)\s+the\s+subject\b/i,
  /\bwalked\s+(?:out|off|away)\b/i,
  /\bdoor\s+(?:slam|shut|clos)/i,
  /\b(?:jaw|fists?|shoulders?)\s+(?:tight|set|clench|tense)/i,
  /\ba\s+"?fine"?\s+that\s+(?:was\s+not|wasn'?t)\b/i,
  /\bre-?read(?:ing)?\s+(?:the\s+|that\s+|their\s+)?(?:text|message|reply|tone)\b/i,
  /\bleft\s+(?:it|the\s+(?:text|message|reply))\s+unread\b/i,
  /\bfriend\s+tags?\s+you\b/i,
  /\bzoom(?:ed|ing)?\s+in\s+on\s+(?:yourself|your\s+own\s+face)\b/i,
  /\bre-?read(?:ing)?\s+(?:the\s+)?caption\b/i,
  /\bcheck(?:ed|ing)?\s+who\s+liked\b/i,
  /\bhesitat(?:e|ed|ing)\s+before\s+untag(?:ging)?\b/i,
  /\bpretend(?:ed|ing)?\s+not\s+to\s+care\b/i,
  /\bclos(?:e|ed|ing)\s+the\s+app\b[\s\S]{0,80}?\breopen(?:ed|ing)?\b/i,
  /\breopen(?:ed|ing)?\s+the\s+app\b/i,
  /\bcheck(?:ed|ing)?\s+the\s+group\s+chat\s+twice\b/i,
  /\blook(?:ed|ing)?\s+at\s+(?:the\s+)?photo\s+again\s+later\b/i,
  /\bnotic(?:e|ed|ing)\s+who\s+(?:did\s+not|didn't)\s+respond\b/i,
  /\bwait(?:ed|ing)?\s+before\s+answering\b/i,
  /\buntag(?:ged|ging)?\s+yourself\b/i,
];

const HOUSES_IN_ASTRO_LORE = /\b([1-9]|1[0-2])(st|nd|rd|th)\s+house\b/i;

function firstNonEmptyLine(text: string): string {
  for (const line of text.trim().split("\n")) {
    const t = line.trim();
    if (t.length > 0) return t;
  }
  return "";
}

function countConcreteSceneDetails(text: string): number {
  let n = 0;
  for (const re of CONCRETE_SCENE_DETAIL_PATTERNS) {
    if (re.test(text)) n += 1;
  }
  return n;
}

function countInnerThoughtMoments(text: string): number {
  let n = 0;
  for (const m of text.matchAll(/"([^"]{6,240})"/g)) {
    const inner = m[1]!.trim();
    if (/\?/.test(inner) || /^(Did I|Am I|Are we|Would they|I |I'm|I am)\b/i.test(inner)) {
      n += 1;
    }
  }
  for (const line of text.split("\n")) {
    const t = line.trim();
    if (t.startsWith('"')) continue;
    if (/^(Did I|Am I|Are we|Would they)\b.*\?$/i.test(t)) n += 1;
  }
  return n;
}

function astroLoreSceneDensityReasons(astroLore: string): string[] {
  const out: string[] = [];
  const trimmed = astroLore.trim();
  if (trimmed.length < 40) {
    out.push("astroLore (scene density): text is too short — write a multi-beat scene.");
    return out;
  }
  if (HOUSES_IN_ASTRO_LORE.test(astroLore)) {
    out.push(
      "astroLore (scene density): do not name houses here — keep mechanics in footnotes (why this is showing up / Current sky)."
    );
  }
  const words = trimmed.split(/\s+/).filter(Boolean).length;
  if (words > 120) {
    out.push(
      `astroLore (specific recognition): keep Scene under 120 words; this is ${words} words. Use one small private moment, not an essay.`
    );
  }
  const first = firstNonEmptyLine(astroLore);
  if (ABSTRACT_ASTRO_LORE_OPENERS.test(first)) {
    out.push(
      `astroLore (scene density): open with something that happened — not abstract framing like: ${first.slice(0, 72)}${first.length > 72 ? "…" : ""}`
    );
  }
  const concrete = countConcreteSceneDetails(astroLore);
  const thoughts = countInnerThoughtMoments(astroLore);
  if (thoughts < 2) {
    out.push(
      "astroLore (scene density): need at least 2 quoted inner-thought lines or first-person-style question lines (\"Did I…?\", \"Would they…?\")."
    );
  }
  if (concrete < 1) {
    out.push(
      `astroLore (scene density): need at least 1 concrete observable moment so the scene is not only inner monologue (a reply you typed and deleted, a one-word answer, a clipped "fine", left on read, a missed invite, a group photo).`
    );
  }
  // Scene richness = concrete observable details + inner-thought lines. A fixed
  // concrete-detail allowlist cannot recognize every transit theme's vocabulary,
  // so density is satisfied by a combined floor, not a concrete-only count.
  if (concrete + thoughts < 4) {
    out.push(
      `astroLore (scene density): scene is too thin — pack more concrete observable moments (a reply you typed and deleted, a one-word answer, a clipped "fine", left on read, a missed invite, a group photo) and/or quoted inner-thought lines so it reads dense and lived-in.`
    );
  }
  for (const { re, label } of THERAPY_POETIC_ABSTRACTIONS) {
    if (re.test(astroLore)) {
      out.push(
        `astroLore (therapy-poetic abstraction): replace "${label}" with a small concrete behavior the person actually did.`
      );
    }
  }
  return out;
}

function narrativeFields(report: AstroLoreReport): Array<[string, string]> {
  const dg = report.discernmentGuide;
  return [
    ["chapterTitle", report.chapterTitle],
    ["oneLineSummary", report.oneLineSummary],
    ["astroLore", report.astroLore],
    ["currentChapter", report.currentChapter],
    ["howLongThisLasts", report.howLongThisLasts],
    ["theMove", report.theMove],
    ...dg.spiralingIf.map((t, i) => [`discernmentGuide.spiralingIf[${i}]`, t] as [string, string]),
    ...dg.trustIntuitionIf.map((t, i) => [`discernmentGuide.trustIntuitionIf[${i}]`, t] as [string, string]),
  ];
}

export function contentQualityCheck(
  report: AstroLoreReport,
  selected: RankedTransit
): ContentQualityCheck {
  const reasons: string[] = [];
  const tp = selected.transitPlanet;
  const quick = selected.activeWindowLabel === "quick_hit";

  for (const [field, text] of narrativeFields(report)) {
    for (const { re, label } of FAKE_SLANG) {
      if (re.test(text)) {
        reasons.push(`${field}: remove fake Gen Z filler "${label}" — write observable behavior instead.`);
      }
    }
    if (field !== "whyThisIsShowingUp") {
      for (const { re, label } of INTERNAL_OR_MECHANIC_LEAKS) {
        if (re.test(text)) {
          reasons.push(`${field}: remove internal / mechanic phrasing (${label}) — write lived scene or plain duration language.`);
        }
      }
    }
  }

  const al = report.astroLore;
  if (new RegExp(`\\b${selected.transitPlanet}\\b`, "i").test(al)) {
    reasons.push(
      `astroLore: do not name the transit planet (${selected.transitPlanet}) here — open with a concrete moment; astrology names belong in whyThisIsShowingUp / Current sky.`
    );
  }
  if (selected.natalTarget !== "Ascendant" && new RegExp(`\\b${selected.natalTarget}\\b`, "i").test(al)) {
    reasons.push(
      `astroLore: do not name the natal target (${selected.natalTarget}) here — stay in the scene without chart labels.`
    );
  }
  if (ASPECT_MECHANIC_WORDS.test(al)) {
    reasons.push(
      "astroLore: do not name the aspect (conjunction/square/…) here — keep this box as pure scene; mechanics go below."
    );
  }

  reasons.push(...astroLoreSceneDensityReasons(al));
  if (selected.natalTarget === "Ascendant") {
    for (const { re, label } of ASCENDANT_ABSTRACT_LABELS) {
      if (re.test(al)) {
        reasons.push(
          `astroLore (Ascendant voice): replace "${label}" with behavior — checking how you came across, replaying the first impression, noticing your face in a photo, or deciding whether to untag yourself.`
        );
      }
    }
  }

  for (const pattern of MOVE_INVALIDATES) {
    if (pattern.test(report.theMove)) {
      reasons.push(
        "theMove: do not invalidate the user (no \"all in your head\" / \"if your pals…\" framing). Stay grounding: name the feeling, check the pattern, ask one clear question."
      );
      break;
    }
  }

  const how = report.howLongThisLasts;
  if (!quick) {
    if (OUTER_WAVE.includes(tp)) {
      if (SHORT_DAY_WINDOW.test(how)) {
        reasons.push(
          `howLongThisLasts: ${tp} is an outer planet — never frame this as only a few days unless facts set activeWindowLabel to quick_hit. Use longer waves / chapter language.`
        );
      }
      if (SOAK_OR_VIBE.test(how)) {
        reasons.push(
          "howLongThisLasts: avoid \"soak it up\" / \"this vibe\" — keep duration language plain and respectful."
        );
      }
    }
    if (JUPITER_SATURN.includes(tp) && SHORT_DAY_WINDOW.test(how)) {
      reasons.push(
        `howLongThisLasts: ${tp} transits are usually weeks-to-months chapters, not a couple of days, unless facts set activeWindowLabel to quick_hit.`
      );
    }
  }

  for (let i = 0; i < report.discernmentGuide.trustIntuitionIf.length; i += 1) {
    const line = report.discernmentGuide.trustIntuitionIf[i]!;
    for (const { re, label } of TRUST_REASSURANCE) {
      if (re.test(line)) {
        reasons.push(
          `discernmentGuide.trustIntuitionIf[${i}]: "${label}" — trust bullets must list repeated real-world behaviors that confirm concern, not reassurance that you are probably fine.`
        );
      }
    }
  }

  for (const [field, text] of [
    ["whyThisIsShowingUp", report.whyThisIsShowingUp],
    ["currentSky", report.currentSky],
    ["sourceMaterial", report.sourceMaterial],
  ] as const) {
    for (const { re, label } of FOOTNOTE_VOICE_CLUNK) {
      if (re.test(text)) {
        reasons.push(
          `${field}: remove clunky / internal phrasing (${label}) — use clean conjunction wording, full stops between ideas, and human house framing.`
        );
      }
    }
  }

  return reasons.length === 0 ? { ok: true } : { ok: false, reasons };
}

export function formatContentQualityReminder(reasons: string[]): string {
  const bullets = reasons.map((r) => `- ${r}`).join("\n");
  return (
    `Your previous JSON failed CONTENT QUALITY checks:\n${bullets}\n\n` +
    `Fix only the flagged fields:\n` +
    `- howLongThisLasts: Moon/Mercury/Venus/Mars can be quick; Jupiter/Saturn are weeks-to-months; Uranus/Neptune/Pluto are long waves. Never use "a few days" for outer planets unless activeWindowLabel is quick_hit. Direct motion is not shorthand for "short."\n` +
    `- discernmentGuide.spiralingIf: feelings + thin evidence / projection.\n` +
    `- discernmentGuide.trustIntuitionIf: repeated behaviors a neutral third party would clock — not "your friends are supportive."\n` +
    `- theMove: grounding, not dismissive.\n` +
    `- Remove canned slang (delulu, fog machine, emotional Wi-Fi, squad, crew/pals, this vibe, background character, murky waters, etc.). Use specific scenes: late replies, story views, plans you find out about after, inside jokes, group photos, "we thought you knew."\n` +
    `- astroLore: no transit planet name, natal target planet name, or aspect type — scene only.\n` +
    `- astroLore scene density: ${ASTRO_LORE_SCENE_DENSITY_RETRY_HINT} Use theme-matched observable moments for this headline (anger/drive beats for a Mars headline, not forced friendship details) so the scene reads dense and lived-in. No houses in astroLore.\n` +
    `- Strip internal model lines ("not spelled out in the facts", "cannot clock to the day", "two chart themes…") from user-facing fields.`
  );
}
