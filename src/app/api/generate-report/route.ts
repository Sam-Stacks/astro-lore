// POST /api/generate-report
//
// Pipeline:
//   1. Zod-validate the birth form input.
//   2. Build the AstrologyContext via the provider adapter.
//   3. Call OpenAI Structured Outputs to produce an AstroLoreReport.
//   4. Run headlineVoiceCheck. On hit, retry once with a targeted reminder.
//   5. Run bodyVoiceCheck. On hit, retry once with a targeted reminder.
//   6. Run contentQualityCheck (duration scale, discernment logic, fake slang, theMove tone).
//      It retries once, then becomes a warning if every hard guard passes.
//   7. Run bannedPhraseCheck. On hit, retry once with a targeted reminder.
//   8. Run repetitionCheck. On hit, retry once with a targeted reminder.
//   9. Run astrologyFactGuard. On hit, retry once with a targeted reminder.
//  10. On second hard-guard failure, return the deterministic fallbackReport.
//  11. Return { report, context, selectedTransit } so the UI can render facts.
//      Default selected transit is rankedTransits[0]; optional JSON field
//      selectedTransitKey selects another row (see transitSelectionKey).
//
// Report narrative order in the UI: title → hook → Astro Lore → Current chapter →
// How long this lasts → Discernment → The move → Current sky → Why this is showing up →
// breakdown → natal baseline → facts panels.
//
// All secrets stay server-side. The browser never touches OpenAI or vendor keys.

import { NextResponse } from "next/server";
import { getAstrologyContext } from "@/lib/astro/getAstrologyContext";
import { ExternalAstrologyError } from "@/lib/astro/providers/externalApiProvider";
import { SkyfieldAstrologyError } from "@/lib/astro/providers/skyfieldProvider";
import {
  generateAstroLoreReport,
  type GenerationResult,
} from "@/lib/lore/generateAstroLoreReport";
import {
  bannedPhraseCheck,
  formatBannedPhraseReminder,
  type BannedPhraseViolation,
} from "@/lib/lore/bannedPhraseCheck";
import {
  headlineVoiceCheck,
  formatHeadlineVoiceReminder,
} from "@/lib/lore/headlineVoiceCheck";
import {
  bodyVoiceCheck,
  formatBodyVoiceReminder,
} from "@/lib/lore/bodyVoiceCheck";
import {
  contentQualityCheck,
  formatContentQualityReminder,
} from "@/lib/lore/contentQualityCheck";
import {
  repetitionCheck,
  formatRepetitionReminder,
  transitLeadInFromSelected,
} from "@/lib/lore/repetitionCheck";
import {
  astrologyFactGuard,
  formatFactGuardReminder,
} from "@/lib/lore/astrologyFactGuard";
import { fallbackReport } from "@/lib/lore/fallbackReport";
import { birthFormSchema } from "@/lib/lore/schemas";
import type { AstrologyContext, BirthFormInput, RankedTransit } from "@/lib/astro/types";
import type { GenerateReportResponse } from "@/lib/lore/types";
import { findRankedTransitBySelectionKey } from "@/lib/astro/transitSelectionKey";
import { normalizeReportBreakdownForSelected } from "@/lib/lore/deterministicBreakdown";
import { verifyChartSignature } from "@/lib/lore/chartContextSignature";

export const runtime = "nodejs";

