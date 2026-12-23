# Multiplayer: three commanders, three phones, one game
Status: built (23 Dec 2026), merged into `main` (23 Dec 2026)

Step 3 of `docs/online-plan.md`. The decisions were made in rounds, see `docs/features/multiplayer-map.md`.

## Question this feature answers
Do three friends feel they play **together**, or three solo games side by side?

Today Mika and Noa are bots. After this feature, Louis, Mika and Noa each open the same game link on their own phone, take their seat and command their own sector. They see each other's ships move and read each other's news, on one shared station.

## What the player can do
- Start a game and get a link to send to the two others. Open a link, tap your name once, play.
- Send your own two ships and your own probes, anywhere on the map, including your friends' sectors.
- Fit your own ships in the garage, answer their questions, choose what to do with their wrecks.
- Tick your own to-do list and see "Mika: 2 of 3 done".
- Spend the shared energy and ore, choose the lab goal, raise shields, repair, build harvesters.
- See every message with names, and a strip with the three scores.
- Compare the game's fingerprint with a friend's, to check both phones show the same game.

## Rules and numbers
**Commanders**
- Three commanders: 0 Louis (yellow), 1 Mika (pink), 2 Noa (blue). `CREW` names become Louis, Mika, Noa (no more "You").
- An order's `by` is 0, 1 or 2. Any other value is refused.
- The bots are gone: `S.mates`, `planMate`, `mateTurn`, `bearing`, `askBearing`. The `bearing` order is refused (bearings are a later feature).

**Ships: the same rules for everyone**
- Every ship follows the rules the Kestrel follows today: modules from `spec()`, launch energy (4 + 1 per hex out), launch noise, crash risk, questions, the 24 h timeout, wrecks and `salvage`, data brought home to the lab, rebuild for 40 ore. Every `if (s.by)` shortcut in `rules.js` goes away.
- Every other place that assumes commander 0 also goes: `answer()` and `options()` (`DOCK[0]`, `path(..., 0)`), `rebuild()` (`DOCK[0]`), `probeHits()` (`by === 0`), `shield()`, `tick()` and `boost()` (`point(0, ...)`), the echo and flight-log clues (`clue(0, ...)`), the first clue ("your sector").
- Ship ids never change: 0 Kestrel and 1 Heron (Louis), 2 Mika 1 and 3 Mika 2, 4 Noa 1 and 5 Noa 2. Docks are hexes 2, 6 and 10.
- A ship docks, is rebuilt and comes home to its **own** commander's dock (today `rebuild` and `options` use dock 0 for everyone).
- Only a ship's own commander can give it an order (already true in `replay.js`).
- **Third ship:** when the lab finishes "Third ship", **each** commander gets one more ship (ids 6, 7, 8: Swift, Mika 3, Noa 3). Today only commander 0 gets the Swift.

**Open sectors**
- A route may use any hex of the map, in any sector. The sector of a hex only says whose dock is nearest and how it is drawn.
- Also open: the way home (`homeWay`), the safe way home of the timeout (`safeHome`), and the survey scanner's 2 hexes around the ship.
- Distances from Louis's dock: rings 9 to 13 of a friend's sector are 9 to 15 hexes away (own sector 7 to 13). Straight line: about 34% reachable with range 11, about 88% with range 14.

**Seats that play**
- The setup lists the commanders who play: `seats: [0, 1, 2]`, or `[0, 1]` if Noa can't come. It is chosen in "New game" and never changes during the game.
- A seat that is not listed cannot be taken. Its ships exist (ids stay the same) but stay docked, its rack and its list are never used.

**The living planet and the first clue (until the clue feature)**
- The seed picks one of the **playing** sectors: the first thing `newGame` does is one draw from S.rng, `seats[floor(rnd() * seats.length)]`. The living planet is in rings 9 to 13 of that sector. Measured on 300 seeds with three seats: 103, 100, 97 games per sector.
- At the start only those 110 hexes have a chance (`w = 1`). Every other hex is 0. Same size of search as today.
- The first clue names the sector: "The telescope found signs of life far out in Noa's sector, somewhere in rings 9 to 13."
- The planet echo ("within 4 hexes of Orlo") and the flight log work for every commander's ship.

