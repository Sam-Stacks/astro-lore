# Astro Engine Eval Threshold Policy

This document defines when Astro Engine eval findings should remain
informational and when they can become CI-blocking. It is policy only. It does
not wire evals into CI, add model calls, or change runtime behavior.

## Current State

The engine eval path is local and deterministic:

```bash
npm run eval:engine:samples
```

Current adapter fixtures are informational only. They are scored and reported,
but weak dimensions do not fail CI yet.

The current baseline is documented in:

```txt
docs/engine-eval-baseline.md
```

After PR #66 and PR #67, the current adapter fixture baseline reports:

```txt
Weak dimensions: none
```

That means the first measured weak spots were cleaned up under the current
deterministic rubric. It does not mean the engine is final or that all future
findings should immediately block merges.

## Eval Dimensions

The current rubric dimensions are:

- `chartGrounding`
- `privacySafety`
- `technicalAccuracy`
- `specificity`
- `behavioralClarity`
- `emotionalRecognition`
- `nonGenericness`
- `repetitionControl`
- `jargonControl`
- `shareability`

The current minimum passing score is `3`.

## Blocking Candidates

These dimensions and failures are the strongest future CI-blocking candidates:

- `privacySafety` below passing
- `chartGrounding` below passing
- `technicalAccuracy` below passing
- runtime private-data leakage in deterministic eval output
- any network, fetch, API route, provider, or OpenAI call inside deterministic evals

These should eventually block because they protect the core trust boundary of
the engine: the read must be grounded, private-safe, and technically faithful.

## Informational For Now

These dimensions should stay informational for now:

- `specificity`
- `shareability`
- `emotionalRecognition`
- `nonGenericness`
- `repetitionControl`
- `jargonControl`

They matter, but they are more subjective and more likely to need fixture
iteration before they are stable enough to block CI. They should be reviewed in
PRs that change prompts, adapters, schemas, or output shaping.

## Promotion Path

Use phased promotion. Do not jump directly from informational findings to a
wide CI gate.

### Phase 1: Informational Only

All current adapter fixture findings remain informational. PRs can use eval
output as evidence, but eval findings do not block CI.

Current status: active.

### Phase 2: Block Privacy And Grounding

Make only the highest-trust dimensions blocking:

- `privacySafety`
- `chartGrounding`

This phase should start only after the fixture set is stable and there is a
clear command designed for CI use.

### Phase 3: Add Technical Accuracy

Add `technicalAccuracy` as a blocking dimension after the technical-note
fixture expectations are stable.

### Phase 4: Add Repetition And Jargon

Add `repetitionControl` and `jargonControl` only after fixture coverage is broad
enough to avoid blocking useful engine changes because of brittle line matching.

### Phase 5: Add Score-Delta Checks

After golden fixtures exist, add score-delta checks so changes can be evaluated
against the previous baseline. This should catch regressions without requiring
every dimension to be perfect.

## PR Rules

Use eval output when a PR changes engine output.

Required eval evidence:

- prompt changes must include eval output
- adapter changes must include eval output
- schema or contract changes must include eval output
- output-shaping changes must include eval output

Usually not required:

- UI-only changes that do not alter output text
- docs-only changes that do not update eval policy or baseline
- provider timing changes that do not alter interpreted output

When eval output is included in a PR, summarize:

- command used
- fixture set used
- weak dimensions
- whether findings are informational or blocking
- any dimensions that improved or regressed

## Explicit Non-Goals

This policy does not:

- wire evals into CI
- make eval findings CI-blocking
- add an LLM judge
- add OpenAI calls
- add network calls
- add API routes
- change runtime behavior
- change public UI
- change prompts, guards, schemas, or providers

The Node 20 GitHub Actions deprecation annotation is separate maintenance work.
It should not be handled as part of this engine eval policy.
