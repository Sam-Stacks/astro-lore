# Chart Facts Contract

This document describes the v1 chart-facts identity layer used by Astro Lore
after the ChartFacts metadata and signed hash work.

It is a contract note, not a behavior change. The standalone app remains the
reference implementation.

## Purpose

Chart facts are the calculation-layer facts produced before interpretation and
presentation. They include sanitized natal facts, current sky facts, ranked
transits, and precision flags.

The chart-facts contract gives those facts a stable identity:

```txt
sanitized chart facts
-> canonical JSON
-> chartFactsHash
-> signed chart context
```

That identity lets the report path prove that a Today report is grounded in the
same chart facts produced by `/api/generate-chart`, without sending raw birth
input back through the client.

## ChartFactsMeta

`AstrologyContext.meta?: ChartFactsMeta` is internal calculation-contract
metadata. It may be present while the provider constructs a context, but it is
omitted from the public and signed chart context.

Current v1 fields:

- `schemaVersion`: currently `1`.
- `provider`: provider label for the chart-facts source.
- `computedAtIso`: ISO timestamp for when the facts were computed.
- `chartFactsHash`: SHA-256 hash of canonical sanitized chart facts.
- `birthTimeKnown`: whether the user supplied reliable birth time.
- `housesReliable`: whether Rising and houses are reliable.
- `ephemerisKernel`: optional ephemeris kernel label.
- `ephemerisKernelSha256`: optional ephemeris kernel hash.
- `skyfieldVersion`: optional Skyfield version label.

`ChartFactsMeta` is not a place for raw user input, prompt content, or provider
debug dumps.

## chartFactsHash

`chartFactsHash` is computed from canonical sanitized chart facts with
deterministic JSON:

- object keys are sorted
- array order is preserved
- `undefined` fields are omitted
- explicit `null` values are preserved
- numbers are normalized to deterministic precision
- private raw-input keys are omitted by default

The hash input is intentionally limited to sanitized chart facts:

- natal facts
- current sky facts
- ranked transits
- `birthTimeKnown`
- `housesReliable`
- `schemaVersion`

The hash is safe to expose because it is a one-way hash of sanitized facts, not
raw birth input. It does not expose raw birth date, birth time, birth place,
coordinates, raw input, prompt JSON, or API keys.

Current implementation homes:

- `src/lib/astro/chartFactsCanonical.ts`
- `src/lib/astro/normalizeAstrology.ts`

## Signed Chart Context

`/api/generate-chart` returns:

- sanitized chart context
- selected transit
- signed chart context
- safe top-level `chartFactsHash`

`/api/generate-report` can accept the signed chart context. A valid signed
context lets the report route reuse the sanitized chart facts and skip provider
work for Today generation.

Verification behavior:

- valid signed context is accepted
- valid signed context skips provider work
- tampered signed payload fails verification
- tampered `chartFactsHash` fails verification
- `context.meta` remains omitted from public and signed chart context
- short-lived legacy signed payloads without `chartFactsHash` are temporarily
  accepted during the transition window

Legacy no-hash support exists only so in-flight chart pages created before the
hash rollout do not fail immediately. New signed payloads should include
`chartFactsHash`.

Current implementation homes:

- `src/lib/lore/chartContextSignature.ts`
- `src/app/api/generate-chart/route.ts`
- `src/app/api/generate-report/route.ts`

## Privacy Boundary

The chart-facts identity layer must not expose:

- raw birth date
- raw birth time
- raw birth place
- coordinates
- raw input
- prompt JSON
- API keys
- full raw provider payloads

Allowed public/signed values are sanitized chart facts, selected transit,
signature envelope data, and `chartFactsHash`.

Precision flags such as `birthTimeKnown` and `housesReliable` are allowed
because they describe reliability, not raw birth input.

## Future Uses

`chartFactsHash` already grounds the **adapter-backed report contracts**: the
full-report builders thread `context.meta.chartFactsHash` into
`InterpretationMeta.chartFactsId` for both `FullNatalReport` and
`FullTransitReport` (see `src/lib/engine/reports/buildFullNatalReport.ts`,
`src/lib/engine/reports/buildFullTransitReport.ts`, and the current-output
adapters). These builders remain non-runtime scaffold used by the dev-only
engine workbench, so this is a contract-layer use today, not yet production
report output.

`chartFactsHash` is the future anchor for:

- report cache keys
- eval fixture stability
- creator/theme output provenance
- auditability
- signed-context hardening

The **adapter-backed report contracts** now home `chartFactsHash` as
`InterpretationMeta.chartFactsId` (bridged from `ChartFactsMeta.chartFactsHash`
by the full-report builders and current-output adapters); future branches may
still decide where it appears in other reusable contracts. Prompt behavior does
not depend on `ChartFactsMeta`. Public UI should not functionally depend on it
either; the one defensive read in `src/components/ReportView.tsx`
(`data.context.meta?.chartFactsHash ?? ""`) resolves to `""` because the
sanitized public context omits `meta`.

## Non-Goals

This contract does not add:

- new provider behavior
- Skyfield math changes
- OpenAI prompt changes
- guard changes
- public UI changes
- new routes
- storage or auth
- creator voice support

It only documents the v1 chart-facts identity boundary now used by the
calculation and signed-context layers.
