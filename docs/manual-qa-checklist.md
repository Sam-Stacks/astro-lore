# Manual QA Checklist

Use this checklist before sharing the live Astro Lore MVP with testers. The goal is to prove the current production flow works without exposing private birth data, secrets, or internal diagnostics.

Production URL: https://astro-lore.onrender.com

## 1. Happy Path, Known Birth Time

1. Open the production URL.
2. Submit a valid name, birth date, birth time, birth place, and output language.
3. Confirm the report loads without the fallback badge.
4. Confirm `My Chart` is the default post-submit view.
5. Confirm the `My Chart` and `Today` controls behave like tabs.
6. Confirm the My Chart cards use `Read more` and `Close` disclosure behavior.
7. Confirm the page does not show `OPEN PIN` or `Natal Chart Report`.
8. Inspect the `POST /api/generate-report` response.

Expected:

- `x-astro-lore-astrology-provider`: `skyfield`
- `x-astro-lore-has-openai-key`: `1`
- `x-astro-lore-openai-model`: `gpt-4o-mini`
- `x-astro-lore-fallback-reason`: `none`
- `x-astro-lore-pipeline`: `openai_ok`
- `report.isFallback`: `false`
- Sun appears in My Chart.
- Moon appears in My Chart.
- Rising appears when birth time is known.
- Houses appear when birth time is known.
- `Read more` opens a card and `Close` collapses it.

## 2. Unknown Birth Time

1. Start a fresh report.
2. Check the unknown-birth-time option.
3. Submit a valid name, birth date, birth place, and output language.
4. Confirm the report loads into My Chart.

Expected:

- Rising sign is hidden.
- House numbers are hidden.
- A precision note appears.
- Share text excludes birth date, birth time, birth place, coordinates, and the full natal table.

## 3. My Chart Tabs And Cards

1. Generate a successful report.
2. Confirm `My Chart` is selected by default.
3. Click the `Today` tab.
4. Click back to `My Chart`.
5. If testing with a keyboard, focus the tabs and use ArrowRight / ArrowLeft.
6. Open and close several My Chart cards.
7. Test at a 390px mobile width.

Expected:

- `My Chart` and `Today` use a real tab-style interaction.
- ArrowRight and ArrowLeft switch tabs when supported.
- My Chart cards open with `Read more`.
- Open cards show `Close`.
- No `OPEN PIN` label appears.
- No `Natal Chart Report` header appears.
- Multiple My Chart cards are visible near the top.
- No horizontal overflow at 390px.
- Body copy remains readable at 390px.
- Unknown birth time still hides rising and houses.

## 4. Today View

1. Generate a successful report.
2. Switch to the `Today` tab.
3. Confirm the transit report renders.
4. Open and close several Today cards.

Expected:

- Today remains a separate current-transit view.
- The selected transit is visible.
- Today cards open and close.
- Raw astrology facts remain collapsed by default.
- Unknown birth time still hides rising and houses.

## 5. Share Card

1. Generate a successful report.
2. Switch to `Today` if the share card is not visible in My Chart.
3. Click the share/copy action.
4. Paste the copied text into a note.

Expected copied text includes:

- Astro Lore branding.
- Chapter title.
- Short summary.
- Selected transit.
- Intensity.
- Production URL.

Expected copied text excludes:

- Birth date.
- Birth time.
- Birth place.
- Coordinates.
- Full natal chart table.
- API headers or debug data.

## 6. Analytics

1. Generate a report.
2. Open at least one card.
3. Copy the share text.
4. Inspect safe logs or `/api/analytics` behavior.

Expected events:

- `report_started`
- `report_succeeded`
- `pin_opened`
- `share_copied`

Analytics payloads must not include:

- Birth date.
- Birth time.
- Birth place.
- Coordinates.
- Name.
- Full report text.
- Natal chart placements.
- Raw selected-transit details beyond approved generic fields.
- Prompt or context JSON.
- API keys or debug secrets.

## 7. Fallback Mode

Use a local or staging environment where the OpenAI key can be intentionally omitted. Do not remove production secrets to test this case.

Expected:

- The app does not crash.
- A readable fallback report appears.
- The fallback state is visible in the response/body diagnostics.
- No API key, stack trace, or internal secret appears in the UI.

## 8. Provider Failure

Use a local or staging environment with intentionally invalid provider configuration. Do not break production environment variables to test this case.

Expected:

- The user sees a friendly astrology-provider failure message.
- The API response uses the provider failure path.
- No API key, host secret, stack trace, or full internal log appears in the UI.
- Logs identify only the safe provider/error category needed for debugging.

## 9. Production Smoke Headers

Run a live smoke after each production deploy.

Expected `GET /`:

- HTTP 200.

Expected `POST /api/generate-report`:

- HTTP 200.
- `x-astro-lore-astrology-provider`: `skyfield`
- `x-astro-lore-has-openai-key`: `1`
- `x-astro-lore-openai-model`: `gpt-4o-mini`
- `x-astro-lore-fallback-reason`: `none`
- `x-astro-lore-pipeline`: `openai_ok`
- `report.isFallback`: `false`

Notes:

- `x-astro-lore-content-quality-warning: 1` is acceptable when `fallback-reason` is `none` and `report.isFallback` is `false`.
- If `fallback-reason` is `guard_checks_exhausted`, inspect the last guard and safe guard headers before changing UI, providers, or deployment.

## 10. Regression Watchlist

Before inviting testers, confirm:

- `aspectMeaning` matches the selected aspect.
- The generated report stays focused on one selected transit.
- No secondary transit leaks into the main chapter.
- `contentQualityWarning` remains nonblocking.
- `bannedPhraseCheck` remains a hard guard for real violations.
- `astrologyFactGuard` remains a hard guard.
- My Chart remains the default post-submit view.
- Today remains a separate transit view.
- My Chart / Today tabs remain keyboard accessible.
- My Chart cards use `Read more` and `Close`, not `OPEN PIN`.
- Unknown birth time hides rising and houses.
- `requirements-skyfield.txt` does not include `flatlib` or `pyswisseph`.
- No ephemeris files such as `*.bsp` are committed.
- No `.skyfield-data` cache files are committed.
- No `.env*`, API keys, or private diagnostic payloads are committed.
