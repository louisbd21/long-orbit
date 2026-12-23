# Own colour: each commander's ships in their colour
Status: built (23 Dec 2026). To do by Louis: the three-tab check by eye (examples 6 and 7)

## Question this feature answers
Does each commander recognise their own ships at a glance?

Today, on Mika's phone, her ships are pink on the map but yellow in the rack, in the fleet list and in the garage. All ships start with paint 0 "Butter", which is Louis's yellow. After this feature, Mika sees her ships in pink everywhere, until she paints them.

## What the player can do
- See every ship in its commander's colour, everywhere: Louis yellow, Mika pink, Noa blue.
- Paint a ship in the garage: the new paint then shows everywhere, on every device.
- Go back to their own colour by picking "Own colour" in the garage.

## Rules and numbers
Screen only. No new order, no rule change, no change to `replay.js`. One name changes in `rules.js`: `PAINT[0]` "Butter" becomes "Own colour". The game saves only the paint number, so the replay and the test code stay the same.

- Colours stay as they are: `CREW` Louis `#ffd35c`, Mika `#ff9fb8`, Noa `#8fdcf5`.
- The paint list keeps 6 entries, same numbers. Only entry 0 changes:

  | # | before | after |
  |---|--------|-------|
  | 0 | Butter `#ffd35c` | **Own colour**: the colour of the ship's commander |
  | 1 | Coral `#ff6f59` | Coral, unchanged |
  | 2 | Ice `#8fdcf5` | Ice, unchanged |
  | 3 | Pearl `#f3f6f6` | Pearl, unchanged |
  | 4 | Plum `#8a5a9e` | Plum, unchanged |
  | 5 | Petrol `#1f7f86` | Petrol, unchanged |

- The colour of a ship = its commander's colour if `paint` is 0, otherwise the paint's colour.
- That one colour is used in all six places: the 3D ship in flight on the map, the ship docked at the station, the rack at the bottom, the fleet list, the ship you drag, the garage stand (and the other ships in the hangar).
- New ships still start with `paint: 0`. The paint order (`paint`, `{ship, color}`) and `repaint()` stay the same.
- Any paint may be picked, also one equal to a friend's colour (Ice = Noa's blue).

## Examples
Game with seats `{0,1,2}`: ships 0 and 1 are Louis's, 2 and 3 Mika's, 4 and 5 Noa's.

1. **New game, Mika's phone.** No paint order. Rack: "Mika 1" and "Mika 2" drawn in `#ff9fb8`. Map: both ships pink. Garage stand: Mika 1 pink. Paint category reads "Own colour".
2. **New game, Louis's phone.** Rack: Louis's two ships in `#ffd35c`. Same yellow as before this feature.
3. **Mika paints.** Mika gives `paint {ship: 2, color: 4}`. On all three devices, ship 2 is Plum `#8a5a9e` on the map. On Mika's phone it is Plum in the rack, the list and the garage. Ship 3 stays pink.
4. **Mika goes back.** Mika gives `paint {ship: 2, color: 0}`. Ship 2 is pink again everywhere. The garage paint category reads "Own colour".
5. **A friend's colour is allowed.** Noa gives `paint {ship: 4, color: 0}`: blue `#8fdcf5`. Mika gives `paint {ship: 3, color: 2}` (Ice): also `#8fdcf5`. Both ships look blue on the map. Tapping ship 3 shows "Mika 2, Mika's ship".
6. **Docked.** Ship 2 painted Plum (`paint {ship: 2, color: 4}`), then it docks: Plum at the dock on all three devices, never pink.
7. **Third ship.** After "Third ship" is researched, ship 7 "Mika 3" appears pink in Mika's rack and on the map.
8. **Replay unchanged.** The test page (`test.html`) gives the same code as before this feature. `node tests/run.mjs` and `node --test "tests/*.test.mjs"` pass with no change to `EXPECTED`.

## When things go wrong
- **Absence:** nothing to do. The colour is read from `S` when the page draws.
- **Collisions:** two paint orders on the same ship at the same step: the one with the bigger id wins, as today.
- **Refused orders:** `paint` with a color outside 0 to 5 is refused, as today. Painting a friend's ship is refused by the existing seat check.

## On the screen
- Rack, fleet list, drag ghost: the wings of the small ship icon use the ship's colour.
- Map: the 3D ship in flight and the ship docked at the station use the ship's colour (today: always the commander's colour).
- Garage: the stand and the other ships in the hangar use the ship's colour. The first swatch is named "Own colour" and shows the colour of the commander of the ship on the stand.
- Phone: no layout change.

## Out of scope
- New paints, a pink paint, more paint slots.
- A ring or mark in the commander's colour under painted ships (the fix if painted ships confuse us in a real game).
- Hiding friends' colours from the paint list.
- Any rule, order or CONFIG change.

