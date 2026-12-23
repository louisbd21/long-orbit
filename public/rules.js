/* ==================================================================
   LONG ORBIT, THE RULES
   Copied from CONFIG, PLAYER and MECHANICS in the solo page (22 Dec 2026).
   Nothing here draws, reads the clock, reads the browser's storage or uses
   Math.random. Same seed + same orders = same game, on every device.

   What changed compared with the solo page is marked ONLINE.
   ================================================================== */

/* ---------- CONFIG: every number of the game ---------- */
export const STEP = 0.5;      // ONLINE: time always moves by half an hour, never by "one frame"
export const COMETS = false;  // set to true to bring the ice comets back
export const CONFIG = {
  // map
  radius: 13, lifeFrom: 9,     // the living planet is between rings 9 and 13
  planetRing: 4, planetGap: 3, // no planet before ring 4, nor less than 3 hexes from another
  belts: 6, beltSize: [4, 8], counts: {gas:5, rock:7, wreck:5, storm:6, nest:4}, // per sector
  echoRange: 4,
  // station
  startEnergy: 160, startOre: 80, hull: 100, drain: 24, drainGrowth: 6,
  // ships
  launchCost: 4, refit: 3, rebuild: 40, load: 5, loadPlus: 2,
  hazard: {belt:0.24, nest:0.12, storm:0.06}, stormDelay: 6, nestNoise: 25,
  askWait: 24, // game hours a ship waits for an answer, then comes home if a safe way fits its fuel
  comet: {first:14, every:15, max:3, hours:2, crash:0.4, ice:15},
  // probes: reach, chance to be right, chance of a false alarm, width
  rack: 3, reload: 10, probeCost: 6, probeNoise: 3, probeHours: 0.225,
  probe: [{reach:7, hit:0.72, miss:0.24, wide:1}, {reach:10, hit:0.8, miss:0.17, wide:1}, {reach:13, hit:0.88, miss:0.1, wide:1.9}],
  // data brought home pays for technologies
  data: {hex:1, planet:5, wreck:4, belt:2, storm:2, nest:3},
  // harvesters, raiders
  harvCost: 30, harvYield: {gas:20, rock:18, belt:12}, harvNoise: 3,
  raidWarn: 30, raidDamage: 34, raidGrowth: 10, shieldCost: 25, shieldBlock: 0.8, repairCost: 20, repairHull: 15,
  // crew and to-do list. Bearings and mateTaskChance are unused since the bots left (step 3):
  // bearings come back as their own feature
  bearingCost: 12, bearingHours: 10, bearingWait: 72, bearingSure: 0.8,
  taskEnergy: 5, taskMax: 3, mateTaskChance: 0.7,
  nameMax: 12, // letters in a captain's name
  points: {hex:1, planet:3, harvest:2, shield:2, task:1, list:3, life:15}
};
export const TECH = { // col and row: place in the tree. needs: what must come before
  tank1:{name:'Extended tanks', icon:'tank', col:1, row:1, cost:12, needs:[], t:'Ships can reach 8 hexes', part:1},
  hull1:{name:'Deflectors', icon:'hull', col:1, row:2, cost:14, needs:[], t:'Crash risk almost halved', part:1},
  eng1:{name:'Silent drive', icon:'engine', col:1, row:3, cost:10, needs:[], t:'A third of the launch noise', part:1},
  sens1:{name:'Sharp sensors', icon:'bay', col:1, row:4, cost:12, needs:[], t:'Probes reach 10, ship scanner', part:1},
  tank2:{name:'Long-range tanks', icon:'tank', col:2, row:1, cost:26, needs:['tank1'], t:'Ships can reach 11 hexes', part:1},
  frames:{name:'Strong frames', icon:'load', col:2, row:2, cost:18, needs:['hull1'], t:'Every ship carries 2 more load', part:1},
  eng2:{name:'Sprint drive', icon:'engine', col:2, row:3, cost:22, needs:['eng1'], t:'40% less travel time', part:1},
  sens2:{name:'Wide sensors', icon:'bay', col:2, row:4, cost:26, needs:['sens1'], t:'Wide probes, data vault', part:1},
  tank3:{name:'Deep-space tanks', icon:'tank', col:3, row:1, cost:46, needs:['tank2', 'frames'], t:'Ships can reach 14 hexes', part:1},
  hull2:{name:'Shield ring', icon:'hull', col:3, row:2, cost:30, needs:['frames'], t:'Crash risk cut to a quarter', part:1},
  ship3:{name:'Third ship', icon:'ship', col:3, row:3, cost:34, needs:['eng2'], t:'Each commander gets a third ship'}
};
export const MODS = { // w: load, ore: price, tech: research needed
  tank:{name:'Tanks', list:[
    {name:'Standard tank', range:5, w:0, ore:0, t:'Range 5'},
    {name:'Extended tank', range:8, w:1, ore:15, tech:'tank1', t:'Range 8'},
    {name:'Long-range tanks', range:11, w:2, ore:25, tech:'tank2', t:'Range 11'},
    {name:'Deep-space tanks', range:14, w:3, ore:40, tech:'tank3', t:'Range 14'}]},
  engine:{name:'Engine', list:[
    {name:'Standard engine', hours:1.5, noise:9, w:0, ore:0, t:'Average speed and noise'},
    {name:'Silent drive', hours:1.5, noise:3, w:1, ore:15, tech:'eng1', t:'A third of the launch noise'},
    {name:'Sprint drive', hours:0.9, noise:14, w:2, ore:25, tech:'eng2', t:'40% less travel time, but loud'}]},
  hull:{name:'Hull', list:[
    {name:'Bare hull', armor:1, w:0, ore:0, t:'No protection'},
    {name:'Deflector plates', armor:0.55, w:1, ore:20, tech:'hull1', t:'Crash risk almost halved'},
    {name:'Shield ring', armor:0.25, w:3, ore:35, tech:'hull2', t:'Crash risk cut to a quarter'}]},
  bay:{name:'Bay', list:[
    {name:'Empty bay', w:0, ore:0, t:'Nothing fitted'},
    {name:'Grapple arms', claw:6, w:1, ore:10, t:'+6 ore for each asteroid zone or wreck it explores'},
    {name:'Survey scanner', scan:1, w:1, ore:20, tech:'sens1', t:'Reads two hexes around the ship, with fewer errors'},
    {name:'Data vault', vault:0.5, w:2, ore:30, tech:'sens2', t:'+50% data, and the data survives a crash'}]}
};
export const PAINT = [['Own colour', null], ['Coral', '#ff6f59'], ['Ice', '#8fdcf5'], ['Pearl', '#f3f6f6'], ['Plum', '#8a5a9e'], ['Petrol', '#1f7f86']];

