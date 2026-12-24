# Tech tree and garage UX, part 1 (screen only)
Status: built (23 Dec 2026), on `feature/tech-garage-ux`, not merged

Part 1 of 3. The map with all the decisions: `docs/features/tech-garage-ux-map.md`. Part 2 (buy techs with data) and part 3 (a harvester tech) change the rules and get their own spec.

## Question this feature answers
Does a player understand, without help, how the data their ships bring home becomes new parts?

## What the player can do
- In the garage, pick Tanks, Engine, Hull, Bay or Paint from a row at the top of the screen, right under the ship tabs.
- In the tech tree, see at a glance three kinds of tech: researched (check mark), can be researched now (white), cannot be researched yet (greyed out, name still readable, and a line that says what comes first).
- Notice a tech that was just researched, and the part it unlocks, by a "New" tag on the tech card and on the part card in the garage. The tag waits until the player has really seen it, even after hours away.

## Rules and numbers
No rule changes. `rules.js`, `replay.js` and `game/clock.js` are not touched. No new order. The tree keeps today's rule: a click on any tech not yet researched sets the shared lab goal, and the lab researches what comes before it first (`queue()`).

The three looks of a tech card (screen only):
| Look | When | What it shows |
|---|---|---|
| Researched | `has(id)` | Check mark, "Done", cannot be pressed (as today, plus the check mark) |
| Can research now | every tech in `needs` is researched | White, as today's `open` |
| Cannot research yet | at least one tech in `needs` is not researched | Greyed out: name, text and data cost readable but faded (text at least 4.5:1 against the sheet). One more small line: "After" and the needs not researched yet, e.g. "After Long-range tanks, Strong frames". Still clickable |

The goal states stay on top of these looks:
- The tech being researched now is yellow, as today's `now`.
- The others on the way to the goal keep their white or grey look, with a dark outline and dark text: never yellow text on a white card (1.3:1, unreadable). Their line still says "Step 2, 26 data".
- The goal's own card adds "set by Mika" (the commander who set it), so a player who taps another card sees whose goal they replace.
- Card texts do not change otherwise: "12 data", "5 of 12 data", "Step 2, 26 data", "Done".

"New" tag, per phone, screen only:
- The phone keeps two short lists per game in one new key, `longorbit.new.<code>`: techs not yet seen in the tree, parts not yet seen in the garage.
- A tech is added to both lists when this phone sees it become researched: while the page is open, when the page opens (the game is replayed up to the last visit and the researched techs compared), and when a hidden tab comes back.
- The tag shows on the tech card, and on the card of each garage part that needs this tech (`MODS[...].list[i].tech === id`). A tech with no part card (Strong frames, Third ship) is in the tree list only.
- A tech card's tag goes when the player closes the Tech sheet after it was shown. A part card's tag goes when the player leaves that category (other category, other ship or leaving the garage) after it was shown. Closing the game without looking keeps the tag.
- A tag shows only if the tech is researched now (`has(id)`): a late order that rebuilds the past can undo a tech, and then its tag is dropped.
- The Tech button on the console does not pulse for a new tech. Today's pulse when the lab has no goal and data waits in store stays (plan, option a).
- The Garage button shows "New part" and pulses only when a new part card waits (a tech that unlocks a part in `MODS`). Strong frames and Third ship no longer make it pulse.
- While a new part waits, the garage opens on that part's category (the first one in the order Tanks, Engine, Hull, Bay). Otherwise it opens on the last category used, as today.

Garage layout:
- Computer (760 px wide and more): row 1 as today (Garage, ship tabs, ore, Back to the map). Row 2: the five part buttons, each with icon, name and the current part (the current part is hidden below 900 px wide, as today). The stats panel starts under row 2. At the bottom: only the part cards (or the paint swatches).
- Phone (under 760 px): row 1 Garage, ore, Back. Row 2 the ship tabs. Row 3 the five part buttons, icon and name. Then the stats, then the part cards at the bottom above the console.
- Short screens (under 700 px high, phone or computer): the stats fold into one line (load, e.g. "Load 3 of 5", and an arrow). A tap unfolds them, a second tap folds them again. The 3D ship stays visible between the top rows and the part cards.

