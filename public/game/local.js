/* ==================================================================
   LOCAL: the state of THIS screen only.
   Another player's screen has its own, so nothing here goes into S,
   into an order or into the replay. The solo page kept speed, begun,
   sel, reveal and fresh inside S, and wrote its own messages into S.log.
   ================================================================== */
import * as R from '../rules.js';

export const SEC_PER_DAY = 30; // real seconds for one game day in this fast version

export const local = {
  speed: 0,      // 0 pause, 1 play, 4 fast
  held: null,    // the speed kept aside while Garage or Tech stops the time
  begun: false,  // time starts by itself with the first order
  sel: null,     // id of the hex whose order card is open
  reveal: false, // test tool: draw the whole map without fog
  fresh: false,  // a new garage part is waiting to be fitted
  acc: 0,        // game hours gathered since the last step, from 0 to STEP
  armed: null,   // 'probe' or a ship id, waiting for a direction or a hex
  sheet: null,   // id of the open sheet, or null
  inTech: false, // the Tech sheet is open
  ship: 0,       // the ship the order card is about
  routes: [],    // the routes shown on the order card: straight, and maybe a detour
  hi: null,      // the route under the mouse
  drag: false,   // a ship or a probe is being dragged from the console
  press: null,   // where that drag started
  skip: false,   // the click that ends a drag must not count as a click
  asking: null,  // the ship whose question is on screen
  back: null,    // where the camera was before it flew to that ship
  note: null,    // this screen's own last message
  tipped: false  // the "ship on its way" tip was shown
};

// The garage: which ship, which part, which module is being previewed
export const garage = {on: false, ship: 0, cat: 'tank', pre: null};

// Time used ONLY for drawing, between this step and the next one.
// S moves by whole steps of 0.5 h, so ships drawn at S.t would jump.
export const shownT = () => R.S.t + local.acc;

// Garage and Tech stop the time, like in the solo page
export function holdTime() {
  if (local.held !== null) return;
  local.held = local.speed;
  local.speed = 0;
}

export function releaseTime() {
  if (local.held === null) return;
  local.speed = local.held;
  local.held = null;
}

// Like the solo page: the first order starts the clock
export function begin() {
  if (local.begun) return;
  local.begun = true;
  if (local.held !== null) local.held ||= 1;
  else if (!local.speed) local.speed = 1;
}

// Messages: the newest one wins, from the rules (S.log) or from this screen
const lastLog = () => R.S.log[R.S.log.length - 1] || '';
const logMark = () => R.S.log.length + '|' + lastLog();

export function say(text) {
  local.note = {text, mark: logMark()};
}

export function message() {
  if (local.note && local.note.mark === logMark()) return local.note.text;
  return lastLog();
}

// The rules give tips 1 and 3. This screen gives tip 2, once
export function tip(text) {
  if (local.tipped || R.S.tip >= 2) return;
  local.tipped = true;
  say(text);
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
