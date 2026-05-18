/**
 * Validate Skyfield timing facts across transit speeds — no OpenAI, no report JSON.
 *
 * Run:
 *   npm run dump-timing-samples
 *   npm run dump-timing-samples -- --sample slow
 *
 * Samples embed lat/lon + IANA birthTimezone (Brooklyn, Chicago, LA) so Geoapify / Google
 * keys are not required. Python + Skyfield must be installed.
 */

import { getAstrologyContext } from "@/lib/astro/getAstrologyContext";
import type { BirthFormInput, RankedTransit } from "@/lib/astro/types";

process.env.ASTROLOGY_PROVIDER ??= "skyfield";
process.env.SKYFIELD_RANK_LIMIT ??= "25";

type Profile = "slow" | "medium" | "fast";

function parseSampleFilter(argv: string[]): Profile | null {
  const idx = argv.indexOf("--sample");
  if (idx === -1) return null;
  const v = argv[idx + 1];
  if (!v || v.startsWith("-")) {
    console.error("Usage: --sample <slow|medium|fast>");
    process.exit(1);
  }
  if (v === "slow" || v === "medium" || v === "fast") return v;
  console.error(`Unknown --sample: ${v}. Use slow, medium, or fast.`);
  process.exit(1);
}

function logLocationPipeline(input: BirthFormInput) {
  const directGeo =
    typeof input.latitude === "number" &&
    typeof input.longitude === "number" &&
    Number.isFinite(input.latitude) &&
    Number.isFinite(input.longitude);
  const directTz = Boolean(input.birthTimezone?.trim());
  console.log(
    `Location: geocoding ${directGeo ? "skipped (lat/lon on input)" : "via Geoapify"}; timezone ${directTz ? "skipped (birthTimezone on input)" : "via Google Time Zone API"}`
  );
}

/** Approximate city centers + IANA zones — no GEOAPIFY / GOOGLE keys required for this script. */
const samples: { label: string; profile: Profile; input: BirthFormInput }[] = [
  {
    label: "1) Slow wave — seek Neptune/Uranus/Pluto → Moon in ranked list",
    profile: "slow",
    input: {
      name: "Slow sample",
      birthDate: "1990-03-15",
      birthTime: "14:30",
      birthTimeUnknown: false,
      birthPlace: "Brooklyn, NY, USA",
      outputLanguage: "en",
      latitude: 40.6782,
      longitude: -73.9442,
      birthTimezone: "America/New_York",
    },
  },
  {
    label: "2) Medium chapter — seek Saturn/Jupiter → Venus or Sun",
    profile: "medium",
    input: {
      name: "Medium sample",
      birthDate: "1986-11-08",
      birthTime: "09:15",
      birthTimeUnknown: false,
      birthPlace: "Chicago, IL, USA",
      outputLanguage: "en",
      latitude: 41.8781,
      longitude: -87.6298,
      birthTimezone: "America/Chicago",
    },
  },
  {
    label: "3) Fast hit — seek Mars ↔ Mercury in ranked list",
    profile: "fast",
    input: {
      name: "Fast sample",
      birthDate: "2002-06-22",
      birthTime: "16:45",
      birthTimeUnknown: false,
      birthPlace: "Los Angeles, CA, USA",
      outputLanguage: "en",
      latitude: 34.0522,
      longitude: -118.2437,
      birthTimezone: "America/Los_Angeles",
    },
  },
];

function parseMs(iso: string): number {
  return Date.parse(iso);
}

function broadWindowDays(timing: NonNullable<RankedTransit["timing"]>): number | null {
  if (!timing.activeTo) return null;
  const a = parseMs(timing.activeFrom);
  const b = parseMs(timing.activeTo);
  if (Number.isNaN(a) || Number.isNaN(b)) return null;
  return Math.round((b - a) / 86_400_000);
}

