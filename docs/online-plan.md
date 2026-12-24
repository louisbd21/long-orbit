# Online version: plan, decisions, status

**Goal:** Louis plays Long Orbit online with two friends, each on their own device.

## Status (22 Dec 2026)
- [x] Step 1: shared counter page. Online, says Louis. To confirm: three people on three devices saw the same number.
- [x] Step 2: fixed time steps and replay, written and tested in Node and Chrome. To confirm: `/test.html` gives the same code on every friend's phone and computer (iPhone and Firefox matter most).
- [x] Step 2b (23 Dec 2026): `public/game.html`, the solo page split into small files that use `rules.js` and `replay.js`. Plays like the solo page, Mika and Noa still bots. Checked in headless Chrome, computer and phone size: a full game rebuilt from its orders with `replay()` gives the same fingerprint. To confirm: Louis plays it on his computer and phone.
- [x] Step 2c (23 Dec 2026): real time, built on `feature/real-time` (`docs/features/real-time.md`). The game runs on the real clock from its start time, 1 game day = 8 real hours, saved in this browser as seed + start time + orders, rebuilt with `replay()` when the page opens. No pause, no fast. `game.html?test=fast`: 1 game day = 30 real seconds, in its own save. Next feature to plan: wrecks lost at the dock (build review finding 1, busy wins 64 to 48). To confirm: Louis plays it on his computer and phone.
- [x] Step 3 (23 Dec 2026): three commanders on three devices, built on `feature/multiplayer` (`docs/features/multiplayer.md`), not merged yet. One game in the database (`database/games.sql`), a link per game, tap your name once. Mika's and Noa's ships are real ships, sectors are open, one rack and one list each, the seed picks the planet's sector among the seats that play. Checked in headless Chrome with a fake database (three tabs, same fingerprint). To do by Louis: run `database/games.sql` in Supabase, then play a test game with three tabs (`game.html?test=fast`), then on three devices.
- [ ] Step 4: login, task text in the database, the database checks who may give an order for which commander. (Garage, tech, raids and lists for three commanders are in step 3.)
- [ ] Step 5: play a first game over a few days.

