# Tester Handoff

Production URL: https://astro-lore.onrender.com

Astro Lore turns birth details into two separate views: `My Chart`, a stable natal chart board, and `Today`, a current transit read. My Chart is the default after submit. Today is where the current activation, share card, timing, and transit chapter live.

## What To Try

1. Enter known birth details.
2. Confirm My Chart opens first.
3. Open and close a few My Chart cards with `Read more` and `Close`.
4. Switch to `Today`.
5. Switch back to `My Chart`.
6. Try keyboard tabbing, then ArrowRight / ArrowLeft on the tabs if you can.
7. Try a second report with `I don't know my birth time`.
8. Copy the share text from Today.
9. Check the app on a phone-width screen around 390px.

## What Should Work

- My Chart opens first after submit.
- My Chart and Today behave like tabs.
- Known birth time shows Sun, Moon, Rising, and houses.
- Unknown birth time hides Rising and houses and shows a precision note.
- My Chart cards say `Read more` and `Close`.
- The page should not show `OPEN PIN`.
- The page should not show `Natal Chart Report`.
- Mobile should not scroll sideways at 390px.
- Share text should be short and public-safe.

## What To Report

- Wrong chart placements.
- Today not loading.
- My Chart not opening first.
- Tabs that do not switch.
- Keyboard tab or arrow behavior that feels broken.
- Cards that do not open or close.
- Sideways scrolling on mobile.
- Copy that feels confusing, too generic, or too AI.
- Error or fallback screens.
- Any privacy concern.

## What Not To Send

- Do not send full birth details in screenshots.
- Do not send birth date, birth time, or birth place unless explicitly needed to debug a chart-placement issue.
- Do not send API keys, debug headers, or internal logs unless asked.

## Privacy Check

Share text should not include:

- Birth date.
- Birth time.
- Birth place.
- Coordinates.
- Full natal chart table.

## Known Caveat

An internal `contentQualityWarning` can appear during production smoke. It is nonblocking when `fallback-reason` is `none`, `pipeline` is `openai_ok`, and `report.isFallback` is `false`.
