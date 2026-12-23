# Game start: the captain's briefing
Status: draft

Screen only. Not a step of `docs/online-plan.md`: a small feature decided with Louis on 23 Dec 2026.

## Question this feature answers
After the first minute, does a new captain know what to do and why the wait is worth it, and do they want to come back?

Today a new captain taps "Who are you?" and lands in the cockpit with one log line: "Captain, drag a probe onto the map to choose its direction." The game starts slowly (a trip takes 5 to 8 real hours, `docs/time-table.md`). The briefing does not make it faster: it tells the goal, the missions, and that waiting is normal.

## What the player can do
- The first time this phone opens a game, after "Who are you?", watch a 10-second briefing: the camera flies over this game's real 3D map while six lines appear, then tap **Take command**.
- Watch it again at any time from the Crew sheet, "Game" box, while the game is not over.

## Rules and numbers
No rule. No new order, nothing in `ACTIONS`, `rules.js` and `replay.js` do not change, no `rnd()`, no `EXPECTED` change. The game clock keeps running during the briefing, as when the page is closed.

**When it shows**
- Once per game on each phone. The phone remembers it in `longorbit.brief.<code>` (localStorage), written when the player taps Take command.
- After "Who are you?" (or straight away if the phone already remembers its seat), once the game is rebuilt and the first frame of the 3D view has been drawn: the cockpit view (`W.seat`, `W.pitch`, `W.fwd`) is only computed in that first `camera()` frame.
- `shouldBrief(over, remembered)` is true only when the game is not over and the phone does not remember the briefing for this game. Not when the game is over: the end screen shows, as today.
- "While you were away" stays hidden while the briefing is on, and shows after Take command.
- If the game ends during the briefing (`S.over` becomes true: energy at 0, or a raid), the briefing closes at once, nothing is saved, and the end screen shows.

**What it says**, in this order:
0. "Captain <name>": the current name of this phone's seat (`R.CREW[seat].name` today; the current name if captain selection is built).
1. Find the living planet before the station runs out of energy or is destroyed.
2. Probe the fog. Warm readings point to life.
3. Send your ships. Choose how far to push.
4. Bring data home. Pick a goal in Tech, then fit new parts in the Garage.
5. You share the station: energy and ore are shared by all.
6. A trip takes hours. Send your ships, then come back later.

Line 5 never counts the captains, so it is true with 1, 2 or 3 seats.

The lines pile up: each one stays once it has appeared. All six stay on screen with the **Take command** button until the player taps it. No Skip button.

**The timeline, in milliseconds from the start of the briefing**
| ms | text | camera |
|---|---|---|
| 0 | greeting | `dock`: rises from this phone's dock, looking along `R.MID[seat]` |
| 1000 | line 1 | |
| 2500 | line 2 | |
| 3000 | | `out`: flies out over the fog toward the far rings (9 to 13) of the planet's sector, `R.MID[S.life]` |
| 4000 | line 3 | |
| 5500 | line 4 | |
| 7000 | line 5 | `home`: comes back toward the cockpit view |
| 8500 | line 6 | |
| 10000 | Take command | `seat`: this phone's normal cockpit view, the one the game starts on today |

- The time comes from the real clock (`performance.now()`), not from the frame's `dt` (clamped to 0.1 s). If the tab is hidden during the flight, the briefing jumps to 10000 ms when it comes back: all lines, the button, the cockpit view.
- The end view is exactly the game's start view: `V.az = R.MID[me()]`, `V.fwd = W.fwd`, `W.seat`, `W.pitch`, zoom 1, no ship followed, `goOver` 0, garage off. No cut between the briefing and the game.
- The planet's sector is already named by the first clue, so the flight gives nothing away. The fog stays as it is (drawn from `c.vis`): the camera shows only what the player can already see. "Show or hide the whole map" (`local.reveal`) is never switched on by the briefing.
- When the phone's own seat is the planet's sector, the camera flies straight out from the dock and back.

