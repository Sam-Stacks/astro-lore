# Native Output Review Notes

Review date: June 8, 2026

This document records the internal native-output review run after PR #91. It is
a review checkpoint, not a runtime switch.

## Review Setup

The review used the internal `/dev/engine` workbench with Native selected first.

Synthetic cases:

- known birth time: `Engine Known`, New York, NY, with birth date and birth time
  filled
- unknown birth time: `Engine Unknown`, New York, NY, with birth date filled
  and birth time unknown

Local caveat:

- `OPENAI_API_KEY` was not present locally
- `/api/generate-report` used the local fallback/mock report path
- native-vs-adapter transit comparison is structurally useful, but it is not a
  final quality comparison against live OpenAI Today copy

## Summary Decision

Native natal can expand into more internal and eval-side paths.

Native transit is structurally ready, but should remain internal-only until
specificity and depth improve.

The public app remains adapter-backed/default. Do not make native output the
public default from this review alone.

## Top Issues Found

1. Native transit main guidance repeats across cases.

Repeated phrases and concepts included:

- `Move once, then wait`
- `one clean move`
- `signal`
- `pressure`
- `pause`

These are not unsafe, but they make separate transit reads feel too templated.

2. Native transit influence details are thin.

The `shortTermInfluences` and `longTermInfluences` sections mostly carry labels
in the reviewed cases. Some `do` and `dont` fields were empty or underfilled.
Native transit needs more concrete deterministic detail before it is ready to
replace the adapter-backed public path.

3. Native natal identity grammar is awkward in places.

Observed phrases included:

- `You lead with you notice...`
- `feel through you remember...`

The structure is contract-compatible, but the synthesis grammar needs a
deterministic cleanup pass before the output feels polished enough for a wider
trial.

4. `chartFactsId` was not useful in the workbench comparison.

In the review run, `chartFactsId` was `null` in workbench report meta for both
native and adapter-backed paths. The comparison therefore reported a match, but
did not prove a useful hash identity. The workbench should surface the available
`chartFactsHash` / `chartFactsId` when it can do so without exposing private
birth input.

5. Unknown-time score reasons are confusing in the workbench.

Unknown-time chart facts still showed internal `scoreReasons` such as
`transit house known` while houses were `null`. This was not user-facing, but it
is confusing during workbench inspection and should be clarified or filtered for
unknown-time cases.

## Top Native Improvements Found

1. Unknown birth time is handled correctly.

The native path hid Rising and house output, kept the relevant safety flags, and
showed an appropriate warning when birth time was unknown.

2. Native transit keeps technical scoring out of main user-facing fields.

Score and orb details stayed out of main guidance and were confined to technical
notes where appropriate.

3. Native natal share lines are stronger than the adapter baseline.

The native natal share line was more complete than the adapter-backed path's
bare `Big Three` share line.

4. Native transit reads calmer and safer than the local adapter/fallback copy.

The native transit path avoided more dramatic fallback phrasing and gave a
steadier deterministic read.

5. Native safety state is cleaner in the local review.

Native reports showed `fallbackUsed: false`. The adapter-backed transit path
used fallback locally because the review environment did not have
`OPENAI_API_KEY`.

## Readiness Summary

### Native Natal

Native natal is structurally compatible, eval-clean, and ready to expand into
more internal/eval-side paths.

Before any public switch, it still needs deterministic grammar cleanup for
identity synthesis.

### Native Transit

Native transit is structurally compatible and eval-clean, but it should remain
internal-only until the deterministic guidance is more specific and less
repetitive.

Before any public switch, it needs a specificity pass that fills concrete
`do`, `dont`, and `watchFor` guidance when the underlying transit facts support
it.

## Recommended Next Branches

1. `codex/native-output-review-notes`

This branch. Docs-only.

2. `codex/native-natal-grammar-cleanup`

Add deterministic grammar cleanup for native natal identity synthesis. Fix
phrases like `You lead with you notice...` without changing public runtime
wiring.

3. `codex/native-transit-specificity-pass`

Improve deterministic native transit specificity. Fill `do`, `dont`, and
`watchFor` where possible, reduce repeated generic phrases, and keep this free
of OpenAI/prompt changes.

4. `codex/workbench-chartfactsid-fix`

Ensure workbench comparison has a useful `chartFactsId` or `chartFactsHash`
when available, without exposing raw birth date, birth time, birth place,
coordinates, or raw input.

5. `codex/workbench-unknown-time-score-reasons`

Clarify or filter confusing unknown-time `scoreReasons` in the workbench.

## Non-Goals

This review note does not:

- switch public runtime to native output
- change Your Chart
- change Today
- change public UI
- change theme behavior
- change provider or Skyfield calculation behavior
- change OpenAI prompts
- change guards
- change schema or public API responses
- add routes
- add storage or auth
- add creator voice work
- add OpenAI or network calls
