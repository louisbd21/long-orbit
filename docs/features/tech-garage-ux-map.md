# Tech tree and garage UX: decision map

Planned with /plan-feature (23 Dec 2026). One spec per part once the map is clear.

Louis's idea:
- part buttons (tank, engine, hull, bay, paint) at the top of the garage screen
- techs further than the next step greyed out, discovered one step at a time
- clearer that a tech is unlocked by paying data
- clearer when a tech has been unlocked
- a tech for harvesters (efficiency)

```
DESTINATION  The tech tree and garage explain themselves: data → tech → part.
             Question: does a player understand, without help, how the data their ships
             bring home becomes new parts?
DECIDED      three parts (Q10 a):
             PART 1, screen only, today's rules (a click still sets the lab goal):
               a tech you can't research yet: name visible, greyed out, still clickable as a
                 long goal while today's rule stands (Q2, Q4 a)
               part buttons at the top, a second row under the ship tabs, on phones too,
                 icon and name (Q3 a, Q8 a)
               researched: check mark on the card, "New" tag on the card and on the garage part
                 until seen, no pulse on the Tech button, Garage keeps "New part" (Q6 b)
               "New" = researched since this phone's last visit (longorbit.seen.<code>)
                 (default taken by Claude)
               how we will know: after the first game ask "How do you get a new part for a ship?"
                 and "Did you notice when a tech was done?" (Q9)
             PART 2, rule: buy techs with data
               each card has a button "Buy for X data" (Q5)
               data is spent only when a player clicks Buy: no goal, no long path (Q7 c,
                 replaces Q4 a once built)
               data is one shared pot like ore: anyone can spend it all, the first order wins (Q11)
               a greyed card's button says what is missing, "Needs Extended tanks", and cannot
                 be pressed (Q12 a)
             PART 3, rule: a harvester tech
NOW          part 1: spec written (docs/features/tech-garage-ux.md), review 1 accepted, spec approved (23 Dec)
             next session: part 2, buy techs with data
LATER        part 2: costs unchanged? balance with bots, absence, collisions, the message
             part 3: harvester tech effect, cost, place in the tree
FOG          does a data pot change how the three friends talk about research?
OUT          changing tech costs or parts in part 1
```

## Facts found in the code (23 Dec 2026)
- Tech tree: `public/game/ui/tech.js` (`techButton`, `drawLinks`, `drawTech`), look in `public/game/style/panels.css` (`.tn` and its states open, now, path, done, later).
- Today, techs whose needs are not all researched are in state `later` (dark teal), the same look for column 2 and column 3.
- Today a click sets the shared lab goal (`aim()` in `rules.js`, order `tech`). `pour()` moves stored data into the goal at once and each time a ship docks. So with a goal set, the store `S.data` is almost always 0. Progress is kept per tech in `S.prog`.
- Researched: `pour()` writes "X researched. Go to the Garage to fit it.", `local.fresh` shows "New part" on the Garage button and pulses it, the card turns teal "Done".
- Garage: `public/game/garage/panel.js`, `public/game/style/garage.css`. Top row `#gTop`: title, ship tabs, ore, Back. Stats `#gStats` on the left. Bottom `#gBot`: part cards `#gMods`, then the part buttons `#gCats` under them. On phones the top wraps to two rows and stats start at 112 px.
- Harvesters: `harvCost` 30 ore, `harvYield` gas 20 energy, rock 18 ore, belt 12 ore a day, `harvNoise` 3.
