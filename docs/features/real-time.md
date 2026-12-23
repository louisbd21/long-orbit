# Real time: one game day lasts 8 real hours
Status: built (23 Dec 2026). Build review finding 1 (wrecks lost at the dock) becomes its own feature, later (Louis)

## Question this feature answers
Is Long Orbit fun when you only drop in a few times a day?

Today a game day lasts 30 real seconds and time only moves while the page is open. After this feature, one game is played over several real days, in short visits, and the station keeps living between them.

## What the player can do
- Start a game, close the page, come back hours later and find the game exactly where it would be: ships home, research done, maybe a raid.
- See that the game is alive: the next step is in a few minutes.
- Read what happened while they were away.
- Leave a ship's question unanswered: after 24 game hours the ship gives up and comes home on its own, without taking any risk.
- See a raid coming 10 real hours ahead, so a night's sleep or a work day never hides one completely.
- Choose what to do with a wreck at any time while the ship flies on, until it docks.
- (Louis only) Test a whole game in minutes with a hidden test speed.

## Rules and numbers
**The clock (screen and save, no change to `rules.js`)**
- 1 game day = 24 game hours = 8 real hours. 1 game hour = 20 real minutes. 1 step of 0.5 game hour = 10 real minutes.
- A game has a start time. The current step is `floor((now - start) / 10 minutes)`. In this solo version `now` is the device clock. In step 3 it becomes the database clock.
- Time never stops: no pause and no fast button for players. Garage and Tech no longer stop time.
- Every number in `rules.js` stays in game hours and does not change. A won game (about day 12 today) lasts about 4 real days.
- Ships, probes and raiders are still drawn at the display time, now taken from the real clock between two steps, so they glide.

**The save (screen, no change to `rules.js`)**
- The save is `{seed, start time, tasks, orders}`. Never a copy of the game itself.
- Kept in this browser (localStorage) until step 3, then in the database, with the same shape.
- Opening the page rebuilds the game with `replay()` from the save, up to the current step. About 18 ms for a full game.
- One game per browser. "Start a new system" (end screen and Crew sheet) first asks "Erase the current game?".
- Hidden test speed: `game.html?test=fast`. 1 game day = 30 real seconds, so a step every 0.625 s. Saved under another name, so a test never touches the real game.

**Unanswered ships (change to `rules.js`)**
- `CONFIG.askWait = 24` game hours. When a ship asks a question, the rules write the time: `ask.at = S.t`.
- At each step, for each of your ships with a question where `S.t >= ask.at + askWait`:
  - **Danger or comet ahead:** the ship looks for a way home with **no known danger on it** that fits its fuel.
    - If there is one: the question disappears, the ship turns home on that way (`home = true`), with its data.
    - If there is none: nothing happens. The question stays, with no new timer, until the captain answers.
- The ship never pushes through and never takes the detour on its own.
- No new order. Everything is computed from `S.t` and `ask.at`, so every device agrees.
- Mika's and Noa's bot ships never ask, so nothing changes for them.

**Raid warning (change to CONFIG)**
- `CONFIG.raidWarn`: 14 → **30** game hours, which is 10 real hours. A raid hits 30 game hours after the noise reaches 100.
- Nothing else about raids changes. Countering raids (for example shields set in advance) is a later feature.

**Wrecks no longer stop the ship (change to `rules.js` and `replay.js`)**
- When one of your ships surveys a wreck, it does **not** stop. The wreck is added to the ship's open wrecks: `s.wrecks.push(cell)`. Data and points are counted as today.
- New order `salvage {ship, cell, choice}`, with `choice` = `ore` (+30 ore to the station) or `log` (rule out one ring, as today). Accepted only if that wreck is in the ship's open wrecks, the ship is still out, and the order comes from the commander who owns the ship (as for every ship order in `replay.js`). The wreck then leaves the list.
- When the ship docks or crashes, its open wrecks are lost: no ore, no clue.
- The `answer` order no longer offers `ore` or `log`.

