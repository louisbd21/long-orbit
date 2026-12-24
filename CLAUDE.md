# Long Orbit online

Co-op space exploration game for three friends, each on their own device. They are the three commanders of one station. Plain HTML and JavaScript, no framework, no build step.

Read `docs/online-plan.md` before any work: decisions, status, next steps. Read `docs/game-rules.md` before touching a rule.

## How to work with Louis
- He is learning and wants to become autonomous. Do not just deliver.
- Before coding, explain the plan and the reason for each choice in simple words. Let him decide on anything that changes the game.
- After coding, show the few lines that matter most, then give him one small exercise.
- Do one step of the plan at a time. Do not add new game features during this work.
- When a decision is made or a step is finished, update `docs/online-plan.md`.
- Small commits, one idea each. Only commit or push when he asks.

## Files
- `public/`: the website. Vercel publishes ONLY this folder, at each push.
  - `index.html`: step 1, shared counter (Supabase)
  - `rules.js`: all the game rules. No drawing, no clock, no storage
  - `replay.js`: rebuilds a game from its seed and its orders
  - `test.html`, `test.js`: the replay tests, in the browser
  - `game.html`, `game/`: the game page. `game/session.js` is its only door to S, `game/net.js` its only door to the database, `game/lobby.js` the New game and "Who are you?" pages (one card per captain, a name to join, portraits in `game/art/captain-1.png` to `captain-3.png`), `game/news.js` the "New" tags of this phone (no page, no storage: `session.js` writes them in `longorbit.new.<code>`), `game/ui/tech-card.js` what a tech card shows (done, open, grey), `game/ui/captain-card.js` what a captain card on "Who are you?" shows (free, taken, look) and the line "Ivy was just taken", all three testable in Node, `game/clock.js` turns the real time into steps (1 game day = 8 real hours, each step run 15 s late). `game.html?g=<code>` opens a game. `game.html?test=fast` makes test games: 1 game day = 30 real seconds
- `database/setup.sql`: step 1, the counter table (already run). `database/games.sql`: step 3, the tables `games` and `orders`, the trigger that writes each order's step, the clock function, the rights. Run once in Supabase
- `tests/run.mjs`: the same tests in the terminal
- `tests/*.test.mjs`: one test per game rule, through `replay()` (`multiplayer.test.mjs`: the examples of the multiplayer spec, `tech-garage-ux.test.mjs`: tech cards and "New" tags, `captain-lock.test.mjs`: taken captains, screen functions read after `replay()`). `tests/fixtures/step3-game.json`: a game recorded with the rules of step 3, replayed by `captain-selection.test.mjs` to prove old games are unchanged. `tests/balance.mjs`: three bots, one per seat, play many games
- `reference/solo-prototype.html`: copy of the solo game (22 Dec 2026). Read only. Take the 3D view and the UI from here

## Commands
- Test: `node tests/run.mjs` and `node --test "tests/*.test.mjs"` (Node 22.7 or later). Run both after every change to `rules.js`, `replay.js` or `game/clock.js`.
- See the site locally: `npx serve public`. Pages that use modules do not work by double-clicking the file.

## Workflow
- New feature: /plan-feature, then /build-feature. No code before Louis approves the spec and the plan.
- Any change to a rule or a number: ask the game-manager agent for a review.
- Rule tests: node --test "tests/*.test.mjs". Balance: node tests/balance.mjs

## Rules that must never be broken
1. **Same seed + same orders = same game on every device.** So in `rules.js` and `replay.js`:
   - never use `Math.random`, `Date`, `localStorage`, or anything that depends on one device
   - never call `rnd()` inside `sort()`: browsers compare a different number of times
   - round the result of `sin`, `cos`, `atan2` with `steady()` before comparing or sorting. Do not use `Math.hypot`
   - give every `sort()` a tie-breaker when two items can be equal
2. A player changes the game only through an order listed in `ACTIONS` (`replay.js`). The screen never changes `S` directly.
3. A refused order changes nothing and never crashes.
4. Never change the rules or CONFIG while a real game is running: the replay would give another past.
5. If a rule changes on purpose, the expected code in `test.js` changes too. Check that all the other tests pass, then update `EXPECTED`, and record the old game's result again: `node tests/fixtures/record.mjs` (same orders, today's rules).
6. Never put a secret in the repo: no `sb_secret_` key, no database password. The `sb_publishable_` key is public and fine.
7. No personal task text in the database before there is a real login.
