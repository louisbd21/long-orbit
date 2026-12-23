# Captain selection
Status: draft

Not a step of `docs/online-plan.md`: a small feature between step 3 (multiplayer) and step 4 (login). Decided with Louis on 23 Dec 2026.

## Question this feature answers
Do the three friends feel the station is **theirs**, and can they tell at a glance who did what?

Today the first visit of a game link shows "Who are you?" with three plain coloured buttons, and the names Louis, Mika and Noa are fixed in `rules.js`. After this feature, each friend sees the three captains' portraits, picks their own and gives it a name that every phone shows.

## What the player can do
- On the first visit of a game link, see one card per playing seat: its portrait, its colour, its current name.
- Tap their captain and type its name. Join only once the name is accepted.
- See that name on every phone, in every new message, on their ships ("Zed 1") and wherever the screen shows a commander's name.
- Open the game again on another phone: tap the captain, which already has its name, and play.

## Rules and numbers
**Captain = seat + fixed portrait**
- A captain is a seat: its colour, sector, dock, ships, probe rack and to-do list stay as they are today.
- Each seat has one portrait, never chosen: seat 0 (yellow) = `captain-1` (cat), seat 1 (pink) = `captain-2` (octopus alien), seat 2 (blue) = `captain-3` (robot). Prompts in `docs/art/captain-prompts.md`.

**The name: one new order**
- New order in `ACTIONS`: `name {by, text}`. It is the only way a name changes.
- The state keeps the three current names, starting as Louis, Mika, Noa (the `CREW` names of today).
- The name is `text` with the spaces at both ends cut off (`trim()`).
- Refused, and nothing changes, when:
  - `text` is not a string
  - the name is empty, or longer than 12 characters (counted as JavaScript counts `length`: an emoji may count 2)
  - this seat already had a `name` order accepted (**once per seat**)
  - the name equals the current name of **another seat that plays**, capitals ignored (`toLowerCase()`), defaults included. Seats that do not play are not compared.
  - `by` is not a seat that plays (already refused by `applyOrder`)
- Its own default is allowed: seat 1 may take "Mika" or "mika".
- `trim()` and `toLowerCase()` give the same result in every browser (no locale), so every phone judges the same way.

**What an accepted name changes**
- Every message written **from then on** uses the new name ("Zed set the goal: Deflectors.").
- The seat's ships named after their commander take the new name: Noa 1 and Noa 2 become Zed 1 and Zed 2. A third ship built later is Zed 3. Seat 0's ships keep their own names: Kestrel, Heron, Swift.
- Messages and clues written **before** keep the old name: they are text already written.
- One new message: "Noa joined as Zed." If the new name equals the old one with capitals ignored: "Mika joined."
- No points, no energy, no ore, no noise, no chance (`rnd()` is never called).

**Replay**
- A game with no `name` order replays with exactly the same messages, clues, ships and numbers as today.
- The fingerprint of every game changes once, because the state now holds the names: `EXPECTED` in `test.js` changes with it (rule 5). No real game is running yet (step 5 not started), so rule 4 is safe.

## Examples
All with `seats [0, 1, 2]`, tasks `[3, 3, 3]`, seed 1, unless said otherwise.

