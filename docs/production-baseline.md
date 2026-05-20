# Production Baseline

## Deployment

- Production URL: https://astro-lore.onrender.com
- Deploy target: Render Docker Web Service
- Current astrology provider: `skyfield`
- Current OpenAI model: `gpt-4o-mini`

## Calculation Architecture

- Skyfield calculates planetary longitudes and transit aspects.
- Astro Lore uses an internal Ascendant calculation for known-birth-time charts.
- Astro Lore assigns Whole Sign houses internally from the rising sign.
- The production runtime has no `flatlib` dependency.
- The production runtime has no Swiss Ephemeris dependency.

## Latest Known Smoke Result

- Provider: `skyfield`
- OpenAI key visible: `1`
- Fallback reason: `none`
- Pipeline: `openai_ok`
- `report.isFallback`: `false`
- Moon: `Aries`
- Rising: `Gemini`
- `housesKnown`: `true`
- Content quality warning may appear and is nonblocking.

## Guard Hierarchy

- `contentQuality` is a soft guard.
- `astrologyFactGuard` remains a hard guard.
- `bannedPhraseCheck` remains a hard guard.
- Schema/parse failures remain hard failures.

## Unknown Birth Time

- Hide rising sign.
- Hide houses.
- Show a precision note.

## Ephemeris And Cache

- Ephemeris files are not committed.
- Skyfield cache uses `.skyfield-data`.

## Backlog

- Privacy/data policy
- Share/screenshot card
- Voice refinement pass 2
- Analytics/logging
- Optional mobile UI polish pass 2
