# "While you were away": a long list scrolls inside the box
Status: plan approved

## Question this feature answers
Can a player always get back to the station, even when "While you were away" holds 100 lines?

Today the box (`#away`) grows with its list. After a long absence (up to 100 lines, `game/clock.js`), it is taller than the screen. `#away` centers it with `display: grid; place-items: center`, so the extra height goes out of the screen at the top and at the bottom, and the "Back to the station" button cannot be reached. The player is stuck on this box.

## What the player can do
- Read every line of "While you were away", however many there are, by scrolling the list.
- Always see and tap "Back to the station", without scrolling.

## Rules and numbers
Screen only. No new order, no change to `rules.js`, `replay.js` or `game/clock.js`, no change to `EXPECTED`. Safe while a real game is running.

- The box (`#away>div`) is never taller than the space inside `#away` (the screen minus its padding: 60 px top, 40 px bottom).
- The title "While you were away" stays at the top of the box, always visible.
- The button "Back to the station" stays at the bottom of the box, always visible.
- Only the list (`#awayL`) scrolls, when it does not fit between them.
- A short list looks as it does today: a small box, centered, no scroll bar.
- The wheel or a finger on the list scrolls the list, not the 3D map behind it.
- Only the button closes the box, as today.
- The box is limited by the space `#away` really has on screen (not by `vh`), so a phone's address bar cannot hide the button.
- `#away` itself no longer scrolls: only one scroll bar, on the list. At the end of the list, the scroll does not pass on to what is behind (`overscroll-behavior: contain`, as the other panels).
- When new lines arrive while the box is open, the list keeps the player's place; the new lines are added at the bottom.
- `#away` stays above `#end` (same `z-index`, `#away` later in `game.html`). Do not reorder them.

## Examples
1. **Short list, computer.** 3 lines ("Arnaud 1 is home with 10 data.", …). The box is centered as today, no scroll bar, the button right under the third line.
2. **Long list, computer.** Screen 1724 × 1350 (the bug screenshot). 13 lines, then 13 + more. The title is at the top of the box, the button at the bottom, both on screen. The list scrolls to the last line "Heron waited 24 h for orders and is coming home with 1 data."
3. **100 lines, computer.** The rules kept the 100 newest, so the first line is "…and earlier events". The title and the button are on screen. Scrolling the list reaches the first and the last line. A tap on the button closes the box.
4. **100 lines, phone.** Screen 390 × 844. Same as example 3: title and button visible, list scrolls with a finger, the map behind does not move or zoom.
5. **Short screen.** Computer window 1200 × 500, 30 lines. The title and the button are still visible, the list is short and scrolls.
6. **New lines arrive while the box is open.** 40 lines, the player has scrolled to line 20. A tab comes back with 5 more lines: the list now has 45 lines, line 20 is still where it was on screen, the 5 new lines are at the bottom, the button stays visible.
7. **Above the end screen.** The game ends during the absence, 40 lines. The box shows above the end screen, as today; "New game" cannot be tapped while the box is open. The button closes it and the end screen is there.
8. **Phone with the browser bar.** Visible area 390 × 700, 100 lines: title and button visible without scrolling the page.
9. **Landscape phone.** 844 × 390, 100 lines: about 3 lines visible at once, the list scrolls, title and button visible. Accepted as it is.
10. **The page loads.** `game.html?test=fast` on a computer and at phone size shows no error in the browser console. `node tests/run.mjs` and `node --test "tests/*.test.mjs"` pass, `EXPECTED` unchanged.

## When things go wrong
- **Absence:** this is the case the fix is for: a long absence gives a long list, the button stays reachable.
- **Collisions, refused orders:** none. No order is added or changed.

## On the screen
Same place, same look as today (dark background over the map, box max 520 px wide, one dark card per line). Only the height of the box is limited, and the list scrolls inside it.

## Out of scope
- Newest line first, or grouping the same lines ("Probe finished" × 6).
- A second way to close (tap outside, ×, Escape key).
- Any change to which lines are written, or to the 100-line limit.

## Decisions
- **The list scrolls inside, title and button fixed** (1A). Why: the button is always at the same place, a player can never be stuck, whatever the length. Refused: the whole box scrolls like a page (1B: with 100 lines, a lot of scrolling to find the button); show only the newest 10 lines (1C: the player loses information).
- **The list keeps the player's place when new lines arrive** (A1). Why: being thrown back to the top while reading is annoying, and it costs one small line. Refused: jump back to the top (A2).
- **Landscape phone: about 3 lines visible is fine** (B1). Why: landscape is rare for this game and the list still scrolls; keeps the fix small. Refused: smaller padding on short screens (B2).
- **Only the button closes the box** (2A). Why: with the button always visible, a second way adds nothing, and the fix stays small. Refused: tap outside (2B: closes by accident before reading), × in the corner (2C).

