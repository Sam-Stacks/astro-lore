# Astro Lore

Personal transit astrology, but the read sounds like you.

Real astrology facts go in. A specific, behavior-first chapter comes out. No vague horoscope filler, no fantasy lore, no daily sun-sign feed.

## Architecture

```
Astrology provider (mock | externalApi | skyfield)
        ↓
Transit ranking + birth-time precision normalization
        ↓
Astro Lore output engine (OpenAI Structured Outputs)
        ↓
Banned-phrase scan + anti-hallucination fact guard
        ↓
UI report (card hierarchy + share card + collapsible Astrology Facts panel)
```

The LLM **never invents astrology**. It only interprets the typed `AstrologyContext` the provider hands it. Every report is checked against the active `RankedTransit` before it ships.

## Docs

- [Production baseline](./docs/production-baseline.md)
- [Privacy/data policy](./docs/privacy-data-policy.md)

## Run locally

```bash
npm install
cp .env.local.example .env.local   # fill in OPENAI_API_KEY (or leave blank to see fallback mode)
npm run dev
# http://localhost:3000
```

Submit the birth form. With the default `ASTROLOGY_PROVIDER=mock`, you'll get one of three pre-built transits picked deterministically from your name + birth date.

## Environment variables

See [.env.local.example](./.env.local.example) for the full list. All keys are server-side only — the browser never touches them.

