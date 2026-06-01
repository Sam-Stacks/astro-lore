# Astro Engine Eval Baseline

Baseline generated: 2026-05-31

Baseline commit: `c2d58e5` (`Merge pull request #64 from Sam-Stacks/codex/eval-findings-report`)

Command:

```bash
npm run eval:engine:samples
```

## Purpose

This is the first committed baseline for the deterministic Astro Engine eval runner. It records how the current adapter-shaped outputs score before prompt, schema, or interpretation improvements begin.

Current adapter fixture findings are informational only. They do not fail CI yet. Use this document as a comparison point for future engine-output work.

Update this baseline only when an intentional engine-output improvement lands.

## Ideal Sample Reports

| Report | Status | Average | Weak dimensions |
| --- | --- | ---: | --- |
| FullNatalReport sample | PASS | 3.90 | none |
| FullTransitReport sample | PASS | 4.10 | none |

The ideal sample reports pass all required eval dimensions and establish the current target shape for local deterministic scoring.

## Current Adapter Fixtures

| Fixture | Report | Status | Average | Weak dimensions |
| --- | --- | --- | ---: | --- |
| Known birth time | natal | INFO | 3.90 | repetitionControl |
| Known birth time | transit | INFO | 3.70 | repetitionControl, jargonControl |
| Unknown birth time | natal | INFO | 3.90 | repetitionControl |
| Unknown birth time | transit | INFO | 3.70 | repetitionControl, jargonControl |
| Long-term transit | natal | INFO | 3.90 | repetitionControl |
| Long-term transit | transit | INFO | 3.90 | repetitionControl |

`INFO` means the fixture is scored and reported, but weak dimensions do not make the command fail.

## Top Findings By Dimension

### repetitionControl

All current adapter fixtures show repeated user-facing lines somewhere in the adapted output. This is the broadest current weakness.

Affected fixture outputs:

- Known birth time natal
- Known birth time transit
- Unknown birth time natal
- Unknown birth time transit
- Long-term transit natal
- Long-term transit transit

Expected improvement direction:

- Reduce exact reuse between hooks, share lines, placement reads, and guide sections.
- Keep the best visible line, then use nearby sections to add a different angle instead of repeating the same idea.

### jargonControl

Current transit adapter fixtures still expose technical astrology language in normal user-facing lines.

Affected fixture outputs:

- Known birth time transit
- Unknown birth time transit

Expected improvement direction:

- Keep technical terms in `Astrology note` and technical source notes.
- Keep main guide and normal transit cards in translated plain language.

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

- repetitionControl improved for current adapter fixtures
- jargonControl improved for transit fixtures
- shareability improved without weakening privacySafety
- technicalAccuracy remained acceptable or improved

Do not tighten current adapter fixture findings into CI failures until the engine has had at least one intentional output-quality improvement pass.