## Game manager reports
### Spec review (24 Dec 2026)
VERDICT: good with risks
In one sentence: the fix is right and small (title and button fixed, only the list scrolls), and it matches how the box is built. A few cases need a firmer example before coding.

I read the spec, `public/game.html` line 51, the `#away` CSS and `drawAway`/`bindConsole`. I did not run the tests or the bots, because this is a spec review and the change is screen-only.

FINDINGS
1. **Reasoned, phone height.** Example 4 says "390 × 844", but the real risk is the mobile browser bar. If `#away` is sized with `inset: 0` inside a container taller than the visible area, the button can still sit under the address bar. I did not find `100dvh` or `100vh` in the CSS, so the page is not using viewport units. The fix is to cap the box against `#away`'s own height (flex column plus `max-height: 100%`), not against `vh`. Add a test on a real phone, or at least a browser resize to 390 × 700 with the bar showing.
2. **Reasoned, scroll chaining.** The spec says the wheel or a finger on the list must not move the map. `#view` is a sibling canvas, not a parent of `#away`, so events on `#away` do not reach it. `#view` has `touch-action: none` and does not wrap `#away`, so touch scrolling on the list is not blocked. When the list reaches its end, though, the scroll can pass on to `#away` (which has `overflow: auto`) and then to the page. Put `overscroll-behavior: contain` on `#awayL`. Other panels in `panels.css` already use it (lines 115, 377 and 403), so this follows the existing style. Also change `#away` to `overflow: hidden`. The box now fits, so `#away` no longer needs to scroll. Otherwise a tiny screen can show two nested scroll bars.
3. **Reasoned, example 5 is too loose.** On a 1200 × 500 screen, `#away` padding is 60 px top and 40 px bottom, which leaves about 400 px. Title, margins, button and padding take about 130 px, so the list gets about 270 px (roughly 5 lines). That is readable. Keep `min-height: 0` on the list, because without it a flex child will not shrink. Add a very short case (landscape phone, 844 × 390): only about 290 px remain, so the list gets about 160 px, roughly 3 lines. It is still usable, but you may want to reduce the padding on short screens. Say whether that is acceptable.
4. **Reasoned, a missing example for line 6.** Example 6 says new lines are added at the end, but `drawAway` rebuilds the whole list with `put`. That resets the scroll position to the top. A player reading line 40 would be thrown back to the top when a tab comes back. Either keep `scrollTop`, or accept the reset and say so. The smallest fix is to keep the scroll position. The spec does not decide which.
5. **Reasoned, the end screen and the order of layers.** `#away` and `#end` both have `z-index: 3`. `#away` comes later in the HTML, so it is on top, which matches example 7. Good. Keep this rule written in the spec, so nobody reorders the HTML later. Add a check that `#end`'s button cannot be reached while the box is open (the box has to be closed first). Only the box's button closes it, as today. That is fine, because the button is now always visible.

NUMBERS: not applicable (spec review). Rules, `replay.js`, `clock.js` and `EXPECTED` are untouched, so determinism and the balance bots are not affected. The bots do not see this screen, so their numbers say nothing about it.

ASK PLAYERS
1. After a long absence, do you read the whole list, or only the last few lines? (This tells us whether "newest first" or grouping is worth a later spec.)
2. On your phone, can you see "Back to the station" without any scrolling, with the browser bar showing?
3. When you read a long list and new lines arrive, would you be annoyed if the list jumped back to the top?

## Coding plan
Approved 24 Dec 2026. No rule, no order, no replay touched: `ACTIONS` and `EXPECTED` unchanged. `put()` (`game/dom.js`) rewrites the list only when its text changes, so the list is rebuilt only when new lines arrive.

**Slice 1: the box fits on the screen** (CSS, `game/style/panels.css`, `#away`). The box becomes a column (title, list, button), never taller than `#away`. Only the list scrolls (`overflow-y: auto`, `overscroll-behavior: contain`), `#away` no longer scrolls. The grid centering, cause of the bug, is replaced. Check: examples 1, 2, 3, 4, 5, 8, 9. Try: `game.html?test=fast`, send ships and probes, hide the tab 3 minutes, come back.

**Slice 2: the list keeps the player's place** (JS, `drawAway` and the button in `game/ui/console.js`). Keep the list's scroll before it is rebuilt, put it back after. Back to the top when the box closes. Check: examples 6 and 7. Try: long list open, scroll to the middle, hide the tab 30 s, come back.

**Tests.** `replay()` cannot see this fix: both test commands must pass unchanged. CSS checked with a throwaway page (real game CSS, the box, 100 lines) and Chrome screenshots at 1724 × 1350, 390 × 700, 844 × 390. Then by eye in the game, computer and phone.

**Choice that matters most.** The box is limited by the real space of `#away`, not by `vh`: a phone's address bar takes space that `vh` does not see. Not taken: `max-height: calc(100vh - 100px)`.

**Risks.** Safari on iPhone and its address bar: try on a real phone. About 3 lines in landscape, accepted. Out: newest first, grouping, a second way to close.
