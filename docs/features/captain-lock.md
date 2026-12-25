# Taken captains: a named captain cannot be picked by mistake
Status: built

## Question this feature answers
Can three friends join without one landing on another's captain, while each can still get back to their own?

Today, on "Who are you?", a captain that already has a name shows "Tap to play", and anyone who taps it plays as that captain (decided in `docs/features/captain-selection.md`, line 15). One wrong tap and a friend's captain is played by someone else.

## What the player can do
- See at a glance which captains are taken: greyed, "Taken" under the name.
- Pick only a free captain in one tap.
- Get back to their own captain on another device, or after the phone forgot the game, through one question: "Are you Zed?" → **It's me**.

This stops a wrong tap, not a friend who lies. The real check (who may give an order for which captain) comes with the login, step 4.

## Rules and numbers
Screen only. No new order, no change to `rules.js`, `replay.js` or `game/clock.js`, no change to `EXPECTED`. Safe while a real game is running.

- A captain is **taken** when the game is loaded, it has a name (`R.S.named[i]`) and the game is not over (`!R.S.over`).
- A taken card: portrait and name greyed, "Taken" in place of "Tap to play". It stays a button.
- Tap a taken card: a small box over the cards, **"Are you Zed?"** (the captain's current name), two buttons **It's me** and **Back**.
  - **It's me**: the game opens as that captain, and this phone remembers the seat (`longorbit.seat.<code>`), as a tap does today. Nothing is sent to the database, nobody else is told.
  - **Back**: the box closes, the page is exactly as before (a name being typed for a free captain stays).
- A free captain: as today. "Tap to name", the name box, Join.
- The line under "Who are you?" becomes: "Tap your captain. This phone will remember it for this game. *Taken* means a friend already plays it."
- **Race while typing**: the captain this phone was naming gets a name from someone else (seen by the check each second, or because this phone's own `name` was refused with the reason "named"). The name box closes, the card becomes taken, and the page says **"Ivy was just taken. Pick another captain."** (Ivy: the name it now has). No "Refused, try again." in that case. The door is not offered. This phone no longer has a captain picked, so the line stays as it is until the player taps another card, then goes.
- Other refusals (no connection, "Zed is already taken" as a name, too long, letters only): as today.
- **A finished game**: every card says "Look", none is greyed, a tap opens the game with no box, as today.
- **Before the game is loaded**: cards say "Loading…", taps do nothing, as today.
- **A phone that remembers its captain** goes straight into the game and never sees this page, as today.

## Examples
Game `k7x2p`, seats [0, 1, 2], starting names Louis, Mika, Noa.

1. **No one has joined.** A phone opens the link. Three cards: Louis, Mika, Noa, each "Tap to name", none greyed.
2. **One captain taken.** Order `name {by: 0, text: 'Zed'}` accepted. A new phone opens the link. Card 0: "Zed", greyed, "Taken". Cards 1 and 2: "Mika", "Noa", "Tap to name".
3. **Back.** On that phone, tap Zed: the box "Are you Zed?" opens. Tap Back: the box closes, the three cards are as in example 2, `longorbit.seat.k7x2p` is not written, no order is sent.
4. **It's me.** Tap Zed, then It's me: the game opens as seat 0. `longorbit.seat.k7x2p` = 0. The number of orders in the database is unchanged. Reload the page: straight into the game, no "Who are you?".
5. **Race while typing.** Phone B taps Mika and types "Kim". Phone C's order `name {by: 1, text: 'Ivy'}` is accepted. Within about 1 second of phone B counting that order's step (up to about 15 s after phone C's Join at real speed, since each step runs 15 s late), phone B: the name box is closed, the Mika card reads "Ivy", greyed, "Taken", and the page says "Ivy was just taken. Pick another captain." Noa is still "Tap to name".
6. **Race on Join.** Same step: `name {by: 1, id: 40, text: 'Ivy'}` from phone C, `name {by: 1, id: 41, text: 'Kim'}` from phone B. Id 40 accepted, id 41 refused. Phone B, once `join()` answers: same page as example 5, and no "Refused, try again.".
7. **Finished game.** All three captains named, `S.over` true. A new phone: three cards "Look", none greyed. Tap any: the game opens with no box.
8. **Two seats only.** Seats [0, 2], order `name {by: 2, text: 'Ivy'}` accepted. A new phone: two cards, "Louis" "Tap to name", "Ivy" greyed "Taken".
**How each example is checked.** Examples 1, 2, 5 (the race line), 6, 7 and 8: by machine in Node, through a small pure function that says, for a state `S` and a picked seat, what each card shows (name, greyed or not, note) and what the race line says. Like `game/ui/tech-card.js`, no page needed. Examples 3 and 4 (Back, It's me, the seat remembered, no order sent) and the box states in "On the screen": in the browser with `game.html?test=fast`, computer and 360 px.

9. **The page loads.** `game.html?test=fast` on a computer and at phone size (360 px) shows no error in the console. `node tests/run.mjs` and `node --test "tests/*.test.mjs"` pass, `EXPECTED` unchanged.

## When things go wrong
- **Absence:** a friend who never joins: their captain stays free, anyone can name it, as today. A player whose phone forgot the game (private tab, cleared browser, another device): It's me.
- **Collisions:** two phones naming the same captain: the first `name` wins (rules unchanged), the second phone sees example 5 or 6. Two phones both tapping It's me on the same captain: both play it, as two phones on one seat do today. Accepted until step 4.
- **Refused orders:** no new order. It's me sends nothing, so it works even if the connection drops after the game is loaded.
- **Cheating:** anyone can tap It's me. Accepted: three friends, and step 4 brings the real check.

## On the screen
Same page, "Who are you?", on phone and computer. The taken card keeps its size and place, only greyed with "Taken". The "Are you Zed?" box sits over the cards, inside the lobby box, two buttons side by side, wide enough to tap at 360 px. The race line goes where "This captain already has a name: … Tap it to play." is today (`#lNote`), which it replaces.

The "Are you Zed?" box:
- Opening it closes the phone keyboard (the name field loses focus), so the keyboard never covers it.
- While it is open, Enter does not send a name, and the cards and the name box behind cannot be tapped.
- It is drawn outside the cards, so the redraw each second does not remove it; its name is the captain's current name.
- If the game ends while it is open, it closes and the cards say "Look".
- Back puts the focus back where it was.

## Out of scope
- Real protection: the database checking who gives an order for which captain (step 4, login).
- A message to all when someone taps It's me (it would need a new order: backlog if ever needed).
- The line "You cannot change it afterwards" on the join page (stays in the backlog).
- Renaming a captain, giving up a captain.

## Decisions
- **Locked with a door** (Q1 b). Why: with no login, a lock with no door shuts a player out for good if the phone forgets; the door stops the wrong tap, which is the real danger between friends. Refused: locked for good (a), a personal link per captain (c: more work, no better protection while the database is readable with the link).
- **Taken = has a name** (Q2 a). Why: every phone already knows it, so the feature stays screen only. Refused: also a captain someone is typing a name for (b: needs something new in the database).
- **Finished game: anyone can look, as today** (Q3 a). Why: every order is refused after the end, nothing can be spoiled. Refused: only your own captain (b).
- **Greyed card "Taken", tap → "Are you Zed?" [It's me] [Back]** (Q4 a, text simplified by Louis). Why: the lock is visible at once and the door is one tap away. Refused: a normal-looking card with the box (b: hides the lock), a separate "I already have a captain" link (c: hides the door).
- **Nobody else is told** (Q5 a). Why: between friends the question is enough; screen only. Refused: a message to all (b: a new order, a rule change).
- **Race while typing: box closes, "Ivy was just taken. Pick another captain."** (Q6 a). Why: someone else named it a second ago, so it is not this player's captain. Refused: also offering the door (b: invites the mistake).
- **No "You cannot change it afterwards" line** (Q7 b). Why: keep the feature small, see in the first game if wrong names happen. Refused: add the line now (a).
- **After the first game, ask** (Q8, reworded after the spec review):
  1. "Did you see a 'Taken' card, and did you understand it at once? Did anyone tap a captain that was not theirs, even for a second?"
  2. "Did anyone use 'It's me'? Was it on your own captain, and did the name match you? Did anyone find their captain already named by someone else?"
  3. "Did anyone tap a free captain by mistake and name it? Did you know the name could not be changed?"
- **After a race, the name box is emptied** (24 Dec, after the build review, Louis: a). Why: the typed name was for the lost captain; kept, it could name the next one by mistake, for good. Refused: keep the typed name (b).
- **After the spec review, kept as decided** (24 Dec): no "You cannot change it afterwards" line (finding 1, Louis: a), "Are you Zed?" stays (finding 2, Louis: a; refused: "Take over this captain?"). Why: rare between three friends who join while talking; first-game questions 2 and 3 will tell. Findings 3 to 6 fixed in the spec.

## Game manager reports
### Spec review (24 Dec 2026)
VERDICT: good with risks. The lock does what it says and it is really screen only. It protects only half of the wrong-tap danger, and a few examples cannot be tested or are not exact yet.

Evidence: this is a spec review, so every finding is Reasoned. Read: the spec, `captain-selection.md`, `public/game/lobby.js`. No bots or tests run. The balance numbers cannot change, because the bots never open the join page.

Screen only: confirmed. The page already reads only `R.S.named`, `R.S.names` and `R.S.over`, and sends nothing on a tap that goes in. "It's me" can reuse today's `go(i)`. No rule, `replay.js`, `clock.js` or `EXPECTED` is touched.

1. Reasoned. **The lock covers the less likely mistake and leaves the worse one open.** Noa opens the link, taps Mika's free card and types "Kim". The name is permanent, nothing warns her, and the "You cannot change it afterwards" line is out of scope (Q7). After the lock, a wrong tap on a named card costs nothing, but a wrong tap on a free card is still forever. Smallest fix: add the one soft line under "Tap to name", or ask Louis again. This was open item 3 of the captain-selection build review.
2. Reasoned. **Another friend's name can end up in front of your own "Are you Zed?" question.** Mika's friend taps Mika's free card by mistake and names it "Ivy". Mika now sees "Ivy, Taken". "Are you Ivy?" is a question she cannot honestly answer with "It's me", but it is her only way in. If all three cards are taken and someone took the wrong one, there is no good door. Smallest fix: leave as is for three friends, and make first-game question 3 ask exactly this. The box could say "Take over this captain?" instead of "Are you Ivy?", but that is Louis's call.
3. Reasoned. **The race example and the "taken" display are slower than the spec says.** Example 5 says "within about 1 second". Each step runs 15 s late, so a friend's name shows on other phones only once its step is counted (up to about 15 s at real speed). A card can look free for several seconds after a friend named it, and a tap on it starts the name box: the case example 6 covers. Fix: write "within a few seconds of the order being counted" in example 5. Keep example 6 as the main safety net.
4. Reasoned. **The spec leaves the box states open.**
   - On a phone, the keyboard from a name being typed will cover "Are you Zed?". Should tapping a taken card dismiss it?
   - Enter in the name field while the box is open: does it submit in the background?
   - The page redraws every second, and `put()` only rewrites the cards. The box must live outside that redraw and survive it.
   - The game ends while the box is open: the card becomes "Look", so the box should close.
   - After the race line, `picked` must be cleared. Otherwise "Ivy was just taken" is rewritten every second, or never goes away.
   Fix: one line for each in "On the screen".
5. Reasoned. **The examples are not all testable as written.** `lobby.js` has no Node test today (nothing in `tests/` mentions it), and examples 1 to 8 are about the screen. Example 6 is already partly true: line 131 already hides "Refused, try again." when the reason is `named`; only the new text differs. Smallest fix: extract the card and note logic as a pure function, like `tech-card.js`, tested in Node; add the browser check of example 9 at 360 px; say which examples are tested by machine and which by eye.
6. Reasoned. **The old docs and texts now disagree.** `captain-selection.md` lines 15, 70 and 79 say tapping a named card goes in; 70 and 79 must change too, with a "reversed by captain-lock" note. The page text "Tap your captain. This phone will remember it for this game." should say what a "Taken" card means. The old note in `#lNote` is replaced: check `#lNote` is not used anywhere else.
7. Reasoned. **Nobody is told when someone taps "It's me"** (Q5 a). A friend taps "It's me" on Zed and plays Zed's ships; the real Zed sees orders and messages in his name and does not know why. Accepted until step 4. It is the reason for first-game question 2.

What is fine: absence (a friend who never joins keeps a free captain, as today); a phone that forgot its game gets back in through "It's me"; a finished game stays open to everyone; two phones on one seat is already named as an accepted risk; the lock also helps a late friend, since the two "Taken" cards show which one is left.

Questions to ask after the first game (the spec's three, reworded):
1. "Did you see a 'Taken' card, and did you understand it at once? Did anyone tap a captain that was not theirs, even for a second?"
2. "Did anyone use 'It's me'? Was it on your own captain, and did the name match you? Did anyone find their captain already named by someone else?"
3. "Did anyone tap a free captain by mistake and name it? Did you know the name could not be changed?" This is the half the lock does not cover.

### Build review (24 Dec 2026)
VERDICT: good with risks. The build matches the spec and stays screen only. But the box, the keyboard and the 360 px layout were never seen in a browser, so the lock is unproven on a phone.

Evidence:
- Measured: 55 of 55 Node tests pass, `run.mjs` passes and gives d5e98e93.
- Measured: no change to `rules.js`, `replay.js`, `clock.js` or `test.js`.
- Measured: `captain-lock.test.mjs` covers examples 1, 2, 5, 6, 7 and 8, plus the loading state, through `replay()`.
- Reasoned: the code of `captain-card.js` and `lobby.js` matches the spec: taken means named and not over, It's me calls `go(i)` and sends nothing, the race line outlives `picked` and clears on the next tap or when the game ends, the box sits outside `#lCards`, everything behind it is `inert`, and `onsubmit` is guarded.
- Balance: not run, because the bots never open this page.

1. Reasoned, open. Nothing was tested in a browser. Examples 3, 4 and 9 are still to check (Back, It's me, the seat remembered after a reload, the console, the box at 360 px). Do it on a real iPhone too: `blur()`, `inert` and `focus()` can behave differently on iOS Safari, and `inert` needs iOS 15.5 or later.
2. Reasoned. After a race, the typed "Kim" stays in the name field. A tap on another free card shows "Kim" already typed, and Join could name the wrong captain for good. Smallest fix: empty `#lText` when the race line is set. **Fixed** (Louis: a, 24 Dec).
3. Reasoned, accepted. A free card can look free for up to about 15 s after a friend named it. Example 6 is the safety net.
4. Reasoned, accepted. A wrong tap on a free card is still permanent, and there is no "You cannot change it afterwards" line. Question 3 tests this.
5. Reasoned, accepted. Anyone can tap It's me and nobody is told, until the login of step 4.

Ask the players: the three questions in "Decisions" (Q8). Question 2 adds: "...and what did you do?"

### Diff review by a fresh agent (24 Dec 2026)
- Nothing missing and nothing against the rules.
- Fixed:
  - the race line stayed in a finished game;
  - a stale `pointerdown` could send Back's focus to the wrong place;
  - Back lost the focus if the cards were redrawn;
  - the focus now lands on Back when the box opens (Back, not It's me, so a stray Enter changes nothing).
- Kept: the classes `wait`, `free` and `look` on the cards (not used by the CSS yet, harmless), and `role="dialog"`.
- The typed name stayed after a race: emptied when the race line appears (build review, finding 2, Louis: a).

### Bug after the merge (25 Dec 2026)
Louis's play test: "Who are you?" showed no cards. One review fix, `if (R.S.over) lostLine = ''`, ran in the first `draw()`, before the game was loaded, when `R.S` does not exist yet. It crashed before the cards were drawn. Fixed with `ready && R.S.over`. Checked in headless Chrome on a real game: no console error, three cards. Lesson: Node cannot load `lobby.js`, so a change there needs the browser check (example 9) before a merge.

## Coding plan
Approved by Louis on 24 Dec 2026. Branch `feature/captain-lock`.

**Slices**
1. **Taken cards greyed "Taken"** (examples 1, 2, 7, 8). Test: "a captain with a name is taken, the others stay free", through `replay()`. Files: new `public/game/ui/captain-card.js`, `lobby.js` (`cards()` uses it, new line under "Who are you?"), `style/panels.css` (`.card.taken`), new `tests/captain-lock.test.mjs`. Try: name a captain, open the link in a private window: greyed "Taken" (a tap still goes in until slice 2).
2. **The "Are you Zed?" box** (examples 3, 4). Checked by eye (focus, keyboard, storage). Files: `lobby.js`, `panels.css`. Try: Back changes nothing; It's me opens the game; reload goes straight in; typing a name then tapping Zed closes the keyboard and Enter does nothing.
3. **"Ivy was just taken. Pick another captain."** (examples 5, 6). Test: a friend names the captain you were naming, and two `name` orders in the same step. Files: `captain-card.js`, `lobby.js` (replaces today's `#lNote` text; `#lNote` is used nowhere else). Offered to Louis to write.
4. **Finish**: fresh-agent diff review, game-manager build review, docs, play test.

**The new function**: `captainCard(seat, ready)` → `{name, look, note}`, look `'wait' | 'free' | 'taken' | 'look'`; `justTaken(picked)` → the race line or null. Reads `R.S` after `replay()`, like `tech-card.js`. Example 7 reaches `S.over` through `replay()`: a game with no orders runs out of energy and ends.

**Orders**: none new in `ACTIONS`. It's me sends nothing, it calls today's `go(i)`.

**Replay**: `EXPECTED` unchanged: `rules.js`, `replay.js`, `clock.js` untouched. A change would be a bug.

**The choice that matters most**: the "taken or free" decision lives in its own file `game/ui/captain-card.js`, because `lobby.js` imports `session.js` (Supabase) and cannot be loaded in Node. Not taken: keep it in `lobby.js` `cards()` (no machine test). Smaller choice: the box makes the cards and the name box `inert` while open (no tap, no focus, no Enter), plus one guard in `onsubmit`. Not taken: a check in every handler.

**Risks**: `inert` needs iOS 15.5+ (older phones: the `onsubmit` guard still blocks a name). The race line must outlive `picked`: `lobby.js` keeps the lost seat in its own variable (tested). The box at 360 px: by eye. Left out: any database check, a message to all, "You cannot change it afterwards", renaming.