## Examples
Game started on 23 Dec at 10:00, real speed.

1. **The clock.** At 18:00 the same day (8 real hours later), the current step is 48 and the game shows "Day 2 00:00". At 18:07 it is still step 48, and the screen shows "Next step in 3 min".
2. **An order takes the current step.** At 18:07 you send the Kestrel. The order is saved with `tick: 48`.
3. **Away for the night.** You close the page at 18:07 and open it on 24 Dec at 02:00, 16 real hours after the start. The game is rebuilt up to step 96, "Day 3 00:00". "While you were away" lists every message the rules wrote between step 48 and step 96, for example "Kestrel is home with 9 data."
4. **A ship gives up.** The Heron stops before an asteroid zone at step 60 (game hour 30, real 20:00): `ask.at = 30`. Nobody answers. At step 100 its question shows "Comes home on its own in 4 h". At step 108 (game hour 54, real 04:00 on 24 Dec) a route home with no known danger fits its fuel, so it turns home with its data and the question disappears.
5. **No safe way home.** The Heron is already coming home with 4 fuel left. It stops before a raider nest at step 60. The only route home with no known danger is 6 hexes long. At step 108 nothing changes: the question stays, with no countdown, until you answer.
6. **A wreck while flying.** The Kestrel surveys a wreck (cell 212) at step 60 and keeps flying without stopping. At step 70 you choose "Take the metal": the order `salvage {ship: 0, cell: 212, choice: 'ore'}` is accepted, the ore goes from 80 to 110, and the wreck leaves the list.
7. **A wreck left behind.** Same wreck, nobody chooses. The Kestrel docks at step 84: its open wrecks are emptied, the ore is still 80, and no clue is added. A `salvage` order for cell 212 at step 85 is refused and changes nothing.
8. **A raid seen in time.** The noise reaches 100 at step 60 (game hour 30, real 20:00). The raid hits at game hour 60, step 120, which is real 06:00 the next morning, 10 real hours later. The alert shows "Raiders in 30 h (06:00)" at step 60.
9. **An answer just in time.** Same as example 4, but you answer "Push through" at step 107. The answer is applied before the step to 108, so the ship pushes through, and no timeout happens.
10. **A new game.** On the end screen you press "Start a new system" and then "Cancel": nothing changes. You press it again and confirm: a new seed, a start time of now, and an empty list of orders.

## When things go wrong
- **Absence:** the whole point. A player away for 8 real hours (24 game hours) finds a ship at home rather than stuck. A raid is announced 30 game hours ahead (10 real hours), so a night or a work day alone can no longer hide it. Two absences in a row still can.
- **Collisions (step 3):** an answer and the timeout at the same moment. Orders of step T are applied before the step to T+1, so an answer given at step `ask.at + 24 - 0.5` always wins. An answer that arrives after the timeout is refused (the question is gone) and changes nothing.
- **Refused orders:** answering a ship that no longer asks is refused, as today. A `salvage` for a wreck that is not open on that ship (already chosen, docked, crashed, wrong ship) is refused and changes nothing.
- **Collisions on a wreck (step 3):** only the ship's own commander can salvage its wrecks, so another player can never choose for you. If that commander sends two `salvage` orders for the same wreck (two devices), the first in step-then-id order wins and the second is refused.
- **Device clock:** in this solo version, changing the device clock moves the game. Accepted until step 3, where the database clock is used.
- **Storage blocked** (private window): the game still plays but is lost when the page closes. The screen says so once.

