/* ==================================================================
   LOCAL: the state of THIS screen only.
   Another player's screen has its own, so nothing here goes into S,
   into an order or into the replay. The solo page kept speed, begun,
   sel, reveal and fresh inside S.
   ================================================================== */
import * as R from '../rules.js';

export const SEC_PER_DAY = 30; // real seconds for one game day in this fast version

export const local = {
  speed: 0,      // 0 pause, 1 play, 4 fast
  begun: false,  // time starts by itself with the first order
  sel: null,     // id of the hex whose order card is open
  reveal: false, // test tool: draw the whole map without fog
  fresh: false,  // a new garage part is waiting to be fitted
  acc: 0,        // game hours gathered since the last step, from 0 to STEP
  armed: null,   // 'probe' or a ship id, waiting for a direction or a hex
  sheet: null    // id of the open sheet, or null
};

// Time used ONLY for drawing, between this step and the next one.
// S moves by whole steps of 0.5 h, so ships drawn at S.t would jump.
export const shownT = () => R.S.t + local.acc;

// Like the solo page: the first order starts the clock.
export function begin() {
  if (local.begun) return;
  local.begun = true;
  if (!local.speed) local.speed = 1;
}

// The rules no longer tell the screen when to slow down or show "New part".
// So we look before a change, and react to what is new after it.
export function look() {
  return {
    asks: R.S.ships.filter(s => s.ask).map(s => s.id + s.ask.type + s.ask.cell),
    raids: R.S.raids,
    parts: Object.keys(R.S.tech).filter(k => R.TECH[k].part).length
  };
}

export function react(before) {
  const now = look();
  const newAsk = now.asks.some(a => !before.asks.includes(a));
  const newRaid = now.raids > before.raids;
  // A question or a raid must not fly past at fast speed
  if ((newAsk || newRaid) && local.speed > 1) local.speed = 1;
  if (now.parts > before.parts) local.fresh = true;
}
