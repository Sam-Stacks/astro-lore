# Privacy And Data Policy

This note describes the current Astro Lore live MVP at https://astro-lore.onrender.com. It should be updated before launch if accounts, saved reports, analytics, payments, or any other persistent data collection are added.

## Data Users Enter

Astro Lore asks users for:

- Name
- Birth date
- Birth time
- Birth place
- Output language

The app uses this information to calculate a natal chart, calculate current transits, and generate a personal Astro Lore report.

## What Is Sent To OpenAI

The server sends report-generation context to OpenAI. This can include:

- Normalized astrology context
- Selected transit facts
- Prompt context needed to generate the report

The app does not send API keys to OpenAI as user content. OpenAI and host secrets are server-side only.

## What The Current MVP Does Not Store

The current MVP does not include:

- User accounts
- A permanent birth chart database
- Payment data
- Sale of user birth data

Birth details are used to generate the requested report. Do not add storage of birth data, saved reports, analytics identifiers, or account history without updating this policy first.

## Runtime Logs

The server may log non-secret diagnostics needed to operate the app, such as:

- Astrology provider
- Fallback reason
- Guard type or guard outcome
- Non-secret pipeline status

The server should not log full birth data or API keys. If a diagnostic needs to mention a failure, keep it focused on the provider, guard, or pipeline state rather than the user's submitted birth details.

## Secrets

OpenAI keys, geocoding keys, timezone keys, and host secrets must stay server-side. They should live in local environment files or hosting-provider secret settings, not in the codebase, browser payloads, Docker build args, or public logs.

## User Caution

Do not submit someone else's birth date, birth time, or birth place without their consent.

## Astrology Disclaimer

Astro Lore is for reflection, entertainment, and self-understanding. It is not medical, legal, financial, safety, or crisis advice. Do not use it as a substitute for qualified professional guidance.

## Future Updates

Before adding accounts, saved reports, analytics, payments, sharing features that store data, or any long-term retention of report history, update this policy to explain what is collected, where it is stored, why it is used, and how users can request deletion or correction.