**Probes: one rack per commander**
- Each commander has their own rack of 3. One probe comes back every 10 h, in each rack on its own clock.
- A probe still costs 6 shared energy and 3 shared noise, flies 7 hexes (10, 13 with sensors, shared tech), and reads **every** hex on its line, whatever its sector.

**To-do lists: one per commander**
- The setup holds the number of tasks per commander, never their text: `tasks: [3, 3, 3]` (0 for a seat that doesn't play). The text stays on each phone (decisions 7 and 8).
- `task {task, done}` ticks a task in the list of the commander who gives it.
- Per commander and per game day: up to 3 paid tasks, each +5 shared energy and +1 point to that commander.
- A full list of at least 3 gives **that commander** one boost a day: `data` (+8 data to the lab), `probe` (fills **their own** rack) or `hush` (noise −30, shared). Only they can use it.

**Shared by everyone**
- Energy, ore, hull, noise, raids, harvesters, the tech the lab has finished.
- One lab goal. Anyone can change it with `tech`. The newest order wins, nothing is lost (progress is kept per technology). Message: "Mika set the goal: Strong frames."
- Shields and repair: anyone can do them.

**Personal score**
- Points go to whoever did it: the ship's commander for a hex (1), a planet (3) or the living planet (15), and the commander who gave the order for a harvester (2), shields (2), a task (1) or a full list (3).
- In any sector. Exploring a friend's sector gives **you** the points. A hex gives its points once, to the first ship that explores it.

**Messages**
- One list for everyone, with names: "Mika 1 found a wreck", "Noa finished a task. Station +5 energy.", "Louis set the goal: Deflectors."
- The log keeps the 100 newest messages (today 30), so "While you were away" still has its start after a 24 h absence (game manager: 21 to 26 messages per game day).

**The database (Supabase)**
- Table `games`: `code` (short and hard to guess, like `k7x2p`), `seed`, `seats`, `tasks` (the counts), `step_ms` (real milliseconds per step: 600000, which is 10 real minutes, or less for a test game), `start` (the database clock, set when the row is made).
- Table `orders`: `id` (given by the database), `game`, `by` (0, 1 or 2), `type`, `details` (JSON), `created_at` (the database clock).
- **The step of an order comes from the database clock**: `tick = floor((created_at − start) / step_ms)`. Never from the phone.
- Rights for the public key: read both tables, add rows to both, never change or delete a row.
- An order counts only once the database has it. Each phone rebuilds the game from the full sorted list (step, then id) when a new order arrives. It never just adds the newest one at the end.
- The current step on each phone comes from the database clock too: on open, the phone asks the database for its time (a small `now()` function), measures how far its own clock is, and corrects it.
- A phone runs a step about 15 real seconds after its boundary, not at once. So an order sent just before the boundary has time to arrive, and the replay never rewrites something a player already saw (a crash, a raid). At test speed the wait is shorter, in proportion.
- Test games: `game.html?test=fast` creates a game with `step_ms` = 625 ms (1 game day = 30 real seconds), so Louis can test with three browser tabs.
- Accepted risk until the login (step 4): anyone with the link and the public key can give orders as any commander. The database does not check who you are.

**Numbers:** `CONFIG` does not change in this step, nor the clock (1 game day = 8 real hours). Comets stay off. The game manager measured that the game is much harder with three real commanders (careful 59%, busy 15%, against 78% and 48% today). Rebalancing is its own step, in the backlog (Louis). The to-do list still resets every game day (8 real hours), to be reviewed after the first games (Louis).

## Examples
These work on every seed. Ring 2 always has the same 12 empty hexes (ids 0 to 11), the docks are always 2, 6 and 10, and every game starts with 160 energy, 80 ore, noise 0 and three full racks.

1. **Mika's ship is a real ship and pays like yours.** Step 0, `send {by: 1, ship: 2, cell: 7, safe: true}`. Accepted. Route `[7]`, energy 160 → 155 (4 + 1 hex), noise 0 → 9 (standard engine). Today the bot ship pays 0 energy.

2. **Into a friend's sector.** Step 0, `send {by: 0, ship: 0, cell: 4, safe: true}` (hex 4 is in Mika's sector). Accepted. Route out `[3, 4]`, back `[3, 2]`, energy 160 → 154. Today this order is refused.