## On the screen
- Near the day and hour: "Next step in 7 min", in real minutes. The pause and fast buttons are gone.
- In a ship's question: "Comes home on its own in 5 h", in game hours like every other timer on screen. No countdown when no safe way home exists.
- An open wreck shows in the same alert place as a question, without stopping the ship: "Kestrel found a wreck. Choose before it docks." with the two buttons. Also in the ship's card in the Fleet sheet.
- The raid alert counts down from 30 h instead of 14 h, and adds the real clock time of the hit: "Raiders in 30 h (06:00)". It is the most dangerous timer, so it is the one that also gets real time.
- The energy and ore gauges say "−24 per game day" instead of "−24 a day", so nobody reads a game day as a real day. Not "per 8 h": on this screen "h" always means game hours.
- "While you were away": shown when the page opens, or when a hidden tab comes back (Louis, plan review), and at least one message was written since the last visit. A short list, newest last, closed with one button. The time of the last visit is kept on this device only. The rules keep only the 30 newest messages (`S.log`), so after a very long absence the oldest ones are missing: the list then starts with "…and earlier events".
- "Start a new system" asks for confirmation.
- Phone: the same texts. "Next step" stays on one line in the top plate.

## Out of scope
- When the to-do list resets (today every game day, so 3 times per real day): its own feature.
- Database and multiplayer (step 3).
- A list of old games.
- Any other balance number than `raidWarn`.
- Countering raids (shields in advance): its own feature.

## Decisions
- 8 real hours = 24 game hours (decision 2), because a game should last a few real days.
- Time runs from a start time, even with the page closed, so the game "feels real" (Louis). Refused: time only while a page is open (one game day would need 8 hours open).
- The save is the seed, the start time and the orders only. Refused: a saved copy of the game, because it gives two truths that can disagree and can be tampered with. A browser-only cache can come later if loading is slow.
- One game per browser, with confirmation. Refused: a list of old games.
- No pause or fast for players. A hidden test speed of 30 s per game day for Louis, with its own save.
- A ship with no answer for 24 game hours turns home without taking any risk, so a missed decision costs the trip and it is worth coming back (Louis). If no safe way home fits, it keeps waiting. Refused: pushing through alone.
- A wreck no longer stops the ship. Its choice stays open until the ship docks or crashes, then it is lost (game manager finding 3, accepted by Louis). Refused: a 24 h timeout on wrecks, and free ore or a free clue for being away.
- Raid warning 10 real hours = 30 game hours (game manager finding 1, Louis). Refused for now: shields set in advance, kept for a later "counter the raid" feature.
- Gauges say "per game day", and the raid alert adds the real clock time (game manager finding 5, then second review finding 1, Louis). Refused: "per 8 h", because "h" means game hours everywhere else on screen.
- Only the ship's own commander can salvage its wrecks (second review finding 3, Louis).
- Noise during a raid warning stays as today: it may make raids too easy with a 30 h warning (second review finding 2). Decided: measure "raids per game" in the build review first, and fix it in the "counter the raid" feature if it drops a lot. Refused for now: "Energy lasts until 03:40", and faster first hours for a new player.
- Timeout stays at 24 game hours (Louis, after game manager finding 2). Refused: 36 h, and choosing the danger behaviour at launch.
- Timers stay in game hours like the rest of the screen. Only "next step" is in real minutes.
- Build review finding 1, wrecks lost at the dock (busy wins 64 to 48): not fixed here. It becomes its own feature, reviewed later (Louis). Options seen: keep the wreck open until the ship launches again or crashes, with a warning on the order card before a launch loses it; or keep the rule and show when the ship docks.
- To-do reset timing: later, in its own feature.
- "While you were away" also appears when a hidden tab comes back, not only when the page opens, because phones often wake a tab without reloading it (Louis, plan review).

## Game manager reports
### Spec review, 23 Dec 2026
VERDICT: good with risks

In one sentence: the clock, the save and the timeout rule are sound and safe, but at 8 real hours per game day the raid warning and the to-do reset now punish people for sleeping and working, and no bot plays the way a real person will.