/* ---------- PLAYER: the three commanders, each on their own device ---------- */
// The colours, and the names each captain has until it gives its own. Read the current names in S.names
export const CREW = [{name:'Louis', color:'#ffd35c'}, {name:'Mika', color:'#ff9fb8'}, {name:'Noa', color:'#8fdcf5'}];
const SHIPS = ['Kestrel', 'Heron', 'Swift'];

/* ---------- MECHANICS ---------- */
export const DIRS = [[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]];
export const KINDS = {
  empty:{t:'Empty space', d:'Nothing here but a clear lane.'},
  gas:{t:'Gas giant', d:'A harvester here makes energy.', res:'energy'},
  rock:{t:'Rocky planet', d:'No air, plenty of metal. A harvester here makes ore.', res:'ore'},
  belt:{t:'Asteroid zone', d:'Ships that cross it can crash. A harvester here makes a little ore.', res:'ore'},
  wreck:{t:'Old wreck', d:'Already searched.'},
  storm:{t:'Ion storm', d:'Slows ships down and can break them.'},
  nest:{t:'Raider nest', d:'Crossing it is risky and very noisy.'},
  life:{t:'Living planet', d:'Water, air, warmth. This is the one.'}
};
const NAMES = 'Orlo,Tamsin,Brack,Ume,Petra Low,Sill,Hadou,Corvane,Mirelle,Dunn,Ostrava,Kip,Yarrow,Lune Grise,Vesk,Ondine,Farrow,Quay,Isolde,Bramble,Toma,Ansel,Rue,Calder,Nivose,Pell,Sorrel,Auvry,Lomme,Brisk,Verdun,Hollis,Cendre,Maro,Tilde,Osk'.split(',');

export let S;                  // the whole state, plain JSON
export let MID = [0, 0, 0];    // the middle angle of each sector
export let DOCK = [0, 0, 0];   // the dock hex of each sector
export let NEAR = [];          // the neighbours of each hex
let LANES = [];

// ONLINE: sin, cos and atan2 may differ in the very last digit from one browser to
// another. Always round their result before comparing or sorting it.
const steady = x => Math.round(x * 1e6) / 1e6;

export const pos = c => [Math.sqrt(3) * (c.q + c.r / 2), 1.5 * c.r]; // hex to flat position
export const dist = (a, b) => (Math.abs(a.q - b.q) + Math.abs(a.r - b.r) + Math.abs(a.q + a.r - b.q - b.r)) / 2;

/* --- chance: every random number comes from S.rng, never from Math.random --- */
function rnd(){
  S.rng = (S.rng + 0x6D2B79F5) | 0;
  let t = Math.imul(S.rng ^ S.rng >>> 15, 1 | S.rng);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
}
const pick = a => a[Math.floor(rnd() * a.length)];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const isPlanet = k => k === 'gas' || k === 'rock' || k === 'life';
export const day = () => Math.floor(S.t / 24) + 1;
export const has = k => !!S.tech[k];
export const maxLoad = () => CONFIG.load + (has('frames') ? CONFIG.loadPlus : 0);
export const load = mods => Object.keys(MODS).reduce((a, k) => a + MODS[k].list[mods[k]].w, 0);
export function spec(s, mods = s.mods){ // a ship's qualities come from its modules, for every commander
  return Object.assign({}, ...Object.keys(MODS).map(k => MODS[k].list[mods[k]]));
}
// S.log keeps the 100 newest messages: about 4 game days, so "While you were away" still has its
// start after 24 real hours. S.said counts every message ever written, so a screen can tell how many
// are new since a moment it remembers
const say = t => { S.log.push(t); S.said++; if (S.log.length > 100) S.log.shift(); };
const point = (by, k) => { S.score[by] += CONFIG.points[k]; };
const tip = (n, txt) => { if (S.tip < n) { S.tip = n; say(txt); } };
const clue = (by, txt) => S.clues.push({by, txt, d:day()});