**One small function with no screen code**, so the examples can be tested in Node:
`briefing(ms, {fly, allAtOnce})` returns `{lines, camera, button}`: `lines` 0 to 6 (the greeting is always there), `camera` one of `dock`, `out`, `home`, `seat`, or `still` when `fly` is false, `button` true or false. With `allAtOnce`, `lines` is 6 and `button` is true from 0 ms.

**Three ways to show it**
| case | `fly` | `allAtOnce` |
|---|---|---|
| First time, normal phone | true | false |
| Watch again (Crew sheet) | true | true |
| Reduce motion (`prefers-reduced-motion: reduce`, read as `calm` in `world/kit.js`) | false | true |
| Test games (`game.html?test=fast`) | false | true |

Reduce motion wins over watch again: no flight at all on that phone.

## Examples
All with `seats [0, 1, 2]`, tasks `[3, 3, 3]`, seed 2, unless said otherwise. With seed 2 the living planet is in Noa's sector (sector 2).

0. **The timeline.** `briefing(0, {fly: true, allAtOnce: false})` = `{lines: 0, camera: 'dock', button: false}`. At 2999 ms: `{lines: 2, camera: 'dock', button: false}`. At 3000: `{lines: 2, camera: 'out', button: false}`. At 7000: `{lines: 5, camera: 'home', button: false}`. At 9999: `{lines: 6, camera: 'home', button: false}`. At 10000 and at 60000: `{lines: 6, camera: 'seat', button: true}`.
1. **First open.** Mika's phone opens the link at step 0 and taps Mika. `shouldBrief(false, false)` is true. The briefing starts: "Captain Mika", the camera rises from Mika's dock, flies toward rings 9 to 13 of Noa's sector, comes back to Mika's cockpit view. At 10000 ms the six lines and Take command are on screen. Mika reads for 30 s, taps Take command: the overlay goes, `longorbit.brief.<code>` is saved, the log shows "Captain, drag a probe onto the map to choose its direction." as today.
2. **Second open.** Mika closes the tab and opens the link again at step 6: `shouldBrief(false, true)` is false, no briefing, the game opens as today.
3. **Planet in my own sector.** Noa's phone joins the same game: "Captain Noa", the camera flies straight out from Noa's dock toward rings 9 to 13 of sector 2, then back.
4. **Watch again.** On step 30, Louis opens Crew, "Game", taps **Watch the briefing again**: the Crew sheet closes, the greeting, the six lines and Take command show at once (`briefing(0, {fly: true, allAtOnce: true})` = `{lines: 6, camera: 'dock', button: true}`), the flight plays behind them. Louis taps Take command after 2 s: the flight stops and the cockpit view comes back at once.
5. **Orders during the briefing.** While Mika watches her first briefing, Louis launches a probe. The order arrives as usual, the game state changes, the probe is drawn in the scene the camera flies over. The briefing does not restart or stop.
6. **A phone that knew the game before.** A phone opened the game before this feature, so it has `longorbit.seen.<code>` but no `longorbit.brief.<code>`. It comes back on day 3 (step 144): briefing first, then on Take command, "While you were away" with what happened.
7. **Finished game.** A phone opens a game whose planet was found yesterday: no briefing, the end screen shows as today, and nothing is saved in `longorbit.brief.<code>`. The "watch again" button is hidden.
8. **Reduce motion.** Mika's phone has Reduce motion on: no flight, "Captain Mika" and the six lines appear at once over the still cockpit view, with Take command. `briefing(0, {fly: false, allAtOnce: true})` = `{lines: 6, camera: 'still', button: true}`. The same in a test game (`?test=fast`).
9. **The game ends during the briefing.** Noa's phone opens the game for the first time, with 3 energy left. At 4000 ms the step that drains energy to 0 runs: `S.over` = `{won: false, why: 'energy'}`. The briefing closes at once, `longorbit.brief.<code>` is not saved, the end screen shows.
10. **Two seats.** `seats [0, 1]`: line 5 still reads "You share the station: energy and ore are shared by all." No line names Noa or counts the captains.
11. **Hidden tab.** Mika switches app at 4000 ms and comes back 2 minutes later: the briefing is at 10000 ms, six lines, Take command, cockpit view. No flight is replayed.