3. **Points in a friend's sector.** Step 0, `send {by: 0, ship: 0, cell: 28, safe: true}` (hex 28 is ring 3 next to Noa's dock, always empty and not yet explored). Accepted. Route `[1, 0, 11, 28]`, energy 160 → 152, noise 0 → 9. At step 12 the Kestrel explores hex 28: scores go from `[0, 0, 0]` to `[1, 0, 0]`, and the Kestrel carries 1 data. Noa gets nothing.

4. **Not your ship.** Step 0, `send {by: 1, ship: 0, cell: 3, safe: true}`. Refused: the Kestrel is Louis's. Energy stays 160, the Kestrel stays docked. Same for `by: 3` on any ship.

5. **One rack each.** Step 0, `probe {by: 1, angle: 1}`. Accepted. Mika's rack 3 → 2, Louis's and Noa's racks stay 3, energy 160 → 154, noise 0 → 3. At step 20 (10 h) Mika's rack is back to 3.

6. **One list each.** Step 0, `task {by: 2, task: 0, done: true}`. Accepted. Energy 160 → 165, scores `[0, 0, 1]`, message "Noa finished a task. Station +5 energy." Louis's list and his 3 paid tasks of the day are untouched. Then Noa ticks tasks 1 and 2: Noa may send one `boost`. A `boost {by: 0, boost: 'hush'}` from Louis is refused, because his list isn't full.

7. **The lab goal changes hands.** Step 0, `tech {by: 0, tech: 'tank1'}`: accepted, message "Louis set the goal: Extended tanks." Step 2, `tech {by: 1, tech: 'hull1'}`. Accepted. The goal is `hull1`, the progress of `tank1` is kept (0), and the message says "Mika set the goal: Deflectors."

8. **The clue names the sector, among the seats that play.** Seats `[0, 1, 2]`: the test takes the first seed from 1 upward whose planet is in Noa's sector (sector 2). At step 0 the first clue is "The telescope found signs of life far out in Noa's sector, somewhere in rings 9 to 13." Exactly 110 hexes have a chance, all in sector 2, rings 9 to 13. `bearing {by: 0, mate: 1}` is refused and changes nothing. With seats `[0, 1]`, seeds 1 to 300: the planet is never in sector 2, and `send {by: 2, ship: 4, cell: 11, safe: true}` is refused.

## When things go wrong
- **A friend is away for 8 real hours or more.** Their ships answer nothing and come home after 24 game hours (8 real hours), as today. Their rack stays full and their tasks stay unticked, so the station gets less energy. Their sector is open, so the other two can explore it and find the planet there.
- **A seat that doesn't play** (not in `seats`). It cannot be taken, and the planet is never in its sector. Its ships stay docked. Anyone can still explore that sector.
- **A playing seat nobody opens.** Same as a friend away for a long time: the game runs, their ships stay docked, the planet may be in their sector and the others must go there.
- **Two orders at the same moment.** The database gives each order its own id. Orders are applied by step, then id, on every phone. If two friends spend the last 30 ore at the same step, the first is accepted and the second is refused. Its sender reads "Refused: the station changed before your order arrived." (The rules only say yes or no, not why.) Two `tech` orders: the later one is the goal.
- **Two ships explore the same new hex at the same step.** The ship with the smaller id gets the points (ships move in id order, the same on every phone).
- **Two phones on the same seat.** Allowed until the login. Both play as that commander. Their orders mix by step and id like anyone else's.
- **No connection.** The order is not sent and does not count. The screen says "Not sent: no connection" and the game does not change. Nothing is applied before the database has it.
- **Refused orders change nothing and never crash:** `by` not 0, 1 or 2, another commander's ship, `bearing`, a `boost` when your own list isn't full, a `task` outside your list, an unknown game code.
- **Restart.** Nobody can end a shared game. It ends only by a win or a loss. "New game" makes a new link and leaves the old game as it is.