1. **A name is given.** At step 0, `name {by: 2, text: 'Zed'}` is accepted. Names: Louis, Mika, Zed. Ships 4 and 5 are named "Zed 1" and "Zed 2". The newest message is "Noa joined as Zed." The first clue still says "…far out in Noa's sector…" if the planet is in sector 2 (written before). Ore, energy, noise and the three scores are the same as without the order.
2. **Only once.** After example 1, `name {by: 2, text: 'Bob'}` is refused. Names stay Louis, Mika, Zed, ships 4 and 5 stay Zed 1 and Zed 2, no new message, same fingerprint as just before the order.
3. **Same name refused, capitals ignored.** After example 1: `name {by: 1, text: 'Zed'}` refused, `name {by: 1, text: '  zed  '}` refused, `name {by: 1, text: 'louis'}` refused (Louis has not given a name, but "Louis" is its current name). Then `name {by: 1, text: 'mika'}` is accepted: names Louis, mika, Zed, ships 2 and 3 are "mika 1" and "mika 2", message "Mika joined."
4. **Length.** For seat 0: `text: ''` refused, `text: '    '` refused, `text: 42` refused, `text: 'Captain Zorro'` (13 characters) refused. Then `text: '  Captain Zor  '` is accepted as "Captain Zor" (11 characters). Ships 0 and 1 stay Kestrel and Heron. Message "Louis joined as Captain Zor."
5. **A late join.** No `name` order until step 96 (2 game days). Every message and clue written before step 96 is the same as in the game without the order. At step 96, `name {by: 2, text: 'Zed'}` is accepted: the messages before it still say "Noa" and "Noa 1", the next message is "Noa joined as Zed.", and the next order for ship 4 writes "Zed 1" in its message.
6. **Third ship after a name.** `name {by: 1, text: 'Ivy'}` accepted, then the lab finishes "Third ship": ship 6 is "Swift", ship 7 "Ivy 3", ship 8 "Noa 3".
7. **Seats that do not play.** `seats [0, 1]`: `name {by: 2, text: 'Zed'}` refused (Noa does not play). `name {by: 1, text: 'Noa'}` accepted: seat 2 does not play, so its name is not compared. Message "Mika joined as Noa."
8. **Old games are unchanged.** A recorded game of step 3 with no `name` order: replayed with the new rules, its message list, clues, ship names, scores and resources are identical to the old rules' result. Only the fingerprint differs.

## When things go wrong
- **Two friends type "Zed" at the same moment** (two seats): the database gives each order its id, the smaller id wins, the other is refused. Its phone says "Zed is already taken" and stays on the name box.
- **Two phones pick the same seat at the same moment:** the first `name` is accepted, the second is refused ("This captain already has a name"). That phone now shows the captain with its name, and tapping it goes in. Same accepted risk as step 3: until the login, anyone with the link can take any seat.
- **Refused name:** nothing changes, on every phone. The join page says why in a few words ("Too long", "Zed is already taken", "This captain already has a name") and the player tries again.
- **No connection when pressing Join:** "No connection, try again." The phone does not remember the seat until a name is accepted.
- **A friend never opens the link:** their seat keeps Louis, Mika or Noa for the whole game. Everything else works as today.
- **A new phone, or a cleared phone:** "Who are you?" again. A captain that already has a name: tap it, go straight in, no name step.
- **A phone that remembers its seat but the seat has no name** (test games made before this feature): the name step for that seat shows when the page opens.

## On the screen
- **Only the join page ("Who are you?") changes**, in `game/lobby.js`. "New game" stays as it is. The top strip is being removed by another feature: no portrait there.
- One card per playing seat, side by side, also on a phone (3 cards fit in 360 px). Each card: the portrait, square, in a frame of the seat's colour, with the current name under it.
- Pictures: `public/game/art/captain-1.png`, `captain-2.png`, `captain-3.png`, about 512 × 512 px, under 200 KB each. The image's `alt` is the name. If a picture is missing, the card shows a circle of the seat's colour with the name's first letter.
- Tap a card with no name yet: it is highlighted, then an empty name box (12 characters at most) and a **Join** button appear under the cards. Join stays grey until the name is 1 to 12 characters after cutting the spaces and does not equal another playing seat's current name. Join shows "Sending…", then opens the game once the order is accepted.
- Tap a card that already has a name: the game opens, as today.
- Elsewhere, every place that shows a commander's name shows the current name: messages, the Crew sheet and its ranking, "set by" in Tech, the order card's friend lines ("Zed 1, Zed's ship"), "you are Zed" in the game info.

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
7. Ships named after their commander follow the name; Kestrel, Heron and Swift keep theirs (Louis, Q6a). Refused: ship names never change.
8. Portraits on the join page only, for now (Louis, Q7). The top strip is removed by another feature.
9. A name is required to join: no skip (Louis, Q8b). Typing your own default ("Mika") is allowed. Refused: Join with the default name and no order.
10. Old messages keep the old name, and a message "Noa joined as Zed." links them (Louis, Q9a). Refused: no announcement; rewriting old messages.
11. With no name order, a game replays as today. Only the fingerprint changes (follows from rule 4 and rule 5).
12. How we will know it was a good idea: after the first game, ask the friends "Did the names and portraits make the station feel yours?" and "Did you always know who did what in the messages?"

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
