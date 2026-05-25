# Astro Lore Product Model

Astro Lore has two separate report types:

1. Natal Chart Report
2. Transit Report

They can reference each other, but they should not be merged into one page. The natal chart is stable source material. The transit report is the current activation.

## Core Framing

Use this product frame:

```txt
Natal chart = source report
Transit chart = current report
```

Avoid this confused frame:

```txt
one page trying to be both
```

## Natal Chart Report

The Natal Chart Report is the user's stable source material. It answers:

```txt
What is in this chart?
What patterns does it describe?
Where are the main chart objects?
```

This report can use a board or pin layout because the natal chart naturally contains many objects:

- Sun
- Moon
- Rising, when birth time is known
- natal planets
- houses, when birth time is known
- major natal patterns
- relationship, money, home, work, public-life, and private-life themes

Natal pins should be about natal placements, houses, or natal patterns. They should not pretend to be today's generated transit chapter.

For unknown birth time:

- hide Rising
- hide houses
- hide house-emphasis pins
- show a precision note
- still show planet sign placements

## Transit Report

The Transit Report is time-based. It answers:

```txt
What is active right now?
Which natal point is being activated?
How might this show up?
What is the reality check?
What is the next move?
```

The Transit Report should focus on current sky conditions and active transits. It can reference the natal target as context:

```txt
This transit is activating your Moon in Aries.
```

But it should not render the full natal chart board. A single selected transit should not be stretched into many independent-looking pins.

Recommended transit sections:

- selected/current activation
- current sky
- natal target context
- timing
- reality check
- next move
- astrology note
- read-next queue for other active transits
- raw facts collapsed lower on the page

## Relationship Between Reports

The Natal Chart Report is the map.

The Transit Report is the weather moving across the map.

The two report types can link together:

- a transit can point to the natal placement it activates
- a natal placement can list current activations hitting it
- read-next items can open other active transit chapters

They should remain separate concepts:

- Natal position reading: stable chart source material
- Transit activation reading: current chapter based on current sky

## UI Direction

Use separate entry points:

```txt
My Chart
Today's Activations
```

`My Chart` should show the Natal Chart Report.

`Today's Activations` should show the Transit Report.

Do not combine the full natal chart board and the current transit read into one primary surface unless the UI clearly separates them.

## Implementation Guardrails

- Do not call OpenAI once per natal pin in the first version.
- Use deterministic natal placement labels and existing rule-pack data where possible.
- Keep the selected transit report schema stable unless a future change explicitly requires a new report type.
- Keep hard guards unchanged: schema/parse, banned phrase, and astrology fact guard.
- Keep content-quality behavior soft/nonblocking.
- Keep share surfaces private-safe.

## Privacy Guardrails

Do not show or track:

- birth date
- birth time
- birth place
- coordinates
- API keys
- raw prompt/context JSON
- full raw payloads

Shareable transit output should stay public-safe and should not include full natal chart details.

## Anti-Patterns

Avoid:

- one selected transit split into many board pins
- forensic board language for symbolic astrology
- proof/receipt/evidence language as the main product frame
- implying astrology proves what happened socially
- rendering the transit page as a full natal chart report
- rendering the natal page as a generated current-transit chapter