## When things go wrong
- **Away for 8 real hours:** nothing to do with the briefing. It shows once per phone, whenever the player first comes.
- **Collisions:** none. The briefing gives no order, so two players can watch it at the same time on their own phones and nothing in the game changes.
- **Refused orders:** none, there is no order.
- **Private window or full storage:** `longorbit.brief.<code>` cannot be saved, so the briefing shows again each time the page opens, as the first time. Accepted.
- **Taps and keys during the briefing:** the overlay covers the whole screen and takes all taps (`pointer-events` on), and keys are blocked too (`input.js` listens on `window` for `pointermove`, `pointerup` and `keydown`). The map, the console and the sheets do nothing until Take command. A player can never send an order by mistake while the camera moves.
- **The game ends during the briefing:** the briefing closes, nothing saved, end screen (example 9).
- **The tab is hidden during the flight:** it jumps to the end when it comes back (example 11).
- **The window changes size or the phone turns during the flight:** the flight ends on the new cockpit view.
- **Test games (`game.html?test=fast`):** no flight, lines at once, so tests stay quick. Line 6 still says "A trip takes hours", though it takes seconds there. Accepted: test games only.
- **Browser checks** (headless Chrome, `online-plan.md`): they must tap Take command, or open a test game (no flight).
- **The 3D library did not load:** no game, no briefing, the message of today.

## On the screen
- A new overlay over the whole screen, in `game.html`, like `#away` and `#end`, drawn in `game/` (screen code only, never in `rules.js`). It is transparent in the middle, so the 3D flight shows through.
- **Text in the top-left corner**, small, over a soft dark gradient in that corner. Greeting a bit larger, lines in the cockpit style (`reference/solo-prototype.html` look). Each line fades and slides in. The middle of the screen stays free for the flight.
- On a phone (360 × 640 px) the greeting and six lines fit in the top-left corner without scrolling, lines wrap if too long, and at least the middle half of the screen height shows the flight. To check on a real phone.
- Take command is a big button, centred, at the bottom, above the console.
- In the Crew sheet, "Game" box (`#tuneBox`): a new button "Watch the briefing again", next to "Show or hide the whole map". Hidden when the game is over.

## Out of scope
- Making the game faster (decision 12 stays: 1 game day = 8 real hours).
- A step-by-step tutorial that blocks the game, or new tips.
- A video file, or animated cards with no 3D.
- A Skip button.
- Naming raids in the goal line: it says "or is destroyed" (each raid is announced 10 real hours ahead by a message).
- Any change to the first log line, the clues or the rules.

