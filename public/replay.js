/* ==================================================================
   REPLAY: rebuild a whole game from its setup and its list of orders.

   setup = {seed, seats, tasks}: tasks is how many tasks each commander has, never their text
   order = {id, tick, by, type, ...details}
     id    given by the database, splits two orders of the same tick
     tick  the half-hour step at which the order happens
     by    the commander who gives it: 0 Louis, 1 Mika, 2 Noa
   ================================================================== */
import * as R from './rules.js';

const item = (list, i) => Number.isInteger(i) ? list[i] : undefined;
const withShip = (o, action) => { const s = item(R.S.ships, o.ship); return s && s.by === o.by ? action(s) : false; };
const withCell = (o, action) => { const c = item(R.S.cells, o.cell); return c ? action(c) : false; };

// One line per thing a player can do. If it is not in this list, it cannot change the game.
const ACTIONS = {
  probe:   o => Number.isFinite(o.angle) && R.fire(o.by, o.angle),
  send:    o => withShip(o, s => withCell(o, c => c.id !== R.DOCK[s.by] && R.send(s, c.id, o.safe === true))),
  recall:  o => withShip(o, s => R.recall(s)),
  answer:  o => withShip(o, s => R.answer(s, o.choice)),
  salvage: o => withShip(o, s => Number.isInteger(o.cell) && R.salvage(s, o.cell, o.choice)),
  rebuild: o => withShip(o, s => R.rebuild(s)),
  install: o => withShip(o, s => Object.hasOwn(R.MODS, o.slot) && !!item(R.MODS[o.slot].list, o.part) && R.install(s, o.slot, o.part)),
  paint:   o => withShip(o, s => Number.isInteger(o.color) && R.repaint(s, o.color)),
  harvest: o => withCell(o, c => R.harvest(c, o.by)),
  tech:    o => Object.hasOwn(R.TECH, o.tech) && R.aim(o.by, o.tech),
  shield:  o => R.shield(o.by),
  repair:  o => R.repair(o.by),
  task:    o => Number.isInteger(o.task) && R.tick(o.by, o.task, o.done === true),
  boost:   o => R.boost(o.by, o.boost),
  name:    o => R.rename(o.by, o.text)
};

// Returns true if the order was accepted. A refused order changes nothing, on every device.
// Example: two players spend the last 30 ore at the same moment. The second order is refused.
export function applyOrder(o){
  if (!R.S.seats.includes(o.by) || !Object.hasOwn(ACTIONS, o.type)) return false; // only the commanders who play
  return ACTIONS[o.type](o);
}

// judge(order, accepted), if given, hears the fate of each order: the screen tells its player
export function replay(setup, orders, untilTick, judge = () => {}){
  const list = [...orders].sort((a, b) => a.tick - b.tick || a.id - b.id); // never trust the order of arrival
  let next = 0;
  R.newGame(setup);
  while (true) {
    while (next < list.length && list[next].tick <= R.S.tick) { const o = list[next++]; judge(o, applyOrder(o)); }
    if (R.S.over || R.S.tick >= untilTick) return R.S;
    R.step();
  }
}

// A short code for the whole state. One different digit anywhere gives another code.
export function fingerprint(state = R.S){
  const text = JSON.stringify(state);
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(16).padStart(8, '0');
}
