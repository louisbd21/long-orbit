# Top bar: day and hour only
Status: plan approved

## Question this feature answers
Does a calmer top bar make the game feel cleaner without players losing track of each other?

Today the top of the screen shows the time plate ("Day 1 00:00   Next step in 6 min") and, under it, one chip per commander who plays ("Louis 6 3/3 last order 1 min ago", "Mika 0 0/3 last order 13 min ago", "Noa 0 0/3"). After this feature, only "Day 1 00:00" is left.

## What the player can do
- See more of the map: the top of the screen shows only the game day and hour.
- Still see every commander's points, list and rack in the Crew sheet (the "Crew" button), as today.
- Still see their own points and list on the console buttons ("Crew" and "My list"), as today.

## Rules and numbers
Screen only. No new order, no change to `rules.js`, `replay.js` or `game/clock.js` rules, no change to `EXPECTED`.

- The time plate (`#top`) shows `Day <n>` and `<hh>:00`. Same style as today, narrower because the text is shorter.
- "Next step in X min" is gone, on every screen size, also at the end of the game.
- The commanders strip (`#crewStrip`) is gone: names, points, lists and "last order X ago".
- "last order X ago" is shown nowhere. It may come back later in the Crew sheet (see Decisions).
- On phones (560 px wide or less), "Your sector", "Whole system" and the alerts (raid alert, wreck) go back up into the space the strip used. Today the strip pushes them down to 86 px, 82 px and 136 px.
- The small piece of code that measures "last order X ago" (`sinceLastOrder` in `session.js`) stays, so the line can come back easily. Nothing on the screen uses it for now.
- The Crew sheet, the console buttons, the end screen ranking and the raid alert (with its real clock time) stay as they are.

## Examples
Game with seats `{0,1,2}`, Louis on his phone or computer.

1. **Start of a game, computer.** The top shows "Day 1 00:00". No "Next step in…" line, no chips under the plate.
2. **Later in the game.** Game time 14.5 h, game day 1. The top shows "Day 1 14:00", nothing else. The next step comes and the hour changes as it does today.
3. **Louis wants the points.** Louis 6 points, list 3/3. Mika 0, list 0/3. Noa 0, list 0/3. The "Crew" button shows 6 and "My list" shows 3/3. A tap on "Crew" lists Louis 6 points "List 3/3 today, rack …", Mika 0, Noa 0, same as today.
4. **Phone, 390 px wide.** The plate shows "Day 1 00:00". "Your sector" and "Whole system" sit just under the plate, with no empty band where the strip was.
5. **Phone, 390 px wide, raid coming.** The raid alert ("Raiders in 6 h (14:20): …" and the shield button) sits under "Your sector" and "Whole system", with no gap and no overlap.
6. **Two players.** Seats `{0,2}`. The top shows only "Day 1 00:00", same as with three players: nothing tells who plays except the Crew sheet.
7. **Game over.** The plate still shows the last day and hour. The end screen and its ranking are the same as today.
8. **The page loads.** Opening `game.html?test=fast` on a computer and at phone size shows no error in the browser console. `node tests/run.mjs` and `node --test "tests/*.test.mjs"` pass, `EXPECTED` unchanged.

## When things go wrong
- **Absence:** a player back after 8 real hours sees "While you were away", as today. Nothing on the top tells them whether a friend played recently. That is the accepted cost of this change (see Decisions).
- **Collisions, refused orders:** none. No order is added or changed.
- **Raid:** the raid alert still gives the real clock time of the hit ("Raiders in 6 h (14:20)"). It becomes the only real time on screen.

## On the screen
- Computer: the time plate alone at the top centre, narrower.
- Phone: the same plate, then "Your sector" and "Whole system" right under it.

## Out of scope
- "last order X ago" in the Crew sheet: not now.
- An "Offline" mark on the plate when the phone loses the connection (game manager finding 1): backlog, its own small feature. Today "Offline: reconnecting…" shows only in the Crew sheet, and this change does not make that worse.
- Any new look for the plate (smaller, thinner): not now.
- Other polish from `docs/features/ux-polish-map.md` (order card, word list, the "per game day" lines).
- Any rule or number change.