## Decisions
- **Default = commander's colour, everywhere** (Louis, 23 Dec). Why: each commander must recognise their ships; the rack showed Louis's yellow to everyone.
- **Once painted, the paint shows everywhere, on every device** (Louis, 23 Dec). Replaces the multiplayer decision "paint shows only in the garage". Why: painting means something others can see. Refused: commander's colour everywhere with paint only in the garage; no paint at all; an icon mixing both colours.
- **Paint 0 "Butter" becomes "Own colour"** (Louis, 23 Dec). Why: same paint numbers, so no rule change, same replay, same test code; Butter was Louis's colour anyway. Refused: a 7th paint "Own colour" that new ships start on (changes the rules and the test code).
- **Any paint allowed, even a friend's colour** (Louis, 23 Dec). Why: three friends won't confuse each other on purpose; tapping a ship shows its owner. Refused for now: hiding friends' colours, a ring in the commander's colour.
- **Game manager review 1** (Louis, 23 Dec): yes to finding 1 (docked ships added, example 6), yes to finding 2 (wording: one name changes in `rules.js`). Finding 3 refused: the first swatch stays "Own colour", its swatch already shows the colour and a longer name may not fit on a phone.
- **How we will know it worked:** in the next three-device test, each friend points to their own ships without tapping them.

## Game manager reports
### Spec review 1 (23 Dec 2026)
VERDICT: good with risks

In one sentence: the feature is truly screen-only and safe for the replay, but the spec misses one drawing place (docked ships in the berth) and its "no change to rules.js" line is not exact.

Baseline before any change: `node --test "tests/*.test.mjs"` passes 27/27, and `node tests/run.mjs` is OK (code 367b618b). Balance was not run, since bots do not paint and nothing in the rules changes.

**Findings (worst first)**
1. **Measured (code read): the spec lists "the map" but there are two ship drawings there.** `syncShips` (sync.js:172) draws ships in flight. `syncBerths` (sync.js:149) draws ships docked at the station, and it also uses `R.CREW[s.by].color`. If only the first is fixed, a painted Plum ship is Plum in the rack and in flight, then flips back to pink when it docks. That is the exact "fair surprise" problem this feature is meant to remove. Smallest fix: add the berth to "On the screen" and to the five places. Add one example, e.g. "Ship 2 painted Plum, docked: Plum in the berth." Use one shared helper (e.g. `shipColour(s)` in icons.js, next to `paintOf`) for all callers. `modKey` already includes `s.paint`, so the map model rebuilds on a repaint. The berth has no key, but it is wiped and rebuilt on every sync.
2. **Measured (code read plus tests): "screen only" holds for replay.** `fingerprint` is a hash of `JSON.stringify(S)`. `S` stores only the integer `paint`, never a name or a colour. `test.js` uses only `R.PAINT.length` (still 6), so the random paint orders and `EXPECTED` do not move. Renaming entry 0 only touches display strings. Two corrections to the wording:
   a. The spec says "no change to `rules.js`", but entry 0 of `PAINT` lives in `rules.js:73`. Say "one display-string change in `rules.js` (PAINT[0] name), no mechanic". Rules 4 and 5 of CLAUDE.md are not hit, because no state changes. The edit is still worth a game-manager note in the commit.
   b. After the change, `PAINT[0][1]` (`#ffd35c`) is a dead value that looks meaningful. Any code that still reads `PAINT[s.paint][1]` directly for paint 0 would show yellow to everyone, which is the old bug. The fix is the helper in finding 1. Also change `panel.js:83`, which prints `PAINT[s.paint][0]`, and `panel.js:88`, which draws the swatches from `PAINT`. Swatch 0 must take the colour of the ship on the stand, which the spec says but the code does not yet do. Test to add: a small test file that asserts `shipColour` for paint 0 (all three seats) and for paint 4, using the real `R.CREW` and `R.PAINT`. Examples 1 to 6 are right and testable this way. Example 7 is already testable with the existing commands.
3. **Reasoned: Noa's own palette has two identical swatches**, "Own colour" and "Ice" (`#8fdcf5`). Louis has no duplicate (Butter is gone from the list, so he has no yellow paint). Noa has one wasted slot. The wasted slot is minor, but it means Noa can never use Ice to look different from "unpainted". I would not fix it. A cheap option is to show the owner's name on the label ("Own colour (Noa's blue)").
4. **Reasoned: phone readability.** Pink `#ff9fb8` against Coral `#ff6f59` differ clearly in hue (cool pink and warm red-orange). In a 3D ship under the scene's lighting, and in a small wing icon of about 20 px, they could drift together. Pearl `#f3f6f6` wings sit on a white body in the icon (icons.js fill `#fff`), and Pearl, Ice and pink on the garage background `#c9d6d8` are low contrast. Pearl had the same problem before. The spec already names a ring in the commander's colour as the fallback, which is the right plan. The success test will show whether painted ships confuse the group. Smallest fix: none now. Ask players.
5. **Reasoned: can one player spoil it? Not in a way that harms the game.** Painting is limited to the player's own ships by the seat check and has no effect on rules. The only trick is mimicry: Mika paints her ships Ice and they look like Noa's on the map, so Noa might tap the wrong one. The tap card shows the owner ("Mika 2, Mika's ship", order.js:65), so the cost is one tap. The map also has no other owner cue. If three-device play shows mix-ups, add the ring from "Out of scope". The sector borders and the dock lights in `scene.js` stay in the crew colour, which still helps tell whose ship is whose.