The three people (examples assume work 9:00 to 18:00, sleep 23:00 to 07:00):
- **Plays a lot (opens every hour):** covers every raid and answers every question. Gets a lot from the game. The only risk is checking compulsively because of "Next step in 7 min".
- **Opens twice a day (08:00 and 20:00):** 12 real hours between visits is 36 game hours. That is longer than the "busy" bot's gap (24 h) and longer than the timeout (24 h). Almost every question times out before this person comes back. Ships sit at the dock for 7 real hours of each 12.
- **Starts today, at 21:00:** sends a ship that moves 1 hex every 30 real minutes. A probe needs about 1 real hour. The first 20-minute session ends before anything has happened.

FINDINGS
1. **Reasoned + Measured (raids hit while you sleep).** A raid gives 4 h 40 real of warning. Any raid that starts in the first few hours of a night or a work day hits before the player is back: −34 hull or more, plus a wrecked harvester. Only you can raise shields, because Mika and Noa are bots. Measured trend: going from a visit every 4 game hours to one every 24, "raided %" goes from 0 to 12 with tasks, and from 3 to 24 without. A real person's gaps are 27 to 36 game hours, so it gets worse. That is not a fair loss: you could not see it coming in time. Smallest fix: let the player set shields in advance (a standing order that spends 25 energy when a raid starts). That keeps the decision. Another fix is a raidWarn of about 30 game hours.
2. **Reasoned (the twice-a-day player loses the heart of the game).** With 36 h gaps, most "push or come home" questions are answered by the timeout, which always means "come home". This player rarely gets to hesitate: the game hesitates for them. Smallest fix: when sending a ship, let the player pick what it does if it meets danger (come home / go around / push up to X%). Another fix is a timeout of about 36 h, so the question waits for the next visit. Waiting costs no fuel and makes no noise, only ship time the player could not use anyway.
3. **Reasoned (wrecks are lost to anyone who is away).** A wreck stops the ship for 8 real hours, then the 30 ore or the clue is gone. For the twice-a-day player that will happen at most of the 5 wrecks per sector. That is about 150 ore, almost 4 rebuilds. Smallest fix: the wreck does not stop the ship. Its choice stays open until the ship docks.
4. **Measured + Reasoned (to-do reset, out of scope but it decides the test).** Bots tick 3 tasks per game day, which is 9 per real day. An honest player who ticks 3 real tasks once a day gets about a third of the bonus. The baseline shows how much that matters: busy 64% wins with tasks, 16% without; careful 76% and 43%. Expect the real result to fall in between, or players to re-tick the same tasks 3 times a day. Do not play-test this feature before the reset feature, or the test will be measuring the reset.
5. **Reasoned (first session, and what "a day" means).** The new player starts, sends a ship, and sees nothing happen. The energy gauge says "−X a day", which a person reads as a real day, while it is 8 hours. Energy is how most games are lost (89% for the beginner), and it can run out overnight: at day 10 the drain is 78 per game day, about 88 energy over one night. Smallest fixes: write "−X per 8 h" on the gauge, show "Energy lasts until 03:40" in real time, and make the first game hours faster (still worked out from the start time, so every device agrees).

Bots and evidence: bots visit every 4, 8 or 24 game hours and answer every question at each visit, so they never reach the 24 h timeout. They do not measure this rule at all. The "busy" line (24 h, evenly spread, even at 3 a.m.) is kinder than any real schedule. Before the build review, add a bot that follows a real day, for example visits at 07:30, 12:30, 19:00 and 22:30, which gives gaps of 15, 19.5, 10.5 and 27 game hours, plus a "twice a day" bot (36 h). Use those lines as the "busy" target.

No problem found in: the save shape, the answer winning over the timeout at the same step, the "no safe way home, keep waiting" case, and confirming "Start a new system".

ASK PLAYERS
1. "Did a raid or an energy loss ever happen while you could not be there? Did it feel like your fault?"
2. "How many ship questions did you answer yourself this game, and how many answered themselves? Did you mind?"
3. (First evening) "After your first visit, did you want to come back? What were you waiting to see?"

### Spec review of the changes, 23 Dec 2026
VERDICT: good with risks

