# Native Natal Switch Readiness

This document records the current evidence for deciding whether
`buildFullNatalReport()` can safely use `buildNativeNatalReport()` internally.
It is a readiness checkpoint and internal switch record, not a public runtime
switch.

## Current State

`buildNativeNatalReport()` exists and builds a deterministic `FullNatalReport`
directly from `AstrologyContext` / natal chart facts.

`buildFullNatalReport()` still defaults to the adapter-backed path:

```txt
buildFullNatalReport()
-> buildCurrentFullNatalReport()
-> FullNatalReport
```

It also exposes an internal, non-public source option for dev/test/eval paths:

```ts
buildFullNatalReport({ context, source: "adapter" });
buildFullNatalReport({ context, source: "native" });
```

Default and explicit adapter mode preserve the existing adapter-backed path.
Explicit native mode delegates to `buildNativeNatalReport()`.

The native path is still unhooked from public runtime:

```txt
AstrologyContext / natal chart facts
-> buildNativeNatalReport()
-> FullNatalReport
```

No public app behavior, UI, provider, Skyfield, prompt, guard, schema, route, or
API response behavior has been changed for native natal output.

## Current Evidence

The current local eval command is:

```bash
npm run eval:engine:samples
```

Current native natal eval result:

```txt
Native natal average: 4.10
Weak dimensions: none
privacySafety: 5
chartGrounding: 4
```

Current native-vs-adapter comparison:

```txt
FullNatalReport compatible: native yes / adapter yes
chartFactsId match: yes
placement count: native 11 / adapter 11
loudHouse count: native 2 / adapter 2
shareLine count: native 1 / adapter 1
safety flags match: yes
style profiles: native astro-engine-native / adapter astro-lore
```

## What Matches

The native natal path is structurally compatible with the adapter-backed natal
path:

- both return `FullNatalReport`
- both preserve `chartFactsId` / `chartFactsHash`
- both include Sun, Moon, and Rising when birth time is known
- both omit Rising and house/loud-house output when birth time is unknown
- both preserve private-birth-data exclusion
- both produce public-safe share lines
- both pass the deterministic eval scaffold without weak dimensions

## What Still Needs Judgment

The switch is structurally plausible, but product judgment is still required
before `buildFullNatalReport()` changes internally:

- native and adapter-backed outputs are not expected to be string-identical
- native tone is more engine-default, while the adapter-backed path still carries
  the current Astro Lore app style
- share-line quality should be judged in the actual Your Chart surface before a
  public switch
- deterministic eval confirms contract safety, not final public voice quality
- the adapter style may still be stronger for Astro Lore UI even if native output
  is engine-clean

## Switch Options

### Option A: Keep Adapter-Backed Path For Now

Keep:

```txt
buildFullNatalReport()
-> buildCurrentFullNatalReport()
```

This is lowest risk and preserves the current reference app exactly, but it
does not exercise the native engine entrypoint through the main builder.

### Option B: Add An Internal Native Flag

Add a non-public/internal option, such as:

```ts
buildFullNatalReport({ source: "adapter" | "native" })
```

or an equivalent test/dev-only flag.

This would allow side-by-side builder verification without changing the public
app by default.

Status: implemented as `source: "adapter" | "native"` for internal callers.

### Option C: Switch Immediately

Change:

```txt
buildFullNatalReport()
-> buildNativeNatalReport()
```

This is not recommended yet. Native is compatible and eval-clean, but the public
Astro Lore voice and share quality still need review before the main builder
uses it by default.

## Recommendation

Prefer Option B.

Native natal is ready for an internal switch path, but not for a blind default
switch. The internal `source` option lets tests and evals exercise the native
path through `buildFullNatalReport()` while the public app continues to use the
adapter-backed output unless explicitly enabled.

## Non-Goals

This checkpoint does not:

- switch public runtime to native natal output
- change Your Chart UI
- change Today
- change provider or Skyfield calculation behavior
- change OpenAI prompts
- change guards
- change schema or public API responses
- add routes
- add storage or auth
- add creator voice work
- add theme work
- add OpenAI or network calls

## Current Decision

`buildFullNatalReport()` remains adapter-backed by default. Native natal is
available only through the internal `source: "native"` option.
