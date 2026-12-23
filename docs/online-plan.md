# Online version: plan, decisions, status

**Goal:** Louis plays Long Orbit online with two friends, each on their own device.

## Status (22 Dec 2026)
- [x] Step 1: shared counter page. Online, says Louis. To confirm: three people on three devices saw the same number.
- [x] Step 2: fixed time steps and replay, written and tested in Node and Chrome. To confirm: `/test.html` gives the same code on every friend's phone and computer (iPhone and Firefox matter most).
- [ ] Step 3: choose a commander, send ships and probes, see the others' ships.
- [ ] Step 4: garage, tech, raids, lists, login.
- [ ] Step 5: play a first game over a few days.

## Decisions by Louis
1. Own website (Vercel) + small database (Supabase). Friends need no Claude account.
2. First real game: a few days, so about 6 to 8 real hours per game day.
3. The living planet is in any one of the three sectors, picked by the seed.
4. A ship that meets danger waits for its captain, then comes home if nobody answers. **Delay TO DECIDE.** Compute it from the time the ship stopped, so every device agrees.
5. Ore: one shared pot, no limit, anyone can spend it all.
6. To-do list: a small bonus, not essential. The base game must be rebalanced (careful bots win only 12% without tasks).
7. Friends see each other's full tasks. So a real login comes before any task is saved.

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

## To do in step 3
- Mika and Noa become real players. Today `rules.js` still has them as bots (`S.mates`, `mateTurn`), and `replay.js` accepts only `by: 0`.
- Many rules assume sector 0: planet weights, probes, clues, points, tasks. Each needs to know which commander acts.
- Living planet in any sector (decision 3). Ship delay (decision 4).
- No pause, no fast button. Time does not stop in Garage or Tech.
- Tuning sliders cannot exist in a shared game: they would change the rules for one player only.
- New table for games and orders. Check on the database side who may give an order for which commander.

## Services
- Supabase free plan: the project is paused after 1 week without activity. Restore it from the dashboard before playing.
- Vercel free plan: personal, non-commercial use only.