/* --- the map --- */
export function geometry(){ // tables worked out from the map
  const key = {};
  S.cells.forEach(c => key[c.q + ',' + c.r] = c.id);
  NEAR = S.cells.map(c => DIRS.map(([q, r]) => key[(c.q + q) + ',' + (c.r + r)]).filter(i => i !== undefined));
  LANES = []; // the straight lines a comet can follow
  S.cells.filter(c => c.ring === CONFIG.radius).forEach(c => DIRS.forEach(([q, r]) => {
    const p = [];
    for (let k = 0, id; (id = key[(c.q + q * k) + ',' + (c.r + r * k)]) !== undefined; k++) p.push(id);
    if (p.length > 9 && p.every(i => S.cells[i].ring > 3) && p.filter(i => S.cells[i].by === 0 && S.cells[i].ring < 9).length > 3) LANES.push(p);
  }));
  const axis = [0, 1, 2].map(i => {
    let x = 0, z = 0;
    S.cells.forEach(c => { if (c.by === i) { const p = pos(c); x += p[0]; z += p[1]; } });
    return [x, z];
  });
  MID = axis.map(([x, z]) => Math.atan2(z, x));
  // ONLINE: the dock is found without sin or cos, and two equal hexes are always split the same way
  DOCK = axis.map(([ax, az], i) => S.cells.filter(c => c.ring === 2 && c.by === i)
    .map(c => { const p = pos(c); return [steady(p[0] * ax + p[1] * az), c.id]; })
    .sort((a, b) => b[0] - a[0] || a[1] - b[1])[0][1]);
}
const newShip = (by, i) => ({id:S.ships.length, by, name:by ? S.names[by] + ' ' + (i + 1) : SHIPS[i], st:'dock', pos:DOCK[by], route:[], leg:0, dur:1, ask:null, wrecks:[], fuel:0, data:0, target:null, home:false, ok:{}, ready:0, mods:{tank:0, engine:0, hull:0, bay:0}, own:{}, paint:0});

// ONLINE: the seed and the tasks are given from outside. Nothing is read from this browser.
// speed, begun, sel, reveal and fresh are gone from S: they belong to one player's screen.
// seats: the commanders who play, chosen in "New game". tasks: how many tasks each commander has.
// Never their text: it stays on each phone (decision 7)
export function newGame({seed, seats = [0, 1, 2], tasks = [3, 3, 3]}){
  S = {rng:seed | 0, seats:[...seats], life:0, tick:0, t:0, over:null, energy:CONFIG.startEnergy, ore:CONFIG.startOre, data:0, hull:CONFIG.hull, score:[0, 0, 0], noise:0, raid:null, raids:0,
    cells:[], ships:[], comets:[], nextComet:CONFIG.comet.first, probes:[], tech:{}, clues:[], log:[], ver:0, wsum:1, goal:null, goalBy:null, prog:{}, tip:0, boom:0, said:0,
    // one of each per commander: 0 Louis, 1 Mika, 2 Noa
    rack:[0, 1, 2].map(() => CONFIG.rack), reload:[0, 0, 0],
    todo:[0, 1, 2].map(by => Array.from({length:tasks[by]}, () => ({done:false}))), paid:[0, 0, 0], boost:[false, false, false], boosted:[false, false, false],
    // the captains' names, Louis, Mika, Noa until each gives its own (order 'name'). Kept LAST in S: the fingerprint reads the keys in order
    names:CREW.map(c => c.name), named:[false, false, false]};
  S.life = seats[Math.floor(rnd() * seats.length)]; // the FIRST draw: the sector of the living planet, among the seats that play
  for (let n = 2; n <= CONFIG.radius; n++) { // rings, 2 sides out of 6 per commander
    let q = DIRS[4][0] * n, r = DIRS[4][1] * n, i = 0;
    for (let s = 0; s < 6; s++) for (let k = 0; k < n; k++) {
      S.cells.push({id:S.cells.length, q, r, ring:n, by:Math.floor(i / (2 * n)), kind:'empty', vis:0, w:0, harv:false, name:''});
      q += DIRS[s][0]; r += DIRS[s][1]; i++;
    }
  }
  geometry();
  const names = shuffle([...NAMES]);
  for (let b = 0; b < 3; b++) {
    const mine = S.cells.filter(c => c.by === b);
    const free = f => shuffle(mine.filter(c => c.kind === 'empty' && c.id !== DOCK[b] && f(c)));
    const planets = () => S.cells.filter(c => isPlanet(c.kind));
    const roomy = c => c.ring >= CONFIG.planetRing && planets().every(p => dist(p, c) >= CONFIG.planetGap);
    if (b === S.life) free(c => c.ring >= CONFIG.lifeFrom)[0].kind = 'life';
    const g0 = free(c => c.ring === CONFIG.planetRing && roomy(c))[0];
    const a0 = free(c => c.ring === 3 && dist(c, S.cells[DOCK[b]]) > 1 && dist(c, g0) > 1)[0];
    g0.kind = 'gas'; a0.kind = 'belt'; g0.vis = a0.vis = 2; // two sites known from the start
    for (const k of ['gas', 'rock']) for (let i = 0; i < CONFIG.counts[k]; i++) { const c = free(roomy)[0]; if (c) c.kind = k; }
    for (let k = 0; k < CONFIG.belts; k++) { // asteroid zones: clusters that block the way
      let c = free(c => c.ring >= 4 + k)[0], n = CONFIG.beltSize[0] + Math.floor(rnd() * (CONFIG.beltSize[1] - CONFIG.beltSize[0] + 1));
      while (c && n-- > 0) {
        c.kind = 'belt';
        const from = c.ring;
        // ONLINE: draw one random number per hex FIRST, then sort. The solo page drew them inside
        // sort(), and each browser compares a different number of times, so the maps would differ.
        const o = NEAR[c.id].map(i => S.cells[i]).filter(x => x.by === b && x.kind === 'empty' && x.ring > 3)
          .map(x => ({x, rank:Math.abs(x.ring - from) + rnd() * 0.5}));
        o.sort((x, y) => x.rank - y.rank);
        c = o.length ? o[0].x : null;
      }
    }
    for (const k of ['wreck', 'storm', 'nest']) free(c => c.ring > 3).slice(0, CONFIG.counts[k]).forEach(c => c.kind = k);
    for (let i = 0; i < 2; i++) S.ships.push(newShip(b, i));
  }
  S.cells.forEach(c => {
    if (c.kind === 'gas' || c.kind === 'rock') c.name = names.pop() || 'Unnamed';
    if (c.ring === 2) c.vis = 2; else if (c.ring === 3 && !c.vis) c.vis = 1;
    if (c.by === S.life && c.ring >= CONFIG.lifeFrom) c.w = 1; // only the far rings of that sector have a chance
  });
  weigh();
  clue(null, `The telescope found signs of life far out in ${S.names[S.life]}’s sector, somewhere in rings 9 to 13.`);
  say('Captain, drag a probe onto the map to choose its direction.');
}

