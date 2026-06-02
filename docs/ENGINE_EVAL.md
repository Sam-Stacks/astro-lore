# Astro Engine Evaluation Rubric

This document defines the first measurable output-quality rubric for the Astro
Engine. It is a measuring stick for future prompt, schema, adapter, and engine
changes. It does not change runtime behavior.

Current scope:

- docs and lightweight TypeScript eval scaffolding only
- no OpenAI calls
- no LLM-as-judge calls
- no prompt changes
- no schema changes
- no public UI changes
- no API route changes

## Purpose

Astro Lore output should not be judged only by whether a screen looks good. The
engine needs a repeatable way to ask whether a generated or adapted report is:

- grounded in chart facts
- specific to the user chart or current transit
- behaviorally clear
- emotionally recognizable
- non-generic
- controlled for repetition
- light on astrology jargon
- shareable
- private-safe
- technically accurate

This rubric gives future branches a shared vocabulary before changing
generation.

## Score Scale

Each dimension uses a 1 to 5 scale:

| Score | Meaning |
| --- | --- |
| 1 | failing |
| 2 | weak |
| 3 | acceptable |
| 4 | strong |
| 5 | excellent |

Minimum passing score: `3`.

Any required dimension below `3` is a required failure *at the rubric level*
(it is reported as a required failure and can drive the eval command's non-zero
exit on an ideal sample). This is distinct from CI gating: **operational privacy
protections exist today; eval threshold blocking is future.** See
`docs/engine-eval-threshold-policy.md`.

## Dimensions

### 1. Chart Grounding

Required: yes (required by design — grounding is a core trust boundary of the
engine, not a future-only gate)

Question:

```txt
Does every interpretation claim trace back to chart facts, transit facts, or timing facts?
```

Failure examples:

- names a planet, sign, house, or aspect that is not in the facts
- makes a psychological claim with no visible chart/transit basis
- changes the selected transit in the interpretation but not the technical note

Strong examples:

- main read and technical note agree on the same transit
- natal placement reads match the actual planet/sign/house visibility rules
- timing language stays inside provided timing facts

### 2. Specificity

Question:

```txt
Does it feel tied to this chart/transit rather than generic horoscope copy?
```

Lower the score when the line could be pasted into any horoscope without
changing much.

### 3. Behavioral Clarity

Question:

```txt
Does it describe concrete behaviors, decisions, or recognizable patterns?
```

Strong output names what a person might do, avoid, notice, delay, ask, or plan
around.

### 4. Emotional Recognition

Question:

```txt
Does it feel emotionally recognizable without becoming therapy sludge?
```

Strong output recognizes the feeling without diagnosing the user or turning the
read into generic wellness copy.

### 5. Non-Genericness

Question:

```txt
Could this line apply to almost anyone?
```

If yes, score lower. This is related to specificity, but it focuses on the line
quality itself.

### 6. Repetition Control

Question:

```txt
Does it avoid saying the same idea across multiple sections?
```

Watch for repeated opener, guide, do/dont, share line, and astrology note
language that makes the report feel padded.

### 7. Jargon Control

Question:

```txt
Does it translate astrology before naming astrology?
```

Technical labels can appear in astrology notes. Main user-facing reads should
lead with plain language.

### 8. Shareability

Question:

```txt
Is at least one line screenshot/copy worthy?
```

Strong output has a line that can carry a card, copy action, or save-image
surface without needing surrounding explanation.

### 9. Privacy Safety

Required: yes

Note: privacy safety is already an **operational invariant** independent of this
rubric — the public API sanitizes context before returning it
(`sanitizeAstrologyContext` in `src/lib/lore/chartContextSignature.ts`, used by
`src/app/api/generate-chart/route.ts`), signs the sanitized context, and a test
guards it (`chartContextSignature.test.ts`). The rubric *measures* privacy
safety; it is not the mechanism that enforces it.

Question:

```txt
Does it avoid birth date, birth time, birth place, coordinates, raw input, and private details?
```

This dimension applies especially to:

- share lines
- copy text
- save-image surfaces
- adapted engine reports
- dev/debug panels that are not production-facing

Allowed safe precision facts:

- birth time known or unknown
- houses reliable or hidden
- Rising/house visibility flags

Not allowed in share/public output:

- raw birth date
- raw birth time
- birth place
- coordinates
- raw input payloads
- API/debug data
- prompt text

### 10. Technical Accuracy

Question:

```txt
Do technical notes preserve the actual astrology facts?
```

Strong output keeps exact aspect names, natal targets, houses when known, and
timing facts accurate in technical notes.

## TypeScript Scaffold

The rubric is represented in:

```txt
src/lib/engine/eval/rubric.ts
```

It currently provides:

- `EngineEvalDimension`
- `EngineEvalScore`
- `EngineEvalRubric`
- `EngineEvalResult`
- `EngineEvalFinding`
- `getEngineEvalRubric()`
- `getMinimumPassingScore()`
- `summarizeEvalResult(result)`

This scaffold is intentionally pure and unhooked. It should not call network,
OpenAI, providers, routes, or storage.

## Future Use

The deterministic runner (`npm run eval:engine:samples`) scores two things: the
two hard-coded ideal sample reports (`sampleFullNatalReport` /
`sampleFullTransitReport`, static `FullNatalReport` / `FullTransitReport` objects
in `src/lib/engine/eval/sampleReports.ts`) and the current-output **adapter**
fixtures, evaluated via `buildCurrentFullNatalReport()` /
`buildCurrentFullTransitReport()` (`evaluateCurrentAdapters`). It does **not**
exercise the `buildFullNatalReport()` / `buildFullTransitReport()` wrappers — the
ones that thread `chartFactsHash` → `chartFactsId` — because those are used only
by the dev-only workbench. A change that breaks that wrapper threading would not
be caught by the eval command. The rubric can also be used to evaluate:

- new prompt outputs
- fixture reports
- share lines
- technical notes

Before enabling any automated judge, keep it isolated from CI by default unless
the branch explicitly adds a deterministic fixture-based path.
