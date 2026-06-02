# Astro Engine Baseline

This document captures the current Astro Lore engine/app boundary before any
extraction work. It is a baseline snapshot, not a refactor.

**Status update (post-baseline):** the foundation work originally mapped in
**Next Branch Map** below has since been implemented. The engine now has an
*implemented foundation* — the report contracts, current-output adapters, the
dev-only workbench, the deterministic eval CLI, the ChartFacts hash/signature,
and the report builder scaffolds. What remains are *future generation phases*:
native `FullNatalReport` / `FullTransitReport` generation, the theme-adapter
split, and creator voice. Sections below that still say "future" should be read
against this distinction.

Astro Lore is currently the standalone reference app. The emerging product
boundary is:

```txt
Astro Engine = reusable astrology interpretation engine
Astro Lore = first reference app / first skin built on top of the engine
```

Core rule:

```txt
The theme should consume the engine.
The theme should not define the engine.
```

## Current Product State

Astro Lore is a live standalone web app at `astro-lore.onrender.com`.

Current app stack:

- Next.js / React / TypeScript
- Skyfield Python provider for chart and transit calculations
- OpenAI Structured Outputs for report generation
- Render production deployment
- GitHub Actions CI

Current public surfaces:

- entry form
- Your Chart
- Today
- Copy
- Save image
- share card
- Astrology note

Current product behavior:

- Your Chart is the default post-submit view.
- Your Chart renders first from chart/provider data.
- Today loads after Your Chart through the signed chart context path.
- Signed Today report generation skips provider work.
- Unknown birth time hides Rising and houses.
- Copy and Save image are intended to stay private-safe.

Recent confirmed production posture:

- entry copy starts with `Start with your birth sky`
- no `Output language` field is shown
- no `Birth city / place` label is shown
- Your Chart is hook-first and less label-heavy
- Today is compressed into a morning-guide style
- chart load is roughly 4 to 7 seconds
- Today OpenAI/report generation can still take 20 to 60 seconds

## Current Layers

Astro Lore already behaves like a layered system, even though the engine is not
fully separated yet.

Current layers:

- calculation layer
- interpretation/report layer
- style/voice layer
- presentation layer
- reliability/privacy layer

The next engine work should make these boundaries visible and testable before
moving files or introducing new abstractions.

## Calculation Layer

Likely current home:

- `src/lib/astro/`
- `src/lib/location/`
- `scripts/skyfield-context.py`

Current responsibilities:

- birth input normalization
- birth location resolution
- timezone lookup
- Skyfield provider execution
- natal placements
- houses and Rising when birth time is known
- current sky calculations
- transit candidate generation
- ranked transits
- timing windows
- provider timing diagnostics
- signed chart context support
- progressive chart loading support

The v1 chart-facts contract is documented in
[`docs/chart-facts-contract.md`](./chart-facts-contract.md). It defines the
safe `ChartFactsMeta` fields, the canonical `chartFactsHash`, and how the
signed chart-context flow binds Today report generation to sanitized chart
facts without exposing raw birth input.

Important current files:

- `src/lib/astro/getAstrologyContext.ts`
- `src/lib/astro/normalizeAstrology.ts`
- `src/lib/astro/chartFactsCanonical.ts`
- `src/lib/astro/rankTransits.ts` (scores/ranks candidate transits and carries forward attached timing windows; does not generate candidates — candidate generation lives in `scripts/skyfield-context.py`, `src/lib/astro/skyfield/normalizeSkyfieldContext.ts`, and `src/lib/astro/providers/astroApiCloudNormalize.ts`)
- `src/lib/astro/providers/skyfieldProvider.ts`
- `src/lib/astro/providers/runSkyfieldPython.ts`
- `src/lib/astro/skyfield/normalizeSkyfieldContext.ts`
- `src/lib/lore/chartContextSignature.ts`
- `src/app/api/generate-chart/route.ts`

This layer should answer:

```txt
What are the chart facts?
What is active in the current sky?
Which transits are most relevant?
What timing window is attached to each visible transit?
```

This layer should not decide:

- card layout
- visual theme
- share preview styling
- creator voice
- Today guide hierarchy
- Your Chart card hierarchy

## Interpretation And Report Layer

Likely current home:

- `src/lib/lore/`
- `src/app/api/generate-report/route.ts`

Current responsibilities:

- build prompt context
- call OpenAI Structured Outputs
- parse generated reports
- generate fallback reports
- derive deterministic natal pins
- derive Today sections
- check headline and body voice
- check banned phrases
- check repetition
- check content quality
- check astrology fact grounding
- shape display language for generated output

Important current files:

- `src/lib/lore/generateAstroLoreReport.ts`
- `src/lib/lore/buildPromptContext.ts`
- `src/lib/lore/parseAstroLoreReport.ts`
- `src/lib/lore/fallbackReport.ts`
- `src/lib/lore/deriveNatalPins.ts`
- `src/lib/lore/deriveLorePins.ts`
- `src/lib/lore/astrologyFactGuard.ts`
- `src/lib/lore/bannedPhraseCheck.ts`
- `src/lib/lore/contentQualityCheck.ts`
- `src/lib/lore/schemas.ts`
- `src/lib/lore/types.ts`
- `src/app/api/generate-report/route.ts`