## Examples
1. **Day 1.** Nothing researched, no goal, 0 data. The Tech sheet shows 4 white cards (Extended tanks, Deflectors, Silent drive, Sharp sensors) and 7 greyed cards with their "After" line: Long-range tanks "After Extended tanks", Strong frames "After Deflectors", Sprint drive "After Silent drive", Wide sensors "After Sharp sensors", Deep-space tanks "After Long-range tanks, Strong frames", Shield ring "After Strong frames", Third ship "After Sprint drive". No check mark, no "New" tag.
2. **A far goal.** Day 1, Louis taps the greyed Deep-space tanks. Order `tech {tech: 'tank3'}` accepted, as today. Extended tanks turns yellow ("12 data"). Long-range tanks: greyed, dark outline, "Step 2, 26 data". Deflectors: white, dark outline, dark text "Step 3, 14 data". Strong frames: greyed, dark outline, "Step 4, 18 data". Deep-space tanks: greyed, dark outline, "Step 5, 46 data", "set by Louis".
3. **A tech is researched while the page is open.** Goal Extended tanks, 0 of 12 data, 80 ore, last category used in the garage: Hull. Kestrel docks with 14 data. Extended tanks is researched, 2 data stay in store (top right: "2 data"). Its card: check mark, "Done", "New". Long-range tanks turns white. Deep-space tanks stays greyed, "After Long-range tanks, Strong frames". The Garage button shows "New part" and pulses. The Tech button does not pulse for the new tech (it pulses as today because the lab has no goal and 2 data wait). Louis opens the garage: it opens on Tanks (not Hull), the Extended tank card shows "New" and "Install for 15 ore".
4. **The tag waits until seen, then goes.** Same game. Louis closes the game without opening Tech and opens it again 20 real minutes later: "New" is still on Extended tanks and on the Extended tank part. He opens Tech, sees it, closes the sheet: reopened, the card has its check mark and no "New". In the garage he opens Tanks (the card shows "New"), then Engine, then Tanks again: no "New". He opens the garage once more: it opens on Tanks, the last category used.
5. **Away.** Louis's phone last visited at step 40. At step 52 Mika's ship docks and finishes Deflectors (goal Deflectors). Louis opens the game at step 60. "While you were away" lists "Deflectors researched. Go to the Garage to fit it." The Deflectors card has a check mark and "New", Strong frames is white, the garage opens on Hull and the Deflector plates card shows "New". On Mika's phone, open the whole time, "New" appeared at step 52.
6. **A tech with no part.** Strong frames is researched. "New" shows on the Strong frames card only, no part card gets the tag. The garage load bar reads "of 7". The Garage button does not show "New part" and does not pulse. The log still says "Strong frames researched. Go to the Garage to fit it." (text written by `rules.js`, fixed in part 2).
7. **Garage on four screens.**
   - 390 × 844 px (phone): three rows at the top (Garage, ore, Back / Kestrel, Heron / Tanks, Engine, Hull, Bay, Paint with icon and name), the stats unfolded under them, the part cards at the bottom above the console, nothing overlapping.
   - 375 × 667 px (small phone): the same three rows, the stats folded into one line ("Load 0 of 5" and an arrow), the 3D ship visible between them and the part cards.
   - 844 × 390 px (phone on its side): computer layout, two rows at the top, stats folded, part cards at the bottom, nothing overlapping.
   - 1280 × 800 px: two rows at the top, the five part buttons show the current part ("Standard tank"), the stats unfolded under them.
8. **Nothing in the game changes.** `node tests/run.mjs` and `node --test "tests/*.test.mjs"` pass with no change to `EXPECTED` or to the recorded old game.

## When things go wrong
- **Absence:** a tech researched while the player was away gets "New" when the page opens or when the hidden tab comes back (example 5). The tag stays until the player has seen the card, however many times the game is opened and closed (example 4).
- **A late order rebuilds the past:** if a tech is no longer researched after the rebuild, its tag is not shown and is dropped from the list.
- **Collisions:** none new. Two `tech` orders at the same step: the later one is the goal, as today. Each phone keeps its own tags.
- **Refused orders:** none new. A click on a greyed tech sends the same `tech` order as today.
- **Another phone, or the phone's storage cleared:** the lists are on this phone only. A new phone shows "New" only for techs researched after its first visit.

