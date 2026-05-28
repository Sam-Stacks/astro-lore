// POST /api/generate-chart
//
// Builds the deterministic chart context first, without calling OpenAI. The
// browser can render Your Chart from this sanitized payload while Today loads.

import { NextResponse } from "next/server";
import { getAstrologyContext } from "@/lib/astro/getAstrologyContext";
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

export const runtime = "nodejs";

function nowMs() {
  return typeof performance !== "undefined" ? performance.now() : Date.now();
}

function elapsedMs(startedAt: number) {
  return Math.max(0, nowMs() - startedAt);
}

function timingHeaders(requestStartedAt: number, providerMs: number) {
  return {
    "x-astro-lore-chart-total-ms": String(Math.round(elapsedMs(requestStartedAt))),
    "x-astro-lore-provider-ms": String(Math.round(providerMs)),
    "x-astro-lore-astrology-provider": process.env.ASTROLOGY_PROVIDER || "mock",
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

  const providerStartedAt = nowMs();
  let context: AstrologyContext;
  try {
    context = await getAstrologyContext(providerBirthInput as BirthFormInput);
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
      { status: 502, headers: timingHeaders(requestStartedAt, providerMs) }
    );
  }
  providerMs = elapsedMs(providerStartedAt);
  if (context.rankedTransits.length === 0) {
    return NextResponse.json(
      { error: "No transits available for this chart" },
      { status: 422, headers: timingHeaders(requestStartedAt, providerMs) }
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
        { status: 400, headers: timingHeaders(requestStartedAt, providerMs) }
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
      { status: 500, headers: timingHeaders(requestStartedAt, providerMs) }
    );
  }

  const payload: GenerateChartResponse = {
    context: sanitizedContext,
    selectedTransit: selected,
    chartSignature,
  };

  return NextResponse.json(payload, {
    headers: timingHeaders(requestStartedAt, providerMs),
  });
}
