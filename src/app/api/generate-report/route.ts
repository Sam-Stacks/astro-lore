// POST /api/generate-report
//
// Pipeline:
//   1. Zod-validate the birth form input.
//   2. Build the AstrologyContext via the provider adapter.
//   3. Call OpenAI Structured Outputs to produce an AstroLoreReport.
//   4. Run bannedPhraseCheck. On hit, retry once with a targeted reminder.
//   5. Run astrologyFactGuard. On hit, retry once with a targeted reminder.
//   6. On second failure (either guard), return the deterministic fallbackReport.
//   7. Return { report, context, selectedTransit } so the UI can render facts.
//
// All secrets stay server-side. The browser never touches OpenAI or vendor keys.

import { NextResponse } from "next/server";
import { getAstrologyContext } from "@/lib/astro/getAstrologyContext";
import {
  generateAstroLoreReport,
  type GenerationResult,
} from "@/lib/lore/generateAstroLoreReport";
import {
  bannedPhraseCheck,
  formatBannedPhraseReminder,
} from "@/lib/lore/bannedPhraseCheck";
import {
  astrologyFactGuard,
  formatFactGuardReminder,
} from "@/lib/lore/astrologyFactGuard";
import { fallbackReport } from "@/lib/lore/fallbackReport";
import { birthFormSchema } from "@/lib/lore/schemas";
import type { AstrologyContext, RankedTransit } from "@/lib/astro/types";
import type { GenerateReportResponse } from "@/lib/lore/types";

export const runtime = "nodejs";

function checkAll(
  result: GenerationResult,
  ctx: AstrologyContext
): { ok: true } | { ok: false; reminder: string } {
  const styleCheck = bannedPhraseCheck(result.report);
  if (!styleCheck.ok) {
    return { ok: false, reminder: formatBannedPhraseReminder(styleCheck.violations) };
  }
  const factCheck = astrologyFactGuard(result.report, ctx, result.selectedTransit);
  if (!factCheck.ok) {
    return { ok: false, reminder: formatFactGuardReminder(factCheck.violations) };
  }
  return { ok: true };
}

function buildFallback(
  ctx: AstrologyContext,
  selected: RankedTransit
): GenerateReportResponse {
  return {
    report: fallbackReport(ctx, selected),
    context: ctx,
    selectedTransit: selected,
  };
}

export async function POST(req: Request) {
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

  let context: AstrologyContext;
  try {
    context = await getAstrologyContext({
      name: input.name,
      birthDate: input.birthDate,
      birthTime: input.birthTime ?? null,
      birthTimeUnknown: input.birthTimeUnknown,
      birthPlace: input.birthPlace,
      outputLanguage: input.outputLanguage,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error: "Astrology provider failed",
        details: (err as Error).message,
      },
      { status: 502 }
    );
  }
  if (context.rankedTransits.length === 0) {
    return NextResponse.json(
      { error: "No transits available for this chart" },
      { status: 422 }
    );
  }
  const selected = context.rankedTransits[0];

  // OpenAI not configured? Go straight to fallback.
  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json(buildFallback(context, selected));
  }

  let lastReminder: string | undefined;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const result = await generateAstroLoreReport(context, { retryReminder: lastReminder });
      const check = checkAll(result, context);
      if (check.ok) {
        const report = { ...result.report };
        report.isFallback = false;
        if (!context.precision.birthTimeKnown && context.precision.note) {
          report.precisionNote = context.precision.note;
        }
        const payload: GenerateReportResponse = {
          report,
          context,
          selectedTransit: result.selectedTransit,
        };
        return NextResponse.json(payload);
      }
      lastReminder = check.reminder;
    } catch (err) {
      console.error("[generate-report] OpenAI call failed:", (err as Error).message);
      return NextResponse.json(buildFallback(context, selected));
    }
  }

  return NextResponse.json(buildFallback(context, selected));
}
