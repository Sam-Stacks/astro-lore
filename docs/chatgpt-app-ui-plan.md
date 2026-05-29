# Astro Lore ChatGPT App UI Plan

This note is for a future ChatGPT App / MCP app version of Astro Lore. It does
not change the standalone app at `astro-lore.onrender.com`.

## Decision

Do not try to fit the full Astro Lore app into a ChatGPT inline card.

The standalone app can keep the full expressive Comet/Y2K product surface. A
ChatGPT app should use a smaller display-mode mapping:

- Standalone app: full Astro Lore experience.
- ChatGPT inline card: one compact Today guide.
- ChatGPT fullscreen view: Your Chart, Today details, card export, and deeper
  exploration.

## Inline Card

Inline mode should show only the strongest, most immediately useful moment from
Today.

Example structure:

```txt
Today

Pause before you send it.

Do:
- Sleep on it.
- Ask one clear question.

Don't:
- Send the paragraph.
- Build a whole read from one late reply.

[Save image] [Open full view]
```

Inline rules:

- Keep the card lightweight and single-purpose.
- Use one verb headline.
- Show Do / Don't guidance.
- Include one felt timing line only when useful.
- Limit primary actions to two:
  - Save image
  - Open full view
- Avoid tabs.
- Avoid nested scrolling.
- Avoid raw chart data.
- Avoid long placement boards.
- Avoid multiple share/export surfaces.
- Avoid heavy Comet styling that fights ChatGPT native UI.

## Fullscreen View

Fullscreen mode can hold the richer Astro Lore experience:

- Your Chart
- Today details
- Short-term and Long-term transits
- Astrology note
- Placement cards
- Loud house cards
- Save image
- Copy

Fullscreen should preserve Astro Lore's voice and visual identity while adapting
interaction patterns to ChatGPT's display-mode guidance.

## Language

Use normal product language:

- cards
- sections
- modules
- Your Chart cards
- Today guide cards
- Share cards
- Astrology note

Do not introduce "atoms" as product or architecture language.

Do not create:

- `lore-atoms`
- atom registry
- atom composer
- AI-selected JSX
- MCP composition layer

## Product Boundary

The current standalone app roadmap remains separate:

- Today guide compression
- Your Chart polish
- Save image
- loading and performance
- tester feedback

The future ChatGPT app roadmap is:

- Inline: compact Today guide teaser.
- Fullscreen: full Astro Lore app surface.

Source reference: OpenAI Apps SDK UI guidelines:
https://developers.openai.com/apps-sdk/concepts/ui-guidelines
