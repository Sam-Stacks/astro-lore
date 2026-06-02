# Astro Engine Eval Baseline

Baseline generated: 2026-06-01

Baseline commit: `cf6fe56` (`Merge pull request #66 from Sam-Stacks/codex/eval-current-jargon-repetition`)

Command:

```bash
npm run eval:engine:samples
```

## Purpose

This is the post-cleanup baseline for the deterministic Astro Engine eval runner. It records how the current adapter-shaped outputs score after PR #66 reduced the first measured weak spots without changing prompts, schema, routes, or public app behavior.

Current adapter fixture findings are informational only. They do not fail CI yet. Use this document as a comparison point for future engine-output work.

Update this baseline only when an intentional engine-output improvement lands.

## Ideal Sample Reports

| Report | Status | Average | Weak dimensions |
| --- | --- | ---: | --- |
| FullNatalReport sample | PASS | 3.90 | none |
| FullTransitReport sample | PASS | 4.10 | none |

The ideal sample reports pass all required eval dimensions and establish the current target shape for local deterministic scoring. They are hard-coded fixtures (`sampleFullNatalReport` / `sampleFullTransitReport` in `src/lib/engine/eval/sampleReports.ts`), typed as the `FullNatalReport` / `FullTransitReport` contracts — not output from the `buildFullNatalReport()` / `buildFullTransitReport()` builders. The separate current-adapter fixtures below are scored via the current-output adapters (`buildCurrentFullNatalReport()` / `buildCurrentFullTransitReport()`), so neither path exercises the `buildFull*` wrappers.

## Current Adapter Fixtures

| Fixture | Report | Status | Average | Weak dimensions |
| --- | --- | --- | ---: | --- |
| Known birth time | natal | INFO | 4.10 | none |
| Known birth time | transit | INFO | 4.10 | none |
| Unknown birth time | natal | INFO | 4.10 | none |
| Unknown birth time | transit | INFO | 4.10 | none |
| Long-term transit | natal | INFO | 4.10 | none |
| Long-term transit | transit | INFO | 4.00 | none |

`INFO` means the fixture is scored and reported, but weak dimensions do not make the command fail.

## Cleanup Since The First Baseline

Before PR #66, current adapter fixture findings were weak in:

- `repetitionControl`
- `jargonControl`

PR #66 resolved those current fixture findings through deterministic adapter shaping, and PR #67 recorded the resulting clean baseline in this document:

- Reduced repeated top-level and child share/user-facing lines.
- Kept technical astrology terms in technical notes instead of normal user-facing fields.
- Preserved public app behavior by leaving the adapters unwired from the public app's runtime output. The public app and public API continue to use the existing routes: `/api/generate-report` uses the OpenAI lore pipeline (`generateAstroLoreReport`) with deterministic `fallbackReport`, while `/api/generate-chart` builds the deterministic, sanitized chart context without calling OpenAI. Neither uses these adapters. (As of the later report-builder/workbench work, the **adapter-backed report contracts** are invoked at runtime by the dev-only engine workbench at `/dev/engine`, gated to non-production via `isEngineWorkbenchEnabled` — so they are no longer fully unwired from all runtime, only from the public app.)

The current adapter fixture baseline now reports `Weak dimensions: none` for every fixture.

This does not mean the engine is final. It means the current fixture baseline is clean under the deterministic rubric that exists today.

## Top Findings By Dimension

No weak dimensions are reported for current adapter fixtures in this baseline.

## Safety And Privacy

The current fixtures are synthetic and contain no real user birth input.

The eval baseline must not include:

- birth dates
- birth times
- birth places
- coordinates
- raw input payloads
- API keys
- prompts

Current fixture evals report `privacySafety: 5` across the baseline summaries.

## Next Engine Work This Baseline Supports

This baseline makes future improvements measurable. A future engine-output PR should be able to say, for example:

- shareability improved without weakening privacySafety
- specificity improved without adding generic horoscope language
- behavioralClarity improved without increasing repetition
- technicalAccuracy remained acceptable or improved

Do not tighten current adapter fixture findings into CI failures until the engine has had at least one intentional output-quality improvement pass.