## Decisions by Louis
1. Own website (Vercel) + small database (Supabase). Friends need no Claude account.
2. First real game: a few days. **One game day = 8 real hours** (decided 23 Dec), so 1 game hour = 20 real minutes and one step of 0.5 h = 10 real minutes.
3. The living planet is in any one of the three sectors, picked by the seed.
4. A ship that meets danger waits for its captain, then comes home if nobody answers. **Delay: 8 real hours = 24 game hours = 48 steps** (decided 23 Dec). Compute it from the time the ship stopped, so every device agrees. In CONFIG it is a number of game hours (24), never real time: `rules.js` has no clock.
5. Ore: one shared pot, no limit, anyone can spend it all.
6. To-do list: a small bonus, not essential. The base game must be rebalanced (careful bots win only 12% without tasks).
7. Friends see each other's full tasks. So a real login comes before any task is saved.
8. (23 Dec) To-do list in `game.html`, kept simple for now: ticking a task is an order (`task`). The text stays on the device (localStorage) and can be renamed at any time. The number of tasks is fixed when a game starts: no add or remove button until there is an order for it.
9. (23 Dec) The tuning sliders are gone. Only "Show the whole map" (screen only) and "Restart" remain.
10. (23 Dec) Real time: spec approved in `docs/features/real-time.md`. The game runs from a start time even with the page closed, the save is seed + start time + orders, a ship with no answer for 24 game hours turns home without risk, wrecks no longer stop the ship (new order `salvage`), raid warning 30 game hours (10 real hours). Coding plan approved the same day, built on `feature/real-time`. "While you were away" also shows when a hidden tab comes back.
11. (23 Dec) Step 3, multiplayer: planned in parts in `docs/features/multiplayer-map.md`. Database and three devices from the start, rules changed at the same time (refused: rules first on one device). No new co-op features now: today's links (pot, lab, raids, bearings) must work between real people, new ideas come later.
12. (23 Dec) After playing it online, the game feels slow to watch, but it stays at 1 game day = 8 real hours for now. What each action takes in real time, and the ways to speed it up: `docs/time-table.md`.
13. (23 Dec) The `game-manager` agent runs on Sonnet (`model: sonnet` in `.claude/agents/game-manager.md`) to use fewer tokens. Its last three reviews on Opus cost 0.4 M to 3.9 M tokens re-read each. Check its next spec review against the earlier ones: if its judgement drops, go back to Opus.
14. (23 Dec) Own colour: built in `docs/features/own-colour.md`, on main. Each ship shows in its commander's colour everywhere (map, dock, rack, list, garage) until it is painted, then its paint shows everywhere on every device. Paint 0 "Butter" becomes "Own colour". Screen only. Replaces the step 3 decision "paint shows only in the garage".
15. (23 Dec) Top bar simplified, screen only, spec approved (`docs/features/top-bar.md`): the time plate shows only the day and hour. "Next step in X min" and the commanders strip (points, lists, "last order X ago") go. Points and lists stay in the Crew sheet. After the first game with friends, ask if they missed knowing who played last: if yes, "last order X ago" comes back in the Crew sheet.
16. (23 Dec) Captain selection, a small feature before step 4: built in `docs/features/captain-selection.md`, on main. The join page shows each seat's portrait, and each player gives their captain a name once, as a new order `name`, seen by all. Letters only, 12 at most, no two the same. Portraits in `public/game/art/captain-1.png` to `captain-3.png`.
17. (23 Dec) Game start briefing, screen only: `docs/features/game-start.md` (draft). Once per game on each phone, after "Who are you?": a 10-second camera flight over the real map (dock, fog, far rings of the planet's sector, back to the cockpit), the goal and five mission lines that stay on screen, then Take command. No Skip. "Watch again" in the Crew sheet. Reduce motion: no flight. After the first game, ask: "After the briefing, did you know what to do?" and "Did you expect the waiting?"
18. (23 Dec) Tech tree and garage UX, planned in three parts (`docs/features/tech-garage-ux-map.md`). Part 1, screen only, built and merged on main on 24 Dec (`docs/features/tech-garage-ux.md`). The Tech button keeps its pulse when the lab has no goal and data waits (coding plan, option a): part buttons at the top of the garage, greyed techs with "After ...", check mark and "New" tags kept on the phone until seen, the garage opens on the new part. Part 2 (rule): data is spent only on "Buy for X data", no lab goal, data is a shared pot like ore. Part 3 (rule): a harvester tech.
19. (24 Dec) Bug fix, screen only, built on `feature/away-scroll` (`docs/features/away-scroll.md`): a long "While you were away" list pushed "Back to the station" off the screen. The title and the button stay fixed, only the list scrolls, and it keeps the player's place when new lines arrive. Only the button closes the box. About 3 lines visible on a landscape phone is accepted.
20. (24 Dec) Faster probes: `probeHours` 0.45 → 0.225 game hours per hex (commit d519f6f), kept by Louis. A probe's result comes back in 32 min (reach 7) to 59 min (reach 13) of real time; the rack and its 10 h reload stay the brake. Game-manager review: good to go, balance unchanged within luck, same reveal on every device. Rule 5 done the same day: `EXPECTED` d5e98e93, old game recorded again. After the first game, ask: "After firing a probe, did you wait for the result or come back later? Too fast or too slow?"
21. (24 Dec) Taken captains, screen only: `docs/features/captain-lock.md`, built on `feature/captain-lock` (24 Dec), screen only, `EXPECTED` unchanged. On "Who are you?", a named captain is greyed "Taken"; a tap asks "Are you Zed?" with It's me / Back, so a wrong tap cannot take a friend's captain but a player can get back to their own on another device. Nobody else is told. Reverses the captain-selection decision "tap a named card and play". No "You cannot change it afterwards" line (kept out after the review). Three questions for the first game in the spec.

## How the screen is built (steps 2b, 2c and 3)
- `game/session.js` is the only door to S. `give('send', {ship, cell, safe})` sends the order to the database (`game/net.js`, the only file that talks to Supabase) and waits. The database gives it its id and its step (`tick`, written by a trigger from the database clock). The order counts only then: `give()` resolves to true or false once the rules have judged it, null if it was not sent.
- Step 3: `game/lobby.js` shows "New game" (tick who plays, then a link `game.html?g=k7x2p`) or "Who are you?" the first time a phone opens a link. Since captain selection: "Who are you?" loads and rebuilds the game first, shows one card per captain (portrait, current name), and a captain with no name joins by giving one (order `name`). Since captain-lock: a named captain is greyed "Taken", a tap asks "Are you Zed?" and It's me only remembers the seat on this phone (`game/ui/captain-card.js`). The seat is remembered only once the name is accepted. The phone remembers its seat per game (`longorbit.seat.<code>`), its last visit (`longorbit.seen.<code>`) and, since tech-garage-ux, its "New" tags not yet seen (`longorbit.new.<code>`, `game/news.js`). Nothing else is saved on the phone: the game is in the database.
- Step 3: a new order from anyone arrives by the live channel. If its step is already played, the whole game is rebuilt with `replay()`. Otherwise `catchUp()` applies it when it gets there. The full list is loaded again when the connection or the tab comes back.
- Step 3: the phone asks the database its clock (`clock_ms()`) and corrects its own. It runs each step 15 real seconds after its boundary (`lag()` in `clock.js`, less at test speed, in proportion), so an order sent just before has time to arrive.
- `game/local.js` holds what belongs to one screen: selection, open sheet, garage preview, messages, "While you were away". The rules do not say what is new: `look()` before a change and `react()` after it give the "New" tags to `game/news.js`. A tag goes once it was fully on screen and the player moved on (closed Tech, left the garage category).
- Time (step 2c): `game/clock.js` gives the current step from the start time: `floor((now - start) / 10 min)`. On open, `session.js` rebuilds the game with `replay()` up to that step, then `catchUp()` calls `step()` each time the clock passes one. `S.said` counts messages so the screen knows which ones are new. (Until step 3 the save was in localStorage, `longorbit.game`.)
- Drawing: `local.acc` is how far the clock is between this step and the next, in game hours. Ships, probes and raiders are drawn at `shownT() = S.t + acc`, kept within their current leg, so they glide. A ship can wait on a hex for up to half a step (Sprint drive legs are 0.9 h).
- An order happens at the current step (`S.tick`), while the screen shows up to 0.5 h later. A ship sent from the dock can start up to a third of a hex ahead.

## How it works
- The database keeps only the seed, the start time and the list of orders. Never the game itself.
- Each device replays all the orders with the same rules. A game of about 500 steps and 300 orders took about 18 ms on the test machine, so it can start again from zero when an order arrives.
- Time moves by steps of 0.5 game hour. The database's clock dates each order, not the player's clock.
- Orders are sorted by step, then by id. An order with a smaller id can become visible after a bigger one, so reload and sort the full list. Never just add the newest one at the end.
- Rows can only be added. The website has no right to change or delete them.

## What step 2 found
Two things in the solo rules gave different games on different browsers:
- the asteroid zones drew random numbers inside `sort()`
- probe directions and the dock were compared without rounding `sin` and `cos`
Both are fixed. With those fixes also applied to the solo code, 200 of 200 test games were identical, so nothing else changed. A given seed gives another map than in the solo page.

## Still to do after step 3
- An order to add or remove a task (decision 8). Removing a task must check the boost again: the solo page forgot it.
- Check on the database side who may give an order for which commander (step 4, with the login).

## Backlog (features to plan later, not in step 3)
- Wrecks lost at the dock (real-time build review finding 1, busy wins 64 to 48).
- Captain selection, after the first game: a line "You cannot change it afterwards" on the join page? Refuse a `name` order once the game is over, like every other order? (build review, Louis to decide)
- `docs/targets.md` is out of date (probe speed review, 24 Dec): its "Now" column says careful 76%, busy 64%, beginner 10%, the bots give 59%, 13%, 6%. Busy and beginner are far under their targets (50%, 20%). Update or rethink the targets.
- Tech tree and garage UX, parts 2 and 3 (Louis, 23 Dec): buy techs with data (rule change, decided in `docs/features/tech-garage-ux-map.md`), then a harvester tech. Part 1 is decision 18.
- The first clue: what the telescope says about the planet's sector. Step 3 names the sector.
- Bearings, as their own feature. Switched off in step 3.
- New co-op features, once a first real game shows what is missing.
- Balance for three commanders (multiplayer spec review 1): update `tests/balance.mjs` to 3 commanders, add a "real day" line to `docs/targets.md`, tune the numbers. Today: careful 59%, busy 15%, with no tasks 3%.
- An "Offline" mark on the time plate when the phone loses the connection (top-bar spec review 1). Today "Offline: reconnecting…" shows only in the Crew sheet.
- Tasks once per real day instead of every game day (8 real hours): review after the first games with friends.
- Noise made clear for players, screen only (Louis, 23 Dec). Decisions so far in `docs/features/noise-map.md`. Paused at round 3, picked up after multiplayer, then the spec.
- UX and UI polish: less text, one name per thing, screen only (Louis, 23 Dec). Decisions so far in `docs/features/ux-polish-map.md`. Paused at round 4 (order card almost settled), picked up later, then the spec.

## Services
- Supabase free plan: the project is paused after 1 week without activity. Restore it from the dashboard before playing.
- Vercel free plan: personal, non-commercial use only.