## On the screen
- Tech sheet (`public/game/ui/tech.js`, `public/game/style/panels.css`): a third look "greyed" with its "After" line instead of today's dark teal `later`, a dark outline instead of yellow on white and grey path cards, "set by" on the goal's card, a check mark on researched cards, a "New" tag.
- Garage (`public/game/garage/panel.js`, `public/game/style/garage.css`, `public/game.html`): the part buttons move from under the part cards to a row at the top, the stats fold on short screens, a "New" tag on part cards, the garage opens on the category of a waiting new part.
- Console: "New part" only when a part card waits (`look()` in `public/game/local.js`).
- What a phone remembers: one new key, `longorbit.new.<code>`.

## Out of scope
- Buying techs with data, a "Buy for X data" button, the "Needs Extended tanks" button text: part 2.
- The text "Go to the Garage to fit it." for Strong frames, and every other message written by `rules.js`: part 2.
- A harvester tech: part 3.
- Changing tech costs, parts, or the order of the tree.
- A pulse on the Tech button. A dot on the part button that holds a new part (Louis: no).

## Decisions
- Split in three parts, screen first (Q1 a, Q10 a). Why: the screen part is safe and can ship during a game. Buying with data changes the pace of all research and must be measured alone. Refused: one spec for everything, the harvester tech first.
- A tech that cannot be researched yet: name visible, greyed out (Q2). Refused: hiding the name.
- Greyed techs stay clickable as a long goal while today's rule stands (Q4 a). Part 2 replaces this: no goal, data spent on Buy (Q7 c).
- Part buttons at the top, a second row under the ship tabs, on phones too, icon and name (Q3 a, Q8 a). Refused: just above the part cards, icons only on phones.
- Researched: check mark and "New" tags on the tech card and the part card, no pulse on the Tech button, the Garage keeps "New part" (Q6 b, Louis). Refused: a banner over the map, a pulse on Tech, a dot on the part button.
- After spec review 1, Louis accepted all seven findings:
  - "New" is kept in a list on the phone (`longorbit.new.<code>`) until seen, instead of "since the last visit", which lost the tag on a second visit (1).
  - The garage opens on the category of a waiting new part (2).
  - Greyed cards say "After ...", and the goal's card says who set it (3).
  - No yellow text on white or grey path cards, a dark outline instead (4).
  - "New part" only when a part card exists. The message from `rules.js` waits for part 2, to stay screen only (5).
  - Two more screen sizes, and the stats fold on screens under 700 px high (6, Louis: "stats can fold").
  - A test with a newcomer (7, below).
- Coding plan: the Tech button keeps today's pulse when the lab has no goal and data waits (option a, Louis). It is about an idle lab, not about "New". Refused: Tech never pulses (b), which leaves data unused until part 2.
- How we will know (Q9 and finding 7):
  - In a fast test game (`game.html?test=fast`), ask someone who has never played, in the first 5 minutes: "Without asking anyone: how do you get a new part for a ship?" Good answer: ships bring data, data pays for a tech, the part is fitted in the garage.
  - Ask the same question again after the first real game, and compare.
  - Also ask: "Did you notice when a tech was done?", "Tap a grey card. What did you expect to happen? Did you expect your friends' research to change?" and "A tech just finished. Where do you go to find the new part?" (watch whether the garage opens on the right category).

## Game manager reports

### Spec review 1 (23 Dec 2026)
Verdict: good with risks. The screen changes are safe for a live game and the 8 examples match today's rules, but the "New" tag is the weakest link in the data → tech → part chain, and the grey look hides a rule that can surprise players. Read rules.js (TECH, MODS, queue, pour, fitState), ui/tech.js, garage/panel.js, garage.css, panels.css, session.js, local.js. Did not run the browser, the tests or the bots. No rule changes, so balance numbers say nothing about this feature.

