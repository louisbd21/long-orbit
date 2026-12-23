/* ==================================================================
   SESSION: the game played on this device.
   The ONLY file that changes S, and only through newGame(), step(),
   applyOrder() and replay(). Every other file reads S and calls give().
   The game lives in the database (net.js): its setup, its start and its orders.
   This phone keeps only its seat, the time of its last visit and its "New" tags.
   ================================================================== */
import * as R from '../rules.js';
import { applyOrder, replay, fingerprint } from '../replay.js';
import { local, say, look, react } from './local.js';
import { load, dump, whenChanged, researched, found, prune } from './news.js';
import { REAL, FAST, lag, playedStep, newsSince } from './clock.js';
import * as net from './net.js';

// game.html?g=k7x2p opens that game. game.html?test=fast makes test games: 1 game day in 30 real seconds
const params = new URLSearchParams(location.search);
export const testing = params.get('test') === 'fast';
export const linkCode = params.get('g');

let game = null;         // {code, setup, start, ms}
let orders = [];         // every order the database has, sorted by step, then id
let offset = 0;          // the database clock minus this device's clock, in ms
let seat = null;         // the commander this phone plays: 0, 1 or 2
let live = false;        // the live channel is open
const waiting = new Map(); // my orders the rules have not judged yet: id -> what to call
const fate = new Map();    // every order the rules have judged: id -> accepted. The live channel may be faster than give()
let saidWhenHidden = null; // S.said when this tab was hidden

// The last button pressed, so it can say "Sending…". Read before the button's own handler runs
// (capture). Safari does not focus a pressed button, so document.activeElement would miss it
let pressed = null;
addEventListener('click', e => {
  pressed = e.target.closest?.('button') || null;
  setTimeout(() => pressed = null); // only during this click: a probe shot by dragging presses no button
}, true);

// The database clock, as well as this device can tell
const now = () => Date.now() + offset;

/* --- what this phone remembers: its seat in each game, the time of its last visit --- */
function remember(key, value) {
  try {
    localStorage.setItem(key, String(value));
  } catch (e) {
    // Private window or full storage: the phone forgets when the page closes
  }
}
function recall(key) {
  try {
    return localStorage.getItem(key);
  } catch (e) {
    return null;
  }
}
const seatKey = () => 'longorbit.seat.' + game.code;
const seenKey = () => 'longorbit.seen.' + game.code;
const newsKey = () => 'longorbit.new.' + game.code; // the "New" tags not yet seen (news.js)
const markSeen = () => remember(seenKey(), now());

// "While you were away": add what the rules wrote, newest last
function tell(news) {
  if (!news) return;
  if (!local.away || news.earlier) local.away = news;
  else local.away = {lines: [...local.away.lines, ...news.lines], earlier: local.away.earlier};
}

// The rules have judged one of the orders. If it is mine, its sender hears it
function judged(order, accepted) {
  fate.set(order.id, accepted);
  const done = waiting.get(order.id);
  if (!done) return;
  waiting.delete(order.id);
  done(accepted);
}

/* --- games --- */
// A new game in the database. seats: the commanders who play, for example [0, 1, 2]. Returns its code
export async function createGame(seats) {
  // Math.random is allowed here: the seed is written into the database, so every phone gets the same one
  const row = await net.createGame({
    seed: Math.floor(Math.random() * 2 ** 31),
    seats,
    tasks: [0, 1, 2].map(i => seats.includes(i) ? 3 : 0),
    step_ms: testing ? FAST : REAL
  });
  return row.code;
}

// The game of a code, or null
export const findGame = code => net.loadGame(code);

// The seat this phone took in this game, or null
export function savedSeat(row) {
  const saved = recall('longorbit.seat.' + row.code);
  return saved !== null && row.seats.includes(Number(saved)) ? Number(saved) : null;
}

// Opens a game: the orders from the database, the game rebuilt up to now, and the live channel.
// Before the seat is known: the join page reads the captains' names in S
export async function openGame(row) {
  game = {code: row.code, setup: {seed: row.seed, seats: row.seats, tasks: row.tasks}, start: Number(row.start), ms: row.step_ms};
  offset = await net.clockOffset().catch(() => 0); // no answer: this device's clock, better than nothing
  orders = sorted(await net.loadOrders(game.code));
  load(recall(newsKey()));
  whenChanged(() => remember(newsKey(), dump()));
  const seen = Number(recall(seenKey())) || null;
  // The game as it was at the last visit: what it said, and which techs were researched
  const then = seen ? replay(game.setup, orders, playedStep(game.start, seen, game.ms)) : null;
  const said = then ? then.said : null;
  const had = then ? researched() : null;
  replay(game.setup, orders, playedStep(game.start, now(), game.ms));
  if (seen) tell(newsSince(said, R.S));
  if (had) found(had); // researched while this phone was away: "New"
  prune();
  catchUp();
  markSeen();
  net.watchOrders(game.code, arrive, onLive);
}

// This phone plays this seat, from now on and at its next visits
export function takeSeat(mySeat) {
  seat = mySeat;
  remember(seatKey(), seat);
}

const sorted = list => list.sort((a, b) => a.tick - b.tick || a.id - b.id);

