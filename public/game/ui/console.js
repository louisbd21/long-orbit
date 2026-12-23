/* The console at the bottom, the time plate, the alerts, the messages and the end screen.
   Reads S, never changes it: buttons call give(). */
import * as R from '../../rules.js';
import { $, put, esc } from '../dom.js';
import { local, garage, message } from '../local.js';
import { give, nextStep, clockTime, me, sinceLastOrder } from '../session.js';
import { dial, shipIcon, PROBE_ICON } from '../icons.js';
import { W } from '../world/kit.js';
import { V, seatBack } from '../world/camera.js';
import { hours, signed, myShips, shipState, salvageButtons } from './text.js';
import { openSheet, closeGarage, section, newSystem } from './sections.js';

export function drawTime() {
  const S = R.S;
  $('vDay').textContent = 'Day ' + R.day();
  $('vHour').textContent = String(Math.floor(S.t % 24)).padStart(2, '0') + ':00';
  // In real minutes: the only real time on screen with the raid's clock time
  const ms = nextStep();
  $('vNext').textContent = S.over ? '' : ms < 60000 ? 'Next step in <1 min' : `Next step in ${Math.ceil(ms / 60000)} min`;
}

export function drawGauges() {
  const S = R.S;
  const r = R.rates();
  // name, value, how full, colour, line below, shown in red
  const gauges = [
    ['Energy', Math.ceil(S.energy), S.energy / 200, S.energy < 40 ? '#ff6f59' : '#ffd35c', signed(r.energy) + ' per game day', S.energy < 40],
    ['Ore', Math.floor(S.ore), S.ore / 120, '#e3c3a6', signed(r.ore) + ' per game day', false],
    ['Hull', S.hull, S.hull / 100, S.hull < 40 ? '#ff6f59' : '#8fdcf5', 'of 100', S.hull < 40],
    ['Noise', Math.floor(S.noise), S.noise / 100, '#ff6f59', 'raid at 100', S.noise > 80]
  ];
  put($('gauges'), gauges.map(([name, value, share, color, below, low]) =>
    `<div class="g${low ? ' low' : ''}">${dial(value, share, color)}<b>${name}<em>${value}</em></b><span>${below}</span></div>`).join(''));
}

export function drawBays() {
  const S = R.S;
  // In the garage, the pressed bay is the ship on the stand
  const pressed = garage.on ? garage.ship : local.armed;
  const ships = myShips().map(s => {
    const usable = R.free(s) || s.st === 'out';
    const label = local.armed === s.id ? 'Pick a hex' : shipState(s);
    return `<button class="bay${usable ? '' : ' out'}${s.ask ? ' ask' : ''}" data-bay="${s.id}" id="bay${s.id}" aria-pressed="${pressed === s.id}">${shipIcon(s)}<b>${s.name}</b><span>${label}</span></button>`;
  });
  const rack = S.rack[me()];
  const probeLabel = local.armed === 'probe' ? 'Pick a way' : rack ? rack + ' ready' : 'In ' + hours(S.reload[me()] - S.t);
  const probe = `<button class="bay${rack ? '' : ' out'}" data-bay="probe" id="bayP" aria-pressed="${local.armed === 'probe'}">${PROBE_ICON}<b>Probe</b><span>${probeLabel}</span></button>`;
  put($('bays'), ships.join('') + probe);
}

// The three tabs: which one is open, and its state in a word
export function drawNav() {
  const S = R.S;
  const at = garage.on ? 'garage' : local.sheet === 'shTech' ? 'tech' : 'map';
  const fleet = myShips();
  const out = fleet.filter(s => s.st === 'out').length;
  const docked = fleet.filter(s => s.st === 'dock').length;
  const k = R.queue(S.goal)[0];
  const all = Object.keys(R.TECH).every(R.has);
  document.querySelectorAll('[data-sec]').forEach(b => b.setAttribute('aria-current', b.dataset.sec === at ? 'page' : 'false'));
  put($('nMap'), fleet.some(s => s.ask) ? 'Orders<em> needed</em>' : `${out}<em> ${out === 1 ? 'ship' : 'ships'}</em> out`);
  put($('nGar'), local.fresh ? 'New part' : `${docked}/${fleet.length}<em> docked</em>`);
  put($('nTech'), k ? `${Math.floor((S.prog[k] || 0) / R.TECH[k].cost * 100)}%<em> of ${R.TECH[k].name}</em>` : all ? 'All done' : `${S.data} data`);
  const tipped = S.tip > 1 || local.tipped;
  $('kTech').classList.toggle('ping', !S.goal && !all && tipped && S.data > 0 && at !== 'tech');
  $('kFleet').classList.toggle('ping', local.fresh);
}