## On the screen
- **No link (`game.html`):** a "New game" button. You tick who plays (Louis, Mika, Noa: all three ticked at first). It creates the game and shows the link with a copy button.
- **A link, first visit on this phone:** one big button per playing seat, in their colours. Tap one: this phone remembers the seat for this game.
- **Top strip, one line, also on a phone:** the three names in their colours, each with their score and tasks ("2/3"), and "last order 3 h ago" if it fits. On a narrow phone, initials.
- **The map:** every ship in its commander's colour. Tapping a friend's ship shows its card with no buttons.
- **Alerts and buttons** for questions and wrecks: only on the ship's own commander's screen. The others see the message.
- **Your racks and your list:** only yours. Your friends' racks appear in their cards ("rack 2/3").
- **Tech:** "Goal: Strong frames (set by Mika)". Nothing else changes in the tech tree (its UX review is in the backlog).
- **Messages:** everyone's, with names.
- **Fingerprint:** a short code in the menu, for example `5a8af883`. Two phones on the same game at the same step show the same code.
- **Sending:** the button says "Sending…" until the database answers (usually under a second).
- **Energy warning:** the Send and Probe cards say "after this: X days of energy left" (game manager finding 3: one friend who launches a lot can sink the station). Screen only.

## Out of scope
- Login, and task text in the database (step 4, decision 7).
- The first clue design (what it says about the sector): its own feature. Here it simply names the sector.
- Bearings: switched off, their own feature later.
- Tech tree UX review: backlog.
- New co-op features, a vote to abandon, chat.
- Wrecks lost at the dock (backlog).
- Comets stay off. Their lanes still only use sector 0.
- Checking on the database side who gives an order for which commander (comes with the login).
- Rebalancing the numbers for three commanders (backlog). Tasks once per real day instead of per game day (to review after the first games).
- A friend joining a seat that was not ticked at the start.

## Decisions
- No new co-op features now: today's links (shared pot, lab, raids) must work between real people. Refused: inventing new ones before a first real game.
- Database and three devices from the start, rules changed at the same time (Louis, 3b). Refused: rules first on one device, network only. Safety nets: Node tests replay three commanders' orders, fingerprint on screen.
- Any ship flies into any sector (Louis). Why: an absent friend must never block the win. Refused: closed sectors.
- Mika's and Noa's ships are real ships exactly like Louis's (Louis, 5a). Refused: standard parts until step 4, bot ships.
- One to-do list per commander, text on the phone (Louis, 6a). Refused: only Louis's list, no tasks until step 4.
- The first clue: its own feature (Louis). Until then the planet is in a sector picked by the seed and the clue names it (Louis, 10b). Refused: always Louis's sector, no sector named.
- One probe rack of 3 per commander (Louis, 8b). Refused: one shared rack, one probe each.
- Bearings off, their own feature later (Louis). Refused: two shared telescopes, one telescope each.
- One shared lab goal, anyone changes it, newest wins, the screen says who (Louis, 11a). Refused: locked goal, one goal each. Tech tree UX: backlog (Louis).
- Points to whoever did it, in any sector. The score should matter (Louis).
- A game link, tap your name, remembered on the phone (Louis, 14b). Accepted risk: anyone with the link can play any seat until the login. Refused: one game on the site, secret link per seat.
- Everyone sees all messages, with names (Louis, 15a). Refused: own news only, own news first.
- Nobody can end a shared game, "New game" makes a new link (Louis, 16a). Refused: anyone abandons, a vote.
- A strip with names, scores, tasks, last order (Louis, 17a). Refused: a Crew sheet only, nothing.
- Balance for three commanders: its own step, in the backlog (Louis, after spec review 1). Refused: rebalancing inside this step. Accepted: the first real game runs on today's numbers, measured much harder.
- To-do list resets every game day, as today (Louis). To review after the first games. Refused for now: paying tasks once per real day.
- The setup lists the seats that play, and the seed picks the planet's sector among them (Louis, finding 4 option b). Refused: starting only when all three seats are taken.
- Screen fixes from spec review 1, kept unless Louis objects: energy warning on Send and Probe, steps run 15 s after their boundary, 100 messages, a generic "refused" text, the database clock from a `now()` function, exact examples.
- How we will know: Louis asks the players after the first real game. Counted from the orders: ships in a friend's sector, lab goal changed by someone else, orders per commander per real day, who found the planet, final scores.
- Each commander gets a third ship when the lab finishes "Third ship" (Louis). Why: the tech is shared. Refused: only Louis gets the Swift, as today.