/* --- probabilities: each hex has a weight, its chance is weight / total --- */
function weigh(){ S.wsum = S.cells.reduce((a, c) => a + c.w, 0) || 1; S.ver++; }
export const prob = c => c.w / S.wsum;
export const best = () => S.cells.reduce((a, c) => c.w > a.w ? c : a, S.cells[0]);
export const pct = p => p >= 0.095 ? Math.round(p * 100) + '%' : p <= 0 ? '0%' : p < 0.001 ? 'under 0.1%' : (p * 100).toFixed(1) + '%';
function sense(c, p){ // a sensor reads a hex. Bayes' rule: warm or cold reading
  if (c.vis === 0) c.vis = 1;
  if (c.w > 0 && CONFIG.hazard[c.kind]) c.w = 0; // a visible danger rules the planet out
  if (!p || c.w <= 0 || c.vis === 2) return false;
  const warm = rnd() < (c.kind === 'life' ? p.hit : p.miss);
  c.w *= warm ? p.hit / p.miss : (1 - p.hit) / (1 - p.miss);
  return warm;
}

/* --- probes: fast, in a straight line --- */
export const probeSpec = () => CONFIG.probe[has('sens1') + has('sens2')];
export function probeHits(ang){
  const p = probeSpec(), out = [], cx = Math.cos(ang), cz = Math.sin(ang), s3 = Math.sqrt(3);
  S.cells.forEach(c => {
    const [x, z] = pos(c), al = steady((x * cx + z * cz) / s3 - 2), pe = steady(Math.abs(x * cz - z * cx) / s3); // ONLINE: steady
    if (al > 0 && al <= p.reach && pe <= p.wide * 0.86) out.push([c.id, al * CONFIG.probeHours]);
  });
  return out.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
}
export function fire(by, ang){ // from the rack of the commander who fires it. Energy and noise are shared
  if (S.over || S.rack[by] < 1 || S.energy < CONFIG.probeCost) return false;
  if (S.rack[by] === CONFIG.rack) S.reload[by] = S.t + CONFIG.reload;
  S.rack[by]--; S.energy -= CONFIG.probeCost; addNoise(CONFIG.probeNoise);
  S.probes.push({by, ang, start:S.t, end:S.t + probeSpec().reach * CONFIG.probeHours, hits:probeHits(ang), warm:0});
  return true;
}
function flyProbes(){
  let ch = false;
  for (const p of S.probes) while (p.hits.length && S.t >= p.start + p.hits[0][1]) { if (sense(S.cells[p.hits.shift()[0]], probeSpec())) p.warm++; ch = true; }
  if (ch) weigh();
  S.probes = S.probes.filter(p => {
    if (S.t < p.end) return true;
    const b = best();
    say(`Probe finished: ${p.warm || 'no'} warm reading${p.warm === 1 ? '' : 's'}. Best chance is now ${pct(prob(b))} in ring ${b.ring}.`);
    tip(1, 'Probe finished. Percentages show the chance of life. Now tap a hex inside the white range line to send a ship.');
    return false;
  });
  S.rack.forEach((n, by) => { if (n < CONFIG.rack && S.t >= S.reload[by]) { S.rack[by]++; S.reload[by] = S.t + CONFIG.reload; } }); // each rack on its own clock
}

/* --- comets (switched off): one hex every 2 h, the ice cloud also covers the 6 neighbours --- */
export function meets(id, t1, t2){ // does a comet cross this hex between t1 and t2?
  for (const k of S.comets) { const z = k.zone[id]; if (z && t1 < k.t0 + (z[1] + 1) * k.h && t2 > k.t0 + z[0] * k.h) return {k, clear:k.t0 + (z[1] + 1) * k.h}; }
  return null;
}
function flyComets(){
  if (S.t >= S.nextComet) {
    S.nextComet = S.t + CONFIG.comet.every * (0.75 + rnd() * 0.6);
    if (COMETS && S.comets.length < CONFIG.comet.max && LANES.length) {
      const path = pick(LANES), zone = {};
      path.forEach((id, i) => [id, ...NEAR[id]].forEach(n => { const z = zone[n] ??= [i, i]; z[1] = i; }));
      S.comets.push({id:Math.round(S.t * 10), path, zone, t0:S.t, h:CONFIG.comet.hours, at:-1});
      say('Ice comet in your sector. The hours on its path show when it arrives.');
    }
  }
  let ch = false;
  for (const k of S.comets) {
    const i = Math.floor((S.t - k.t0) / k.h);
    while (k.at < i && k.at < k.path.length - 1) { const c = S.cells[k.path[++k.at]]; if (c.by === 0 && !c.vis) { sense(c, null); ch = true; } }
  }
  if (ch) weigh();
  S.comets = S.comets.filter(k => S.t < k.t0 + (k.path.length + 1) * k.h);
}

/* --- routes: shortest path (Dijkstra). "safe" avoids the known dangers ---
   Sectors are open: a route may use any hex of the map. A sector only says whose dock is nearest */