export function drawKeys() {
  const S = R.S;
  const list = S.todo[me()];
  $('kT').textContent = list.filter(t => t.done).length + '/' + list.length;
  $('kTodo').classList.toggle('ping', S.boost[me()] && local.sheet !== 'shTodo');
  $('kP').textContent = S.score[me()];
}

// The strip at the top: every commander who plays, their points and their list today
export function drawStrip() {
  const S = R.S;
  const narrow = W.w < 561;
  put($('crewStrip'), S.todo.map((list, i) => {
    if (!list.length) return ''; // a seat that does not play
    const name = narrow ? R.CREW[i].name[0] : R.CREW[i].name;
    const done = list.filter(t => t.done).length;
    const ms = sinceLastOrder(i);
    const ago = ms === null ? '' : ` <small class="ago">last order ${ms < 3600000 ? Math.max(1, Math.round(ms / 60000)) + ' min' : Math.round(ms / 3600000) + ' h'} ago</small>`;
    return `<span style="--c:${R.CREW[i].color}"${i === me() ? ' class="me"' : ''}><b>${name}</b> ${S.score[i]} <small>${done}/${list.length}</small>${ago}</span>`;
  }).join(''));
}

// Raid alert, red strip, and a ship's question
export function drawAlerts() {
  const S = R.S;
  const over = !!S.over;
  $('ship').classList.toggle('raid', !!S.raid && !over);
  $('ship').classList.toggle('side', !!local.sheet && local.sheet !== 'shTech');
  $('raid').hidden = !S.raid || over;
  if (S.raid) {
    // The most dangerous timer, so it also gets the real clock time of the hit
    const left = `${hours(S.raid.at - S.t)} (${clockTime(S.raid.at)})`;
    const harvester = S.cells.some(c => c.harv) ? ' and a harvester' : '';
    put($('raidTxt'), S.raid.shield ? `Raiders in ${left}. Shields are up.` : `Raiders in ${esc(left)}: −${S.raid.dmg} hull${harvester}`);
    $('bShield').hidden = S.raid.shield;
    $('bShield').textContent = `Raise shields, ${R.CONFIG.shieldCost} energy`;
    $('bShield').disabled = S.energy < R.CONFIG.shieldCost;
  }
  drawWreck(over);
  drawAsk(over);
}

// An open wreck: the ship flies on, the choice waits until it docks
function drawWreck(over) {
  const s = myShips().find(x => x.wrecks.length);
  $('wreck').hidden = !s || over;
  if (!s) return;
  put($('wreckT'), `<b>${s.name}</b> found a wreck. Choose before it docks.`);
  put($('wreckB'), salvageButtons(s, s.wrecks[0]));
}

function drawAsk(over) {
  const S = R.S;
  const q = myShips().find(s => s.ask);
  $('ask').hidden = !q || over;
  const asking = q ? q.id : null;
  // The camera flies to the ship that calls, then comes back
  if (asking !== local.asking) {
    local.asking = asking;
    if (q && !local.drag && !over) {
      if (local.back === null) local.back = [V.follow, V.goOver];
      V.follow = q.id;
      V.goOver = 0;
      local.sel = null;
    } else if (!q && local.back !== null) {
      [V.follow, V.goOver] = local.back;
      if (V.follow === null) {
        V.goAz = R.MID[me()];
        V.fwd = W.fwd;
      }
      local.back = null;
    }
  }
  if (!q) return;
  const c = S.cells[q.ask.cell];
  let what = `stopped in ring ${S.cells[q.pos].ring}. ${R.KINDS[c.kind].t} ahead, captain.`;
  if (q.ask.type === 'comet') what = 'stopped. An ice comet is about to cross our path, captain.';
  const aboard = q.data ? ` ${q.data} data aboard.` : '';
  // The same safeHome() as the rule, so the screen never promises what the rules will not do
  const alone = R.safeHome(q) ? `<small>Comes home on its own in ${hours(q.ask.at + R.CONFIG.askWait - S.t)}</small>` : '';
  put($('askT'), `<b>${q.name}</b> ${what}${aboard}${alone}`);
  put($('askB'), R.options(q).map(([k, t]) => `<button data-ans="${k}" data-id="${q.id}" class="${k === 'push' ? 'risk' : ''}">${t}</button>`).join(''));
}

export function drawMessage() {
  const over = !!R.S.over;
  const phone = W.w < 561;
  $('say').textContent = message();
  $('say').hidden = over || !$('ask').hidden || local.sheet === 'shTech' || (phone && (local.sel !== null || !!local.sheet));
}