In one sentence: the 30 h raid warning and the wrecks that no longer stop the ship fix findings 1 and 3, but "per 8 h" now uses "h" for real hours on the gauges while every timer uses it for game hours, and a 30 h warning gives the player who plays a lot a long window where noise costs nothing.

DO THE CHANGES FIX MY FINDINGS
- **Finding 1, raids while you sleep: mostly fixed.** 10 real hours covers a night (8 to 9 h) or a work day. The twice-a-day player (gaps of 12 h) now sees about 5 raids in 6 in time, against about 2 in 5 before. Raids that start in the first 2 hours of a 12 h gap still hit. The spec says so ("two absences in a row still can"). That is fair.
- **Finding 2, timeout: not fixed, by choice.** The twice-a-day player still finds most danger questions already answered "come home". I keep it as a question for players (Q2) rather than argue it again.
- **Finding 3, wrecks: fixed.** The ship keeps flying and the choice waits for the next visit, as long as the trip lasts that long.
- **Finding 5: partly fixed.** "Per 8 h" stops people reading a game day as a real day. Energy running out overnight is still possible, and the gauge gives no time until empty.

FINDINGS ON THE CHANGES
1. **Reasoned (two kinds of "h" on one screen).** The gauge says "−24 per 8 h", which is real hours. The raid alert two lines below says "Raiders in 30 h", which is game hours, so 10 real hours. A player who reads "30 h" as real time thinks the raid is tomorrow evening, goes to bed and loses the station. Before this change "h" always meant game hours. Smallest fix: say "per game day" on the gauge and add the real time to the raid alert, for example "Raiders in 30 h (06:00)". One clock time on the most dangerous timer.
2. **Reasoned (the loud window gets longer: easier for the player who plays a lot).** When a raid starts, noise drops to 20, and no second raid can start while one is coming. Noise above 100 is thrown away. For 30 game hours, instead of 14, the player can push through raider nests (+25 noise each) and fly Sprint drives at no raid cost. Then a 25-energy shield takes most of the hit. Expect fewer raids per game, and so less damage growth. Today the careful bot is already never raided (0%), so for that player a raid becomes mostly an energy cost. Smallest fix: keep the noise that piles up above 100 and start the next warning as soon as a raid hits. Check "raids" per game in the build review: it should not fall much below 2.2 (careful, with tasks).
3. **Reasoned (in step 3, someone else can choose your wreck).** The spec handles two salvage orders on one wreck, which suggests any commander may send one. Mika could take the 30 ore while you wanted the flight log, and the shared pot makes ore tempting. Smallest fix: write in the spec that only the ship's own commander may salvage. The database checks it, as planned for every order.
4. **Reasoned (delaying salvage: small, no fix needed now).** Waiting adds little. The flight log picks a random ring among those still possible, so later it may say "nothing new", and a crash loses the wreck. A good player will choose at once, or just before pushing through danger. I see nothing spoiled. The only change is that you can now choose ore or log knowing how the trip went, and that is fine.
5. **Measured, to do (bots).** balance.mjs answers wrecks through `answer`. After this change it must send `salvage`, or the bots lose every wreck and the numbers drop for the wrong reason. The baseline will also move for two other reasons: ships no longer wait at wrecks, and raids are fewer and seen in time. The busy bot's 12% "raided" should fall near 0. Re-run the baseline before you compare. Bots still never reach the 24 h timeout.

NUMBERS: none (spec review). Expected in the build review: "raided %" down at every level, "raids" per game down, and win % up a little for the busy and beginner bots. If win % rises by more than about 10 points (the luck range), raids became too easy.

ASK PLAYERS
1. "When you saw 'Raiders in 30 h', when did you think they would arrive?"
2. "How many ship questions did you answer yourself, and how many answered themselves? Did you mind?"
3. "Did you ever choose what to do with a wreck later than the visit when you saw it? Why?"

### Build review, 23 Dec 2026
VERDICT: good with risks

