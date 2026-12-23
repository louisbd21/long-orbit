# Real time: one game day lasts 8 real hours
Status: spec approved (Louis, 23 Dec 2026)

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
- "While you were away": shown when the page opens and at least one message was written since the last visit. A short list, newest last, closed with one button. The time of the last visit is kept on this device only. The rules keep only the 30 newest messages (`S.log`), so after a very long absence the oldest ones are missing: the list then starts with "…and earlier events".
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
- To-do reset timing: later, in its own feature.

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

## Coding plan
