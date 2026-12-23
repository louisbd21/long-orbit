// Balance report: bots play many games, then we compare with the saved baseline.
//   node tests/balance.mjs            200 games per line, and the change since the baseline
//   node tests/balance.mjs 50         fewer games, faster, less precise
//   node tests/balance.mjs 200 --save keep these numbers as the new baseline
// Games that are neither won nor lost after 20 days count in no column.
// Step 3: three bots with the same brain play the three seats, each on its own visit clock.
// Their ships fly into any sector. Rebalancing for three commanders is its own step (backlog).
// Bots are not people. They show whether the game can be won, never whether it is fun.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import * as R from '../public/rules.js';
import { applyOrder } from '../public/replay.js';

const GAMES = Number(process.argv[2]) || 200, SAVE = process.argv.includes('--save');
const FILE = new URL('./balance-baseline.json', import.meta.url);
const MAX_DAYS = 20;

// gaps: game hours between two visits, used in turn. maxRisk: highest crash risk the player accepts.
// smart: false plays at random, true looks for planets to harvest, then for life.
// 1 real day = 72 game hours. Only "twice a day" and "real day" leave questions unanswered for 24 h.
const PLAYERS = {
  beginner:    {gaps:[8],  maxRisk:0.5,  smart:false},
  busy:        {gaps:[24], maxRisk:0.25, smart:true},  // comes once a game day
  careful:     {gaps:[4],  maxRisk:0.25, smart:true},
  'twice a day': {gaps:[36], maxRisk:0.25, smart:true},  // 08:00 and 20:00
  'real day':  {gaps:[15, 19.5, 10.5, 27], maxRisk:0.25, smart:true} // 07:30, 12:30, 19:00, 22:30
};
const TECH_ORDER = ['tank1', 'hull1', 'tank2', 'frames', 'tank3', 'sens1', 'eng1', 'hull2', 'eng2', 'ship3', 'sens2'];