Examples checked (read, exact): Ex 1: 4 techs with empty `needs`, 7 not. Ex 2: `queue('tank3')` = tank1, tank2, hull1, frames, tank3, costs 12, 26, 14, 18, 46, the "Step n" labels match. Ex 3: 14 − 12 = 2 data stay in `S.data`, Deep-space tanks stays greyed (frames missing), garage state 'buy' gives "Install for 15 ore". Ex 5, 6, 7, 8 consistent with the code; ex 6 "of 7" = 5 + 2. The only exact-looking claim that fails is the yellow-on-white look in ex 2 (finding 4).

1. **The "New" tag is lost on the second visit, not only on a reload** (reasoned, from the code). `openGame` calls `markSeen()` right after the replay, `catchUp` on every step while the tab is visible, and `leave()`/`comeBack()` too. Louis comes back after 8 hours, sees "New" on the map side, glances, closes without opening Tech, opens again 20 minutes later: `seen` is recent, the tag is gone and he never saw the Tech sheet. A hidden tab woken without a reload (the normal phone case) is not covered by the spec at all. "While you were away" survives this, the tag does not. The spec calls this a known limit for reloads only; it is wider, and the absent player is the one the tag is for. Smallest fix: a list of unseen techs per game on the phone (new key, e.g. `longorbit.new.<code>`), added when a tech is researched or found by the replay at open or `comeBack`, removed only when the tag has been shown. This also removes the need for "since last visit". The spec says nothing new is remembered, so Louis must accept one key.
2. **The new part card is hidden in a category the player may not open** (reasoned). The garage opens on `garage.cat`, the last category used. Louis refused a dot on the part button. Deflectors done, "New part" pulses, Louis opens the garage on Tanks, sees nothing new, does not guess he must open Hull. `openGarage(id, cat)` already takes a category. Smallest fix: when a new part is waiting, open the garage on its category, and name the part in the message, e.g. "Deflector plates ready in Hull". Not a dot, so it does not break Louis's decision.
3. **A greyed card looks unavailable but a tap changes the lab for all three commanders, and it says nothing about why it is grey** (reasoned). A new player taps greyed Deep-space tanks to read it: Mika's goal is replaced by a 116-data chain (26 + 14 + 18 + 46 + 12), newest order wins, nothing asked. The garage button "Research X" on a locked part does the same in one tap, and closes the garage. Making hover lighten the card so it "does not look disabled" hides the problem rather than solving it. Part 1 gives no reason for the grey; that is the "Needs ..." line pushed to part 2. The links between cards exist but are thin. Smallest fix: one small screen-text line on greyed cards, "After Extended tanks", and show "set by Mika" near the goal when a friend's goal is about to be replaced. Ask players: "Did you know that tapping a grey card changes the research for your friends?"
4. **The yellow-outline card on a white card is hard to read** (measured by reading the CSS and computing the contrast). Ex 2 asks for Deflectors "white with yellow outline", and `.tn.path small` sets its text to `var(--you)`. Yellow #ffd35c on white #f3f6f6 is about 1.3:1: "Step 3, 14 data" almost invisible, and so the 2.5 px outline. Today a path card has no `open` look (state `path` replaces `open` and `later`), so the combinations need new CSS. Smallest fix: on a white or grey path card keep the dark text colour and use a darker outline or a "Step n" badge. Also check faded text on the grey card stays readable on the dark teal sheet (about 4.5:1).
5. **The completion signals are unclear for two techs** (reasoned). `TECH.frames` has `part:1`, so `pour()` says "Go to the Garage to fit it" and the Garage pulses "New part", but Strong frames has no part card: nothing to fit. Ex 6 keeps this "as today", which contradicts the clarity goal. `TECH.ship3` has no `part`, so no Garage signal at all: the biggest tech (34 data, 3 new ships) shows its tag only inside the Tech sheet, and the Tech button does not pulse. Smallest fix: say "Strong frames: every ship can carry 2 more load" without sending the player to the Garage, the same for ship3. If "New part" stays for frames, show it only when a card exists.
6. **Phones only partly covered** (reasoned, not measured: no browser opened). Phone goes from 2 top rows (stats at 112 px) to 3: stats down by about 50 px, to about 165 px. Stats are a 2-column block of load, 4 bars and bay; the part cards need about 150 px at the bottom. Fine at 390 × 844. At 375 × 667 only about 150 px is left for the 3D ship. A landscape phone (844 × 390) is 760 px or wider, so it gets the computer layout with its 90 px bottom margin; the current garage probably already overlaps there. The spec tests only portrait. Smallest fix: add 375 × 667 and 844 × 390 to ex 7, let the stats panel collapse on small heights.
7. **The test plan cannot show that the screen helped, and nothing in the repo tests the screen** (reasoned). Q9 is asked after the first game, days of real time, the three friends talk to each other, answers are contaminated and nobody remembers noticing a tag. No "before" answer to compare with. Ex 1 to 7 have no automatic test. Smallest fix: write a card's look as a pure function (e.g. `techLook(has, queue, id)`) and test it in node with ex 1 and 2. Also: a late order for an old step triggers `rebuild()`, so a tech can appear or disappear in the past and a stored tag could be stale. Show a tag only if `has(id)`.

