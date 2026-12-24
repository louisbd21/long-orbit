# Captain selection
Status: built (23 Dec 2026), merged into main

Not a step of `docs/online-plan.md`: a small feature between step 3 (multiplayer) and step 4 (login). Decided with Louis on 23 Dec 2026.

## Question this feature answers
Do the three friends feel the station is **theirs**, and can they tell at a glance who did what?

Today the first visit of a game link shows "Who are you?" with three plain coloured buttons, and the names Louis, Mika and Noa are fixed in `rules.js`. After this feature, each friend sees the three captains' portraits, picks their own and gives it a name that every phone shows.

## What the player can do
- On the first visit of a game link, see one card per playing seat: its portrait, its colour, its current name.
- Tap their captain and type its name. Join only once the name is accepted.
- See that name on every phone, in every new message, on their ships ("Zed 1") and wherever the screen shows a commander's name.
- Open the game again on another phone: tap the captain, which already has its name, and play. *(Changed by `captain-lock.md`: the card shows "Taken", a tap asks "Are you Zed?", then It's me.)*

## Rules and numbers
**Captain = seat + fixed portrait**
- A captain is a seat: its colour, sector, dock, ships, probe rack and to-do list stay as they are today.
- Each seat has one portrait, never chosen: seat 0 (yellow) = `captain-1` (cat), seat 1 (pink) = `captain-2` (octopus alien), seat 2 (blue) = `captain-3` (robot). Prompts in `docs/art/captain-prompts.md`.

**The name: one new order**
- New order in `ACTIONS`: `name {by, text}`. It is the only way a name changes.
- The state keeps the three current names, starting as Louis, Mika, Noa (the `CREW` names of today), and for each seat whether it has given its name (`named`, three times false at the start).
- The name is `text` with the spaces at both ends cut off (`trim()`).
- **Letters only** (Louis, after spec review 1): A to Z, a to z, and the accented Latin letters À to Ö, Ø to ö, ø to ÿ (é, è, ç, ü, ñ, ø…). No digits, no spaces inside, no `-`, `.` or `'`, no emoji, no invisible or control characters, no `< > & " '`. The list is written out as fixed ranges, not as "any letter" (`\p{L}`): browsers do not all know the same newest Unicode letters, and one phone must never accept a name another refuses.
- Refused, and nothing changes, when:
  - `text` is not a string
  - the name is empty, or longer than 12 letters
  - the name has anything other than those letters
  - this seat has already given its name (`named`): **once per seat**
  - the name equals the current name of **another seat that plays**, capitals ignored (`toLowerCase()`), defaults included. Seats that do not play are not compared.
  - `by` is not a seat that plays (already refused by `applyOrder`)
- Its own default is allowed: seat 1 may take "Mika" or "mika". It uses up the seat's one name like any other.
- `trim()` and `toLowerCase()` give the same result in every browser (no locale), so every phone judges the same way.
- The same check is exported from `rules.js` so the join page can tell **why** a name would be refused ("Too long", "Letters only", "Zed is already taken", "This captain already has a name"): `applyOrder` only says yes or no.
- Two `name` orders that collide: the one earlier in replay order (step, then id) wins.

**What an accepted name changes**
- Every message written **from then on** uses the new name ("Zed set the goal: Deflectors.").
- The seat's ships named after their commander take the new name: Noa 1 and Noa 2 become Zed 1 and Zed 2. A third ship built later is Zed 3. Seat 0's ships keep their own names: Kestrel, Heron, Swift.
- Messages and clues written **before** keep the old name: they are text already written.
- One new message: "Noa joined as Zed." If the new name equals the old one with capitals ignored, the message uses the new text: "mika joined."
- No points, no energy, no ore, no noise, no chance (`rnd()` is never called).

**Replay**
- A game with no `name` order replays with exactly the same messages, clues, ships and numbers as today.
- The fingerprint of every game changes once, because the state now holds `names` and `named` (the fingerprint hashes the whole state, so their place among the keys of the state is fixed once and never moved). `EXPECTED` in `test.js` changes with it (rule 5). No real game is running yet (step 5 not started), so rule 4 is safe.

## Examples
All with `seats [0, 1, 2]`, tasks `[3, 3, 3]`, seed 2, unless said otherwise. With seed 2 the living planet is in Noa's sector (sector 2): the first clue is "The telescope found signs of life far out in Noa’s sector, somewhere in rings 9 to 13."

1. **A name is given.** At step 0, `name {by: 2, text: 'Zed'}` is accepted. Names: Louis, Mika, Zed. `named` is false, false, true. Ships 4 and 5 are named "Zed 1" and "Zed 2". The newest message is "Noa joined as Zed." The first clue still says "…far out in Noa’s sector…" (written before). Ore, energy, noise and the three scores are the same as without the order.
2. **Only once.** After example 1, `name {by: 2, text: 'Bob'}` is refused. Names stay Louis, Mika, Zed, ships 4 and 5 stay Zed 1 and Zed 2, no new message, same fingerprint as just before the order.
3. **Same name refused, capitals ignored.** After example 1: `name {by: 1, text: 'Zed'}` refused, `name {by: 1, text: '  zed  '}` refused, `name {by: 1, text: 'louis'}` refused (Louis has not given a name, but "Louis" is its current name). Then `name {by: 1, text: 'mika'}` is accepted: names Louis, mika, Zed, ships 2 and 3 are "mika 1" and "mika 2", message "mika joined." Seat 1 has now used its one name: `name {by: 1, text: 'Ivy'}` is refused.
4. **Letters only, 12 at most.** For seat 0, all refused: `text: ''`, `text: '    '`, `text: 42`, `text: 'Zed2'` (digit), `text: 'Cap Zed'` (space inside), `text: 'Jean-Luc'` (`-`), `text: '<b>'`, `text: 'Zed​'` (invisible character), `text: 'Bartholomewxy'` (13 letters). Then `text: '  Élodie  '` is accepted as "Élodie". Ships 0 and 1 stay Kestrel and Heron. Message "Louis joined as Élodie."
5. **A late join.** No `name` order until step 96 (2 game days). Every message and clue written before step 96 is the same as in the game without the order. At step 96, `name {by: 2, text: 'Zed'}` is accepted: the messages before it still say "Noa" and "Noa 1", the next message is "Noa joined as Zed.", and the next order for ship 4 writes "Zed 1" in its message.
6. **Third ship after a name.** `name {by: 1, text: 'Ivy'}` accepted, then the lab finishes "Third ship". The ships are built in seat order: ship 6 "Swift" (seat 0), ship 7 "Ivy 3" (seat 1), ship 8 "Noa 3" (seat 2).
7. **Seats that do not play.** `seats [0, 1]`: `name {by: 2, text: 'Zed'}` refused (Noa does not play). `name {by: 1, text: 'Noa'}` accepted: seat 2 does not play, so its name is not compared. Message "Mika joined as Noa."
8. **Two phones, one seat.** At the same step, `name {by: 1, id: 40, text: 'Ivy'}` and `name {by: 1, id: 41, text: 'Kim'}`. Id 40 is accepted, id 41 refused. Names Louis, Ivy, Noa, one message "Mika joined as Ivy." The second phone, after reading the state again, shows the Ivy card as already named.
9. **Old games are unchanged.** A recorded game of step 3 with no `name` order: replayed with the new rules, its `log`, `clues`, ships (names included), `score`, energy, ore and hull are identical to the old rules' result. The test compares these, not the whole state: the fingerprint differs, because the state now holds `names` and `named`.

## When things go wrong
- **Two friends type "Zed" at the same moment** (two seats): the one earlier in replay order (step, then id) wins, the other is refused. Its phone says "Zed is already taken" and stays on the name box.
- **Two phones pick the same seat at the same moment:** the first `name` is accepted, the second is refused ("This captain already has a name"). That phone now shows the captain with its name, and tapping it goes in. Same accepted risk as step 3: until the login, anyone with the link can take any seat.
- **Refused name:** nothing changes, on every phone. The join page says why in a few words ("Too long", "Letters only", "Zed is already taken", "This captain already has a name") and the player tries again.
- **Wrong tap or typo:** no undo. The name stays for the whole game (Louis, after spec review 1). To ask the players after the first game.
- **No connection when pressing Join:** "No connection, try again." The phone does not remember the seat until a name is accepted.
- **A friend never opens the link:** their seat keeps Louis, Mika or Noa for the whole game. Everything else works as today.
- **A new phone, or a cleared phone:** "Who are you?" again. A captain that already has a name: tap it, go straight in, no name step. *(Changed by `captain-lock.md`: through "Are you Zed?" → It's me.)*
- **A phone that remembers its seat but the seat has no name** (test games made before this feature): the name step for that seat shows when the page opens.

## On the screen
- **Only the join page ("Who are you?") changes**, in `game/lobby.js`. "New game" stays as it is. The top strip is being removed by another feature: no portrait there.
- **The join page needs the game's state.** Today it only reads the game's row. Now it also loads the orders and rebuilds the game with `replay()`, to know the current names and which seats are named. While it loads: the cards show with their default names and "Loading…", and only a phone that already remembers its seat can go in. If the load fails: "No connection, check it and reload the page", as today.
- One card per playing seat, side by side, also on a phone (3 cards fit in 360 px). Each card: the portrait, square, in a frame of the seat's colour, with the current name under it.
- Pictures: `public/game/art/captain-1.png`, `captain-2.png`, `captain-3.png`, about 512 × 512 px, under 200 KB each. The image's `alt` is the name. If a picture is missing, the card shows a circle of the seat's colour with the name's first letter.
- Tap a card with no name yet: it is highlighted, then an empty name box (12 letters at most) and a **Join** button appear under the cards. The box gets the focus, and Enter sends it like Join, so the phone keyboard never hides the way in. Join stays grey until the name would be accepted (the check exported from `rules.js`), with the reason under the box. Join shows "Sending…", then opens the game once the order is accepted.
- Tap a card that already has a name: the game opens, as today. *(Changed by `captain-lock.md`: the card is greyed "Taken", a tap asks "Are you Zed?".)*
- Elsewhere, every place that shows a commander's name shows the current name: messages, the Crew sheet and its ranking, "set by" in Tech, the order card's friend lines ("Zed 1, Zed's ship"), "you are Zed" in the game info. Seat 0's lines read "Kestrel, Élodie's ship": accepted.
- **Every name shown on the screen goes through `esc()`**, even though the rules only accept letters: a second lock if a place is forgotten later. Today `console.js` and `order.js` put `R.CREW[...].name` into the page without it (spec review 1, finding 1).

## Out of scope
- Portraits anywhere other than the join page (strip, messages, Crew sheet, map).
- Changing a name after joining.
- Naming your own ships.
- Choosing a character separate from the seat, or choosing another portrait.
- Waiting for the login (step 4) to give names.
- Rewriting old messages with the new name.

## Decisions
1. A captain is a seat with a portrait added (Louis, Q1). Refused: a character chosen apart from the seat.
2. Portrait fixed per seat: 1 cat / yellow / seat 0, 2 octopus / pink / seat 1, 3 robot / blue / seat 2. Follows from 1 and the colours of `docs/art/captain-prompts.md`.
3. Everyone sees the name, so it is an order in the database (Louis, Q2a). Refused: a label on my phone only. Accepted: anyone with the link sees it, so a nickname, not a full name.
4. Built now, before the login (Louis, Q3a). Refused: waiting for step 4.
5. The name is given only once, when joining (Louis, Q4). "Once" means once accepted: a refused name can be tried again.
6. 1 to 12 characters, no two playing captains with the same name, capitals ignored (Louis, Q5b). Refused: free names with duplicates, a list of nicknames.
6b. Letters only: A–Z, a–z and the accented Latin letters, as fixed ranges (Louis, Q10, after spec review 1 finding 1: a name could break the page or run code). Refused: also digits, spaces, `-`, `.`, `'` (the planner's suggestion); any character with escaping only. Names are escaped on the screen as well.
6c. No confirmation step and no rename after a wrong tap (Louis, Q11c, spec review 1 finding 4). Refused: "You are the cat, named Zed. Join?", one rename during the first game day.
6d. When the new name only changes capitals, the message uses the new text: "mika joined." (Louis, Q12a). Refused: "Mika joined." with the old name.
7. Ships named after their commander follow the name; Kestrel, Heron and Swift keep theirs (Louis, Q6a). Refused: ship names never change.
8. Portraits on the join page only, for now (Louis, Q7). The top strip is removed by another feature.
9. A name is required to join: no skip (Louis, Q8b). Typing your own default ("Mika") is allowed. Refused: Join with the default name and no order.
10. Old messages keep the old name, and a message "Noa joined as Zed." links them (Louis, Q9a). Refused: no announcement; rewriting old messages.
11. With no name order, a game replays as today. Only the fingerprint changes (follows from rule 4 and rule 5).
12. How we will know it was a good idea: after the first game, ask the friends "Did the names and portraits make the station feel yours?" and "Did you always know who did what in the messages?"
13. A game that is already over: tapping any card goes in to look, with no name step (Louis, at the coding plan). The rules accept no order after the end, so a friend who never joined could not get past the name step. Refused: the name step and a refusal.
14. The random player of `public/test.js` also gives `name` orders, so the 20-game replay test covers names (Louis, at the coding plan). Refused: leave the random player as it is.

## Game manager reports
### Spec review 1 (23 Dec 2026, draft)
VERDICT: good with risks. The idea fits three friends well. The spec has one safety hole (names put into HTML) and a few gaps in the join page.

Evidence labels: all findings below are Reasoned, from reading the spec and the code. No bots or tests were run; this is a spec review.

1. **Reasoned. A name can break the page or run code on friends' phones.**
   - Names go into `innerHTML` unescaped: `console.js:83/87/169/182/201`, `sheets.js:85` and `order.js:65` (it escapes the ship name but not `R.CREW[x.by].name`). The lobby cards will do the same. (Checked by the planner: `console.js:87` and `order.js:65` do put the name in without `esc()`.)
   - Anyone with the link can post a `name` order. The database only limits `details` to under 2000 characters.
   - A 12-character name like `<img src=x>` is enough to break the layout. Some short scripts also fit.
   - Fix: the spec says every place that shows a name goes through `esc()`. Better, make the rule itself reject `< > & " ' \`` and control characters, so a bad name never enters the state.
   - Also refuse invisible names. `trim()` does not remove U+200B, U+2800 or U+3164, so an "empty-looking" name passes the empty check.
   - Simple fix: only allow letters, digits, space, `-`, `.` and `'`, with `/^[\p{L}\p{N} .'-]+$/u`.
2. **Reasoned. "Does this seat already have a name?" cannot be answered from the names alone.**
   - Once-per-seat needs a flag per seat, for example `S.named[3]`.
   - Without it, a seat that typed "Mika" still looks unnamed. The join page would show the name box again, and tapping a card could never go straight in.
   - The refusal reasons ("Too long", "already taken", "already has a name") cannot come from `applyOrder`, because it returns only a boolean.
   - Fix: add `named` to the state. Say that the page checks the reason itself on its replayed state, using the same function the rules use, exported from `rules.js`.
3. **Reasoned. The join page needs the replayed state, and the spec does not say so.**
   - `lobby()` today only has the game row from `findGame`. It does not fetch orders or replay.
   - To show current names and which cards are taken, it must fetch the orders and replay first.
   - Say this in the spec. Also say what the page shows while it loads, and what happens if the fetch fails.
   - Because that load is slow on a phone, the page should still allow tapping an already-named card.
4. **Reasoned. Once-only is harsh on a typo or a wrong tap.**
   - If a friend taps another friend's card, or types "Zde", it stays for the whole game. There is no undo.
   - The cards are open to anyone with the link, so a wrong tap is likely in the first minute.
   - Smallest fix: show a confirm step ("You are the cat. Name: Zed. Join?"). Or allow one rename within the first N steps, if Louis wants it.
   - This is decision 5 and it is Louis's call. At minimum, ask the players.
5. **Reasoned. Some examples and wording are wrong or unclear.**
   - **Example 1, first clue.** The seed decides which sector holds the planet (`S.life` is the first `rnd()` draw), so "if the planet is in sector 2" is not a test. Pin the real sector for seed 1. Better, use a test where the clue names the seat that renamed.
   - **Example 3 and the "Mika joined." rule.** The accepted name is "mika" and the message says "Mika joined." Which casing does it use? It should be the new text, "mika joined.", or the spec must say it uses the old name.
   - **Example 3 and the once-per-seat rule.** Typing your own default (decision 9) uses up the one allowed order. This is fine, but say it.
   - **Example 6.** Ship order "Swift, Ivy 3, Noa 3" assumes the lab builds in seat order. Name the building order.
   - **Example 8.** "Only the fingerprint differs" is true. The fingerprint is a hash of `JSON.stringify(S)`, so adding `names` and `named` changes it. Say that the key order of `S` is now fixed. A test should compare `log`, `clues`, `ships` and `score` of old and new, not the whole state.
   - **Seat-0 ship names.** Seat 0 keeps Kestrel, Heron and Swift, but the order card says "Kestrel, Louis's ship". Check that this reads well. The host is the only captain whose name never shows on a ship.
6. **Reasoned. Phones and small details.**
   - **Initials on narrow screens.** `console.js:83` uses `name[0]`. An emoji name such as "😀Bob" gives a broken half-character, and "Zed" and "Zoe" both show "Z". Use `Array.from(name)[0]`, and say initials must differ, or show the colour dot.
   - **Keyboard.** On the join page the keyboard covers the Join button. Say that the name box has focus, and that Enter sends it.
   - **Pasted text.** `maxlength` counts UTF-16 units like `length`, so it matches the rule. Pasted emoji can still end up one character short. This is fine.
   - **Two phones, one seat.** The refused phone must re-read the state and open the named card. The spec says so. Add a test for it.
   - **Race tie-break.** "The smaller id wins" is true only inside one tick. Replay sorts by tick, then id. Say "the earlier in replay order wins".

What was checked and found fine:
- `trim()`, `toLowerCase()` and `length` are deterministic across modern browsers with no locale. Lowercase of rare letters such as "İ" is the same in V8, JavaScriptCore and SpiderMonkey.
- No `rnd()` is used.
- The `seats [0,1]` rule matches `applyOrder`.
- Nobody can lock another seat out. A name taken by one seat cannot be taken by another, and nobody has a name they cannot type.
- A friend who is away only keeps a default name.

ASK PLAYERS:
1. "Did you ever tap the wrong captain, or type a name you wanted to change?" This tests once-only.
2. "Did you know whose ship was whose in the first message you read?" This tests the seat-0 ship names and the old-name messages.
3. "Did anyone get stopped by a name being taken, and what did you do?"

## Coding plan
Approved by Louis on 23 Dec 2026.

**Slice 1: the state holds the names (nothing visible changes).** `S.names` (Louis, Mika, Noa) and `S.named` (three times false) go at the end of the state. Every message of `rules.js` and every new ship use `S.names[by]` instead of `CREW[by].name`. Test (example 9): one full game recorded with the old rules in `tests/fixtures/step3-game.json` (log, clues, ships, score, energy, ore, hull) is replayed identical. Files: `rules.js`, `test.js`, `tests/captain-selection.test.mjs`, the fixture. Try: a test game plays as before.

**Slice 2: the order `name`.** `name: o => R.rename(o.by, o.text)` in `ACTIONS`. `nameProblem(by, text)`, exported from `rules.js`, gives `null` or the reason: `type`, `empty`, `long`, `letters`, `named`, `taken`. Letters: `/^[A-Za-zÀ-ÖØ-öø-ÿ]+$/`. `rename()` refuses when there is a reason, else writes the name, sets `named`, renames the seat's ships (not seat 0's) and says "Noa joined as Zed." or "mika joined.". Tests: examples 1, 2, 3, 4, 7, 8, one at a time, then 5 and 6 (they may already pass after slice 1). The random player of `test.js` also gives `name` orders. Files: `rules.js`, `replay.js`, `test.js`, the test file. Try: the tests only.

**Slice 3: the join page.** One card per playing seat: portrait in the seat's colour, or a circle with the first letter if the picture is missing. Tap an unnamed card: a name box with the focus, Enter or Join, the reason under the box, Join grey while the name would be refused. `session.js`: `openGame(row)` no longer needs a seat (it loads the orders and rebuilds the game, so the lobby can read the names), `join(seat, text)` sends `name` for that seat and waits for the verdict, the seat is remembered only once the name is accepted. The cards are drawn again every second. A game already over: any card goes in, no name step. Files: `lobby.js`, `session.js`, `main.js`, the CSS. Try: two tabs of `game.html?test=fast`, name Noa "Zed" in one, see "Noa joined as Zed." and "Zed 1" in the other, then type "zed" for Mika: "Zed is already taken".

**Slice 4: every name on the screen (for Louis to write).** About 9 places in `console.js`, `sheets.js`, `tech.js`, `order.js` read `R.CREW[i].name`: they become `esc(R.S.names[i])`. Try: the Crew sheet, the ranking, "set by" in Tech, "Zed 1, Zed's ship", "you are Zed".

**Orders.** One new: `name {by, text}`, refused as listed in Rules and numbers. No change to the database: `type` accepts any text of 1 to 20 characters.

**Replay.** `EXPECTED` in `test.js` changes: the state holds two more keys (slice 1), and the random player gives `name` orders (slice 2).

**The choice that matters most.** `session.js` opens the game before the seat is known, the lobby only reads `S` and calls `join()`. Not taken: the lobby loads the orders and calls `replay()` itself, a second door to `S`, and a copy of the code that waits for the verdict.

**Risks and what is left out.** At real speed Join can say "Sending…" for up to about 15 s (each step runs 15 s late). An "é" typed as "e" plus an accent mark is refused ("Letters only"): left as is, it would change the rule. Anyone with the link can still take any seat. Left out: portraits elsewhere, renaming, undo.

## What was built
- Slices 1 to 4 as planned, one commit each. 41 rule tests, 9 of them for this feature (`tests/captain-selection.test.mjs`), and the 20-game replay test with `name` orders: all pass, `EXPECTED` = `19e659aa`.
- Checked in headless Chrome with a fake database (scratchpad only), phone 360 px and computer: loading, reasons, Enter, two phones, the true race (the second phone's order really sent and refused), a remembered seat with and without a name, a finished game, no connection on Join and on load. Not checked by machine: a background tab's screen redraw, real phones, real Supabase.
- Added during the build, not in the plan: `join()` reads the full order list again after the rules say yes, so the phone that loses a race for one seat never goes in with a refused name (found by the browser check). Ship names in the page also go through `esc()`, since they hold a captain's name. The Join answer ("No connection, try again.") has its own line, so the reason check each second does not erase it (both reviews).
- Portraits: Louis's 1024 px pictures, shrunk to 384 px (184 to 199 KB) for the site. The card shows them at 128 px at most.
- Left as is: a `name` order on the very step the game ends is accepted (other rules refuse after the end). The join page never sends one then. To decide with Louis: refusing it is a rule change.

### Build review (game manager, 23 Dec 2026)
VERDICT: good with risks. The rules are tight, replay is safe and balance is untouched.

- Measured: 41 of 41 tests, `run.mjs` all OK with code 19e659aa. `node tests/balance.mjs`: change since the baseline 0 on every line, all 10 profiles, 200 games each. Exact, since `name` costs nothing and draws no `rnd()`. The bots never send `name`, so this only proves no balance change.
- Review 1 findings: all addressed (letters only and `esc()`; `named` and `nameProblem`; the join page replays first, with loading and error paths; once-only kept on purpose, decision 6c; wording and examples; keyboard focus and Enter).
- Findings, worst first:
  1. Reasoned. The join page erased its own "No connection" and "Refused" messages within 1 s. **Fixed** (own line).
  2. Reasoned. Portraits not in the repo. **Fixed**: Louis added them, shrunk to 384 px.
  3. Reasoned. A wrong tap is permanent, and anyone with the link can name a friend's seat. A late friend gets no hint that the seat was named by someone else. Suggested: one soft line "You cannot change it afterwards". Not done: it is new screen text, Louis's call.
  4. Reasoned. The 1-second redraw could eat a tap. **Not a bug**: `put()` rewrites the cards only when their HTML changed.
  5. Reasoned. "é" typed as "e" plus an accent mark is refused ("Letters only"). Rare on phone keyboards, the reason shows. Accepted in the plan.
- ASK PLAYERS:
  1. "When you first opened the link, did you know that the name could not be changed afterwards? Did anyone tap the wrong captain or type a name they regretted?"
  2. "Did you recognise your portrait as your captain, and did that make the station feel yours? Did you always know who did what in the messages?"
  3. "If a friend joined late or never joined: did anyone find a captain already named by someone else? How did it feel?"

### Diff review (fresh agent, 23 Dec 2026)
Nothing from the spec missing apart from the portraits (since added). Determinism fine: fixed Latin-1 ranges with no `u` flag, `toLowerCase` only on Latin-1 letters, no `rnd()`, no sort, no Date, `names` and `named` last in S. Bugs found: the erased messages (fixed); the player's own accepted name showed "This captain already has a name" while `join()` read the list again (**fixed**: not while sending); "Sending…" has no time limit (same as `give()`, left); two orders whose ids commit out of order can still flip an entered phone's name (accepted risk, very rare). Extra: the game-start draft on this branch (committed with the docs on purpose), ship names escaped (justified). Also: the recorded game breaks on any deliberate rule change, like `EXPECTED`: `tests/fixtures/record.mjs` records it again from the same orders (CLAUDE.md rule 5).