## Game manager reports
### Spec review 1 (23 Dec 2026)
VERDICT: rethink (the economy only). The rules part of the spec is sound. The line "Unchanged: every number in CONFIG" cannot hold.

In one sentence: the two bots were quietly paying for the station (about 21 free energy a day from their tasks, and 4 ships that flew for free), so with three real commanders and today's numbers the game depends almost entirely on everyone ticking real tasks.

How I measured: a copy of rules.js and replay.js that follows the spec, and a balance script with 3 commanders (same bot brain per seat, each on its own visit clock), in the scratchpad (`mp/`: rules.js, replay.js, examples.mjs, balance3.mjs, balance3b.mjs, knobs.mjs). No repo file was touched. Current tests pass (13/13, replay code 5a8af883). These are bots, not people. With 150 to 200 games a line, differences under 10 to 12 points can be luck.

**Findings**
1. **Measured: the station starves without the bots.** Tasks are now the main fuel, not a small bonus (decision 6).
   - 3 careful players: 59% with 3 tasks a day, 3% with none (lost without tasks: 56 points, target 10 at most).
   - 3 busy players: 15% with 3 tasks (target at least 50%).
   - 3 "real day" players: 47% with 3 tasks, 2% with none.
   - Cause: launch energy. If launches were free like the bots', careful with 0 tasks goes from 3% to 58%. But then raids climb, and the cost of "how far to push" disappears.
   - No single number reaches the target. Drain 24→12 with growth 6→5 gives careful 82, real day 76, but still 10 to 22% with 0 tasks. Start energy 260, or launch 2 + 0.5 per hex, help less.
   - Busy may partly be a bot artefact: the busy bots build 2.5 harvesters per game, the careful ones 11.9.
   - Smallest fix: remove "CONFIG unchanged" from the spec. Make balance a separate step before the first real game. Update tests/balance.mjs to 3 commanders (balance3.mjs is a starting point) and add a "real day" line to docs/targets.md.
2. **Reasoned + Measured: "3 tasks a day" really means 3 tasks every 8 real hours, so 9 real tasks a day per friend.** The list resets each game day.
   - At 1 task per game day: careful 15%, real day 8%, busy 3%.
   - The scene that worries me: the strip says "Noa 0/3" and Noa becomes the reason the station died. That is guilt, not play.
   - Smallest fix (a rule change, Louis decides): pay tasks once per real day (every 3 game days), or balance the game for 1 task per game day.
3. **Measured: one friend can sink the station by launching a lot.** The point score pushes them to do it.
   - A "point hunter" sends every ship to the nearest unexplored hex in a friend's sector. Careful players go from 62% to 22%, real day from 50% to 17%. Their own score also falls (63 against about 96).
   - Probe spam: 62 → 47 (borderline luck).
   - Spending the ore on modules: 62 → 50 (within luck).
   - Lab goal switching: no effect (62 → 62, 50 → 54). Progress is kept, so it is harmless.
   - Smallest fix, screen only: Send and Probe show "after this: X days of energy left".