function spotlightTransit(ranked: RankedTransit[], profile: Profile): RankedTransit | undefined {
  if (profile === "slow") {
    return ranked.find(
      (t) =>
        (t.transitPlanet === "Neptune" || t.transitPlanet === "Uranus" || t.transitPlanet === "Pluto") &&
        t.natalTarget === "Moon"
    );
  }
  if (profile === "medium") {
    return ranked.find(
      (t) =>
        (t.transitPlanet === "Saturn" || t.transitPlanet === "Jupiter") &&
        (t.natalTarget === "Venus" || t.natalTarget === "Sun")
    );
  }
  return ranked.find(
    (t) =>
      (t.transitPlanet === "Mars" && t.natalTarget === "Mercury") ||
      (t.transitPlanet === "Mercury" && t.natalTarget === "Mars")
  );
}

function printChecks(label: string, t: RankedTransit, nowMs: number, profile: Profile) {
  const timing = t.timing;
  console.log(`\n--- Validation (${label}) ---`);
  if (!timing) {
    console.log("⚠ No timing object on this transit (Skyfield did not attach timing).");
    return;
  }

  const fromMs = parseMs(timing.activeFrom);
  const toMs = timing.activeTo ? parseMs(timing.activeTo) : null;
  if (!Number.isNaN(fromMs) && fromMs <= nowMs) {
    console.log("✓ activeFrom is on or before sky time.");
  } else {
    console.log("⚠ activeFrom is after sky time — unexpected.");
  }
  if (timing.activeTo === null) {
    console.log("ℹ activeTo is null (still active beyond scan or open end).");
  } else if (toMs !== null && !Number.isNaN(toMs) && toMs >= nowMs) {
    console.log("✓ activeTo is on or after sky time.");
  } else if (toMs !== null && !Number.isNaN(toMs)) {
    console.log("⚠ activeTo is before sky time (chapter ended in facts).");
  }

  if (timing.peakOrbUsed < timing.orbUsed) {
    console.log("✓ peakOrbUsed is tighter than orbUsed.");
  } else {
    console.log("⚠ peakOrbUsed should be strictly less than orbUsed for product framing.");
  }

  const days = broadWindowDays(timing);
  const nExact = timing.exactHitDates.length;
  const nPeaks = timing.peakWindows?.length ?? 0;
  if (nExact > 0 && nPeaks > 0 && nPeaks === nExact) {
    console.log("✓ peakWindows count matches exactHitDates count.");
  } else if (nExact > 0 && nPeaks === 0) {
    console.log("⚠ exactHitDates present but no peakWindows.");
  }

  const outer = t.transitPlanet === "Neptune" || t.transitPlanet === "Uranus" || t.transitPlanet === "Pluto";
  const js = t.transitPlanet === "Jupiter" || t.transitPlanet === "Saturn";
  const fast = t.transitPlanet === "Mars" || t.transitPlanet === "Mercury" || t.transitPlanet === "Venus";

  if (profile === "slow" && outer) {
    if (timing.isLongWave) console.log("✓ isLongWave true for outer headline/spotlight.");
    else console.log("⚠ Expected isLongWave true for Neptune/Uranus/Pluto.");
    if (days !== null && days < 120) {
      console.log("⚠ Broad window under ~120 days for an outer planet — check scan/orb logic.");
    }
    if (days !== null && days < 14) {
      console.log('⚠ Outer-planet broad window under ~2 weeks — would read like "a few days" in product; verify facts.');
    }
  }
  if (profile === "medium" && js) {
    if (days !== null && days < 14) {
      console.log("⚠ Jupiter/Saturn broad window under 2 weeks — unusually tight.");
    }
  }
  if (profile === "fast" && fast) {
    if (days !== null && days > 180) {
      console.log("⚠ Personal-planet broad window over ~6 months — check aspect / scan.");
    }
  }
}