Ask players:
1. (Fast test, `game.html?test=fast`, a person who has never seen it) "Without asking anyone: how do you get a new part for a ship?" In the first 5 minutes of a game, then again after the first real game. Compare the two answers.
2. "Tap a grey card. What did you expect to happen? Did you expect your friends' research to change?"
3. "A tech just finished. Where do you go to find the new part, and what did you look at first?" Watch whether the player opens the right garage category.

### Build review (23 Dec 2026)
Verdict: good to go (small risks, nothing that blocks a merge). A screen-only change that keeps every spec decision, passes all its own tests, and does not touch the rules.

Tests (measured): one failure in each runner, "a game with no name order replays exactly as before" and "This device gives the expected code" (expected 19e659aa, got d5e98e93). Both come from commit d519f6f (`probeHours` 0.45 → 0.225), made before this feature without rule 5. Louis must fix it before merging. Until then the tests are not truly green. `node tests/balance.mjs` moved by 3 points at most against the baseline, probably luck or the faster probes. The bots do not use the screen, so these numbers say nothing about this feature. The faster probes look plausible.

1. Two new parts in two categories (reasoned): the garage opens on the first one, and the player may not guess the other. `waiting()` already keeps "New part" until each one is seen, and the next opening goes to the remaining category. Ask players before changing anything.
2. One tag list per phone (reasoned): a commander who plays on a second device, or whose storage is cleared, sees no tags. Accepted in the spec.
3. The Tech button's pulse (option a) can be read as "new tech" right after a tech finishes (reasoned). No fix now, ask players.
4. Not checked: real phones, real Supabase, two phones at once. `prune()` after a late order is covered only by the unit tests.
5. A grey card is still clickable and replaces the whole team's goal, with no confirmation. Accepted until part 2.

Ask players:
1. (Newcomer, fast test game, first 5 minutes) "Without asking anyone: how do you get a new part for a ship?" Ask it again after the first real game and compare.
2. "A tech just finished. What did the pulsing button tell you? Where did you go, and what did you look at first?"
3. "Tap a grey card. What did you expect to happen? Did you expect your friends' research to change?"

### Diff review (23 Dec 2026), what was done with it
- Fixed: switching ship from the console bays in the garage now clears the part tags on screen, as the ship tabs do.
- Fixed: a tag counts as seen only if it was fully on screen when the player moved on (`tagsInView()` in `dom.js`). On a phone a part card scrolled out of sight keeps its tag. The same holds for the tech tree, which scrolls sideways on phones.
- Fixed: the example 3 test starts from an empty list (it depended on the test order). Examples 3 and 5 also check "Long-range tanks turns white", "Deep-space tanks stays grey" and "Strong frames is white".
- Fixed: a grey card no longer lights up on hover (spec review 1, finding 3).
- Kept, explained: `leaveTech()`, `leaveCat()` and the comparison in `openGame` read the page or the phone's storage, so Node cannot load them. The tests call `seen()` and `found()`, which those functions call. The page side was clicked through in headless Chrome.
- Kept, explained: "2 data stay" (ex 3) and "of 7" (ex 6) are rule numbers, not screen ones, and the rules are unchanged. The ex 3 test gets its data from to-do boosts (16) instead of a ship (14): a docking ship is hard to reach through `replay()`.
- Kept, needed for ex 7 "nothing overlapping": the part cards 140 px from the bottom at 1120 px and wider (the console is 133 px high there, the old 128 px overlapped by 5 px); smaller top rows and cards on wide short screens (844 × 390); a lost ship keeps its status and Rebuild button when the stats are folded.

