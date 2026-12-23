/* ==================================================================
   SESSION: the game played on this device.
   The ONLY file that changes S, and only through newGame(), step(),
   applyOrder() and replay(). Every other file reads S and calls give().
   The save is {setup, start, orders}: the recipe of the game, never a copy of it.
   In step 3, the save and the clock move to the database.
   ================================================================== */
import * as R from '../rules.js';
import { applyOrder } from '../replay.js';
import { local, say, look, react } from './local.js';
import { REAL, FAST, stepAt, nextStepIn, rebuild, reopen, newsSince } from './clock.js';

// game.html?test=fast: 1 game day in 30 real seconds, in its own save, so a test never touches the real game
const testing = new URLSearchParams(location.search).get('test') === 'fast';
const MS = testing ? FAST : REAL;
const KEY = testing ? 'longorbit.game.test' : 'longorbit.game';
const SEEN = KEY + '.seen'; // the time of the last visit, on this device only

let game = null; // the save of the current game
let warned = false;
let saidWhenHidden = null; // S.said when this tab was hidden

function write() {
  try {
    localStorage.setItem(KEY, JSON.stringify(game));
  } catch (e) {
    // Private window or full storage: the game still plays, but is lost when the page closes
    if (!warned) say('This browser blocks saving: this game will be lost when the page closes.');
    warned = true;
  }
}

function read() {
  try {
    const g = JSON.parse(localStorage.getItem(KEY));
    const fine = o => o && Number.isInteger(o.id) && Number.isInteger(o.tick) && o.tick >= 0;
    return g && g.setup && Number.isFinite(g.start) && Array.isArray(g.orders) && g.orders.every(fine) ? g : null;
  } catch (e) {
    return null;
  }
}

function lastVisit() {
  try {
    return Number(localStorage.getItem(SEEN)) || null;
  } catch (e) {
    return null;
  }
}

function markSeen() {
  try {
    localStorage.setItem(SEEN, String(Date.now()));
  } catch (e) {
    // Storage blocked: the list simply stays empty next time
  }
}

// "While you were away": add what the rules wrote, newest last
function tell(news) {
  if (!news) return;
  // Some news is missing between the open list and this one: the new list starts with "…and earlier events"
  if (!local.away || news.earlier) local.away = news;
  else local.away = {lines: [...local.away.lines, ...news.lines], earlier: local.away.earlier};
}

// A new game that starts now
export function startGame(tasks = R.TASKS0) {
  // Math.random and Date are allowed here: both are written into the save, so a replay gets the same ones
  // A copy of the tasks: editing a task's text later must not change the setup of this game
  game = {setup: {seed: Math.floor(Math.random() * 2 ** 31), tasks: [...tasks]}, start: Date.now(), orders: []};
  R.newGame(game.setup);
  local.acc = 0;
  local.away = null;
  write();
  markSeen();
}

// The page opens: the saved game, rebuilt up to now, or a new one
export function openGame(tasks) {
  game = read();
  if (!game) return startGame(tasks);
  const seen = lastVisit();
  if (seen) tell(reopen(game, seen, Date.now(), MS));
  else rebuild(game, Date.now(), MS);
  catchUp();
  markSeen();
}

// The tab is hidden: a phone may wake it hours later without reloading the page
export function leave() {
  markSeen();
  saidWhenHidden = R.S.said;
}

export function comeBack() {
  catchUp();
  if (saidWhenHidden !== null) tell(newsSince(saidWhenHidden, R.S));
  saidWhenHidden = null;
  markSeen();
}

// Steps the game up to the real clock. Time never stops: not in Garage, not in Tech
export function catchUp(now = Date.now()) {
  const target = stepAt(game.start, now, MS);
  const from = R.S.tick;
  while (R.S.tick < target && !R.S.over) {
    const before = look();
    R.step();
    react(before);
  }
  if (R.S.tick > from && saidWhenHidden === null) markSeen(); // seen, since this tab is open
  // Only for drawing: how far we are between this step and the next, in game hours
  const between = (now - game.start) / MS - R.S.tick;
  local.acc = R.S.over ? 0 : Math.min(1, Math.max(0, between)) * R.STEP;
}

// A player's order, for example give('send', {ship: 0, cell: 140, safe: true}).
// Returns true if the rules accepted it.
export function give(type, details = {}) {
  catchUp(); // a phone that was asleep must not give an order at an old step
  const order = {id: game.orders.length + 1, tick: R.S.tick, by: 0, type, ...details};
  const before = look();
  game.orders.push(order); // kept even if refused: a replay refuses it again, the same way
  write();
  const accepted = applyOrder(order);
  react(before);
  return accepted;
}

// The real clock time, on this device, of a moment of the game given in game hours. Example: '06:00'
export function clockTime(t) {
  const d = new Date(game.start + t / R.STEP * MS);
  return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
}

// Real ms until the next step
export const nextStep = () => nextStepIn(game.start, Date.now(), MS);

// The seed, the start time and the orders: enough to rebuild this game with replay()
export const record = () => ({...game, orders: [...game.orders]});