Current output shape is still Astro Lore app-shaped. Future engine work should
separate reusable report contracts from the Astro Lore presentation.

Report contracts (now implemented as **adapter-backed report contracts** in
`src/lib/engine` — the contracts and builders exist; the builders delegate to
the current output adapters; native generation remains a future generation
phase):

- `FullNatalReport`
- `FullTransitReport`
- `ShareLine`
- `TechnicalNote`
- `InterpretationMeta`

The interpretation layer should answer:

```txt
What does this natal chart say?
What does this current transit weather support?
What should the user use today for?
What should the user avoid forcing?
What can be shared safely?
What technical source notes support the read?
```

It should not decide whether the answer appears as:

- a Comet card
- a Today morning-guide card
- a future creator app
- a newsletter block
- a social post

## Style And Voice Layer

Likely current home:

- `src/lib/lore/voiceArtifactRules.ts`
- `src/lib/data/bannedPhrases.ts`
- `src/lib/data/comboOverrides.ts`
- `src/lib/data/planetPersonas.ts`
- `src/lib/data/planetSignCombos.ts`
- `src/lib/data/signVibes.ts`
- `src/lib/data/houseZones.ts`
- `src/lib/data/aspectDrama.ts`
- `src/lib/lore/displayLanguage.ts`
- `src/lib/lore/transitDisplay.ts`

Current responsibilities:

- Astro Lore voice
- banned phrase rules
- product language rules
- deterministic placement copy
- aspect language translation
- share-safe phrasing
- user-facing labels

Future target home:

- `src/lib/style-profiles/`

Future style profile responsibilities:

- default Astro Lore voice
- approved future creator voices
- approved phrases
- banned phrases
- metaphor set
- sentence rhythm
- directness level
- example translations

Important guardrail:

Future creator voice profiles require opt-in, authorized source material, and
creator approval.

Do not:

- scrape creator content
- clone creators without permission
- imply endorsement
- use private or unauthorized material as a voice source

The style layer may translate an engine output. It should not change:

- chart facts
- transit ranking
- timing windows
- unknown-birth-time rules
- privacy rules
- guard behavior

## Presentation Layer

Current homes:

- `src/app/`
- `src/components/`
- `src/app/globals.css`

Current responsibilities:

- entry form
- progressive loading UI
- ReportView shell
- Your Chart
- Today
- Copy
- Save image
- share card
- Astrology note
- Comet visual styling
- mobile layout
- cards, sections, and modules

Important current files:

- `src/app/page.tsx`
- `src/components/BirthForm.tsx`
- `src/components/ReportView.tsx`
- `src/components/MyChartBoard.tsx`
- `src/components/LoreBoard.tsx`
- `src/components/ShareChapterCard.tsx`
- `src/components/AstrologyFactsPanel.tsx`
- `src/components/NatalSourcePanel.tsx`
- `src/components/TimingSummary.tsx`
- `src/components/PrecisionNotice.tsx`

Presentation should display output. Presentation should not invent
interpretation meaning.

Astro Lore-specific presentation choices include:

- Your Chart as the default tab
- Today as a morning guide
- Comet/Y2K visual styling
- hook-first placement cards
- Copy and Save image footer actions
- mobile-first layout
- share preview styling

These are valid for Astro Lore. They should not become requirements for every
future app that consumes the engine.

## Reliability And Privacy Layer

Current homes:

- `src/app/api/generate-chart/route.ts`
- `src/app/api/generate-report/route.ts`
- `src/app/api/analytics/route.ts`
- `src/lib/lore/chartContextSignature.ts`
- `src/lib/analytics/trackEvent.ts`
- guard files in `src/lib/lore/`

Current responsibilities:

- signed chart context
- progressive loading split
- provider skip for signed Today report generation
- timing headers
- fallback reasons
- guard status logging
- privacy-safe analytics
- private-field exclusion from chart/report responses
- private-field exclusion from Copy and Save image outputs

Privacy rules:

- do not expose birth date
- do not expose birth time
- do not expose birth place
- do not expose coordinates
- do not expose raw prompt context
- do not expose API keys
- do not expose full raw provider payloads
- do not include private birth data in analytics payloads
- do not include private birth data in copied or exported share content

Current signed-context expectation:

- `/api/generate-chart` returns sanitized chart context and a signature
- signed `/api/generate-report` uses that context
- signed `/api/generate-report` skips provider work
- provider timing for signed Today should be `0` or omitted

## Current Engine Outputs

Current output is not yet organized around reusable engine contracts. The app
still blends calculation, interpretation, style, and presentation concerns in
places.

Current reusable pieces already exist:

- normalized astrology context
- selected transit
- ranked transits
- natal pins
- lore pins
- generated Astro Lore report
- deterministic breakdowns
- timing summaries
- share-safe copy helpers

Future engine work should preserve current behavior while making these outputs
more explicit.

## Target Engine Outputs

