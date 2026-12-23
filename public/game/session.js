/* ==================================================================
   SESSION: the game played on this device.
   The ONLY file that changes S, and only through newGame(), step()
   and applyOrder(). Every other file reads S and calls give().
   In step 3, give() will send the order to the database instead.
   ================================================================== */
import * as R from '../rules.js';
import { applyOrder } from '../replay.js';
import { local, SEC_PER_DAY, look, react } from './local.js';

let setup = null;
let orders = [];

export function startGame(tasks = R.TASKS0) {
  // Math.random is allowed here: the seed is written into the setup, so a replay gets the same one
  // A copy of the tasks: editing a task's text later must not change the setup of this game
  setup = {seed: Math.floor(Math.random() * 2 ** 31), tasks: [...tasks]};
  orders = [];
  R.newGame(setup);
  local.acc = 0;
}

// A player's order, for example give('send', {ship: 0, cell: 140, safe: true}).
// Returns true if the rules accepted it.
export function give(type, details = {}) {
  const order = {id: orders.length + 1, tick: R.S.tick, by: 0, type, ...details};
  const before = look();
  orders.push(order); // kept even if refused: a replay refuses it again, the same way
  const accepted = applyOrder(order);
  react(before);
  return accepted;
}

// Real seconds go by. Game time moves only by whole steps of STEP hours.
export function advance(seconds) {
  if (!local.speed || R.S.over) return;
  local.acc += seconds * local.speed * 24 / SEC_PER_DAY;
  while (local.acc >= R.STEP && !R.S.over) {
    local.acc -= R.STEP;
    const before = look();
    R.step();
    react(before);
  }
  if (R.S.over) local.acc = 0;
}

// The seed and the orders: enough to rebuild this game with replay()
export const record = () => ({setup, orders: [...orders]});