export function path(from, to, safe, tm){ // tm: start time and hours per hex, to avoid comets too
  if (from === to) return [];
  const n = S.cells.length, D = new Float64Array(n).fill(1e9), P = new Int32Array(n).fill(-1), N = new Int32Array(n), open = [from];
  const [ax, az] = pos(S.cells[from]), [bx, bz] = pos(S.cells[to]);
  const L = Math.sqrt((bx - ax) * (bx - ax) + (bz - az) * (bz - az)) || 1; // ONLINE: sqrt is exact everywhere, hypot is not
  D[from] = 0;
  while (open.length) {
    let k = 0;
    for (let i = 1; i < open.length; i++) if (D[open[i]] < D[open[k]]) k = i;
    const u = open.splice(k, 1)[0];
    if (u === to) break;
    for (const v of NEAR[u]) {
      const c = S.cells[v];
      const [x, z] = pos(c), off = Math.abs((x - ax) * (bz - az) - (z - az) * (bx - ax)) / L;
      const w = 1 + off * 0.01 + (safe && c.vis && CONFIG.hazard[c.kind] && v !== to ? 9 : 0)
        + (safe && tm && S.comets.length && meets(v, tm.at + (N[u] + 1) * tm.h, tm.at + (N[u] + 2) * tm.h) ? 9 : 0);
      if (D[u] + w < D[v] - 1e-9) { if (D[v] === 1e9) open.push(v); D[v] = D[u] + w; P[v] = u; N[v] = N[u] + 1; }
    }
  }
  if (P[to] < 0) return null;
  const r = [];
  for (let i = to; i !== from; i = P[i]) r.unshift(i);
  return r;
}
export const danger = c => c.vis && CONFIG.hazard[c.kind] ? CONFIG.hazard[c.kind] : 0;
const crash = (ids, arm) => 1 - ids.reduce((a, i) => a * (1 - danger(S.cells[i]) * arm), 1);
export const moving = s => s.st === 'out' && !s.ask && s.route.length > 0;
export const free = s => s.st === 'dock' && S.t >= s.ready;
function homeWay(from, by, fuel, tm){ const a = path(from, DOCK[by], true, tm) || []; return a.length <= fuel ? a : path(from, DOCK[by], false) || []; }
export function plan(s, to, safe){ // what an order costs, there and back
  const from = s.st === 'dock' ? DOCK[s.by] : moving(s) ? s.route[0] : s.pos, sp = spec(s);
  const fuel = s.st === 'dock' ? 2 * sp.range : s.fuel - (moving(s) ? 1 : 0), tm = {at:moving(s) ? s.leg + s.dur : S.t, h:sp.hours};
  const out = path(from, to, safe, tm);
  if (!out) return null;
  const back = homeWay(to, s.by, fuel - out.length, {at:tm.at + out.length * tm.h, h:tm.h});
  const hits = out.concat(back).map((id, i) => [id, meets(id, tm.at + (i + 1) * tm.h, tm.at + (i + 2) * tm.h)]).filter(x => x[1]);
  const len = out.length + back.length, energy = s.st === 'dock' ? CONFIG.launchCost + out.length : 0;
  return {out, back, len, fuel, energy, hours:len * sp.hours, risk:1 - (1 - crash(out.concat(back), sp.armor)) * (1 - CONFIG.comet.crash * sp.armor) ** hits.length, hits, unknown:out.filter(i => !S.cells[i].vis).length, far:len > fuel};
}
export function send(s, to, safe){
  const p = plan(s, to, safe);
  if (S.over || !p || p.far || s.st === 'lost' || S.energy < p.energy || (s.st === 'dock' && !free(s))) return false;
  const go = moving(s);
  S.energy -= p.energy;
  if (s.st === 'dock') { Object.assign(s, {st:'out', pos:DOCK[s.by], fuel:2 * spec(s).range, data:0, leg:S.t, ok:{}}); addNoise(spec(s).noise); }
  s.route = (go ? [s.route[0]] : []).concat(p.out); s.target = to; s.home = false; s.ask = null;
  p.out.concat(p.back).forEach(i => { if (danger(S.cells[i])) s.ok[i] = 1; });
  p.hits.forEach(([id, x]) => s.ok['c' + x.k.id + '_' + id] = 1);
  if (!go) { s.leg = S.t; depart(s); }
  return true;
}
export function recall(s){
  if (s.st !== 'out' || s.home) return false;
  const go = moving(s), from = go ? s.route[0] : s.pos;
  s.home = true; s.route = (go ? [s.route[0]] : []).concat(homeWay(from, s.by, s.fuel - (go ? 1 : 0))); s.ask = null;
  if (!go) { s.leg = S.t; depart(s); }
  return true;
}
function depart(s){ // before each hex: an unexpected danger? the ship stops and asks
  if (!s.route.length) {
    if (!s.home) { s.home = true; s.route = homeWay(s.pos, s.by, s.fuel, {at:s.leg, h:spec(s).hours}); }
    if (!s.route.length) return arriveHome(s);
  }
  const n = S.cells[s.route[0]];
  s.dur = spec(s).hours;
  if (danger(n) && !s.ok[n.id]) { // ONLINE: at = when it asked, so every device times out together
    s.ask = {type:'danger', cell:n.id, at:S.t};
    say(`${s.name} stopped: ${KINDS[n.kind].t.toLowerCase()} ahead. It waits for orders.`); // the friends read it, its commander also gets the alert
  }
  if (s.ask) return;
  const x = meets(n.id, s.leg + s.dur, s.leg + 2 * s.dur);
  if (x && !s.ok['c' + x.k.id + '_' + n.id]) { s.ask = {type:'comet', cell:n.id, comet:x.k.id, clear:x.clear, at:S.t}; say(`${s.name} stopped: an ice comet is crossing its path. It waits for orders.`); }
}
export function options(s){ // the possible answers to a ship's question
  if (!s.ask) return [];
  const n = S.cells[s.ask.cell], sp = spec(s), ice = s.ask.type === 'comet', tm = {at:S.t, h:sp.hours}, o = [];
  const late = ice ? Math.max(0.5, s.ask.clear - S.t - sp.hours) : 0;
  if (ice && !meets(s.pos, S.t, S.t + late)) o.push(['wait', `Wait ${Math.ceil(late)} h for it to pass`]);
  o.push(['push', ice ? `Fly through the ice, ${Math.round(CONFIG.comet.crash * sp.armor * 100)}% crash risk, +${CONFIG.comet.ice} energy` : `Push through, ${Math.round(danger(n) * sp.armor * 100)}% crash risk`]);
  const to = s.home ? DOCK[s.by] : s.target, w = path(s.pos, to, true, tm), back = s.home ? 0 : homeWay(to, s.by, 99).length;
  if (w && w.length && !danger(S.cells[w[0]]) && !meets(w[0], S.t + sp.hours, S.t + 2 * sp.hours) && w.length + back <= s.fuel)
    o.push(['around', `Go around, ${w.length > s.route.length ? '+' + +((w.length - s.route.length) * sp.hours).toFixed(1) + ' h' : 'no delay'}`]);
  if (!s.home) o.push(['home', `Come home with ${s.data} data`]);
  return o;
}
export function answer(s, k){
  if (S.over || !options(s).some(([id]) => id === k)) return false; // ONLINE: refuse an answer that is not on offer
  const a = s.ask, tm = {at:S.t, h:spec(s).hours};
  s.ask = null; s.leg = S.t;
  if (k === 'push') s.ok[a.type === 'comet' ? 'c' + a.comet + '_' + a.cell : a.cell] = 1;
  if (k === 'wait') s.leg = Math.max(S.t, a.clear - tm.h + 0.01);
  if (k === 'around') s.route = path(s.pos, s.home ? DOCK[s.by] : s.target, true, tm);
  if (k === 'home') { s.home = true; s.route = homeWay(s.pos, s.by, s.fuel, tm); }
  depart(s);
  return true;
}
// ONLINE: a wreck no longer stops the ship. Its choice stays open until the ship docks or crashes
export function salvage(s, cell, k){
  if (S.over || s.st !== 'out' || !s.wrecks.includes(cell) || (k !== 'ore' && k !== 'log')) return false;
  s.wrecks = s.wrecks.filter(id => id !== cell);
  if (k === 'ore') { S.ore += 30; say(`${s.name} loaded 30 ore from the wreck.`); }
  if (k === 'log') {
    const life = S.cells.find(c => c.kind === 'life'), rings = [...new Set(S.cells.filter(c => c.w > 0 && c.ring !== life.ring).map(c => c.ring))];
    if (rings.length) {
      const n = pick(rings);
      S.cells.forEach(c => { if (c.ring === n) c.w = 0; }); weigh();
      const t = `Ring ${n} has no living planet, says an old flight log.`;
      clue(s.by, t); say(t);
    } else say('The flight log had nothing new.');
  }
  return true;
}
// The shortest way home with no known danger on it, if it fits the fuel. Otherwise null.
// Comets are switched off: if they come back, this must also avoid them.
export function safeHome(s){
  const to = DOCK[s.by], from = new Int32Array(S.cells.length).fill(-1), todo = [s.pos];
  from[s.pos] = s.pos;
  for (let k = 0; k < todo.length && from[to] < 0; k++) for (const v of NEAR[todo[k]]) { // breadth first: fewest hexes
    if (from[v] < 0 && !danger(S.cells[v])) { from[v] = todo[k]; todo.push(v); }
  }
  if (from[to] < 0) return null;
  const r = [];
  for (let i = to; i !== s.pos; i = from[i]) r.unshift(i);
  return r.length <= s.fuel ? r : null;
}
// ONLINE: nobody answered for askWait hours. The ship never takes a risk on its own:
// it comes home on a safe way, or keeps waiting if there is none
function giveUp(s){
  if (!s.ask || S.t < s.ask.at + CONFIG.askWait) return;
  const way = safeHome(s);
  if (!way) return;
  s.ask = null; s.home = true; s.route = way; s.leg = S.t;
  say(`${s.name} waited ${CONFIG.askWait} h for orders and is coming home with ${s.data} data.`);
  depart(s);
}
function lose(s, how, kept){ // the ship is destroyed, the vault may save its data
  s.st = 'lost'; s.route = []; s.ask = null; s.wrecks = []; // its open wrecks are lost too
  S.data += kept; if (kept) pour();
  say(`${s.name} ${how}. ${kept ? 'The vault saved ' + kept + ' data.' : s.data ? s.data + ' data lost with it.' : 'You can rebuild it with ore.'}`);
  S.boom++;
}
function enter(s, c){ // the ship arrives in a hex
  s.pos = c.id; s.fuel--;
  const h = CONFIG.hazard[c.kind], sp = spec(s), kept = sp.vault ? s.data : 0;
  if (h && rnd() < h * sp.armor) return lose(s, `crashed in ring ${c.ring}`, kept);
  const x = meets(c.id, s.leg, s.leg + sp.hours);
  if (x && s.ok['c' + x.k.id + '_' + c.id]) { // never hit without having accepted the risk
    if (rnd() < CONFIG.comet.crash * sp.armor) return lose(s, 'was hit by the comet', kept);
    S.energy += CONFIG.comet.ice; say(`${s.name} flew through the comet and collected ice: +${CONFIG.comet.ice} energy.`);
  }
  if (c.kind === 'storm') s.leg += CONFIG.stormDelay;
  if (c.kind === 'nest') { addNoise(CONFIG.nestNoise); say(`${s.name} woke a raider nest. Noise +${CONFIG.nestNoise}.`); }
  if (c.vis < 2) {
    c.vis = 2;
    const gain = c.kind === 'gas' || c.kind === 'rock' ? CONFIG.data.planet : CONFIG.data[c.kind] || CONFIG.data.hex;
    s.data += gain; point(s.by, c.name ? 'planet' : 'hex');
    if (sp.claw && (c.kind === 'belt' || c.kind === 'wreck')) S.ore += sp.claw;
    if (c.kind === 'life') { point(s.by, 'life'); S.over = {won:true, by:s.by, ship:s.name}; return; }
    c.w = 0;
    const life = S.cells.find(x => x.kind === 'life');
    if (c.name) S.cells.forEach(x => { if (dist(x, c) < CONFIG.planetGap) x.w = 0; }); // two planets are never neighbours
    if (c.name) {
      const close = dist(c, life) <= CONFIG.echoRange;
      S.cells.forEach(x => { if (dist(x, c) <= CONFIG.echoRange !== close) x.w = 0; });
      const t = `The living planet is ${close ? 'within' : 'more than'} ${CONFIG.echoRange} hexes ${close ? 'of' : 'from'} ${c.name}.`;
      clue(s.by, t); say(`${s.name} surveyed ${c.name}, +${gain} data. ${t}`);
    }
    if (c.kind === 'wreck') { s.wrecks.push(c.id); say(`${s.name} found a wreck.`); } // ONLINE: no stop, the choice waits
  }
  const p = sp.scan ? CONFIG.probe[2] : probeSpec();
  (sp.scan ? S.cells.filter(x => x !== c && dist(x, c) <= 2) : NEAR[c.id].map(i => S.cells[i])).forEach(x => sense(x, p));
  weigh();
}
function arriveHome(s){
  s.st = 'dock'; s.pos = DOCK[s.by]; s.route = []; s.ready = S.t + CONFIG.refit; s.wrecks = []; // a wreck nobody chose is lost
  s.data = Math.round(s.data * (1 + (spec(s).vault || 0))); S.data += s.data;
  say(s.data ? `${s.name} is home with ${s.data} data.` : `${s.name} is home, with nothing new.`);
  if (s.data) { if (!S.goal) tip(3, `${s.name} is home with ${s.data} data. Open Tech and choose what to research.`); pour(); }
  s.data = 0;
}
function flyShips(){
  for (const s of S.ships) {
    let g = 0;
    while (s.st === 'out' && !s.ask && !S.over && S.t >= s.leg + s.dur && g++ < 60) {
      s.leg += s.dur; enter(s, S.cells[s.route.shift()]);
      if (s.st === 'out' && !s.ask && !S.over) depart(s);
    }
    if (S.over) return;
  }
}
export function rebuild(s){
  if (S.over || s.st !== 'lost' || S.ore < CONFIG.rebuild) return false;
  S.ore -= CONFIG.rebuild; s.st = 'dock'; s.pos = DOCK[s.by]; s.ready = S.t + 12;
  say(`${s.name} is being rebuilt, ready in 12 h.`);
  return true;
}

