// POST /api/generate-chart
//
// Builds the deterministic chart context first, without calling OpenAI. The
// browser can render Your Chart from this sanitized payload while Today loads.

import { NextResponse } from "next/server";
import { getAstrologyContext } from "@/lib/astro/getAstrologyContext";
import { hashAstrologyContextChartFacts } from "@/lib/astro/normalizeAstrology";
import { ExternalAstrologyError } from "@/lib/astro/providers/externalApiProvider";
import { SkyfieldAstrologyError } from "@/lib/astro/providers/skyfieldProvider";
import type { AstrologyContext, BirthFormInput, RankedTransit } from "@/lib/astro/types";
import { findRankedTransitBySelectionKey } from "@/lib/astro/transitSelectionKey";
import { birthFormSchema } from "@/lib/lore/schemas";
import {
  sanitizeAstrologyContext,
  signChartContext,
} from "@/lib/lore/chartContextSignature";
import type { GenerateChartResponse } from "@/lib/lore/types";
import type { ProviderTimingDiagnostics } from "@/lib/astro/providers/types";

export const runtime = "nodejs";

function nowMs() {
  return typeof performance !== "undefined" ? performance.now() : Date.now();
}

function elapsedMs(startedAt: number) {
  return Math.max(0, nowMs() - startedAt);
}

const PROVIDER_TIMING_HEADER_MAP: Record<string, string | string[]> = {
  locationMs: "x-astro-lore-provider-location-ms",
  pythonMs: "x-astro-lore-provider-python-ms",
  nodeWrapperMs: "x-astro-lore-provider-node-wrapper-ms",
  pythonInnerMs: "x-astro-lore-provider-python-inner-ms",
  pythonStartupImportMs: "x-astro-lore-provider-python-startup-import-ms",
  skyfieldImportMs: "x-astro-lore-provider-skyfield-import-ms",
  timescaleLoadMs: "x-astro-lore-provider-timescale-ms",
  ephemerisLoadMs: "x-astro-lore-provider-ephemeris-ms",
  timeConversionMs: "x-astro-lore-provider-time-conversion-ms",
  natalLongitudeMs: "x-astro-lore-provider-natal-ms",
  transitLongitudeMs: "x-astro-lore-provider-transits-ms",
  houseCalcMs: "x-astro-lore-provider-house-ms",
  natalPlacementMs: "x-astro-lore-provider-natal-placement-ms",
  transitPlacementMs: "x-astro-lore-provider-transit-placement-ms",
  retrogradeMs: "x-astro-lore-provider-retrograde-ms",
  candidateScanMs: [
    "x-astro-lore-provider-candidates-ms",
    "x-astro-lore-provider-candidate-scan-ms",
  ],
  timingAttachMs: "x-astro-lore-provider-timing-attach-ms",
  timingAttachUniqueCandidateCount: "x-astro-lore-provider-timing-attach-unique-count",
  timingAttachCandidateCount: "x-astro-lore-provider-timing-attach-candidate-count",
  timingAttachSkippedCount: "x-astro-lore-provider-timing-attach-skipped-count",
  timingAttachLimit: "x-astro-lore-provider-timing-attach-limit",
  timingAttachSampleCount: "x-astro-lore-provider-timing-attach-sample-count",
  timingAttachCoarseSampleCount: "x-astro-lore-provider-timing-attach-coarse-sample-count",
  timingAttachRefinedSampleCount: "x-astro-lore-provider-timing-attach-refined-sample-count",
  outputBuildMs: "x-astro-lore-provider-output-build-ms",
  jsonDumpMs: "x-astro-lore-provider-serialize-ms",
  normalizeMs: "x-astro-lore-provider-normalize-ms",
};

function providerTimingHeaders(timings: ProviderTimingDiagnostics) {
  const headers: Record<string, string> = {};
  for (const [key, header] of Object.entries(PROVIDER_TIMING_HEADER_MAP)) {
    const value = timings[key];
    if (typeof value === "number" && Number.isFinite(value) && value >= 0) {
      for (const h of Array.isArray(header) ? header : [header]) {
        headers[h] = String(Math.round(value));
      }
    }
  }
  return headers;
}

function timingHeaders(
  requestStartedAt: number,
  providerMs: number,
  providerTimings: ProviderTimingDiagnostics = {}
) {
  return {
    "x-astro-lore-chart-total-ms": String(Math.round(elapsedMs(requestStartedAt))),
    "x-astro-lore-provider-ms": String(Math.round(providerMs)),
    "x-astro-lore-astrology-provider": process.env.ASTROLOGY_PROVIDER || "mock",
    ...providerTimingHeaders(providerTimings),
  };
}

export async function POST(req: Request) {
  const requestStartedAt = nowMs();
  let providerMs = 0;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = birthFormSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid input", details: parsed.error.flatten() },
      { status: 400 }
    );
  }
  const input = parsed.data;
  const { selectedTransitKey, ...providerBirthInput } = input;
  let providerTimings: ProviderTimingDiagnostics = {};

  const providerStartedAt = nowMs();
  let context: AstrologyContext;
  try {
    context = await getAstrologyContext(providerBirthInput as BirthFormInput, {
      onTiming: (timings) => {
        providerTimings = timings;
      },
    });
  } catch (err) {
    providerMs = elapsedMs(providerStartedAt);
    const e = err as Error;
    const code =
      err instanceof ExternalAstrologyError
        ? err.code
        : err instanceof SkyfieldAstrologyError
          ? err.code
          : undefined;
    return NextResponse.json(
      {
        error: "Astrology provider failed",
        details: e.message,
        ...(code ? { code } : {}),
      },
      { status: 502, headers: timingHeaders(requestStartedAt, providerMs, providerTimings) }
    );
  }
  providerMs = elapsedMs(providerStartedAt);
  if (context.rankedTransits.length === 0) {
    return NextResponse.json(
      { error: "No transits available for this chart" },
      { status: 422, headers: timingHeaders(requestStartedAt, providerMs, providerTimings) }
    );
  }

  const sanitizedContext = sanitizeAstrologyContext(context);
  let selected: RankedTransit = sanitizedContext.rankedTransits[0]!;
  const keyWant = selectedTransitKey?.trim();
  if (keyWant) {
    const found = findRankedTransitBySelectionKey(sanitizedContext.rankedTransits, keyWant);
    if (!found) {
      return NextResponse.json(
        { error: "Unknown selectedTransitKey", details: keyWant },
        { status: 400, headers: timingHeaders(requestStartedAt, providerMs, providerTimings) }
      );
    }
    selected = found;
  }

  let chartSignature: string;
  try {
    chartSignature = signChartContext(sanitizedContext);
  } catch {
    return NextResponse.json(
      { error: "Chart context signing failed" },
      { status: 500, headers: timingHeaders(requestStartedAt, providerMs, providerTimings) }
    );
  }

  const payload: GenerateChartResponse = {
    context: sanitizedContext,
    selectedTransit: selected,
    chartSignature,
    chartFactsHash: hashAstrologyContextChartFacts(sanitizedContext),
  };

  return NextResponse.json(payload, {
    headers: timingHeaders(requestStartedAt, providerMs, providerTimings),
  });
}