## Decisions
1. The briefing tells the goal and the captain's missions, so the slow start feels worth it (Louis's idea). Refused: changing the game speed.
2. Goal line: "Find the living planet before the station runs out of energy or is destroyed." Louis's goal (Q1), then "or is destroyed" added after spec review 1 finding 5, so a raid loss is not a surprise (it replaces Q4 b's "raids left out"). Refused: energy only; naming raids.
3. Five mission lines, including "you share the station" and "a trip takes hours, come back later" (Q4 b). Refused: only 3 lines.
3b. Line 4 names the tabs: "Pick a goal in Tech, then fit new parts in the Garage." (spec review 1 finding 5). Refused: "Research, then upgrade".
3c. Line 5 never counts the captains: "You share the station: energy and ore are shared by all." (Louis, review finding 1, option b). Refused: "Three captains" (false with 2 seats); counting from `seats`.
4. Once per game on each phone, plus a "watch again" button (Q2 c). Refused: once per phone ever, once per game with no replay.
5. The real 3D map of this game, the camera flies (Q3 b). Refused: animated cards only, a video file.
6. After "Who are you?": it says "Captain <name>", starts at your dock and ends on your cockpit view (Q5 b). Refused: before "Who are you?".
7. About 10 seconds, no Skip (Q6 a). Refused: 20 s with Skip, 30 s.
8. The lines pile up and stay, then Take command: the flight is short, the reading is not forced (Q7 a). Refused: 3 lines only, 15 s one line at a time.
9. Camera: dock, over the fog, far rings of the planet's sector, back to the cockpit. The fog stays (Q8 a). Refused: one turn around the station.
10. Briefing before "While you were away". A finished game shows no briefing (Q9 a). Refused: "While you were away" first, no briefing for late friends. Follows from it: the "watch again" button is hidden when the game is over.
11. "Watch again" in the Crew sheet, "Game" box (Q11 a). Refused: a "?" button on the cockpit (the top bar was just simplified).
12. Reduce motion: no flight, the lines over the still view (Q12 b). Refused: the same flight for everyone. Slow phones: no special case, the 3D view already runs during the game.
13. How we will know it was a good idea: after the first game, ask the friends "After the briefing, did you know what to do?" and "Did you expect the waiting, or did it surprise you?" (Louis, Q10, both kept).
14. Text small in the top-left corner, button at the bottom, the middle free for the flight (Louis, review finding 2, option a). Refused: text at the bottom.
15. Watch again shows all lines and the button at once, the flight behind (Louis, review finding 3, option a). Refused: the same 10-second wait as the first time.
16. Fixes accepted by Louis after spec review 1: "While you were away" hidden until Take command; the game ending during the briefing closes it with nothing saved; time from the real clock, a hidden tab jumps to the end; start after the first 3D frame; test games show the lines at once with no flight; exact timeline and a pure `briefing()` and `shouldBrief()` so the examples are tests; taps and keys blocked by a full-screen overlay.
17. Filled in by the planner and kept: the timeline numbers, the button name "Watch the briefing again".

## Game manager reports
### Spec review 1 (23 Dec 2026, draft)
VERDICT: good with risks

In one sentence: the idea fits the question (a new captain, the first minute, why the wait is worth it). It touches no rule and needs no bots. But one line is false when fewer than three captains play, the phone layout is not settled, and "away" and "game ends during the briefing" are not covered.

I read the spec, game-rules, online-plan, targets, main.js, session.js, lobby.js, camera.js, kit.js, console.js, sync.js, and the start of rules.js. I did not run the build tests or the bots, because there is no code and no rule change. Bots cannot say anything about a screen overlay.

CLAIMS CHECKED AGAINST THE CODE
- True (Measured, read in code): `seen` is null on a first visit, so there is no "While you were away" then. The first clue does name the planet's sector (rules.js line 208). Seed 2 gives life in sector 2, which is Noa (I ran it), so the examples are right. `R.MID[S.life]` and `R.MID[seat]` exist. `calm` is read in kit.js. The fog is drawn from `c.vis`, and only `local.reveal` shows the whole map. The far rings of the planet's sector get no marker, so the flight shows nothing the player does not already have. Line 2 fits: warm readings come out more often when a hex holds life, though they can be wrong.
- Weak (Measured): the real "seat" in camera.js is only computed in the first `camera()` frame (`W.seat`, `W.pitch`, `W.fwd`). `main.js` builds the world and then starts the loop. So "once the 3D view is built" must mean "after the first frame", or the flight ends on garbage values.

FINDINGS (worst first)

1. **Reasoned: line 5 "Three captains, one station" is false with 1 or 2 seats.** "New game" lets the host untick commanders (`seats` can be `[0]` or `[0,1]`). The briefing would tell two friends there are three captains.
   Scene: Louis and Mika play a game of two. They read "Three captains", look for Noa, and wonder what they missed.
   Smallest fix: build line 5 from `S.seats`: "Two captains, one station: energy and ore are shared." With one seat, drop the line (and say so in the spec).

2. **Reasoned: the phone layout is the biggest risk.** The greeting, six lines and a big button at the bottom of 360x640 take roughly 300 px or more, above the console. That leaves a thin strip of sky for the flight, which is the whole point of the feature. Also unclear: whether the overlay covers the whole screen or only the bottom.
   Scene: Mika's phone shows mostly text and a sliver of the map. Or the overlay covers only the bottom and a tap or drag on the map starts a probe order mid-flight. `input.js` also listens on `window` (`pointermove`, `pointerup`) and on `keydown` (line 315).
   Smallest fix: write in the spec that the overlay is full screen with `pointer-events` on, and that keys are blocked too. Then say how many lines are visible at 0, 3 and 7 s on a phone, or let the lines sit top-left in a smaller size. Test on a real 360 px phone.