4. **Measured: an empty seat whose sector holds the planet.**
   - From the two other docks, range 11 reaches only 51% of those 110 hexes, range 14 reaches 99%.
   - 2 careful players: 72% if the planet is in a present player's sector, 51% if it is in the empty seat's.
   - Louis alone: 39% if the planet is in his sector, 12% if not. Since that is only 1 game in 3, about 21% overall, against 78% today with bots.
   - Smallest fix: start the real game only when all three seats are taken. Or put the playing seats in the setup and let the seed pick among them.
5. **Measured: a third ship for every commander makes the game harder.**
   - Careful players win 62% when everyone gets one, 76% when only Louis gets the Swift (150 games, luck about 12).
   - It arrives around day 6 (careful) to day 8.4 (real day), in 55 to 78% of games.
   - Reasoned: giving it only to Louis is unfair, because the whole lab paid for it.
   - Smallest fix: give one to each commander, and include it in the energy rebalance from finding 1.

**Also checked**
- Examples 1 to 8: all hold on 300 seeds in the reviewer's implementation (Measured). The planet's sector comes out about evenly over 300 seeds: 103, 100, 97. To make them exact, say: how the seed picks the sector (one `rnd()` from S.rng, at a fixed place in `newGame`); that the first `tech` order also writes "Louis set the goal: Extended tanks."; how example 8 finds its seed. Also list `answer()` (it uses `DOCK[0]` and `path(...,0)`), `shield()`'s `point(0)` and `probeHits`' `by===0` filter: they are not `if (s.by)` shortcuts, so the blanket line in the spec misses them.
- Chance outside S.rng: none needed.
- Hidden features: "Refused: not enough ore": the rules only return false, so the screen must guess the reason. Drop the reason, or list the reasons in the spec. Clock correction needs a time source from the database (an RPC `now()` or the HTTP Date header). "Last order 3 h ago" is screen only, fine.
- Late orders (Reasoned): an order sent just before a step boundary can arrive after the phone has already run the next step. The replay then rewrites the past, for example a crash already seen disappears. At test speed (625 ms per step) this will happen often. Smallest fix, screen only: a phone runs a step about 15 s after its boundary.
- Messages (Measured): 21 to 26 messages per game day, so 28% of 8-hour absences overflow the 30-message log, and every 24-hour absence does. "While you were away" loses its start. Smallest fix: keep about 100 messages.
- Score (Measured): in won games, the owner of the planet's sector has the top score 64% of the time (33% would be chance), and finds the planet 72 to 97% of the time. So the seed largely decides the score.
- Empty visits (Measured): careful players have nothing to do on 46% of visits (target 25% at most, today 30%). Real day players: 9%.
- 8-hour absence of one friend (Reasoned): fine for raids. With three people, someone is likely to see the 10-hour warning.

**Numbers** (won %, careful / busy / real day / beginner, 3 tasks; then careful with 0 tasks)
- Now (1 player + 2 bots): 78 / 48 / 42 / 10; 45 with 0 tasks.
- 3 commanders, today's CONFIG: 59 / 15 / 47 / 7; 3 with 0 tasks.
- Targets: 60–80 / at least 50 / none yet / at least 20; within 10 points of the 3-task number with 0 tasks.

**Ask players**
1. "How many tasks did you really tick each 8 hours? Did you feel you were letting the others down when you didn't?"
2. "Did you ever hold back a ship or a probe to save the shared energy, and did you talk about it?"
3. "When the clue named one friend's sector, what did the other two do? Did it feel like a team plan or like watching?"

### Build review (23 Dec 2026)
VERDICT: good with risks. The build matches the spec and is safe to play-test, but the economy is as hard as spec review 1 said (the spec accepted this), so the first real game depends on all three friends ticking tasks.