function printTransitBlock(title: string, t: RankedTransit, rank: number) {
  console.log(`\n${title} (rank #${rank})`);
  console.log(`  Label: ${t.transitPlanet} ${t.aspect} natal ${t.natalTarget}`);
  console.log(`  orb (chart): ${t.orbDegrees ?? "—"}`);
  console.log(`  applying: ${t.applying === true ? "yes" : t.applying === false ? "no" : "—"}`);
  const tm = t.timing;
  if (!tm) {
    console.log("  timing: —");
    return;
  }
  const days = broadWindowDays(tm);
  const nPeaks = tm.peakWindows?.length ?? 0;
  console.log(`  timing.activeFrom: ${tm.activeFrom}`);
  console.log(`  timing.activeTo: ${tm.activeTo === null ? "(null)" : tm.activeTo}`);
  console.log(`  timing.exactHitDates: ${JSON.stringify(tm.exactHitDates)}`);
  console.log(`  timing.peakWindows: ${JSON.stringify(tm.peakWindows)}`);
  console.log(`  timing.orbUsed: ${tm.orbUsed}`);
  console.log(`  timing.peakOrbUsed: ${tm.peakOrbUsed}`);
  console.log(`  timing.isLongWave: ${tm.isLongWave}`);
  console.log(`  timing.timingConfidence: ${tm.timingConfidence}`);
  console.log(`  --- Derived ---`);
  console.log(`  broad window length (days): ${days === null ? "open / unknown" : days}`);
  console.log(`  exact hit count: ${tm.exactHitDates.length}`);
  console.log(`  peak window count: ${nPeaks}`);
}

async function main() {
  if ((process.env.ASTROLOGY_PROVIDER ?? "").toLowerCase() !== "skyfield") {
    console.error("Set ASTROLOGY_PROVIDER=skyfield (npm script does this).");
    process.exit(1);
  }

  let hadError = false;

  const sampleFilter = parseSampleFilter(process.argv);
  const toRun = sampleFilter ? samples.filter((s) => s.profile === sampleFilter) : samples;
  if (sampleFilter && toRun.length === 0) {
    console.error("No sample matched filter.");
    process.exit(1);
  }

  for (const sample of toRun) {
    console.log("\n" + "=".repeat(72));
    console.log(sample.label);
    console.log("=".repeat(72));
    console.log("Birth:", JSON.stringify(sample.input, null, 2));
    logLocationPipeline(sample.input);

    let ctx;
    try {
      ctx = await getAstrologyContext(sample.input);
    } catch (e) {
      console.error("getAstrologyContext failed:", (e as Error).message);
      console.error(
        "Check GEOAPIFY_API_KEY, GOOGLE_TIMEZONE_API_KEY, python3, and scripts/skyfield-context.py."
      );
      hadError = true;
      continue;
    }

    const nowIso = ctx.currentSky.dateTimeISO;
    console.log(`Sky time (context): ${nowIso}`);
    const ranked = ctx.rankedTransits;
    console.log(`Ranked count (SKYFIELD_RANK_LIMIT): ${ranked.length}`);

    ranked.forEach((t, i) => {
      const tm = t.timing;
      const days = tm ? broadWindowDays(tm) : null;
      const brief = tm
        ? `timing broadDays=${days ?? "open"} exacts=${tm.exactHitDates.length} peaks=${tm.peakWindows?.length ?? 0} longWave=${tm.isLongWave}`
        : "no timing";
      console.log(`  #${i + 1} ${t.transitPlanet} ${t.aspect} ${t.natalTarget} | ${brief}`);
    });

    const headline = ranked[0];
    if (!headline) {
      console.log("⚠ No ranked transits.");
      continue;
    }
    printTransitBlock("HEADLINE", headline, 1);
    printChecks("headline vs profile", headline, parseMs(nowIso), sample.profile);

    const spot = spotlightTransit(ranked, sample.profile);
    if (spot && spot !== headline) {
      const idx = ranked.indexOf(spot) + 1;
      printTransitBlock("SPOTLIGHT (archetype match)", spot, idx);
      printChecks("spotlight vs profile", spot, parseMs(nowIso), sample.profile);
    } else if (spot && spot === headline) {
      console.log("\nℹ Spotlight archetype matches headline (same row).");
    } else if (!spot) {
      console.log(
        `\nℹ No ${sample.profile} archetype transit in top ${ranked.length} — headline only; tune birth chart or raise SKYFIELD_RANK_LIMIT.`
      );
    }
  }

  console.log("\n" + "=".repeat(72));
  console.log("Done. No OpenAI / no AstroLoreReport generated.");
  console.log("=".repeat(72) + "\n");

  if (hadError) {
    process.exitCode = 1;
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