In one sentence: the clock, the save, the 30 h raid warning and the timeout all work, but the rule that loses an open wreck when its ship docks takes 16 points of wins from the busy player and does the opposite of what this feature is for.

Tests: all 13 `node --test` tests pass, `node tests/run.mjs` 7 of 7, device code 5a8af883. The bots now send `salvage`. Only the "twice a day" and "real day" bots ever reach the 24 h timeout.

FINDINGS
1. **Measured: wrecks are lost by anyone who is away (busy wins 64 to 48).** The busy bot loses 1.59 wrecks per game and salvages 0.44, so 78% are lost. Twice a day loses 92%, real day 40%, careful about 0%. A lost wreck docks only about 8.5 game hours (about 3 real hours) after it was found. Tested in memory: with wrecks salvaged at once and the old 14 h warning, busy wins 64%, exactly the baseline. So the ship flying on is harmless, and losing the wreck at the dock is the whole drop, about 3 times the luck range on the same seeds. Scene: the Kestrel finds a wreck at 10:00 during work, docks at 13:00, the player opens at 18:30: the 30 ore are gone, and the only lesson is "check your phone at work". The second spec review said finding 3 was fixed: wrong, it assumed a trip lasts longer than the gap between visits. Smallest fix: keep the open wreck through the dock until the ship launches again or crashes ("Choose before it flies again"). Rough test (ore only, at the next visit): busy 71%, real day 53%, twice a day 38%. Louis decides.
2. **Measured: the raid warning does its job, and raids did not get too easy.** Raided % down at every level: busy 12 to 0, busy without tasks 24 to 2. Raids per game, careful with tasks: 2.2 to 1.8 (2.0 with the old warning), so not far below. With wrecks kept, the warning alone adds +7 wins for busy, +11 for busy without tasks, +10 for real day: at the edge of luck, and from fewer raid deaths (real day without tasks 23% to 2%), not from the careful player (+0). Nothing to fix. Left over: twice a day is still raided 10 to 17% once wrecks are kept (a 36 h gap is longer than the 30 h warning). That belongs to "counter the raid".
3. **Measured: the twice-a-day player almost never decides.** Per game, 3.8 questions answer themselves and 0.19 are answered by the player: 95% by the timeout. Real day 5%, busy and careful 0%. "No safe way home, keep waiting" happens about 0.03 times per game. Louis chose 24 h knowing this risk: ask players (Q3) before changing anything.
4. **Reasoned: the wreck alert gives no deadline.** "Choose before it docks" never says when. Goes away with fix 1. If not, add "docks in about 3 h".
5. **Measured: targets missed for reasons outside this feature, unchanged.** Beginner wins 10% (target 20). Careful wins 78% with tasks, 45% without (33 points, target at most 10). Careful visits with nothing to do 30% (target 25). Bots still tick 3 tasks per game day, 9 per real day.

NUMBERS (200 games per line, luck up to about 10 points)
| What | Before | Now | Target |
|---|---|---|---|
| Careful wins, 3 tasks | 76 | 78 | 60 to 80 |
| Busy wins, 3 tasks | 64 | **48** | at least 50 |
| Real day wins, 3 tasks (new bot) | none | 42 (53 if wrecks are kept) | at least 50 suggested |
| Twice a day wins, 3 tasks (new bot) | none | 19 (38 if wrecks are kept) | none |
| Beginner wins, 3 tasks | 10 | 10 | at least 20 |
| Win points lost without tasks: careful / busy | 33 / 48 | 33 / 27 (only because busy with tasks fell) | at most 10 |
| Careful visits with nothing to do | 30% | 30% | at most 25% |
| Raided %: busy / busy without tasks / careful without tasks | 12 / 24 / 3 | 0 / 2 / 1 | going down |
| Raids per game, careful with tasks | 2.2 | 1.8 | not far below 2.2 |
| Wrecks lost per game: busy / twice a day / real day | none (the ship waited) | 1.59 / 1.56 / 0.77 | close to 0 |

