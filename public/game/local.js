/* ==================================================================
   LOCAL: the state of THIS screen only.
   Another player's screen has its own, so nothing here goes into S,
   into an order or into the replay. The solo page kept speed, begun,
   sel, reveal and fresh inside S, and wrote its own messages into S.log.
   There is no speed any more: the game follows the real clock (clock.js).
   ================================================================== */
import * as R from '../rules.js';

export const local = {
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
  sending: false, // an order is on its way to the database
  tipped: false, // the "ship on its way" tip was shown
  away: null     // "While you were away": {lines, earlier}, or null when closed
};

// The garage: which ship, which part, which module is being previewed
export const garage = {on: false, ship: 0, cat: 'tank', pre: null};

// Time used ONLY for drawing, between this step and the next one.
// S moves by whole steps of 0.5 h, so ships drawn at S.t would jump.
export const shownT = () => R.S.t + local.acc;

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

// The rules no longer tell the screen to show "New part".
// So we look before a change, and react to what is new after it.
export function look() {
  return {parts: Object.keys(R.S.tech).filter(k => R.TECH[k].part).length};
}

export function react(before) {
  const now = look();
  if (now.parts > before.parts) local.fresh = true;
}
