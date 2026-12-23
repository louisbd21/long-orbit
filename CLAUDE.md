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
  - `game.html`: the game screen, solo with Mika and Noa as bots. Only the page skeleton
  - `game/`: the screen code, plain modules, one job per file
    - `session.js`: the ONLY file that changes S (`newGame`, `step`, `applyOrder`). Everything else calls `give(type, details)`
    - `local.js`: this screen's own state (speed, selection, open sheet, display time...). Never in S, never in an order
    - `main.js`: start and frame loop. `tasks.js`: task text, kept on this device
    - `world/`: the 3D map (Three.js 0.149 from the CDN, `window.THREE`). `garage/`: the 3D hangar and its panel
    - `ui/`: the HTML panels and the input. `style/`: CSS, loaded in a fixed order, later files override earlier ones
- `database/setup.sql`: the Supabase table and its rights
- `tests/run.mjs`: the same tests in the terminal
- `reference/solo-prototype.html`: copy of the solo game (22 Dec 2026). Read only. Take the 3D view and the UI from here

## Commands
- Test: `node tests/run.mjs` (Node 22.7 or later). Run it after every change to `rules.js` or `replay.js`.
- See the site locally: `npx serve public`. Pages that use modules do not work by double-clicking the file.

## Rules that must never be broken
1. **Same seed + same orders = same game on every device.** So in `rules.js` and `replay.js`:
   - never use `Math.random`, `Date`, `localStorage`, or anything that depends on one device
   - never call `rnd()` inside `sort()`: browsers compare a different number of times
   - round the result of `sin`, `cos`, `atan2` with `steady()` before comparing or sorting. Do not use `Math.hypot`
   - give every `sort()` a tie-breaker when two items can be equal
2. A player changes the game only through an order listed in `ACTIONS` (`replay.js`). The screen never changes `S` directly: in `public/game/` only `session.js` may call a rule that changes S. Screen messages go through `say()` in `local.js`, never into `S.log`. Ships, probes and raiders are drawn at `shownT()`, never at a time stored in S.
3. A refused order changes nothing and never crashes.
4. Never change the rules or CONFIG while a real game is running: the replay would give another past.
5. If a rule changes on purpose, the expected code in `test.js` changes too. Check that all the other tests pass, then update `EXPECTED`.
6. Never put a secret in the repo: no `sb_secret_` key, no database password. The `sb_publishable_` key is public and fine.
7. No personal task text in the database before there is a real login.
