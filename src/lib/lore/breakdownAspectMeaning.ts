import type { RankedTransit } from "@/lib/astro/types";
import type { AspectName } from "@/lib/data/aspectDrama";

function natalPlainLabel(target: RankedTransit["natalTarget"]): string {
  return target === "Ascendant" ? "Ascendant" : target;
}

/** Infer aspect from compact breakdown line like "Neptune conjunct natal Moon". */
export function inferAspectFromTransitBreakdown(transit: string): AspectName | null {
  const l = transit.toLowerCase();
  if (l.includes("conjunct")) return "conjunction";
  if (l.includes("opposite")) return "opposition";
  if (l.includes("square")) return "square";
  if (l.includes("trine")) return "trine";
  if (l.includes("sextile")) return "sextile";
  return null;
}

/** Plain-English aspect row for astrologyBreakdown (no workbook atoms). */
export function breakdownAspectMeaningFromSelected(selected: RankedTransit): string {
  const a = selected.aspect;
  const tp = selected.transitPlanet;
  const nt = natalPlainLabel(selected.natalTarget);

  if (a === "conjunction" && tp === "Neptune" && selected.natalTarget === "Moon") {
    return (
      "Conjunction means the two symbols are stacked together by degree. Neptune is not observing your Moon from a distance; it is sitting directly on the emotional point, so instincts, safety reads, and belonging signals arrive tangled with blur and projection."
    ).trim();
  }

  switch (a) {
    case "conjunction":
      return (
        `Conjunction means the two symbols sit together by degree. ${tp} is not commenting on your ${nt} from across the chart; their meanings show up mixed in the same moment, so cause and effect are harder to separate cleanly.`
      ).trim();
    case "square":
      return (
        `A square is friction between two needs that both feel urgent. ${tp} and your ${nt} are pushing different priorities at the same time, so small mismatches can read bigger than the facts alone explain.`
      ).trim();
    case "opposition":
      return (
        `An opposition pulls a theme between two sides of your life — often self versus mirror, or inner want versus what shows up through other people. ${tp} highlights your ${nt} by contrast, so the read keeps arriving through situations outside your head first.`
      ).trim();
    case "trine":
      return (
        `A trine is an easy geometric flow: related habits reinforce each other without much friction. ${tp} supports your ${nt} enough that the pattern can run on autopilot until you notice you are rehearsing the same move.`
      ).trim();
    case "sextile":
      return (
        `A sextile is a small, workable opening — useful, but it only becomes real if you act on it. ${tp} offers a handoff to your ${nt}, not a guarantee the moment will carry itself.`
      ).trim();
    default:
      return (
        `This aspect ties ${tp} directly to your ${nt} in the chart, so the week keeps returning to the same headline contact until you name what it is asking you to adjust.`
      ).trim();
  }
}

/** Generic explainer when we only know the aspect (legacy parse / thin payloads). */
export function defaultAspectMeaningForAspect(aspect: AspectName): string {
  switch (aspect) {
    case "conjunction":
      return (
        "Conjunction means the two symbols sit together by degree. Their meanings show up mixed in the same moment, so clean separation is harder until you slow the read down."
      ).trim();
    case "square":
      return (
        "A square is friction between two needs that both feel urgent. Small mismatches can read bigger than the facts alone explain until you name what each side is actually asking for."
      ).trim();
    case "opposition":
      return (
        "An opposition pulls a theme between two sides of your life — often inner want versus what shows up through other people — so the story keeps arriving through mirrors and contrast first."
      ).trim();
    case "trine":
      return (
        "A trine is an easy geometric flow: related habits reinforce each other without much friction, so the pattern can run on autopilot until you notice the groove."
      ).trim();
    case "sextile":
      return (
        "A sextile is a small, workable opening — useful, but it only becomes real if you act on it instead of waiting for proof to arrive on its own."
      ).trim();
    default:
      return (
        "This aspect ties the transit planet directly to the natal point in the chart, so the week keeps returning to the same headline contact until you name what it is asking you to adjust."
      ).trim();
  }
}