3. **Reasoned: "While you were away" and the end screen are not ordered against the briefing.**
   - Example 6 says away waits. But `openGame` fills `local.away` before the first frame, and `drawAway()` shows it whenever `local.away` is set. The spec needs an explicit "away stays hidden while the briefing is on" rule.
   - The game can also end during the briefing (energy at 0 after a long absence, or a raid). `console.js` shows `#end` every frame, and away shows even above it. Nothing says which one is on top, or whether the flight stops.
   Smallest fix: one rule. If `S.over` becomes true during the briefing, close the briefing without saving, and show the end screen.
   Add that as a ninth example.

4. **Reasoned: no Skip, and "Watch again" locks the screen for 10 s.** A first-time player is fine. A veteran who taps "Watch the briefing again" to re-read line 4 waits 10 s, with the clock running and taps blocked.
   Scene: a ship asks for an answer, the player is stuck behind the overlay, and the lines they came for appear one by one.
   Smallest fix: on a replay, show all lines and the button at once (like Reduce motion), and keep the flight if you wish. The same applies to a private window, where the briefing returns on every open.
   Also: say what happens if the tab is hidden mid-flight. Drive the flight from `performance.now()`, not from the clamped `dt` (0.1 s), and jump to the end when the tab comes back.

5. **Reasoned: wording of two lines.**
   - Line 4 "Bring data home. Research, then upgrade": the screen says Tech and Garage, and the garage fits parts with ore. A new player does not know "upgrade" means the Garage.
     Suggestion: "Bring data home. Pick a goal in Tech, then fit new parts in the Garage."
   - Line 1 says energy is the only way to lose, but a raid can destroy the station (the end screen says so). The raids exclusion is Louis's decision (Q4 b). Still, the first player to lose to a raid has been told only about energy. Choose on purpose. Cheap option: "...before the station runs out of energy or is destroyed."
   - Line 6 is the best of the six. It answers "why wait" directly. Keep it.

6. **Reasoned: the examples cannot become tests as written.** "About 10 s", "at about 1, 2.5 ..." and "the camera flies toward rings 9 to 13" are vague. The code is mostly screen.
   Smallest fix: ask for one pure function without DOM, for example `briefing(elapsedMs, {calm, replay}) -> {linesShown, camera: 'dock'|'out'|'home', buttonShown}`. Add a pure `shouldBrief(over, remembered)`. Then Node can test examples 1, 2, 6, 7, 8 and the line 5 variants (see finding 1). The 3D parts (flight shape, phone fit) stay a manual check.
   Also check that `tests/` has no browser script that opens `game.html` and taps. I found none, but a headless Chrome check is mentioned in `online-plan.md`, and it would now be blocked by the overlay. `?test=fast` makes this worse, because every new test game shows 10 s of briefing. Consider no flight in test mode, or an auto-start flag.

7. **Reasoned, small: Reduce motion and the camera.** `camera()` uses `e = 1` under `calm`, so any goals jump instantly. The spec already says "no flight", which is right. Make sure the "normal cockpit view" end state is the same one the game starts on (`V.az = R.MID[me()]`, `V.fwd = W.fwd`, `W.seat`, `W.pitch`, zoom 1, not following, `goOver` 0). One checkpoint: the garage must be off (`garage.on`).

Honest note: I cannot tell if the briefing is fun or if players will read it. The spec already plans to ask that.

NUMBERS: not applicable (no rule change, no bots run).

ASK PLAYERS
1. After the briefing, without looking at anything: "What are you going to do first, and what is the goal?" (Louis's Q10 question, but ask for the answer out loud, not yes or no.)
2. "Which of the six lines did you read? Which one would you remove?" (If two of three say line 2 or 4, the briefing is too long.)
3. On a phone: "Could you see the flight over the text, or just the text?" Also: "Did you want to skip it the second time?"

## Coding plan
