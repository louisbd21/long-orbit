/* ==================================================================
   TESTS for step 2. No drawing, no database.
   A test player plays 20 games with random orders. Then we check that
   the orders alone are enough to get the same games back.
   ================================================================== */
import * as R from './rules.js';
import { applyOrder, replay, fingerprint } from './replay.js';

const GAMES = 20, TICKS = 12 * 48; // 12 game days of 48 half-hours
export const EXPECTED = 'd5e98e93'; // the code of all 20 games on the machine where this was written

function dice(seed){ return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function wishes(roll){ // what the three test players want to do now. by: who gives the order
  const S = R.S, out = [], pick = a => a[Math.floor(roll() * a.length)], chance = p => roll() < p;
  for (const s of S.ships) {
    const by = s.by, wish = w => out.push({by, ...w});
    if (s.ask && chance(0.03)) wish({type:'answer', ship:s.id, choice:pick(R.options(s))[0]}); // low, so some questions wait 24 h and time out
    for (const cell of s.wrecks) if (chance(0.1)) wish({type:'salvage', ship:s.id, cell, choice:pick(['ore', 'log'])});
    if (R.free(s) && chance(0.3)) {
      const goals = S.cells.filter(c => c.vis < 2 && R.dist(c, S.cells[R.DOCK[by]]) <= R.spec(s).range); // any sector
      if (goals.length) wish({type:'send', ship:s.id, cell:pick(goals).id, safe:chance(0.6)});
    }
    if (s.st === 'out' && chance(0.01)) wish({type:'recall', ship:s.id});
    if (s.st === 'lost' && chance(0.2)) wish({type:'rebuild', ship:s.id});
    if (s.st === 'dock' && chance(0.2)) { const slot = pick(Object.keys(R.MODS)); wish({type:'install', ship:s.id, slot, part:Math.floor(roll() * R.MODS[slot].list.length)}); }
    if (chance(0.01)) wish({type:'paint', ship:s.id, color:Math.floor(roll() * R.PAINT.length)});
  }
  if (chance(0.08)) out.push({type:'probe', angle:chance(0.5) ? Math.floor(roll() * 12) * 0.5235987755982988 : Math.round(roll() * 6283) / 1000}); // half of them exactly along the hex lines, the hardest case
  if (!S.goal && chance(0.2)) out.push({type:'tech', tech:pick(Object.keys(R.TECH))});
  if (chance(0.1)) { const sites = S.cells.filter(c => c.vis === 2 && !c.harv && R.KINDS[c.kind].res); if (sites.length) out.push({type:'harvest', cell:pick(sites).id}); }
  if (S.raid && chance(0.15)) out.push({type:'shield'});
  if (S.hull < 100 && chance(0.05)) out.push({type:'repair'});
  const by = Math.floor(roll() * 3); // a commander and their own list. Sometimes a task beyond it: refused
  if (chance(0.08)) out.push({by, type:'task', task:Math.floor(roll() * (S.todo[by].length + 1)), done:chance(0.9)});
  if (chance(S.boost[by] ? 0.3 : 0.02)) out.push({by, type:'boost', boost:pick(['data', 'probe', 'hush'])}); // refused without a full list
  if (chance(0.02)) out.push({by, type:'name', text:pick(['Zed', 'zed', 'Ivy', '  Élodie  ', 'Mika', 'Zed2', 'Cap Zed', '<b>', 'Bartholomewxy', '', 42])}); // good and bad names
  if (chance(0.01)) out.push({type:'bearing', mate:Math.floor(roll() * 2)}); // switched off: always refused
  if (chance(0.01)) out.push({by:1, type:'send', ship:0, cell:3, safe:true}); // not Mika's ship: always refused
  return out.map(w => ({by:Math.floor(roll() * 3), ...w})); // the station's orders come from anyone
}

export function playLive(seed){ // play once, and write down every order
  const seats = seed % 4 ? [0, 1, 2] : [0, 1]; // one game in four without Noa: her orders are refused
  const setup = {seed, seats, tasks:[3, 3, seats.length > 2 ? 3 : 0]}, roll = dice(seed + 1000), orders = [], used = {};
  R.newGame(setup);
  while (!R.S.over && R.S.tick < TICKS) {
    for (const w of wishes(roll)) {
      const o = {id:orders.length + 1, tick:R.S.tick, ...w};
      orders.push(o);
      if (applyOrder(o)) used[o.type] = (used[o.type] || 0) + 1;
      if (R.S.over) break;
    }
    R.step();
  }
  return {setup, orders, used, end:R.S.tick, code:fingerprint(), over:R.S.over};
}

// Pretend to be another browser: last digits of sin, cos... differ, and sort() works in another way.
export function onOtherBrowser(run){
  const keep = {}, names = ['sin', 'cos', 'atan2', 'hypot'], sort = Array.prototype.sort;
  let n = 0;
  for (const k of names) { keep[k] = Math[k]; Math[k] = (...a) => keep[k](...a) * (1 + (++n % 3 - 1) * 2.3e-16); }
  Array.prototype.sort = function(cmp){ // insertion sort from the end: same result, other comparisons
    for (let i = this.length - 2; i >= 0; i--) { const x = this[i]; let j = i + 1; while (j < this.length && cmp(x, this[j]) > 0) { this[j - 1] = this[j]; j++; } this[j - 1] = x; }
    return this;
  };
  try { return run(); } finally { Object.assign(Math, keep); Array.prototype.sort = sort; }
}

export async function runTests(report){
  const games = [], check = async (name, test) => { let bad; try { bad = test(); } catch (e) { bad = 'crashed: ' + e.message; } report(name, !bad, bad || ''); await new Promise(r => setTimeout(r)); };
  const failing = f => { const l = games.filter(g => !f(g)).map(g => g.setup.seed); return l.length ? 'different for seeds ' + l.join(', ') : ''; };

  await check('The test player plays ' + GAMES + ' games', () => { for (let i = 1; i <= GAMES; i++) games.push(playLive(i)); });
  await check('Replaying the orders gives exactly the same games', () => failing(g => fingerprint(replay(g.setup, g.orders, g.end)) === g.code));
  await check('Orders that arrive in a mixed-up sequence change nothing', () => failing(g => { const roll = dice(g.setup.seed), mixed = g.orders.map(o => [roll(), o]).sort((a, b) => a[0] - b[0]).map(x => x[1]); return fingerprint(replay(g.setup, mixed, g.end)) === g.code; }));
  await check('Another browser, simulated here, gets the same games', () => failing(g => onOtherBrowser(() => fingerprint(replay(g.setup, g.orders, g.end))) === g.code));
  await check('Impossible orders are refused and change nothing', () => {
    const bad = [{type:'cheat'}, {type:'constructor'}, {type:'send', ship:99, cell:5}, {type:'send', ship:2, cell:300}, {type:'send', ship:0, cell:-1}, {type:'send', ship:0}, {type:'install', ship:0, slot:'tank', part:3}, {type:'install', ship:0, slot:'wings', part:0}, {type:'answer', ship:0, choice:'around'}, {type:'answer', ship:0, choice:'ore'}, {type:'salvage', ship:0, cell:5, choice:'ore'}, {type:'salvage', ship:2, cell:5, choice:'log'}, {type:'tech', tech:'laser'}, {type:'probe', angle:'left'}, {type:'task', task:12, done:true}, {type:'boost', boost:'win'}, {type:'harvest', cell:539}, {type:'paint', ship:0, color:77}, {type:'bearing', mate:5}, {type:'shield', by:1}, {type:'name', text:42}, {type:'name', text:'<img src=x>'}, {type:'name'}];
    R.newGame({seed:1}); const before = fingerprint(), ok = bad.filter(o => applyOrder({by:0, ...o}));
    return ok.length ? 'accepted: ' + JSON.stringify(ok) : fingerprint() !== before ? 'the game changed' : '';
  });
  await check('The test can fail: removing one order gives another game', () => { const g = games[0], i = g.orders.findIndex(o => o.type === 'probe'); return fingerprint(replay(g.setup, g.orders.filter((_, k) => k !== i), g.end)) === g.code ? 'the code did not change' : ''; });
  const code = fingerprint(games.map(g => g.code));
  await check('This device gives the expected code', () => code === EXPECTED ? '' : `expected ${EXPECTED}`);
  return {code, games};
}
