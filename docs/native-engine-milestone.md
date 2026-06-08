# Native Engine Milestone

This document records the current native report inspection milestone for Astro
Engine. It is a checkpoint, not a public runtime switch.

## Current State

Both native report foundations now exist and can be inspected against the
adapter-backed report paths.

Native paths are internal-only:

- public app behavior remains unchanged
- public UI remains unchanged
- API routes and response behavior remain unchanged
- providers, Skyfield math, OpenAI prompts, guards, and schemas remain unchanged
- `buildFullNatalReport()` remains adapter-backed by default
- `buildFullTransitReport()` remains adapter-backed by default

The native builders are ready for inspection. They are not the public default.

The first internal native-output review after PR #91 is documented in
[`docs/native-output-review-notes.md`](./native-output-review-notes.md). It
keeps the public app adapter-backed, allows native natal to expand
internal/eval-side, and keeps native transit internal until specificity and
depth improve.

## Native Natal Checklist

| Checkpoint | Status |
| --- | --- |
| `buildNativeNatalReport()` foundation exists | complete |
| deterministic native natal eval exists | complete |
| native natal appears in `npm run eval:engine:samples` | complete |
| native-vs-adapter natal comparison appears in the eval CLI | complete |
| `buildFullNatalReport()` has an internal `source` option | complete |
| `/dev/engine` compares adapter-backed vs native natal | complete |

Current native natal eval summary:

```txt
Average score: 4.10
Weak dimensions: none
privacySafety: 5
chartGrounding: 4
```

Current native-vs-adapter natal comparison confirms:

- both paths return `FullNatalReport`
- `chartFactsId` currently matches, but the first native-output review found
  this may be a `null` / `null` match in workbench report meta rather than a
  useful verified hash identity
- placement count matches
- loud-house count matches
- share-line count matches
- safety flags match

## Native Transit Checklist

| Checkpoint | Status |
| --- | --- |
| `buildNativeTransitReport()` foundation exists | complete |
| deterministic native transit eval exists | complete |
| native transit appears in `npm run eval:engine:samples` | complete |
| native-vs-adapter transit comparison appears in the eval CLI | complete |
| `buildFullTransitReport()` has an internal `source` option | complete |
| `/dev/engine` compares adapter-backed vs native transit | complete |

Current native transit eval summary:

```txt
Average score: 4.10
Weak dimensions: none
privacySafety: 5
chartGrounding: 4
```

Current native-vs-adapter transit comparison confirms:

- both paths return `FullTransitReport`
- `chartFactsId` currently matches, but the first native-output review found
  this may be a `null` / `null` match in workbench report meta rather than a
  useful verified hash identity
- `selectedTransitKey` matches
- featured influence label matches
- short-term influence count matches
- long-term influence count matches
- share-line count matches
- safety flags match

## Internal Switches

The full report builders now support internal source selection:

```ts
buildFullNatalReport({ context, source: "adapter" });
buildFullNatalReport({ context, source: "native" });
buildFullTransitReport({ ...args, source: "adapter" });
buildFullTransitReport({ ...args, source: "native" });
```

Default calls still use adapter-backed output:

```ts
buildFullNatalReport({ context });
buildFullTransitReport(args);
```

The internal `source: "native"` path is for dev/test/eval/workbench inspection.
It is not production wiring and does not make native output the public app
default.

## Workbench Inspection

The internal `/dev/engine` workbench now displays:

- adapter-backed `FullNatalReport`
- native `FullNatalReport`
- native-vs-adapter natal comparison
- adapter-backed `FullTransitReport`
- native `FullTransitReport`
- native-vs-adapter transit comparison
- chart facts
- timing headers
- safety/privacy flags

The workbench remains development/test-only and disabled in production. It is
not linked from the public app.

## Eval Status

The local eval command remains:

```bash
npm run eval:engine:samples
```

The command currently reports:

- native natal average `4.10`
- native transit average `4.10`
- native weak dimensions: `none`
- current adapter fixture weak dimensions: `none`

Native eval findings remain informational. They do not make native output a
public default and they do not widen CI behavior.

## Next Decision

The next implementation decision is whether to use `/dev/engine` and the eval
CLI as the comparison surface before any default flip.

Possible next moves:

- keep adapter-backed defaults while expanding internal inspection
- add richer side-by-side qualitative review in `/dev/engine`
- run native paths behind an internal flag in more non-public contexts
- define acceptance criteria for any future default switch

Do not flip public app defaults without a dedicated branch and explicit approval.

## Non-Goals

This milestone does not:

- switch public runtime to native natal output
- switch public runtime to native transit output
- change Your Chart
- change Today
- change public UI
- change provider or Skyfield calculation behavior
- change OpenAI prompts
- change guards
- change schema or public API responses
- add routes
- add storage or auth
- add creator voice work
- add OpenAI or network calls
