# Multiplayer (step 3): the map

Too big for one session. One round of questions at a time, then one spec per part.

```
DESTINATION  Louis, Mika and Noa each open the site on their own phone, choose their commander
             and play one shared game: each sends the ships and probes of their own sector,
             and sees the others' ships move.
QUESTION     Do three friends feel they play TOGETHER, or three solo games side by side?
```

## Decided
- Destination and question above (Louis, 23 Dec 2026).
- No new co-op features now. This part keeps today's links (shared pot, lab, raids, bearings) and makes them work between real people. New co-op ideas come later (Louis).
- Order of the parts: database and three devices from the start, rules changed at the same time (Louis, option b). Refused: rules first on one device with a seat switch (a), and the others only watching (c).
  Safety nets proposed for the spec: Node tests replay three commanders' orders with no network, and each screen shows the game's fingerprint so phones can be compared.
- Any ship may fly into any sector (Louis). Today a route may only use its own sector. Measured from your dock: rings 9 to 13 of a friend's sector are 9 to 15 hexes away, about 34% reachable with range 11, about 88% with range 14 (straight line). Your own: 96% and 100%.
- Mika's and Noa's ships are real ships exactly like yours: modules, garage for their own ships, crash risk, questions, wrecks, 24 h timeout (Louis, option a). Refused: standard parts until step 4, keeping the bot ships.
- One to-do list per commander: text on their own phone, ticks are `task` orders, friends see "2 of 3 done" until the login (Louis, option a). Refused: only Louis's list, no tasks until step 4.
- What the first clue says about the planet's sector: its own feature, later (Louis).
- One probe rack of 3 per commander (Louis, option b). Probes read every sector they cross. Refused: one shared rack (anyone can empty it), one probe each.
- Bearings switched off for now. They become their own feature (Louis). The bots Mika and Noa go away with them (`S.mates`, `bearing` order). Refused: two shared telescopes, one telescope each.
- Until the clue feature: the planet is in any sector picked by the seed, and the first clue names it: "far out in Noa's sector, rings 9 to 13" (Louis, option b). Same 110 hexes to search as today. Refused: always in Louis's sector, any sector with no name (330 hexes).
- Lab goal: one shared goal, anyone can change it, the newest order wins, nothing is lost. The screen says who set it (Louis, option a). Refused: locked by whoever set it, one goal per commander. Louis also wants the tech tree UX reviewed (scope: see Later).
- Personal score: points go to whoever did it (the ship's commander, or who gave the order), in any sector. Exploring a friend's sector earns points. The score should matter (Louis).
- Tech tree UX review: its own feature, in the backlog of `docs/online-plan.md` (Louis). Here the tech screen only says who set the goal.
- Joining: a game link like `game.html?g=k7x2p`. Each friend taps their name once, the phone remembers the seat. Old games are never erased (Louis, option b). Accepted risk: until the login, anyone with the link can give an order as any commander. Refused: one game on the site, one secret link per seat.
- Messages: everyone sees everything, with names ("Mika's Heron found a wreck"). Buttons for questions and wrecks only for the ship's own commander (Louis, option a). Refused: own news only, own news first.
- Restart: nobody can end a shared game. A game ends only by a win or a loss. "New game" makes a new link and leaves the old game as it is (Louis, option a). Refused: anyone can abandon, a vote of all three.
- On a phone: one strip at the top with the three names, colour, score, tasks "2 of 3", and "last order 3 h ago" if it fits (Louis, option a). Refused: only in a Crew sheet, nothing more.
- How we will know: Louis asks the three players questions after the first real game. Counted from the orders too: ships in a friend's sector, lab goal changed by someone else, orders per commander per real day, who found the planet, final scores.
- Third ship: each commander gets one when the lab finishes it (Louis).
- After spec review 1 (Louis): balance for three commanders goes to the backlog; the to-do list still resets every game day, reviewed after the first games; the setup lists the seats that play and the seed picks the planet's sector among them.
- From before: ore is one shared pot (decision 5). The living planet can be in any sector (decision 3). No login and no task text in the database before step 4 (decision 7).

## Later (waiting for an answer)
(empty: the database part follows from the decisions and the plan, written in the spec)

## Fog
- The balance bots now play 3 commanders, so the numbers in `docs/targets.md` no longer fit.
- Will waiting for each other feel slow?

## Out
- Login, the to-do list text in the database: step 4 (decision 7).
- New co-op features: later.