- `OPENAI_API_KEY` — required for LLM reports. Leave blank to force `fallbackReport` (still uses real workbook voice).
- `OPENAI_MODEL` — defaults to `gpt-4o-mini`. Must be a **Chat Completions** model your account can call and that supports **Structured Outputs** (JSON Schema). If the dev log shows `404 The model ... does not exist`, the ID is wrong or your org does not have access — pick a model from the [OpenAI models list](https://platform.openai.com/docs/models) (for example `gpt-4o-mini`).
- `CHART_CONTEXT_SECRET` — required in production to sign sanitized chart context between the chart-first and Today requests. Local/dev/test use a fallback when this is blank.
- `ASTROLOGY_PROVIDER` — `mock` (default), `externalApi`, or `skyfield` (real ephemeris via Python; preferred when you have keys and Python set up).
- `ASTROLOGY_API_KEY`, `ASTROLOGY_API_BASE_URL` — required when `ASTROLOGY_PROVIDER=externalApi` (AstroAPI Cloud: set base URL to `https://api.astroapi.cloud` unless you use a custom gateway). Requests use header `X-Api-Key`.
- `GEOAPIFY_API_KEY`, `GOOGLE_TIMEZONE_API_KEY` — **required** for `externalApi` (stub geocode `0,0` / UTC timezone are rejected so we never silently mis-locate a chart).

On hosted services, put these in runtime environment variables or Secrets, not in the codebase.

## When you still see the Fallback badge

The LLM path can fail for env, model access, or guard rejections — the UI will still render the deterministic fallback.

1. **Server logs** — every `POST /api/generate-report` emits a single JSON line prefixed with `[generate-report]` (no API key material; error text is redacted/truncated).
2. **Response headers** (DevTools → Network → the request → Headers) — safe, non-secret hints:
   - `x-astro-lore-has-openai-key` — `1` or `0`
   - `x-astro-lore-openai-model` — resolved model id
   - `x-astro-lore-astrology-provider` — e.g. `mock`
   - `x-astro-lore-fallback-reason` — `none` | `missing_openai_api_key` | `openai_call_threw` | `guard_checks_exhausted`
   - On OpenAI throw: `x-astro-lore-openai-error-class` — e.g. `openai_api_error_auth`, `openai_api_error_model`, …
   - On guard exhaustion: `x-astro-lore-last-guard` — `banned` or `fact`

If `fallback-reason` is `missing_openai_api_key`, the deployed host does not have `OPENAI_API_KEY` in its runtime environment. If it is `openai_call_threw`, read `openai-error-class` and the server log line. If it is `guard_checks_exhausted`, the model output failed the style or fact guard twice — check the log `reminderPreview` and `last-guard`.

## Switching from mock to AstroAPI Cloud (`externalApi`)

Set `ASTROLOGY_PROVIDER=externalApi` plus the env vars above. The adapter in [`src/lib/astro/providers/externalApiProvider.ts`](src/lib/astro/providers/externalApiProvider.ts):

1. Geocodes `birthPlace` and resolves the birth timezone (Geoapify + Google Time Zone API).
2. Calls AstroAPI Cloud `POST /api/calc/natal` (birth + “now” sky) and `POST /api/calc/transit` (date window).
3. Maps JSON into `AstrologyContext` via [`normalizeExternalResponse`](src/lib/astro/providers/externalApiProvider.ts) / `normalizeAstroApiCloudBundle` in [`astroApiCloudNormalize.ts`](src/lib/astro/providers/astroApiCloudNormalize.ts) — ranking, prompts, guards, and UI stay unchanged.

If the provider throws (missing keys, geocode/timezone stubs, HTTP errors, or unparseable payloads), `POST /api/generate-report` returns **502** with `{ error, details, code? }` — there is **no** silent fallback to mock.

The mock provider stays available for local development and smoke tests without vendor keys.

## Skyfield provider (`skyfield`)

Real transit math via [`scripts/skyfield-context.py`](./scripts/skyfield-context.py) (Python + JPL ephemeris). Set:

```bash
pip install -r requirements-skyfield.txt
```

```env
ASTROLOGY_PROVIDER=skyfield
SKYFIELD_EPHEMERIS_DIR=.skyfield-data
OPENAI_API_KEY=...
OPENAI_MODEL=gpt-4o-mini
```

Download ephemeris files (e.g. `de421.bsp`) into `.skyfield-data/` or another local cache — **do not commit** `*.bsp` files. On hosted services, use runtime environment variables or Secrets for the env vars above and keep ephemeris data in `.skyfield-data/` on the machine.

Geocoding/timezone for birth place uses the same Geoapify / Google Time Zone keys as `externalApi` when you submit a place name instead of lat/lon.

## Docker deployment

The production container runs the Next.js standalone server with Python + Skyfield available at runtime. Runtime secrets stay outside the image.

Create a local env file from the sample and fill in secrets:

```bash
cp .env.production.example .env.production
# fill in OPENAI_API_KEY
```

Build and run:

```bash
docker build -t astro-lore .
docker run --env-file .env.production -p 3000:3000 astro-lore
```

The container defaults to:

```env
OPENAI_MODEL=gpt-4o-mini
ASTROLOGY_PROVIDER=skyfield
SKYFIELD_EPHEMERIS_DIR=.skyfield-data
PORT=3000
```

Set `OPENAI_API_KEY` in the host environment or deployment provider secrets. Do not pass secrets as Docker build arguments. The image creates `.skyfield-data/` for Skyfield's runtime ephemeris cache; `*.bsp` files remain ignored by git and excluded from the Docker build context.

For a Docker web service host such as Render, use this image build and set the same runtime environment variables in the service settings:

- `OPENAI_API_KEY`
- `OPENAI_MODEL=gpt-4o-mini`
- `CHART_CONTEXT_SECRET`
- `ASTROLOGY_PROVIDER=skyfield`
- `SKYFIELD_EPHEMERIS_DIR=.skyfield-data`

## Updating the rule pack

The voice / rule pack lives in [`AstroTweets_Generation_Engine_GenZ.xlsx`](./AstroTweets_Generation_Engine_GenZ.xlsx). To regenerate the typed TS modules after editing the workbook:

```bash
python3 scripts/ingest-workbook.py
```

That rewrites every file under `src/lib/data/` plus `src/lib/lore/rulePack.ts`. The script uses only the Python stdlib — no `openpyxl` install required.

Lookup precedence inside [`buildPromptContext.ts`](src/lib/lore/buildPromptContext.ts):

```
comboOverrides[Planet|Sign]   (authored layer — wins when keys match)
  ↓ fallback
planetSignCombos[Planet|Sign] (auto-generated 10×12 baseline)
```

## Guards

Two checks run on every LLM report before it returns:

- [`bannedPhraseCheck`](src/lib/lore/bannedPhraseCheck.ts) — scans for the 10 banned phrases captured from the workbook (`"you may feel"`, `"this is a time to"`, `"lean into"`, `"the universe is asking"`, etc.).
- [`astrologyFactGuard`](src/lib/lore/astrologyFactGuard.ts) — anti-hallucination. Rejects reports that name the wrong planet, aspect, natal target, or that claim houses / rising sign when birth time is unknown.

On either failure the route retries the OpenAI call once with a targeted reminder. A second failure returns the deterministic [`fallbackReport`](src/lib/lore/fallbackReport.ts), which still uses authored voice from the workbook.

## Why the LLM is not allowed to invent astrology

Structured Outputs guarantees the *shape* of the model's response. It does not guarantee the *facts* inside. If we let the model pick the transit, it would happily write a beautiful chapter about a transit that isn't actually happening to the user.

So the provider owns the facts. The model owns the voice. The fact guard enforces the boundary.

## Out of scope (intentionally)

Swiss Ephemeris in-process calculation, chart wheel, 3D visuals, accounts, payments, archives, social sharing, compatibility reports, daily horoscope feed. These can be revisited after the personal-transit core proves out.

## Project layout

```
src/
  app/
    page.tsx                       single-page flow: form → loading → report
    layout.tsx
    api/generate-report/route.ts   server-side pipeline (zod → provider → LLM → guards)
  components/
    BirthForm.tsx                  client form
    ReportView.tsx                 six-section report
    AstrologyFactsPanel.tsx        collapsible raw facts
    PrecisionNotice.tsx            shown when birth time is unknown
    LoadingChapter.tsx             loading state
  lib/
    astro/
      types.ts                     AstrologyContext, RankedTransit, etc.
      rankTransits.ts              scoring heuristic
      normalizeAstrology.ts        precision-aware context shaping
      getAstrologyContext.ts       env-driven provider dispatcher
      providers/
        types.ts                   AstrologyProvider interface
        mockProvider.ts            deterministic fixture-based provider
        externalApiProvider.ts     AstroAPI Cloud adapter
        skyfieldProvider.ts        Python ephemeris adapter
    location/
      geocodeBirthPlace.ts         Geoapify (no-key stub fallback)
      getTimezoneForBirth.ts       Google Time Zone (no-key stub fallback)
    lore/
      types.ts                     AstroLoreReport, AstroTweetAtom
      schemas.ts                   Zod + strict JSON Schema (both kept in lockstep)
      rulePack.ts                  Prompt_Template + OpenAI_Schema doc
      buildPromptContext.ts        prompt assembly + rule-pack precedence
      generateAstroLoreReport.ts   OpenAI Structured Outputs call
      bannedPhraseCheck.ts         style guard
      astrologyFactGuard.ts        anti-hallucination guard
      fallbackReport.ts            deterministic fallback
    data/                          AUTO-GENERATED from the workbook
  fixtures/                        three mock transits
scripts/
  ingest-workbook.py               xlsx → typed TS modules
.cursor/rules/astro-lore.mdc       project guardrails for Cursor
```

## Cursor

The Cursor rule at [`.cursor/rules/astro-lore.mdc`](.cursor/rules/astro-lore.mdc) tells future agent runs about the architecture and guardrails (no Swiss Ephemeris, no client-side keys, no claimed houses without birth time, no inventing astrology). Edit that rule if the contract changes.