/* --- technologies --- */
export function queue(id){ // everything to research, in order
  const out = [], add = k => { if (has(k) || out.includes(k)) return; TECH[k].needs.forEach(add); out.push(k); };
  if (id) add(id);
  return out;
}
// One goal for the whole lab. Anyone changes it, the newest order wins. Progress is kept per technology
export function aim(by, id){
  if (S.over || has(id)) return false;
  S.goal = id; S.goalBy = by;
  say(`${S.names[by]} set the goal: ${TECH[id].name}.`);
  pour();
  return true;
}
function pour(){ // the data brought home moves the current research forward
  while (S.goal) {
    const k = queue(S.goal)[0], n = Math.min(S.data, TECH[k].cost - (S.prog[k] || 0));
    S.prog[k] = (S.prog[k] || 0) + n; S.data -= n;
    if (S.prog[k] < TECH[k].cost) return;
    S.tech[k] = 1; S.ver++;
    if (k === S.goal) S.goal = null;
    if (k === 'ship3') [0, 1, 2].forEach(by => S.ships.push(newShip(by, 2))); // one each: ids 6, 7, 8
    say(`${TECH[k].name} researched.${TECH[k].part ? ' Go to the Garage to fit it.' : ' ' + TECH[k].t + '.'}`);
  }
}

