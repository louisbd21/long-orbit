# Long Orbit: game notes

**Question tested by the prototype:** is it fun to decide how far to push a ship, and how to build that ship for the trip?

## Louis's pitch
- Long-running multiplayer exploration game: explore a star system from a space station.
- Win: find a planet suitable for life. Lose: run out of resources, or be destroyed by attacks (PVE).
- Each player is a commander with their own sector, and sends ships to explore it.
- Harvester machines collect energy or resources from planets.
- The game is linked to each player's real daily to-do list: finishing tasks gives bonuses in the game.

## Design decisions (22 Dec 2026)
- Captain in a cockpit, big map seen through the window, orders on the map, clean and futuristic look. Louis likes this UI.
- Co-op on one shared station, with a personal score.
- After v2 ("not a really fun game"): bigger map, directional probes that estimate the chance of a planet, asteroid zones where ships can crash, tech tree so ships go further.
- After v3: the fleet panel must feel like a garage where you add modules (reference: Need for Speed customization). The tech tree must be simple and readable, like Civilization.
- After v4: the station is a space dock, not built around a star. No planet right next to the station or to another planet. Moving hazards such as ice comets.
- The console has three tabs: Map, Garage, Tech.

## Rules (v5)
- Map: rings 2 to 13 around the station, 540 hexes, hidden in fog. White line = range of the selected ship.
- Planets: never closer than ring 4, always at least 2 empty hexes between two planets.
- Living planet: rings 9 to 13.
- Ice comets: switched off (`COMETS`). When on: about one every 15 h, 3 at most, straight line, one hex every 2 h, 40% crash risk, +15 energy if the ship survives.
- Probes: rack of 3, one back every 10 h, 6 energy, 7 hexes in a straight line. They show dangers and give warm or cold readings, turned into percentages with Bayes' rule. They can be wrong. Only a ship confirms.
- Time (online, 23 Dec 2026): 1 game day = 8 real hours, one step of 0.5 game hour every 10 real minutes, even with the page closed. No pause.
- Ships: fuel = twice the range. Straight route or detour, with a crash risk. A ship stops and asks when it meets an unexpected danger. With no answer for 24 game hours (`askWait`), it comes home on the shortest way with no known danger, if that fits its fuel. Otherwise it keeps waiting. It never takes a risk on its own.
- Wrecks: surveying one no longer stops the ship. The choice (+30 ore, or a flight log that rules out a ring) stays open with order `salvage` until the ship docks or crashes, then it is lost.
- Raids: announced 30 game hours (10 real hours) before they hit (`raidWarn`).
- Crash per hex: asteroids 24%, raider nest 12%, ion storm 6%. A crash loses the data aboard. Rebuild costs 40 ore and the ship keeps its modules (to test: should they be lost?).
- Tech: 11 technologies in 3 columns. Pick a goal, the data brought home flows into it. Tech unlocks modules, ore fits them.
- Garage: 4 slots per ship plus paint. Load limit 5 (7 with Strong frames). Parts already bought can be swapped for free. Only docked ships can be changed.
- Harvesters, noise, raids, shields, clues, bearings and to-do list: see `CONFIG` and the comments in `rules.js`.

## Balance (simulated bots, 120 games per level, not human players)
- With comets: barely plays 0% wins, average 59%, careful 83%. Wins around day 9 to 10.
- With comets, no to-do bonus: average 17%, careful 12%.
- Without comets: average 63%, careful 78%. Without the to-do bonus: 13% and 18%.
- So the game depends heavily on real tasks today.

## To watch when people play
- Do you build two different ships, or the same one twice?
- Is "push through or come home" a real hesitation?
- Is losing a ship exciting or just annoying?
- Is there too much to learn in the first minute?

## Godot 4 mapping
- `GameState` = `rules.js`: no nodes, can be tested without display.
- Module = Resource (.tres) with slot, load, price, tech and stats. Ship stats are computed from the modules, never stored.
- Ship scene: one Marker3D per slot. Fitting a module = instantiate its scene under the marker.
- Garage = separate scene with its own Camera3D, one Marker3D per camera angle, moved with a Tween.
- Tech = Resource with a cost and `needs` (array of other techs). Lines drawn with Line2D or `_draw()`.
- Routes: `AStar2D` with `set_point_weight_scale()` for asteroid hexes.