### Checked in headless Chrome (scratchpad, fake database)
- 390 × 844, 375 × 667, 844 × 390, 1280 × 800: no box overlaps another. Between the stats and the cards: 247 px, 189 px, 34 px. At 1280 the cards sit beside the stats.
- Examples 2, 3 and 4 clicked through. "New" on Extended tanks, gone after the Tech sheet closed. After a reload the part still waits. The garage opens on Tanks, and the tag goes after Engine then Tanks. The stats fold and unfold. No JavaScript error.
- Not checked: real phones (in headless phone sizes the 3D hangar shows grey, on `main` too), real Supabase, two phones at once.

## Coding plan

Approved by Louis on 23 Dec 2026, option a for the Tech pulse. Branch `feature/tech-garage-ux`.

The screen logic goes in two new files that import only `rules.js` (no page, no storage), so Node can test them after `replay()`, like `shipColour()` in `own-colour.test.mjs`. `ui/tech.js` cannot be loaded in Node: it imports `session.js`, which reads `location`.

### Slices
1. **Three looks of a tech card** (ex 1, 2). Test: day 1 with no goal shows 4 white and 7 grey cards with their "After" line; a far goal shows its steps and "set by". Files: new `public/game/ui/tech-card.js` (`techCard(id)`), `ui/tech.js`, `style/panels.css`. Try: open Tech, tap Deep-space tanks.
2. **"New" on a tech card, page open** (ex 3, 6, tech side). Test: a tech researched while watching gets "New", which goes when the Tech sheet is closed after it was shown. Files: new `public/game/news.js` (`found`, `isNew`, `seen`, `waiting`), `local.js` (`look`/`react`), `ui/tech.js`, `ui/sections.js`. Try: finish a tech in a fast test game.
3. **The phone remembers** (ex 4, 5). Test: a tech researched between the last visit (step 40) and now (step 60) gets "New"; a tag shows only if the tech is still researched. Files: `session.js`, the only writer of `longorbit.new.<code>`, compares the researched techs at the last visit with now in `openGame`. Try: close the tab, come back.
4. **The new part in the garage** (ex 3, 4, 6, garage side). Test: after Deflectors the garage opens on Hull and Deflector plates is new; Strong frames gives no "New part". Files: `news.js` (`firstCat`), `garage/panel.js`, `ui/sections.js` (`openGarage`), `ui/console.js` (`local.fresh` goes). Try: finish Extended tanks, open the garage.
5. **Garage layout** (ex 7). No unit test. Files: `game.html`, `style/garage.css`, `garage/panel.js` (folded "Load 3 of 5" line). Checked by eye at 390×844, 375×667, 844×390, 1280×800.

### Orders and replay
No new entry in `ACTIONS`, no new refusal. `rules.js`, `replay.js`, `clock.js` untouched: `EXPECTED` and the recorded old game do not change (ex 8).

### The choice that matters most
A tech that becomes researched is noticed by `look()`/`react()` in `local.js`, which already run around every step and every rebuild: page open, hidden tab back, late order all in one place. Only the page opening needs one more comparison in `openGame`, which already replays the last visit for "While you were away". Refused: computing "New" from S alone ("researched after step X"), which lost the tag on a second visit (spec review 1).

### Risks and left out
- A waiting new part wins over the category a button asks for (the order card's Garage button asks for Tanks).
- Private window: no storage, tags last only while the page is open.
- Left out: buying with data, the messages of `rules.js`, the harvester tech.
