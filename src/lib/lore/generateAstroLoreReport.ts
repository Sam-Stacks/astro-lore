// Call OpenAI with Structured Outputs to produce an AstroLoreReport.
// The schema is enforced server-side by OpenAI; we still re-validate with Zod
// before returning, so any drift is caught early.

import OpenAI from "openai";
import type { AstroLoreReport } from "@/lib/lore/types";
import {
  astroLoreReportJsonSchema,
} from "@/lib/lore/schemas";
import { parseAstroLoreReportFromJson } from "@/lib/lore/parseAstroLoreReport";
import { buildPromptContext } from "@/lib/lore/buildPromptContext";
import { normalizeReportBreakdownForSelected } from "@/lib/lore/deterministicBreakdown";
import type { AstrologyContext, RankedTransit } from "@/lib/astro/types";

export type GenerationResult = {
  report: AstroLoreReport;
  selectedTransit: RankedTransit;
};

function getClient(): OpenAI {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is not set");
  }
  return new OpenAI({ apiKey });
}

export type GenerateOptions = {
  /** Extra reminder appended to the system prompt — used by retries to nudge the model. */
  retryReminder?: string;
  /** Headline transit for this generation; defaults to highest-ranked. */
  selectedTransit?: RankedTransit;
};

export async function generateAstroLoreReport(
  ctx: AstrologyContext,
  options: GenerateOptions = {}
): Promise<GenerationResult> {
  const selected = options.selectedTransit ?? ctx.rankedTransits[0]!;
  const prompt = buildPromptContext(ctx, selected);
  const client = getClient();
  const model = process.env.OPENAI_MODEL || "gpt-4o-mini";

  const systemPrompt = options.retryReminder
    ? `${prompt.system}\n\nRETRY REMINDER:\n${options.retryReminder}`
    : prompt.system;

  const userContent = options.retryReminder
    ? `${prompt.user}\n\n---\nREWRITE: Your previous JSON failed automated checks. Read the RETRY REMINDER in the system message and produce a completely new valid JSON object (all fields). Do not repeat the same banned wording.\n`
    : prompt.user;

  const completion = await client.chat.completions.create({
    model,
    temperature: options.retryReminder ? 0.55 : 0.8,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userContent },
    ],
    response_format: {
      type: "json_schema",
      json_schema: {
        name: "AstroLoreReport",
        strict: true,
        schema: astroLoreReportJsonSchema,
      },
    },
  });

  const raw = completion.choices[0]?.message?.content;
  if (!raw) {
    throw new Error("OpenAI returned no content");
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    throw new Error(
      `OpenAI returned non-JSON content: ${(err as Error).message}\n---\n${raw}`
    );
  }
  const validated = parseAstroLoreReportFromJson(parsed);
  if (!validated.ok) {
    throw new Error(`OpenAI response failed validation: ${validated.error}`);
  }
  return {
    report: normalizeReportBreakdownForSelected(validated.report, selected),
    selectedTransit: selected,
  };
}