function checkAll(
  result: GenerationResult,
  ctx: AstrologyContext,
  options: { skipContentQuality?: boolean } = {}
):
  | { ok: true }
  | { ok: false; reminder: string; failed: "voice"; voiceReasons: string[] }
  | { ok: false; reminder: string; failed: "bodyVoice"; bodyVoiceReasons: string[] }
  | {
      ok: false;
      reminder: string;
      failed: "contentQuality";
      contentQualityReasons: string[];
    }
  | {
      ok: false;
      reminder: string;
      failed: "banned";
      bannedMatchedPhrases: string[];
      bannedViolations: BannedPhraseViolation[];
    }
  | { ok: false; reminder: string; failed: "repetition"; repetitionReasons: string[] }
  | { ok: false; reminder: string; failed: "fact" } {
  const headlineCheck = headlineVoiceCheck(result.report);
  if (!headlineCheck.ok) {
    return {
      ok: false,
      reminder: formatHeadlineVoiceReminder(headlineCheck.reasons),
      failed: "voice",
      voiceReasons: headlineCheck.reasons,
    };
  }
  const bodyCheck = bodyVoiceCheck(result.report);
  if (!bodyCheck.ok) {
    return {
      ok: false,
      reminder: formatBodyVoiceReminder(bodyCheck.reasons),
      failed: "bodyVoice",
      bodyVoiceReasons: bodyCheck.reasons,
    };
  }
  if (!options.skipContentQuality) {
    const contentQuality = contentQualityCheck(result.report, result.selectedTransit);
    if (!contentQuality.ok) {
      return {
        ok: false,
        reminder: formatContentQualityReminder(contentQuality.reasons),
        failed: "contentQuality",
        contentQualityReasons: contentQuality.reasons,
      };
    }
  }
  const styleCheck = bannedPhraseCheck(result.report);
  if (!styleCheck.ok) {
    return {
      ok: false,
      reminder: formatBannedPhraseReminder(styleCheck.violations),
      failed: "banned",
      bannedMatchedPhrases: styleCheck.matchedPhrases,
      bannedViolations: styleCheck.violations,
    };
  }
  const repetition = repetitionCheck(
    result.report,
    transitLeadInFromSelected(result.selectedTransit)
  );
  if (!repetition.ok) {
    return {
      ok: false,
      reminder: formatRepetitionReminder(repetition.reasons),
      failed: "repetition",
      repetitionReasons: repetition.reasons,
    };
  }
  const factCheck = astrologyFactGuard(result.report, ctx, result.selectedTransit);
  if (!factCheck.ok) {
    return {
      ok: false,
      reminder: formatFactGuardReminder(factCheck.violations),
      failed: "fact",
    };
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

function normalizeGenerationResult(result: GenerationResult): GenerationResult {
  return {
    ...result,
    report: normalizeReportBreakdownForSelected(result.report, result.selectedTransit),
  };
}

/** Strip anything that looks like an API key from log strings. */
function redactSecrets(s: string): string {
  return s
    .replace(/\bsk-[a-zA-Z0-9]{8,}\b/g, "sk-***")
    .replace(/\bgho_[a-zA-Z0-9]{8,}\b/g, "gho_***");
}

function classifyOpenAIErrorMessage(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("401") || m.includes("incorrect api key") || m.includes("invalid api key")) {
    return "openai_api_error_auth";
  }
  if (m.includes("404") && m.includes("model")) return "openai_api_error_model";
  if (m.includes("429") || m.includes("rate limit")) return "openai_api_error_rate_limit";
  if (m.includes("zod") || m.includes("validation failed")) return "zod_validation_failure";
  if (m.includes("json")) return "openai_response_parse_failure";
  return "openai_or_parse_error";
}

type FallbackReason =
  | "missing_openai_api_key"
  | "openai_call_threw"
  | "guard_checks_exhausted"
  | "none";

function logPipeline(payload: Record<string, unknown>) {
  console.warn(
    `[generate-report] ${JSON.stringify({ ...payload, tag: "generate-report" })}`
  );
}

function jsonResponse(
  body: unknown,
  init: { status?: number; headers?: Record<string, string> }
) {
  return NextResponse.json(body, {
    status: init.status,
    headers: init.headers,
  });
}

type TimingMetrics = {
  providerMs: number;
  openAIMs: number;
  guardMs: number;
  attempts: number;
};

function nowMs() {
  return typeof performance !== "undefined" ? performance.now() : Date.now();
}

function elapsedMs(startedAt: number) {
  return Math.max(0, nowMs() - startedAt);
}

function timingHeaders(requestStartedAt: number, timings: TimingMetrics) {
  return {
    "x-astro-lore-total-ms": String(Math.round(elapsedMs(requestStartedAt))),
    "x-astro-lore-provider-ms": String(Math.round(timings.providerMs)),
    "x-astro-lore-openai-ms": String(Math.round(timings.openAIMs)),
    "x-astro-lore-guard-ms": String(Math.round(timings.guardMs)),
    "x-astro-lore-attempt-count": String(timings.attempts),
  };
}

export async function POST(req: Request) {
  const requestStartedAt = nowMs();
  const timings: TimingMetrics = {
    providerMs: 0,
    openAIMs: 0,
    guardMs: 0,
    attempts: 0,
  };

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  let context: AstrologyContext;
  let selectedTransitKey: string | null | undefined;
  const bodyObject =
    body !== null && typeof body === "object" ? (body as Record<string, unknown>) : null;
  const chartSignature =
    typeof bodyObject?.chartSignature === "string" ? bodyObject.chartSignature : null;
  if (chartSignature) {
    const verifiedContext = verifyChartSignature(chartSignature);
    if (!verifiedContext) {
      return NextResponse.json(
        { error: "Invalid chart context" },
        { status: 400, headers: timingHeaders(requestStartedAt, timings) }
      );
    }
    context = verifiedContext;
    selectedTransitKey =
      typeof bodyObject?.selectedTransitKey === "string"
        ? bodyObject.selectedTransitKey
        : undefined;
    timings.providerMs = 0;
  } else {
    const parsed = birthFormSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid input", details: parsed.error.flatten() },
        { status: 400 }
      );
    }
    const input = parsed.data;
    const { selectedTransitKey: selectedFromInput, ...providerBirthInput } = input;
    selectedTransitKey = selectedFromInput;

    const providerStartedAt = nowMs();
    try {
      context = await getAstrologyContext(providerBirthInput as BirthFormInput);
    } catch (err) {
      timings.providerMs = elapsedMs(providerStartedAt);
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
        { status: 502, headers: timingHeaders(requestStartedAt, timings) }
      );
    }
    timings.providerMs = elapsedMs(providerStartedAt);
  }
  if (context.rankedTransits.length === 0) {
    return NextResponse.json(
      { error: "No transits available for this chart" },
      { status: 422, headers: timingHeaders(requestStartedAt, timings) }
    );
  }
  let selected: RankedTransit = context.rankedTransits[0]!;
  const keyWant = selectedTransitKey?.trim();
  if (keyWant) {
    const found = findRankedTransitBySelectionKey(context.rankedTransits, keyWant);
    if (!found) {
      return jsonResponse(
        {
          error: "Unknown selectedTransitKey",
          details: keyWant,
        },
        { status: 400, headers: timingHeaders(requestStartedAt, timings) }
      );
    }
    selected = found;
  }

  const hasOpenAIKey = Boolean(
    process.env.OPENAI_API_KEY && String(process.env.OPENAI_API_KEY).trim().length > 0
  );
  const openAIModel = process.env.OPENAI_MODEL || "gpt-4o-mini (default)";
  const astrologyProvider = process.env.ASTROLOGY_PROVIDER || "mock";

  const debugHeaders = (): Record<string, string> => ({
    "x-astro-lore-has-openai-key": hasOpenAIKey ? "1" : "0",
    "x-astro-lore-openai-model": openAIModel,
    "x-astro-lore-astrology-provider": astrologyProvider,
  });

  // OpenAI not configured? Go straight to fallback.
  if (!hasOpenAIKey) {
    const fallbackReason: FallbackReason = "missing_openai_api_key";
    logPipeline({
      hasOpenAIKey: false,
      openAIModel,
      astrologyProvider,
      didOpenAICallStart: false,
      didOpenAICallSucceed: false,
      didZodValidate: false,
      headlineVoiceCheck: "skipped",
      bodyVoiceCheck: "skipped",
      contentQualityCheck: "skipped",
      bannedPhraseCheck: "skipped",
      repetitionCheck: "skipped",
      astrologyFactGuard: "skipped",
      fallbackReason,
    });
    return jsonResponse(buildFallback(context, selected), {
      headers: {
        ...debugHeaders(),
        ...timingHeaders(requestStartedAt, timings),
        "x-astro-lore-fallback-reason": fallbackReason,
      },
    });
  }

  let lastReminder: string | undefined;
  let lastGuardFailure:
    | "voice"
    | "bodyVoice"
    | "contentQuality"
    | "banned"
    | "repetition"
    | "fact"
    | undefined;
  let lastBannedMatchedPhrases: string[] = [];
  let lastBannedFields: string[] = [];
  let lastVoiceReasons: string[] = [];
  let lastBodyVoiceReasons: string[] = [];
  let lastContentQualityReasons: string[] = [];
  let lastRepetitionReasons: string[] = [];

  for (let attempt = 0; attempt < 2; attempt += 1) {
    let openAIStartedAt: number | undefined;
    try {
      timings.attempts = attempt + 1;
      openAIStartedAt = nowMs();
      const result = normalizeGenerationResult(
        await generateAstroLoreReport(context, {
          retryReminder: lastReminder,
          selectedTransit: selected,
        })
      );
      timings.openAIMs += elapsedMs(openAIStartedAt);
      openAIStartedAt = undefined;
      let guardStartedAt = nowMs();
      let check = checkAll(result, context);
      timings.guardMs += elapsedMs(guardStartedAt);

      if (check.ok) {
        logPipeline({
          hasOpenAIKey: true,
          openAIModel,
          astrologyProvider,
          attempt,
          didOpenAICallStart: true,
          didOpenAICallSucceed: true,
          didZodValidate: true,
          headlineVoiceCheck: "pass",
          bodyVoiceCheck: "pass",
          contentQualityCheck: "pass",
          bannedPhraseCheck: "pass",
          repetitionCheck: "pass",
          astrologyFactGuard: "pass",
          fallbackReason: "none",
          timingsMs: {
            total: Math.round(elapsedMs(requestStartedAt)),
            provider: Math.round(timings.providerMs),
            openAI: Math.round(timings.openAIMs),
            guard: Math.round(timings.guardMs),
          },
        });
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
        return jsonResponse(payload, {
          headers: {
            ...debugHeaders(),
            ...timingHeaders(requestStartedAt, timings),
            "x-astro-lore-fallback-reason": "none",
            "x-astro-lore-pipeline": "openai_ok",
          },
        });
      }

      if (!check.ok && check.failed === "contentQuality") {
        guardStartedAt = nowMs();
        const hardCheck = checkAll(result, context, { skipContentQuality: true });
        timings.guardMs += elapsedMs(guardStartedAt);
        if (!hardCheck.ok) {
          check = hardCheck;
        } else if (attempt === 1) {
          lastGuardFailure = "contentQuality";
          lastContentQualityReasons = check.contentQualityReasons;
          console.warn(
            "[generate-report] content quality check warning:",
            check.contentQualityReasons.join(" | ")
          );
          logPipeline({
            hasOpenAIKey: true,
            openAIModel,
            astrologyProvider,
            attempt,
            didOpenAICallStart: true,
            didOpenAICallSucceed: true,
            didZodValidate: true,
            headlineVoiceCheck: "pass",
            bodyVoiceCheck: "pass",
            contentQualityCheck: "warn_nonblocking",
            bannedPhraseCheck: "pass",
            repetitionCheck: "pass",
            astrologyFactGuard: "pass",
            fallbackReason: "none",
            guardFailed: "contentQuality",
            contentQualityReasons: check.contentQualityReasons,
            contentQualityWarning: true,
            timingsMs: {
              total: Math.round(elapsedMs(requestStartedAt)),
              provider: Math.round(timings.providerMs),
              openAI: Math.round(timings.openAIMs),
              guard: Math.round(timings.guardMs),
            },
          });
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
          return jsonResponse(payload, {
            headers: {
              ...debugHeaders(),
              ...timingHeaders(requestStartedAt, timings),
              "x-astro-lore-fallback-reason": "none",
              "x-astro-lore-pipeline": "openai_ok",
              "x-astro-lore-content-quality-warning": "1",
            },
          });
        }
      }

      lastGuardFailure = check.failed;
      if (!check.ok && check.failed === "voice") {
        lastVoiceReasons = check.voiceReasons;
        console.warn(
          "[generate-report] headline voice check failed:",
          check.voiceReasons.join(" | ")
        );
      }
      if (!check.ok && check.failed === "bodyVoice") {
        lastBodyVoiceReasons = check.bodyVoiceReasons;
        console.warn(
          "[generate-report] body voice check failed:",
          check.bodyVoiceReasons.join(" | ")
        );
      }
      if (!check.ok && check.failed === "contentQuality") {
        lastContentQualityReasons = check.contentQualityReasons;
        console.warn(
          "[generate-report] content quality check failed:",
          check.contentQualityReasons.join(" | ")
        );
      }
      if (!check.ok && check.failed === "banned") {
        lastBannedMatchedPhrases = check.bannedMatchedPhrases;
        lastBannedFields = [...new Set(check.bannedViolations.map((v) => v.field))];
        console.warn(
          "[generate-report] banned phrase guard failed:",
          check.bannedMatchedPhrases.join(" | "),
          "| fields:",
          lastBannedFields.join(", "),
          "| excerpts:",
          check.bannedViolations.map((v) => `${v.field}: ${v.excerpt}`).join(" | ")
        );
      }
      if (!check.ok && check.failed === "repetition") {
        lastRepetitionReasons = check.repetitionReasons;
        console.warn(
          "[generate-report] repetition guard failed:",
          check.repetitionReasons.join(" | ")
        );
      }
      logPipeline({
        hasOpenAIKey: true,
        openAIModel,
        astrologyProvider,
        attempt,
        didOpenAICallStart: true,
        didOpenAICallSucceed: true,
        didZodValidate: true,
        headlineVoiceCheck: check.failed === "voice" ? "fail" : "pass",
        bodyVoiceCheck:
          check.failed === "voice"
            ? "skipped"
            : check.failed === "bodyVoice"
              ? "fail"
              : "pass",
        contentQualityCheck:
          check.failed === "voice" || check.failed === "bodyVoice"
            ? "skipped"
            : check.failed === "contentQuality"
              ? "fail"
              : "pass",
        bannedPhraseCheck:
          check.failed === "voice" ||
          check.failed === "bodyVoice"
            ? "skipped"
            : check.failed === "banned"
              ? "fail"
              : "pass",
        repetitionCheck:
          check.failed === "voice" ||
          check.failed === "bodyVoice" ||
          check.failed === "banned"
            ? "skipped"
            : check.failed === "repetition"
              ? "fail"
              : "pass",
        astrologyFactGuard:
          check.failed === "voice" ||
          check.failed === "bodyVoice" ||
          check.failed === "banned" ||
          check.failed === "repetition"
            ? "skipped"
            : check.failed === "fact"
              ? "fail"
              : "pass",
        fallbackReason: "none",
        guardFailed: check.failed,
        ...(check.ok === false && check.failed === "voice"
          ? { voiceReasons: check.voiceReasons }
          : {}),
        ...(check.ok === false && check.failed === "bodyVoice"
          ? { bodyVoiceReasons: check.bodyVoiceReasons }
          : {}),
        ...(check.ok === false && check.failed === "contentQuality"
          ? { contentQualityReasons: check.contentQualityReasons }
          : {}),
        ...(check.ok === false && check.failed === "banned"
          ? {
              bannedMatchedPhrases: check.bannedMatchedPhrases,
              bannedViolations: check.bannedViolations,
            }
          : {}),
        ...(check.ok === false && check.failed === "repetition"
          ? { repetitionReasons: check.repetitionReasons }
          : {}),
        reminderPreview: redactSecrets(check.reminder).slice(0, 240),
        timingsMs: {
          total: Math.round(elapsedMs(requestStartedAt)),
          provider: Math.round(timings.providerMs),
          openAI: Math.round(timings.openAIMs),
          guard: Math.round(timings.guardMs),
        },
      });
      lastReminder = check.reminder;
    } catch (err) {
      if (openAIStartedAt !== undefined) {
        timings.openAIMs += elapsedMs(openAIStartedAt);
      }
      const raw = (err as Error).message;
      const safe = redactSecrets(raw).slice(0, 400);
      const errorClass = classifyOpenAIErrorMessage(raw);
      const fallbackReason: FallbackReason = "openai_call_threw";
      logPipeline({
        hasOpenAIKey: true,
        openAIModel,
        astrologyProvider,
        attempt,
        didOpenAICallStart: true,
        didOpenAICallSucceed: false,
        didZodValidate: false,
        headlineVoiceCheck: "skipped",
        bodyVoiceCheck: "skipped",
        contentQualityCheck: "skipped",
        bannedPhraseCheck: "skipped",
        repetitionCheck: "skipped",
        astrologyFactGuard: "skipped",
        fallbackReason,
        openAIErrorClass: errorClass,
        openAIErrorMessage: safe,
        timingsMs: {
          total: Math.round(elapsedMs(requestStartedAt)),
          provider: Math.round(timings.providerMs),
          openAI: Math.round(timings.openAIMs),
          guard: Math.round(timings.guardMs),
        },
      });
      console.error("[generate-report] OpenAI call failed:", safe);
      return jsonResponse(buildFallback(context, selected), {
        headers: {
          ...debugHeaders(),
          ...timingHeaders(requestStartedAt, timings),
          "x-astro-lore-fallback-reason": fallbackReason,
          "x-astro-lore-openai-error-class": errorClass,
        },
      });
    }
  }

  const fallbackReason: FallbackReason = "guard_checks_exhausted";
  logPipeline({
    hasOpenAIKey: true,
    openAIModel,
    astrologyProvider,
    attempt: 1,
    didOpenAICallStart: true,
    didOpenAICallSucceed: true,
    didZodValidate: true,
    headlineVoiceCheck: lastGuardFailure === "voice" ? "fail_last" : "unknown",
    bodyVoiceCheck: lastGuardFailure === "bodyVoice" ? "fail_last" : "unknown",
    contentQualityCheck: lastGuardFailure === "contentQuality" ? "fail_last" : "unknown",
    bannedPhraseCheck: lastGuardFailure === "banned" ? "fail_last" : "unknown",
    repetitionCheck: lastGuardFailure === "repetition" ? "fail_last" : "unknown",
    astrologyFactGuard: lastGuardFailure === "fact" ? "fail_last" : "unknown",
    fallbackReason,
    lastGuardFailure: lastGuardFailure ?? "unknown",
    ...(lastBannedMatchedPhrases.length > 0 ? { bannedMatchedPhrasesLast: lastBannedMatchedPhrases } : {}),
    ...(lastBannedFields.length > 0 ? { bannedFieldsLast: lastBannedFields } : {}),
    ...(lastVoiceReasons.length > 0 ? { voiceReasonsLast: lastVoiceReasons } : {}),
    ...(lastBodyVoiceReasons.length > 0 ? { bodyVoiceReasonsLast: lastBodyVoiceReasons } : {}),
    ...(lastContentQualityReasons.length > 0
      ? { contentQualityReasonsLast: lastContentQualityReasons }
      : {}),
    ...(lastRepetitionReasons.length > 0 ? { repetitionReasonsLast: lastRepetitionReasons } : {}),
    timingsMs: {
      total: Math.round(elapsedMs(requestStartedAt)),
      provider: Math.round(timings.providerMs),
      openAI: Math.round(timings.openAIMs),
      guard: Math.round(timings.guardMs),
    },
  });
  const bannedDebugHeaders =
    lastGuardFailure === "banned"
      ? {
          ...(lastBannedMatchedPhrases.length > 0
            ? { "x-astro-lore-banned-phrases": lastBannedMatchedPhrases.join(", ").slice(0, 240) }
            : {}),
          ...(lastBannedFields.length > 0
            ? { "x-astro-lore-banned-fields": lastBannedFields.join(", ").slice(0, 240) }
            : {}),
        }
      : {};
  return jsonResponse(buildFallback(context, selected), {
    headers: {
      ...debugHeaders(),
      ...timingHeaders(requestStartedAt, timings),
      "x-astro-lore-fallback-reason": fallbackReason,
      "x-astro-lore-last-guard": lastGuardFailure ?? "unknown",
      ...bannedDebugHeaders,
    },
  });
}