// A new order from the database, mine or a friend's
function arrive(order) {
  if (orders.some(o => o.id === order.id)) return; // already known: it came back by two ways
  orders = sorted([...orders, order]);
  // An order of a step this phone has already run: the past changes, so the whole game is rebuilt.
  // Never just add the newest order at the end
  if (order.tick <= R.S.tick) rebuild();
}

// The whole game again, from its setup and all its orders, up to the step this phone has run
function rebuild() {
  const before = look();
  replay(game.setup, orders, R.S.tick, judged);
  react(before);
}

// The connection came back: load the full list, in case an order was missed meanwhile
async function onLive(ok) {
  live = ok;
  if (!ok) return;
  try {
    await reload();
  } catch (e) {
    // The next connection or visit tries again
  }
}

// The full list of orders from the database: the ones the live channel has not brought yet are added
async function reload() {
  const all = await net.loadOrders(game.code);
  all.filter(o => !orders.some(x => x.id === o.id)).forEach(arrive);
}

// The tab is hidden: a phone may wake it hours later without reloading the page
export function leave() {
  markSeen();
  saidWhenHidden = R.S.said;
}

export function comeBack() {
  onLive(true);
  catchUp();
  if (saidWhenHidden !== null) tell(newsSince(saidWhenHidden, R.S));
  saidWhenHidden = null;
  markSeen();
}

// Steps the game up to the database clock, about 15 real seconds behind it (clock.js).
// The orders of each new step are applied the way replay() does. Time never stops
export function catchUp(t = now()) {
  if (!game) return;
  const target = playedStep(game.start, t, game.ms);
  const from = R.S.tick;
  while (R.S.tick < target && !R.S.over) {
    const before = look();
    R.step();
    for (const o of orders) if (o.tick === R.S.tick) judged(o, applyOrder(o));
    react(before);
  }
  if (R.S.over) for (const o of orders) if (waiting.has(o.id)) judged(o, false); // the game is over: nothing more is accepted
  if (R.S.tick > from && saidWhenHidden === null) markSeen(); // seen, since this tab is open
  // Only for drawing: how far we are between this step and the next, in game hours
  const between = (t - lag(game.ms) - game.start) / game.ms - R.S.tick;
  local.acc = R.S.over ? 0 : Math.min(1, Math.max(0, between)) * R.STEP;
}

// A player's order, for example await give('send', {ship: 0, cell: 140, safe: true}).
// An order counts only once the database has it. Resolves to true if the rules accepted it,
// false if they refused it, null if it was not sent
export async function give(type, details = {}) {
  if (local.sending) return null;
  local.sending = true;
  // The pressed button says "Sending…" until the database answers
  const button = pressed;
  const label = button && button.innerHTML;
  if (button) button.textContent = 'Sending…';
  const done = () => {
    local.sending = false;
    if (button && button.textContent === 'Sending…') button.innerHTML = label;
  };
  let sent;
  try {
    sent = await submit(seat, type, details);
  } catch (e) {
    done();
    say('Not sent: no connection.');
    return null;
  }
  done();
  const accepted = await sent.verdict;
  if (!accepted) say('Refused: the station changed before your order arrived.');
  return accepted;
}

// A captain joins with its name: the order 'name' for that seat. Resolves like give(),
// and this phone remembers the seat only once the name is accepted
export async function join(by, text) {
  let sent;
  try {
    sent = await submit(by, 'name', {text});
  } catch (e) {
    return null;
  }
  if (!await sent.verdict) return false;
  // Accepted, but maybe before a friend's name order reached this phone. Two phones that name
  // the same captain at the same moment: read the full list again, the earlier order wins
  try {
    await reload();
  } catch (e) {
    // No answer this time: keep the rules' first verdict
  }
  if (!fate.get(sent.id)) return false;
  takeSeat(by);
  return true;
}

// Sends an order, then waits for the rules. Throws if the database cannot be reached.
// verdict: true or false, at once, or at the next step if the order belongs to it
async function submit(by, type, details) {
  const order = await net.sendOrder(game.code, by, type, details);
  const verdict = new Promise(done => waiting.set(order.id, done));
  if (fate.has(order.id)) judged(order, fate.get(order.id)); // the live channel brought it first, and it is judged already
  else arrive(order);
  catchUp();
  return {id: order.id, verdict};
}

// The real clock time, on this device, of a moment of the game given in game hours. Example: '06:00'
export function clockTime(t) {
  const d = new Date(game.start - offset + t / R.STEP * game.ms);
  return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
}

// Real ms since the last order of a commander, by the database clock. null if they gave none
export function sinceLastOrder(by) {
  // Postgres writes microseconds: keep milliseconds, which every browser reads, iPhones included
  const last = orders.filter(o => o.by === by && o.at).map(o => Date.parse(o.at.replace(/(\.\d{3})\d+/, '$1'))).filter(Number.isFinite);
  return last.length ? now() - Math.max(...last) : null;
}

// Who this phone plays, the game's code and link, and its fingerprint
export const me = () => seat;
export const gameCode = () => game.code;
export const isLive = () => live;
export const link = code => location.origin + location.pathname + '?g=' + code;
export const stateCode = () => fingerprint();

// The seed, the start time and the orders: enough to rebuild this game with replay()
export const record = () => ({...game, orders: [...orders]});