Other checks: the friend's ship card in `order.js:65` uses the crew colour via `--c`, and does not depend on paint. The plan lines in sync.js:364 are about route quality, not ownership, and are unaffected. The old multiplayer.md decision "paint shows only in the garage" is replaced, and the comment at sync.js:172 should be updated when coding. Nothing in game-rules.md mentions paint colours beyond "4 slots plus paint", so no rule change.

**Ask players**
1. Without tapping, point to your ships on the map while some are docked and some flying. Do you ever hesitate, and which ship do you hesitate on?
2. Mika, paint one ship Coral and keep the other in your own colour. Can you tell them apart on your phone in daylight, and can Louis tell Coral from Mika's pink?
3. Noa, paint a ship Ice. Is it confusing that it looks the same as "Own colour"? Does anyone mistake it for another player's ship?

### Build review 1 (23 Dec 2026)
VERDICT: good to go

In one sentence: the build does what the spec says and what spec review 1 asked for, the replay is unchanged, and nothing makes things worse for the players.

**Checks (measured)**
- `node tests/run.mjs`: all OK, code 367b618b, same as the baseline.
- `node --test "tests/*.test.mjs"`: 31/31 pass (27 before, plus 4 new in `tests/own-colour.test.mjs`). `EXPECTED` did not move.
- Balance not run: bots do not paint and no rule changed.
- Review 1 asks: berth uses `shipColour(s)` (sync.js:150); one shared helper `shipColour` in icons.js, used by `shipIcon` (rack, list, drag ghost), the stand and parked ships (hangar.js), ships in flight and docked (sync.js), the swatches (panel.js); swatch 0 uses `shipColour({...s, paint: i})`; `PAINT[0]` is `['Own colour', null]`, so a leak shows as a null colour, not a wrong yellow. No other direct read of `PAINT[..][1]` or `CREW[..].color` draws a ship. A repaint rebuilds the map model (`modKey` includes `s.paint`); the berth is rebuilt on every sync. `rules.js` has one display-string change only.

**Findings**
1. Reasoned, minor: the tests do not cover the map. The 4 tests cover `shipColour` only. The berth and the in-flight draw, the bug of review 1, are checked by eye only (examples 6 and 7). Nothing would catch a future change that puts `R.CREW[s.by].color` back in sync.js. Smallest fix: do the three-tab try from the plan (paint Mika 1 Plum, fly, dock), then note in the spec that it was checked.
2. Reasoned, accepted risk: Noa has two identical swatches ("Own colour" and "Ice"). Louis has no yellow paint any more. Both known and accepted in review 1.
3. Reasoned, to watch: pink against Coral, and Pearl or Ice on the pale garage background, on a phone. The fallback (a ring in the commander's colour) is in "Out of scope".
4. Reasoned, minor: Louis now has 5 real paints plus "Own colour". Not a loss: the same yellow.

**Ask players**
1. Without tapping, point to your own ships on the map, some docked and some flying. Do you hesitate on any of them?
2. Mika, paint one ship Coral and keep the other in your own colour. Can you tell them apart on your phone, and can Louis tell Coral from your pink?
3. Noa, paint a ship Ice. Does it look the same as "Own colour"? Does anyone take it for another player's ship?

**Diff review (fresh agent, 23 Dec):** no CLAUDE.md rule broken, nothing extra beyond the spec. Missing was paperwork only (this status, the plan, the note in `multiplayer.md`, the `rules.js` note in a commit message), now done. Not covered by a test, accepted: the garage label "Own colour" and the friend's ship card, which come from code the tests do not reach.

## Coding plan
Approved by Louis on 23 Dec 2026. Built by mistake on `feature/top-bar` (another session had switched the branch), then copied to `main` and pushed with the top bar (Louis's choice).

One function, `shipColour(s)` in `public/game/icons.js`: the commander's colour if `paint` is 0, else the paint's colour. Every place that draws a ship calls it.

**Slices**
1. **Console and garage.** Test `tests/own-colour.test.mjs`, through `replay()`: examples 1 to 5. Files: `rules.js` (`PAINT[0]` becomes `['Own colour', null]`), `icons.js` (`paintOf` becomes `shipColour`), `garage/hangar.js`, `garage/panel.js` (swatch 0 in the commander's colour). Try: as Mika, rack, list and garage pink, paint list starts with "Own colour".
2. **The map.** No unit test (Three.js): check by eye, examples 6 and 7. Files: `world/sync.js`, both ships in flight and docked. Try: paint Mika 1 Plum, send it out, let it dock: Plum all along, in three tabs.

**Orders:** none new. **Replay:** expected code unchanged (`367b618b`): `S` keeps only the paint number, `test.js` uses only `PAINT.length` (6).

**Main choice:** `shipColour` in `icons.js`, a screen helper. Refused: in `rules.js`, which holds only rules.

**Risks and left out:** example 7 (third ship) checked by eye only. Pink and Coral on a phone: watched, not fixed. No ring, no new paint.