ASK PLAYERS
1. "Did a wreck ever disappear before you could choose? What did you think you had done wrong?"
2. "When you saw 'Raiders in 30 h (06:00)', when did you think they would arrive?"
3. "How many ship questions did you answer yourself, and how many answered themselves? Did you mind?"

### Spec and rules check after the build, 23 Dec 2026
A fresh agent compared the changes with this spec and `CLAUDE.md`. No rule broken, no case where replay and live play disagree. Fixed: "While you were away" was hidden under the end screen; a second batch of news could drop "…and earlier events"; a damaged save (an order whose step is not a whole number) played the whole game out on open. Small texts not written in the spec, chosen during the build: "X waited 24 h for orders and is coming home with N data.", "Next step in <1 min", "Back to the station", and the to-do hint "The list resets every game day, so every 8 real hours." Kept as is: the countdown "Comes home on its own" can be wrong if a probe reveals a new danger on the way home before the deadline; the ship then keeps waiting, the safe side.

## Coding plan
Approved by Louis, 23 Dec 2026. Branch `feature/real-time`.

**The idea:** the page no longer pushes time, it reads it. The save is the recipe (seed, start time, orders), and `replay()` rebuilds the game when the page opens.

**Slices**
1. **Real clock and save** (screen only). Test: started at 10:00, step 48 at 18:00, still 48 at 18:07 with "next step in 3 min"; the save opened at 02:00 the next day is rebuilt at step 96, "Day 3 00:00". Files: new `game/clock.js`, `session.js`, `local.js`, `main.js`, `console.js`, `game.html`, `sections.js`. Try: close and reopen the tab; `?test=fast`; Garage no longer stops time; "Erase the current game?".
2. **While you were away.** Test: Kestrel sent at step 48, last visit at step 48, opened at step 96: the list holds "Kestrel is home with … data". Files: `rules.js` (counter `S.said`, +1 per message), `session.js`, `console.js`, `game.html`. Also shown when a hidden tab comes back.
3. **Raid warning 30 h** (Louis writes it, Claude reviews). Test: a raid that starts at step T has not hit at T+59 and hits at T+60. Files: CONFIG, raid alert "Raiders in 30 h (06:00)", gauges "per game day".
4. **Wrecks no longer stop the ship.** Tests: examples 6 and 7, a second `salvage` is refused, `answer ore` is refused. Files: `rules.js` (`s.wrecks`, `salvage()`), `replay.js`, alert and Fleet card, `balance.mjs` (bots send `salvage`), `test.js`.
5. **Unanswered ship comes home.** Tests: examples 4, 5 and 9 (still asking at +47 steps, going home at +48; no safe way: still asking; answer at +47 wins, at +48 refused). Files: `rules.js` (`ask.at`, check in `step()`, `safeHome(s)` shared by the rule and the screen), `console.js`, `test.js`.

**Orders**
- New `salvage {ship, cell, choice}`. Refused if: game over, not your ship, ship not out, wreck not open on that ship, choice not `ore` or `log`.
- `answer` no longer accepts `ore` or `log`. No order for the timeout, nor for a new game.

**Replay: `EXPECTED` changes** in slices 2 (new number `S.said` in the state, same games), 3 (later raids), 4 (no stop at wrecks, the test player sends `salvage`), 5 (the test player answers 3% per step instead of 40%, so about 1 question in 4 times out). Not in slice 1: if it moves there, it is a bug.

**Choice that matters most:** on open, rebuild once with `replay()`, then `step()` live as the clock passes, orders applied live and saved at once. Before any order, catch up with the clock. Not taken: rebuild from zero at every step and every click.

**Risks and left out:** comets are off, so the timeout checks only dangerous hexes (comment left in the code). Device clock forward moves the game, backward makes it wait. Left out: to-do reset, database, old games list, "a day" inside rule messages. At the end: bot lines "twice a day" (36 h) and "real day" (15, 19.5, 10.5, 27 h) in `balance.mjs` for the build review.
