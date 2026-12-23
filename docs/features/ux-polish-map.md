# UX and UI polish: decision map

Planned with /plan-feature. One spec per part once the map is clear.

**Status: paused at round 4 (23 Dec 2026), in the backlog of `docs/online-plan.md`.** To resume: answer the three NOW questions below, then sum up part 1 and write its spec.
Open proposals from round 4: warning kept as "6 unknown hexes on the way." only (recommended); button line "17 h · 4% risk · 10 energy"; Louis's own idea first on how we will know it worked.

```
DESTINATION  A player understands each screen from one short line, not a paragraph (Louis, yes).
             Question: does less text make the game feel polished without players getting lost?
DECIDED      scope b: words + what is shown (hide or remove what most players do not need). No layout redesign
             timing c: now the word list and the screen-only text in public/game/; rules.js messages wait for step 3
             first target: the order card on an unexplored hex (Louis: too much text before sending a ship)
             card keeps: title, chance of life, send button. Ring and distance go (Louis)
             explanation sentence: shortened to one line, e.g. "Probe it first to see dangers." (Louis, b)
             send button keeps name, crash risk, time and energy (Louis)
             detour: kept, but as a small line under the main button, e.g. "Safer route: 21 h, no known danger" (Louis, b)
             ship chooser: kept as today, chips with name and state (Louis, a)
NOW          the "6 unknown hexes" warning; the exact words in the send button; how we will know it worked
NEXT         part 1 = the order card: sum up and write its spec once NOW is empty. Comet warning and refused
             buttons ("Out of range", "refitting") stay as today unless Louis says otherwise
LATER        part 2 and 3: the word list, one name per thing (Crew/Commanders,
             My list/real-life list, Fleet/Garage/hangar, the three "Back to..."); what to hide on the console
             ("per game day" lines, tab labels; next-step timer and commanders strip: done in top-bar.md); the Tuning box and its "show the whole map" cheat; tone (captain or not)
FOG          tips: shorten, or remove some? phone vs computer
OUT          new game features. Layout and visual redesign (step 3 phone strip, tech tree UX review in the backlog).
             rules.js text until step 3: it is inside S, so it changes the fingerprint and EXPECTED
```

## Facts found in the code (23 Dec 2026)
- Screen-only text: `public/game.html`, `public/game/ui/*.js`, `public/game/garage/panel.js`. Safe to change: no test code moves.
- Text inside `rules.js` (messages `say`, `tip`, clues, `KINDS`, `TECH`, `MODS`, `options()`): stored in `S`, so `fingerprint()` and `EXPECTED` change with it.
- The order card is built in `public/game/ui/order.js` (`title`, `about`, `routeButton`, `drawOrder`).