These are **adapter-backed report contracts**: the `FullNatalReport` and
`FullTransitReport` TypeScript contracts and the `buildFullNatalReport()` /
`buildFullTransitReport()` builders exist today and are stable engine
entrypoints, but the builders currently delegate to the current output adapters
rather than generating natively. Native report generation remains a future
generation phase.

The `FullNatalReport` contract includes:

- `identitySynthesis`
- `bigThreeSynthesis`
- `sunRead`
- `moonRead`
- `risingRead`, when birth time is known
- `personalPlanetReads`
- `outerPlanetReads`
- `loudHouseReads`
- `chartPatterns`
- `chartTensions`
- `shareLines`
- `technicalSourceNotes`
- `safetyFlags` (privacy state is expressed inside it via `privateBirthDataExcluded`)

The `FullTransitReport` contract includes:

- `dailyGuide`
- `verbHeadline`
- `coreQuestion`
- `do`
- `dont`
- `watchFor`
- `feltTiming`
- `featuredInfluence`
- `shortTermInfluences`
- `longTermInfluences`
- `whyThisIsHappening`
- `astrologyNote`
- `shareLines`
- `technicalSourceNotes`

These contracts are theme-agnostic by design. Astro Lore can render them
with Comet cards, but another app should be able to render the same contracts
with its own theme.

## Golden Fixture Plan

Golden fixtures should protect current behavior before extraction work begins.

Fixture data must be fictional or synthetic. Do not use real private user birth
data.

Planned fixture cases:

1. Known birth time
   - includes Rising
   - includes houses
   - includes loud house cards
   - tests full chart precision path

2. Unknown birth time
   - hides Rising
   - hides houses
   - hides house emphasis
   - still shows planet sign placements

3. Retrograde-heavy chart
   - exercises retrograde display
   - exercises technical notes
   - checks that retrograde flags do not leak into awkward user-facing copy

4. Outer-planet headline
   - exercises long-term transit ranking
   - exercises felt timing labels
   - checks long-term section behavior

5. Moon or fast-transit case
   - exercises short-term section behavior
   - checks fast transit timing
   - confirms Today can distinguish short-term weather from long-term weather

The initial fixture format was documentation-only. This is now **implemented
foundation**: a dev-only engine workbench (`src/app/dev/engine/`) and a
deterministic eval CLI (`npm run eval:engine:samples`, `src/lib/engine/eval/`)
exist, and current-output adapter fixtures are scored. The planned fixture
*cases* above remain the intended coverage.

## Baseline Smoke Checklist

Use this checklist after engine-adjacent changes:

```txt
GET /: 200
/api/generate-chart: 200
signed /api/generate-report: 200
provider-ms for signed Today: 0 or omitted
fallback-reason: none when successful
pipeline: openai_ok when successful
report.isFallback: false when successful
```

Also confirm:

- Your Chart still defaults
- Today still renders
- unknown birth time hides Rising and houses
- Copy remains visible
- Save image remains visible
- Copy output is private-safe
- Save image output is private-safe
- no birth date/time/place/coordinates in chart response
- no birth date/time/place/coordinates in copied or exported content
- 390px mobile has no horizontal overflow after UI-adjacent changes

## Next Branch Map

**Status:** the four branches below are now **implemented foundation** (merged).
They are kept here as the historical map. What remains are **future generation
phases** — see "Future Generation Phases" at the end of this section.

### 1. `codex/engine-report-contracts` — implemented foundation

Add TypeScript contracts only:

- `FullNatalReport`
- `FullTransitReport`
- `ShareLine`
- `TechnicalNote`
- `InterpretationMeta`

No UI behavior change.

### 2. `codex/current-output-adapters` — implemented foundation

Map current existing outputs into the new contracts.

No user-facing behavior change.

### 3. `codex/engine-workbench` — implemented foundation

Add an internal dev-only surface to inspect:

- chart facts
- ranked transits
- report sections
- guards
- timings

The workbench should be private/dev-only and intentionally plain.

### 4. `codex/eval-rubric-runner` — implemented foundation

Evaluate outputs for:

- chart grounding
- specificity
- behavioral clarity
- emotional recognizability
- non-genericness
- repetition
- privacy safety
- shareability

## Future Generation Phases

These remain future work, not part of the implemented foundation:

- native `FullNatalReport` / `FullTransitReport` generation (the builders
  currently delegate to the current output adapters; they are not native
  generated report engines yet)
- the theme-adapter split (`src/lib/style-profiles/`)
- creator voice

## Non-Goals

This baseline does not start:

- UI redesign
- provider changes
- Skyfield math changes
- OpenAI prompt changes
- guard changes
- schema changes
- data-flow changes
- ChatGPT app work
- MCP work
- Apps SDK work
- atoms architecture
- registry architecture
- composer architecture
- creator dashboard
- multi-tenant system
- auth
- payments
- storage
- Supabase
- scraping
- creator cloning
- a new repo

## Working Rule

The current Comet/Astro Lore app remains the reference implementation.

The goal of the next engine branches is to make the reusable engine visible,
testable, and separable without losing the current live app.
