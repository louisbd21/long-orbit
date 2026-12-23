# Time table: how long each action takes, in the game and in real life

Made 23 Dec 2026. Real time = game time × `REAL` (`public/game/clock.js`).
Today 1 game day = 8 real hours, so 1 game hour = 20 real minutes.
The two right columns are only ideas, to compare. Nothing uses them.

| Action | Where the number is | Game time | **Now** (1 day = 8 h) | 1 day = 4 h | 1 day = 2 h |
|---|---|---|---|---|---|
| One step of the clock | `STEP` | 0.5 h | 10 min | 5 min | 2.5 min |
| Ship crosses 1 hex, standard engine | `MODS.engine` hours | 1.5 h | 30 min | 15 min | 7.5 min |
| Ship crosses 1 hex, Sprint drive | `MODS.engine` hours | 0.9 h | 18 min | 9 min | 4.5 min |
| Short trip, standard tank (10 hexes) | range 5, fuel = 2 × range | 15 h | 5 h | 2.5 h | 1 h 15 |
| Full trip, extended tank (16 hexes) | range 8 | 24 h | 8 h | 4 h | 2 h |
| Full trip, deep-space tank + Sprint (28 hexes) | range 14, 0.9 h | 25 h | 8 h 25 | 4 h 10 | 2 h 05 |
| Ion storm slows a ship | `stormDelay` | +6 h | +2 h | +1 h | +30 min |
| Refit after docking | `refit` | 3 h | 1 h | 30 min | 15 min |
| Rebuild after a crash | `rebuild` → ready after 12 h | 12 h | 4 h | 2 h | 1 h |
| Probe flight, reach 7 / reach 13 | `probeHours` × reach | 3.2 / 5.9 h | 1 h 03 / 1 h 57 | 32 / 59 min | 16 / 29 min |
| One probe back in the rack | `reload` | 10 h | 3 h 20 | 1 h 40 | 50 min |
| Crewmate's bearing: answer / next ask | `bearingHours` / `bearingWait` | 10 / 72 h | 3 h 20 / 24 h | 1 h 40 / 12 h | 50 min / 6 h |
| Ship waits for its captain | `askWait` | 24 h | 8 h | 4 h | 2 h |
| Raid warning | `raidWarn` | 30 h | 10 h | 5 h | 2 h 30 |
| One game day (energy drain, tasks reset) | `drain`, `drainGrowth` | 24 h | 8 h | 4 h | 2 h |
| Energy runs out with no harvester | 160 energy, drain 24 + 6 a day | ≈ 4.5 days | ≈ 37 h | ≈ 18 h | ≈ 9 h |
| **A whole game** (bots, last day 10 to 11.5) | `node tests/balance.mjs` | ≈ 250 h | **≈ 3.5 days** | ≈ 1.8 days | ≈ 21 h |

## What the table says
- The whole game lasts about 3.5 real days, as decided ("a few days").
- One action (a trip) takes 5 to 8 real hours. That fits a game you open 3 or 4 times a day,
  not one you sit and watch.

## Ways to make it faster, if needed one day
1. **Change `REAL` in `clock.js` only.** No rule changes, the replay code stays the same, the bots stay
   balanced (they count in game hours). But everything speeds up together: at 4 h a day the raid
   warning is 5 h, shorter than a night. Decisions 2 and 4 in `online-plan.md` and the line
   "1 real day = 72 game hours" in `tests/balance.mjs` must change too.
2. **Shorter actions in game hours** (ships, probes, refit), days stay 8 h. This is a rule change:
   ships do more per day for the same energy drain, so the game gets easier. New balance pass,
   game-manager review, new `EXPECTED` code.
3. **Both:** 4 h days, plus a longer `raidWarn` so a warning still covers a night.