/* --- garage: change a module on a docked ship --- */
export function fitState(s, k, i){
  const x = MODS[k].list[i], own = !x.ore || s.own[k + i];
  if (s.mods[k] === i) return 'on';
  if (x.tech && !has(x.tech)) return 'locked';
  if (load({...s.mods, [k]:i}) > maxLoad()) return 'heavy';
  if (s.st !== 'dock') return 'away';
  return own ? 'own' : S.ore < x.ore ? 'poor' : 'buy';
}
export function install(s, k, i){
  const st = fitState(s, k, i);
  if (S.over || (st !== 'own' && st !== 'buy')) return false;
  if (st === 'buy') S.ore -= MODS[k].list[i].ore;
  s.own[k + i] = 1; s.mods[k] = i; S.ver++;
  return true;
}
export function repaint(s, i){ if (S.over || !PAINT[i]) return false; s.paint = i; return true; }

/* --- harvesters --- */
export function harvest(c, by = 0){
  if (S.over || c.vis < 2 || c.harv || !KINDS[c.kind].res || S.ore < CONFIG.harvCost) return false;
  S.ore -= CONFIG.harvCost; c.harv = true; point(by, 'harvest');
  say(`${S.names[by]}’s harvester is running. +${CONFIG.harvYield[c.kind]} ${KINDS[c.kind].res} a day.`);
  return true;
}
export function rates(){
  let energy = -(CONFIG.drain + CONFIG.drainGrowth * (day() - 1)), ore = 0, n = 0;
  for (const c of S.cells) if (c.harv) { n++; if (KINDS[c.kind].res === 'energy') energy += CONFIG.harvYield[c.kind]; else ore += CONFIG.harvYield[c.kind]; }
  return {energy, ore, noise:n * CONFIG.harvNoise};
}