Tests: 26/26 rule tests, replay tests pass, code 83d901a5 (was 5a8af883: the bots are gone). The three-tab browser flow was not run by the reviewer (read only).

**Findings**
1. **Measured: the game is hard, real day worse than predicted.** Careful 56% (review 1: 59), busy 13% (15), beginner 5%, real day 38% (47, borderline luck at 200 games). Smallest fix: keep the rebalance as the next step; do not tell the friends the first game is fair; add a "real day" line to `docs/targets.md`.
2. **Measured: tasks are the fuel, no cushion.** With 0 tasks: careful 4%, real day 3%. Busy with 3 tasks runs out of energy in 88% of games. Reasoned: "Noa 0/3" in the strip while the station dies is guilt, not play. Smallest fix, screen only: show tasks done in a neutral colour, never missed tasks in red. (Built that way: the strip shows "0/3" in a neutral colour.)
3. **Measured: careful players have nothing to do on 48% of visits** (target 25% at most); beginners 36%, careful with 0 tasks 70%. Smallest fix: when energy is low, offer a real decision on the home screen. (Not in this step: a new feature.)
4. **Reasoned, checked in the code: the late-order safety nets are in place** (15 s wait, step written by the database trigger, `by` checked 0 to 2, phones only insert and never write `tick` or `created_at`, 100 messages, energy warning, no `Math.random`, `Date` or `localStorage` in the rules). At test speed the wait is about 16 ms, so late orders sometimes rewrite what a phone showed. Smallest fix: tell the testers.
5. **Reasoned: a spoiler is possible and accepted.** Anyone with the link can play any seat, anyone with the public key can list games. Smallest fix: none now; tell the friends to open only their own seat.

**Also checked:** the balance bots use the new rules (three seats, own racks and lists, third ship each); they do not test the screens, the database or goal changes. `docs/targets.md` still has the numbers measured with bots.

**Numbers** (won %: careful / busy / real day / beginner with 3 tasks; careful with 0 tasks)
- Before, with bots (baseline on main): 76 / 64 / 42 / 10; 43.
- Spec review estimate, 3 commanders: 59 / 15 / 47 / 7; 3.
- Now (new baseline, 200 games per line): 56 / 13 / 38 / 5; 4.
- Target: 60 to 80 / at least 50 / none yet / at least 20; within 10 points with 0 tasks.

**Ask players**
1. "How many tasks did you really tick each 8 hours? Did you feel you were letting the others down when you didn't?"
2. "Did you ever hold back a ship or a probe to save the shared energy? Did you talk about it before or after?"
3. "When the clue named one friend's sector, what did the other two do? Did it feel like a team plan or like watching?"