function dice(seed){ return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function visit(by, p, tasksToday, roll){ // one visit of commander `by`: returns how many orders were accepted
  let done = 0;
  const order = o => { const ok = !R.S.over && applyOrder({by, ...o}); if (ok) done++; return ok; };
  const mine = () => R.S.ships.filter(s => s.by === by);
  const sites = res => R.S.cells.filter(c => c.by === by && c.vis === 2 && !c.harv && R.KINDS[c.kind].res === res);

  if (R.S.raid) order({type:'shield'});
  R.S.todo[by].forEach((t, i) => { if (i < tasksToday && !t.done) order({type:'task', task:i, done:true}); });
  if (R.S.boost[by]) order({type:'boost', boost:R.S.noise > 60 ? 'hush' : 'data'});

  for (const s of mine()) for (const cell of s.wrecks) order({type:'salvage', ship:s.id, cell, choice:R.S.ore < 60 ? 'ore' : 'log'});
  for (const s of mine().filter(s => s.ask)) {
    const can = R.options(s).map(([k]) => k);
    const risk = R.danger(R.S.cells[s.ask.cell]) * R.spec(s).armor;
    const choice = can.includes('around') ? 'around' : risk > p.maxRisk / 2 && can.includes('home') ? 'home' : 'push';
    order({type:'answer', ship:s.id, choice});
  }
  for (const s of mine().filter(s => s.st === 'lost')) order({type:'rebuild', ship:s.id});

  // Harvesters. A careful player starts one of each, then follows what the station lacks.
  const income = R.rates();
  if (p.smart && income.ore <= 0) for (const c of sites('ore').sort((x, y) => (y.kind === 'rock') - (x.kind === 'rock')).slice(0, 1)) order({type:'harvest', cell:c.id});
  for (const res of income.energy < 0 ? ['energy', 'ore'] : ['ore', 'energy']) for (const c of sites(res)) if (R.S.ore >= (p.smart || res === 'energy' ? 30 : 60)) order({type:'harvest', cell:c.id});
  if (R.S.hull < 60 && R.S.ore >= 50) order({type:'repair'});

  if (!R.S.goal) { const next = TECH_ORDER.find(k => !R.has(k)); if (next) order({type:'tech', tech:next}); }
  for (const s of mine().filter(s => s.st === 'dock')) for (const slot of ['tank', 'hull']) if (!p.smart || R.rates().ore > 0) for (let i = R.MODS[slot].list.length - 1; i > s.mods[slot]; i--) if (order({type:'install', ship:s.id, slot, part:i})) break;

  const inReach = Math.max(...mine().map(s => R.spec(s).range)), dock = R.S.cells[R.DOCK[by]];
  const daysLeft = R.S.energy / Math.max(1, -R.rates().energy); // how long the station survives like this
  if (p.smart) { // aim where a ship can really go, and keep energy for the station
    while (R.S.rack[by] > 0 && R.S.energy > 50 && inReach >= 8) {
      let bestAngle = 0, bestSum = -1;
      for (let k = 0; k < 24; k++) {
        const a = Math.round((R.MID[by] - 1 + k / 12) * 1000) / 1000;
        const sum = R.probeHits(a).reduce((t, [id]) => t + R.prob(R.S.cells[id]) * (R.S.cells[id].vis ? 0.4 : 1), 0);
        if (sum > bestSum) { bestSum = sum; bestAngle = a; }
      }
      if (bestSum <= 0 || !order({type:'probe', angle:bestAngle})) break;
    }
  } else if (R.S.rack[by] > 0 && R.S.energy > 80) order({type:'probe', angle:Math.round((R.MID[by] - 1 + roll() * 2) * 1000) / 1000});

  for (const s of mine().filter(R.free)) {
    const reach = R.spec(s).range, taken = mine().filter(x => x !== s && x.st === 'out' && !x.home).map(x => R.S.cells[x.target]);
    const value = c => { // what a careful player looks for: planets to harvest first, then life
      const site = c.vis === 1 && (c.kind === 'gas' || c.kind === 'rock' || c.kind === 'wreck') && c.ring < R.CONFIG.lifeFrom; // the map shows "something is there"
      const fog = R.NEAR[c.id].filter(i => !R.S.cells[i].vis).length;
      return R.prob(c) * 60 + (site ? 5 : 0) + fog * 0.4 + R.dist(c, dock) * 0.15 - (taken.some(t => R.dist(t, c) < 3) ? 3 : 0) + roll() * 0.1;
    };
    const goals = R.S.cells.filter(c => c.vis < 2 && R.dist(c, dock) <= reach && !R.danger(c)) // any sector
      .map(c => ({c, score:p.smart ? value(c) : roll()})).sort((a, b) => b.score - a.score).slice(0, 12);
    for (const {c} of goals) {
      const plan = R.plan(s, c.id, true);
      if (plan && !plan.far && plan.risk <= p.maxRisk && R.S.energy - plan.energy > (p.smart && daysLeft > 1 ? 10 : 20)) { order({type:'send', ship:s.id, cell:c.id, safe:true}); break; }
    }
  }
  return done;
}

function play(seed, p, tasksPerDay){
  const roll = dice(seed * 7 + 1);
  let visits = 0, empty = 0;
  const next = [0, 1.5, 3], count = [0, 0, 0]; // each commander on their own clock, a little apart
  R.newGame({seed});
  while (!R.S.over && R.S.t < MAX_DAYS * 24) {
    for (const by of [0, 1, 2]) if (!R.S.over && R.S.t >= next[by]) {
      next[by] += p.gaps[count[by]++ % p.gaps.length]; visits++;
      if (!visit(by, p, tasksPerDay, roll)) empty++;
    }
    R.step();
  }
  return {won:!!R.S.over?.won, why:R.S.over?.why, day:R.day(), raids:R.S.raids, crashes:R.S.boom, empty:empty / visits};
}

const mean = (l, f) => l.reduce((a, x) => a + f(x), 0) / l.length;
const report = {};
for (const [name, p] of Object.entries(PLAYERS)) for (const tasks of [3, 0]) {
  const l = Array.from({length:GAMES}, (_, i) => play(i + 1, p, tasks));
  report[`${name}, ${tasks} tasks a day`] = {
    'won %':Math.round(mean(l, g => g.won) * 100), 'no energy %':Math.round(mean(l, g => g.why === 'energy') * 100), 'raided %':Math.round(mean(l, g => g.why === 'raid') * 100),
    'last day':+mean(l, g => g.day).toFixed(1), 'raids':+mean(l, g => g.raids).toFixed(1), 'crashes':+mean(l, g => g.crashes).toFixed(1), 'empty visits %':Math.round(mean(l, g => g.empty) * 100)};
}
console.log(`${GAMES} games per line. A difference under about ${Math.ceil(140 / Math.sqrt(GAMES))} points of "won %" can be luck.`);
console.table(report);
if (existsSync(FILE)) {
  const old = JSON.parse(readFileSync(FILE, 'utf8')), diff = {};
  for (const k in report) if (old.report[k]) diff[k] = Object.fromEntries(Object.entries(report[k]).map(([m, v]) => [m, +(v - old.report[k][m]).toFixed(1)]));
  console.log(`Change since the baseline (${old.games} games per line):`); console.table(diff);
}
if (SAVE) { writeFileSync(FILE, JSON.stringify({games:GAMES, report}, null, 2) + '\n'); console.log('Saved as the new baseline.'); }