/* --- noise and raiders --- */
function addNoise(n){
  S.noise += n;
  if (S.noise >= 100 && !S.raid) {
    S.noise = 20; S.raids++;
    S.raid = {start:S.t, at:S.t + CONFIG.raidWarn, dmg:CONFIG.raidDamage + CONFIG.raidGrowth * (S.raids - 1), shield:false, ang:(rnd() - 0.5) * 0.9};
    say('Raiders heard us and are on their way.');
  }
  S.noise = Math.min(S.noise, 100);
}
export function shield(by){
  if (S.over || !S.raid || S.raid.shield || S.energy < CONFIG.shieldCost) return false;
  S.energy -= CONFIG.shieldCost; S.raid.shield = true; point(by, 'shield'); say(`${S.names[by]} raised the shields.`);
  return true;
}
function hit(){
  const r = S.raid, dmg = Math.round(r.dmg * (r.shield ? 1 - CONFIG.shieldBlock : 1)), h = S.cells.filter(c => c.harv);
  S.raid = null; S.hull = Math.max(0, S.hull - dmg);
  let lost = '';
  if (!r.shield && h.length) { pick(h).harv = false; lost = ' They also wrecked a harvester.'; }
  say(`The raid cost ${dmg} hull.${lost}`);
  if (S.hull <= 0) S.over = {won:false, why:'raid'};
}
export function repair(by){
  if (S.over || S.ore < CONFIG.repairCost || S.hull >= CONFIG.hull) return false;
  S.ore -= CONFIG.repairCost; S.hull = Math.min(CONFIG.hull, S.hull + CONFIG.repairHull); say(`${S.names[by]} repaired the hull to ${S.hull}.`);
  return true;
}

/* --- the captains' names: each seat gives its own once, when it joins --- */
// Why this name would be refused, or null if it is fine. The join page asks it too, to say why
// Letters only: A to Z and the accented Latin letters (é, ç, ü, ñ, ø...), written as fixed ranges.
// Not "any letter" (\p{L}): browsers do not all know the newest Unicode letters, and one phone
// must never accept a name another refuses. No space, digit, emoji, invisible character or < > & " '
const LETTERS = /^[A-Za-zÀ-ÖØ-öø-ÿ]+$/;
export function nameProblem(by, text){
  if (typeof text !== 'string') return 'type';
  const name = text.trim();
  if (!name) return 'empty';
  if (name.length > CONFIG.nameMax) return 'long';
  if (!LETTERS.test(name)) return 'letters';
  if (S.named[by]) return 'named'; // once per seat
  const low = name.toLowerCase(); // no locale: every browser gives the same letters
  if (S.seats.some(i => i !== by && S.names[i].toLowerCase() === low)) return 'taken'; // only the seats that play
  return null;
}
export function rename(by, text){
  if (nameProblem(by, text)) return false;
  const name = text.trim(), old = S.names[by];
  S.names[by] = name; S.named[by] = true;
  if (by) S.ships.filter(s => s.by === by).forEach((s, i) => s.name = name + ' ' + (i + 1)); // Louis's ships keep Kestrel, Heron, Swift
  say(old.toLowerCase() === name.toLowerCase() ? `${name} joined.` : `${old} joined as ${name}.`); // "mika joined."
  return true;
}

/* --- to-do lists: one per commander. Their text stays on each phone --- */
export function tick(by, i, on){
  const list = S.todo[by];
  if (S.over || !list[i]) return false;
  list[i].done = on;
  const done = list.filter(t => t.done).length, who = S.names[by];
  if (on && done > S.paid[by] && S.paid[by] < CONFIG.taskMax) { S.paid[by]++; point(by, 'task'); S.energy += CONFIG.taskEnergy; say(`${who} finished a task. Station +${CONFIG.taskEnergy} energy.`); }
  if (!S.boosted[by]) S.boost[by] = done === list.length && done >= CONFIG.taskMax;
  return true;
}
export function boost(by, k){ // only the owner of a full list, once a day
  if (!S.boost[by] || S.over || !['data', 'probe', 'hush'].includes(k)) return false;
  S.boost[by] = false; S.boosted[by] = true; point(by, 'list');
  const who = S.names[by];
  if (k === 'data') { S.data += 8; say(`${who}’s list: the lab got 8 data.`); pour(); }
  if (k === 'probe') { S.rack[by] = CONFIG.rack; say(`${who}’s probe rack is full.`); }
  if (k === 'hush') { S.noise = Math.max(0, S.noise - 30); say(`${who}’s list: running silent. Noise −30.`); }
  return true;
}

/* --- move time forward by exactly one step --- */
export function step(){ // ONLINE: no parameter any more. Every device takes the same steps
  if (S.over) return;
  const d0 = day();
  S.tick++; S.t = S.tick * STEP; // computed from a whole number, so no rounding error piles up
  const r = rates();
  S.energy += r.energy * STEP / 24; S.ore += r.ore * STEP / 24; addNoise(r.noise * STEP / 24);
  flyComets(); flyProbes(); flyShips();
  if (S.over) return;
  S.ships.forEach(giveUp);
  if (S.raid && S.t >= S.raid.at) hit();
  if (day() !== d0) { S.todo.forEach(list => list.forEach(t => t.done = false)); S.paid = [0, 0, 0]; S.boost = [false, false, false]; S.boosted = [false, false, false]; }
  if (S.energy <= 0 && !S.over) { S.energy = 0; S.over = {won:false, why:'energy'}; }
}