## Coding plan
Approved by Louis on 23 Dec 2026, with his three answers: the database computes the step of an order, paint shows only in the garage (replaced on 23 Dec by `own-colour.md`: commander's colour until painted, then the paint everywhere), `tests/balance.mjs` plays three seats. Branch `feature/multiplayer`.

**Slices** (each one tried with three tabs, `?test=fast`)
1. **One game, many tabs (database).** Test: a phone runs step 48 only 15 real seconds after 8 real hours. Files: `database/setup.sql` (tables `games`, `orders`, clock function, rights), new `game/net.js` (only door to Supabase), `session.js`, `game.html`, `ui/sections.js`, `ui/sheets.js`, `rules.js` (setup holds task counts), `TASKS0` moves to `tasks.js`. Try: two tabs, Louis and Mika; the Kestrel moves in both, same fingerprint. Mika's orders still refused.
2. **Mika's and Noa's ships are real ships.** Tests: examples 1 and 4. Bots gone, every `if (s.by)` gone, own dock in `answer`, `options`, `rebuild`, `arriveHome`, clues; `applyOrder` accepts by 0, 1, 2. Screen: ships in commander colours, friend's ship card without buttons, questions and wrecks only for the owner, garage lists my ships, no bearing button.
3. **Open sectors.** Tests: examples 2 and 3. `path()`, `send()`, `safeHome()`, scanner, `probeHits()` stop checking the sector. Screen: any hex can be a goal, range line over the whole map.
4. **One rack and one list each.** Tests: examples 5 and 6. Racks, lists, paid tasks and boosts per commander; `fire`, `tick`, `boost`, `shield` know who gives the order. Screen: my rack, my list, top strip with names, scores, tasks. `tests/balance.mjs` plays three seats.
5. **Seats and the living planet.** Test: example 8. `seats` in the setup, first draw of `newGame` picks the sector, weights and clue follow it. Screen: New game ticks who plays, seat buttons only for playing seats.
6. **Shared lab, third ship, messages with names.** Tests: example 7, and "Third ship" gives ships 6, 7, 8. `S.goalBy`, 100 messages, names in messages. Screen: "set by Mika", energy warning on Send and Probe, "last order" in the strip.

**Orders:** no new type. `bearing` leaves `ACTIONS`. Every order is refused if `by` is not a playing seat, or if it is about another commander's ship. Probe: own rack empty. Task: outside own list. Boost: own list not full. A database row becomes `{...details, id, tick, by, type}`: details can never overwrite who or when.

**Replay:** the expected code in `public/test.js` changes in every slice, on purpose (slice 1: task texts leave S; slice 2: bots gone, their ships pay; and so on). From slice 2 the test player plays the three seats.

**The choice that matters most:** the database writes the `tick` of each order when the row arrives (trigger, spec formula), and `start` is kept in milliseconds. No phone reads a date. Refused: each phone computes the tick from `created_at` (a date with microseconds may be read differently on an iPhone).

**Risks and left out:** the hard-coded seeds of two tests in `tests/rules.test.mjs` are found again by a search (same check, not weaker). At test speed the 15 s wait is about 16 ms, so late orders sometimes rewrite what was seen (test only). A missed realtime message: the full list is loaded again when the connection or the tab comes back. Anyone with the public key can list games (accepted until the login). The step 2c local save is not carried over. Left out: everything in "Out of scope"; comets stay in sector 0; tips stay shared.

## After the build reviews (23 Dec 2026)
A fresh agent compared the changes with this spec and `CLAUDE.md`: nothing against the rules. Fixed after its report:
- An order judged before the database's reply arrived (the live channel was faster) never got its verdict: the button stayed on "Sending…" and the card stayed open. `session.js` now keeps the verdict of every order (`fate`). Checked in the browser with the live row first: stuck without the fix, answered with it.
- A bad game row (`tasks: [-1, 3, 3]`, seats `[0, 0, 1]`) could crash every phone or tilt the planet's sector: `games.sql` now accepts only sorted seat lists and 0 to 10 tasks.
- "Last order" reads the date cut to milliseconds, which every browser reads.
- Missing from the build: "Mika 1 found a wreck." and "Mika 1 stopped: asteroid zone ahead. It waits for orders." are now messages, so friends read them (spec: "the others see the message"). The replay code changed for this: 367b618b.
- "Sending…" is now on the pressed button, as the spec says.

Not changed, and why:
- The SQL is in `database/games.sql`, not `setup.sql`: `setup.sql` was run in step 1 and cannot run twice.
- `tests/balance-baseline.json` now holds the three-seat numbers (approved with the plan). The old numbers, with bots, are in git and in `docs/game-rules.md`.
- `firstRaid()` in `tests/rules.test.mjs` now picks a game that lasts until the raid hits: the station ran out of energy first in the old one. The checks did not change.
- Raiders are drawn coming from Louis's side on every screen: the same on every phone, and the spec says nothing about it.
- Found while building: in slice 5 a broken line in `test.js` made the test player crash, and the expected code was set to the code of an empty list. Found and fixed in slice 6; since then every line of `node tests/run.mjs` is read, not only the last one.