// Where the captain looks, and the buttons to look left and right
export function drawWhere() {
  const S = R.S;
  const over = !!S.over;
  const near = [0, 1, 2].map(i => Math.cos((V.goAz ?? V.az) - R.MID[i]));
  const facing = near.indexOf(Math.max(...near));
  const whole = V.goOver > 0.5;
  const followed = V.follow !== null ? S.ships[V.follow] : null;
  W.face = facing;
  let where = facing !== me() ? R.CREW[facing].name + '’s sector' : 'Your sector';
  if (followed) where = 'Aboard ' + followed.name;
  if (whole) where = 'Whole system';
  $('whereT').textContent = where;
  const b = R.best();
  $('bBest').innerHTML = `Best chance <b>${R.pct(R.prob(b))}</b>, ring ${b.ring}`;
  $('bBest').hidden = over || !S.cells.some(c => c.w > 0 && c.vis === 1);
  $('where').hidden = over;
  $('sys').hidden = over;
  $('sys').textContent = whole || followed ? 'Back to my seat' : 'Whole system';
  const side = d => [0, 1, 2].find(i => i !== facing && Math.sin(R.MID[i] - R.MID[facing]) * d > 0);
  W.L = side(-1);
  W.R = side(1);
  const name = i => i !== me() ? R.CREW[i].name : 'My sector';
  const dot = i => `<i style="background:${R.CREW[i].color}"></i>`;
  put($('lkL'), `<svg viewBox="0 0 14 14"><path d="M9 1L3 7l6 6"/></svg>${dot(W.L)}${name(W.L)}`);
  put($('lkR'), `${name(W.R)}${dot(W.R)}<svg viewBox="0 0 14 14"><path d="M5 1l6 6-6 6"/></svg>`);
  $('look').hidden = whole || !!followed || over || (W.w < 1000 && !!local.sheet) || local.sheet === 'shTech' || (W.w < 561 && local.sel !== null);
}

export function drawEnd() {
  const S = R.S;
  $('end').hidden = !S.over;
  if (!S.over) return;
  const o = S.over;
  const top = Math.max(...S.score);
  const best = R.CREW.filter((_, i) => S.score[i] === top).map(c => c.name);
  $('end').classList.toggle('won', o.won);
  $('endT').textContent = o.won ? 'You found a living planet' : o.why === 'raid' ? 'The station was destroyed' : 'The station ran out of energy';
  const advice = o.why === 'raid' ? 'Next time, raise shields before raiders arrive.' : 'Next time, build harvesters on gas giants early.';
  const story = o.won ? `${o.ship} reached it on day ${R.day()}. ` : `The crew held for ${R.day()} days. The best remaining hex had a ${R.pct(R.prob(R.best()))} chance. ${advice} `;
  $('endP').textContent = story + (best.length > 1 ? `Best commanders: ${best.join(' and ')}.` : `Best commander: ${best[0]}.`);
  put($('rank'), R.CREW.map((c, i) => `<span style="--c:${c.color}">${c.name}<b>${S.score[i]}</b></span>`).join(''));
}

// What the rules wrote while this player was away, newest last
export function drawAway() {
  const a = local.away;
  $('away').hidden = !a; // also above the end screen: it tells how the game ended
  if (!a) return;
  const lines = (a.earlier ? ['…and earlier events'] : []).concat(a.lines);
  put($('awayL'), lines.map(t => `<li>${esc(t)}</li>`).join(''));
}

export function bindConsole() {
  const on = (id, selector, action) => $(id).addEventListener('click', e => {
    const b = e.target.closest(selector);
    if (b && !b.disabled) action(b);
  });
  on('ask', '[data-ans]', b => give('answer', {ship: +b.dataset.id, choice: b.dataset.ans}));
  $('bShield').onclick = () => give('shield');
  on('wreck', '[data-salvage]', b => give('salvage', {ship: +b.dataset.id, cell: +b.dataset.cell, choice: b.dataset.salvage}));
  on('keys', '[data-sheet]', b => {
    if (garage.on) closeGarage();
    openSheet(b.dataset.sheet);
  });
  document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => openSheet(local.sheet));
  on('tabs', '[data-sec]', b => {
    const k = b.dataset.sec;
    // Map, pressed while already on the map: back to the seat
    const home = k === 'map' && !garage.on && !local.sheet;
    section(k);
    if (home) seatBack();
  });
  $('bAgain').onclick = newSystem;
  $('bAway').onclick = () => {
    local.away = null;
    drawAway();
  };
}