## Decisions
- **Delete the commanders strip, including "last order X ago"** (Louis, 1a). Why: simplify for now; points and lists are already in the Crew sheet. Refused: moving "last order X ago" into the Crew sheet (1b, Claude's recommendation, because it is the only sign a friend is around). It comes back there if friends miss it after the first game.
- **Delete "Next step in X min"** (Louis, 2a). Why: with 10 real minutes a step it is mostly noise, and the game never asks the player to wait for a step. Refused: moving it to the Crew sheet's game line (2b).
- **Own spec, not a part of the UX polish map** (Louis, 3a). Why: small and ready now, while the polish map is paused on the order card. The map gets a line saying the timer is handled here.
- **Plate keeps its style, only narrower** (Louis, 1a). Refused: a smaller, thinner plate, closer to a visual redesign.
- **How we will know it worked** (Louis): the screen feels cleaner on his computer and phone. Added by Claude, accepted: after the first game with friends, ask Mika and Noa "Did you ever wonder if someone else was playing, or when the next step would come?" If yes, bring "last order X ago" back in the Crew sheet.
- **Two more questions after the first game** (game manager, accepted by Louis): "Did you open Crew just to see what the others did?" and "Was there a moment you were not sure your phone was still connected?". The first catches a friend who quietly gave up. The second tells whether the "Offline" mark is needed.
- **"Offline" mark: not in this spec** (Louis, A a). Why: this change does not make being offline harder to see, and the spec stays a pure deletion. It goes to the backlog.

## Game manager reports

### Spec review 1 (23 Dec 2026)
VERDICT: good with risks

In one sentence: it is a safe screen-only cleanup that touches no rule, but it removes the only signs that a friend is around and that this phone is connected, and the spec misses a few layout spots.

FINDINGS (worst first)

1. Reasoned: an offline phone looks the same as a live one. The "Next step in X min" countdown is the only thing on the main screen that moves in real time. The only offline notice, "Offline: reconnecting…", is in `gameInfo` in `sheets.js:93`, and it shows only while the Crew sheet is open. Scene: Mika's phone loses signal on the train. She sees "Day 1 14:00" and plays orders that are not reaching the others. She finds out hours later. This matters more than the missing countdown, because the game is built around orders arriving. Smallest fix: keep a small "Offline" mark on the plate, shown only when `isLive()` is false. It adds no clutter in normal play. Add it to the spec as an example.

2. Reasoned: nobody can tell whether the other two commanders exist or are active. Louis chose this knowingly (decision 1a). Scene: Noa opens the game at 9:00. The Crew sheet says "Mika 0 points, list 0/3", and she cannot tell whether Mika is asleep or has quit. Noa only learns that friends are playing by opening the Crew sheet and comparing numbers by hand. This is the "together" part of the game. The cost is real but small, and the planned question to Mika and Noa is the right check. One gap in the check: the question is worded as "did you wonder", and a player who gave up quietly would answer no. Add "Did you open Crew just to see what the others did?" Cheap fix if it fails: a "last order" line in `mateLine`. `sinceLastOrder` stays in `session.js`, so keep it and do not delete it as dead code.

3. Reasoned: the spec lists the CSS to change, but the phone layout is more tangled than it says.
   - `dash.css` ~line 460 is a block of rules that exist only because of the strip. It moves `#crewStrip` to top 42px, `#where` to 86px and `#sys` to 82px. It also moves `#alerts` lower (the block is cut off in my read). Example 4 names only "Your sector" and "Whole system".
   - The raid alert and `#alerts` are tied to the same offset (118px on a phone). If only `#where` and `#sys` go up, the raid banner could sit with a gap or overlap.
   - `cockpit.css` has `#crewStrip` rules (lines 267-292) and `#top #vNext` (line 74). These are dead after the change.
   - The spec should list `#alerts` and these leftovers, plus a check at 390 px with a raid active. Today `#where` and `#sys` sit at 64 and 60px in the 560px block, and 86 and 82px in the strip block, so those are the values to restore.

4. Measured/Reasoned, small: the examples are mostly right and testable by eye, with some gaps.
   - Example 2 is correct. Step = 10 real minutes = half a game hour, so 14.5 h shows "14:00".
   - The "Crew" button (`#kP`) and "My list" (`#kT`) do exist, as the spec says.
   - Example 3 is true today.
   - Example 6 says the plate keeps the last day and hour, but `drawTime` currently empties `vNext` when `S.over`. Fine, nothing to keep there.
   - Missing: a check that `drawStrip`, `drawTime`'s `nextStep` call, the `nextStep` import and the `vNext` element are removed, and `panels.js` no longer imports `drawStrip`. A dead import of a deleted export breaks the whole module load, so the page would not start. Add "the page loads with no console error" to the examples.

5. Reasoned, minor: the spec says "game never asks the player to wait for a step". That is true today, but it is also the reason the countdown helps a player who is waiting on an order that applies at the step. The `session.js:202` comment says an order "belongs to the next step". If a refused or deferred order appears, the player now has no idea when it will land. Check how the screen shows a deferred order. If it says "at the next step", then "Next step in X min" is needed there, or the wording should change to something that does not need a number.

NUMBERS: not applicable (spec review, no rule change). Both test commands should still pass untouched. Run `node --test "tests/*.test.mjs"` and `node tests/run.mjs` after the build to confirm `EXPECTED` did not move.

ASK PLAYERS
1. "Did you ever wonder if someone else was playing, or when the next step would come?" (already in the spec)
2. "Did you open Crew just to see what the others did?"
3. "Was there a moment you were not sure your phone was still connected?"

**Checked by the planner after the review (23 Dec):**
- Finding 1: true that "Offline: reconnecting…" shows only in the Crew sheet. But the countdown never showed being offline: it runs from the phone's clock, connected or not. So deleting it hides nothing new. The phone was already silent when offline before this feature.
- Finding 3: confirmed. The phone block in `dash.css` (560 px or less) also moves `#alerts` to `top: 136px` because of the strip.
- Finding 5: no text on the screen says "at the next step" (searched `public/game` and `rules.js`). Only a code comment does. Nothing to change.

## Coding plan
Approved by Louis on 23 Dec 2026. Branch `feature/top-bar`.

Screen only: no new order, no change to `rules.js` or `replay.js`, `EXPECTED` in `public/test.js` unchanged. There is no rule to test through `replay()`, so each slice is checked by: both test commands pass with `EXPECTED` unchanged, the page loads with no console error (computer and 390 px), and a check by eye.

1. **"Next step in X min" goes.** Example 1. `game.html` (`#vNext`), `ui/console.js` (`drawTime`, `nextStep` import), `session.js` (`nextStep` export, `nextStepIn` import), `cockpit.css` (`#top #vNext`). Try: the plate shows only "Day 1 00:00", narrower.
2. **The commanders strip goes.** Examples 3 and 6. `game.html` (`#crewStrip`), `ui/console.js` (`drawStrip`, `sinceLastOrder` import), `ui/panels.js` (import and call: a leftover import would stop the page loading), `cockpit.css` (`#crewStrip` rules). `sinceLastOrder` stays in `session.js`. Try: the Crew sheet shows the numbers of example 3.
3. **Phone layout goes back up.** Examples 4 and 5. `dash.css`: delete the last block (strip pushes `#where` 86 px, `#sys` 82 px, `#alerts` 136 px), so 64, 60 and 118 px written just above apply again. Louis writes this one, Claude reviews.

- **Choice that matters most:** delete the code, do not hide it with `display: none`. Hidden, `drawStrip()` would still run and the phone CSS would keep offsets for nothing.
- **Kept:** `nextStepIn` in `clock.js`, it has a test in `tests/clock.test.mjs`. Removed: the `nextStep` helper in `session.js`, unused.
- **Risk:** a forgotten import breaks the page. Checked in headless Chrome with a fake `net.js` in the scratchpad, never the real database.
- **Left out:** "Offline" mark, "last order X ago" in the Crew sheet, any new plate look.
