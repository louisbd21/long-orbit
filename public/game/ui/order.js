/* The holographic order card next to the chosen hex: what is there, and what you can do. */
import * as R from '../../rules.js';
import { $, put, esc } from '../dom.js';
import { local, say, tip } from '../local.js';
import { give, me } from '../session.js';
import { W, wp } from '../world/kit.js';
import { V } from '../world/camera.js';
import { drawPlan } from '../world/sync.js';
import { hours, hexes, myShips, shipState, energyAfter } from './text.js';
import { openGarage } from './sections.js';

const mix = (a, b, k) => a + (b - a) * k;

function title(c) {
  const k = R.KINDS[c.kind];
  if (c.vis === 2) return c.name || k.t;
  if (c.vis && R.CONFIG.hazard[c.kind]) return k.t;
  if (c.vis && c.w > 0) return 'Unconfirmed';
  if (c.vis && c.by === R.S.life && c.ring >= R.CONFIG.lifeFrom) return 'Unlikely spot';
  if (c.vis && c.kind !== 'empty') return 'Something is there';
  if (c.vis) return 'Clear lane';
  return 'Unexplored';
}

function about(c) {
  const k = R.KINDS[c.kind];
  if (c.vis === 2) return (c.name ? k.t + '. ' : '') + k.d;
  if (c.vis && R.CONFIG.hazard[c.kind]) return k.d;
  if (c.w > 0) return c.vis ? 'A sensor has read this hex. Only a ship can confirm it.' : 'Nothing has read this hex yet. Send a probe first to see dangers.';
  if (c.ring < R.CONFIG.lifeFrom) return 'Too close to the station to be the living planet, but good for data and harvest sites.';
  return 'Ruled out for the living planet.';
}

function cometWarnings(c) {
  const S = R.S;
  let out = '';
  for (const k of S.comets) {
    const z = k.zone[c.id];
    if (!z || S.t >= k.t0 + (z[1] + 1) * k.h) continue;
    const h = k.t0 + z[0] * k.h - S.t;
    out += `<p class="warn">${h > 0 ? 'An ice comet gets here in ' + hours(h) : 'An ice comet is passing here now'}.</p>`;
  }
  return out;
}

function harvestButton(c) {
  if (c.harv) return '<button disabled>Harvester running</button>';
  if (R.S.ore < R.CONFIG.harvCost) return `<button disabled>A harvester needs ${R.CONFIG.harvCost} ore</button>`;
  return '<button data-act="harvest">Build a harvester</button>';
}

function routeButton(s, p, i) {
  if (p.far) return `<button disabled>Detour needs ${p.len} fuel, you have ${p.fuel}</button>`;
  const poor = R.S.energy < p.energy;
  let name = (s.st === 'dock' ? 'Send ' : 'Redirect ') + esc(s.name);
  if (local.routes.length > 1) name = i ? 'Take the detour' : 'Fly straight';
  const risk = p.risk > 0.001 ? Math.round(p.risk * 100) + '% crash risk' : 'No known danger';
  const detail = poor ? 'Not enough energy, needs ' + p.energy : `${p.hits.length ? 'Comet on the way, ' : ''}${risk}, ${Math.round(p.hours)} h${p.energy ? ', ' + p.energy + ' energy, ' + energyAfter(p.energy) : ''}`;
  return `<button data-go="${i}" class="${p.risk > 0.001 ? 'risk' : ''}" ${poor ? 'disabled' : ''}>${name}<small>${detail}</small></button>`;
}

// The friends' ships on this hex: who, what they do, what they carry. No buttons: only their commander gives them orders
function friendShips(c) {
  return R.S.ships.filter(x => x.by !== me() && x.st === 'out' && x.pos === c.id).map(x =>
    `<p class="friend" style="--c:${R.CREW[x.by].color}"><b>${esc(x.name)}</b>, ${esc(R.S.names[x.by])}’s ship. ${shipState(x)}, ${x.data} data aboard.</p>`).join('');
}

// Called every frame: the card follows its hex when the camera moves
export function drawOrder() {
  const S = R.S;
  const c = local.sel !== null && !S.over && !local.drag ? S.cells[local.sel] : null;
  $('order').hidden = !c;
  $('leadP').setAttribute('d', '');
  if (!c) {
    if (!local.drag) drawPlan(null, null);
    return;
  }
  const k = R.KINDS[c.kind];
  const fleet = myShips();
  let s = S.ships[local.ship];
  if (!s || s.by !== me() || s.st === 'lost') s = fleet.find(R.free) || fleet.find(x => x.st === 'out') || fleet[0];
  local.ship = s.id;
  let info = `<h2>${esc(title(c))}</h2><p>Ring ${c.ring}. ${about(c)}</p>` + cometWarnings(c) + friendShips(c);
  let acts = '';
  const stats = [];
  if (c.w > 0) stats.push(['Chance of life', R.pct(R.prob(c))]);
  if (c.vis === 2 && k.res) {
    stats.push(['Per day', `+${R.CONFIG.harvYield[c.kind]} ${k.res}`]);
    if (!c.harv) stats.push(['Cost', R.CONFIG.harvCost + ' ore']);
    acts += harvestButton(c);
  }
  local.routes = [];
  let unknown = 0;
  if (c.id !== R.DOCK[s.by] && c.vis < 2) { // any sector: they are open
    // The straight route, and the detour if it is safer
    const straight = R.plan(s, c.id, false);
    const detour = R.plan(s, c.id, true);
    if (straight) local.routes.push(straight);
    if (straight && detour && detour.risk < straight.risk - 0.001) local.routes.push(detour);
    stats.push(['Distance', hexes(straight ? straight.out.length : 0)]);
    const usable = fleet.filter(x => x.st !== 'lost');
    if (usable.length > 1) acts += `<div class="chips" role="group" aria-label="Ship">${usable.map(x => `<button data-ship="${x.id}" aria-pressed="${x.id === s.id}">${esc(x.name)}<small>${shipState(x)}</small></button>`).join('')}</div>`;
    const near = local.routes.filter(p => !p.far);
    if (s.st === 'lost') {
      acts += '<button disabled>No ship left. Rebuild one in Fleet</button>';
    } else if (s.st === 'dock' && !R.free(s)) {
      acts += `<button disabled>${esc(s.name)} is refitting, ${hours(s.ready - S.t)}</button>`;
    } else if (!near.length) {
      acts += `<button disabled>${s.st === 'dock' ? 'Out of range' : 'Not enough fuel to get there and back'}</button>`;
      if (s.st === 'dock') acts += '<button class="line" data-act="garage">Fit bigger tanks in the Garage</button>';
    } else {
      acts += local.routes.map((p, i) => routeButton(s, p, i)).join('');
    }
    unknown = near.length ? Math.min(...near.map(p => p.unknown)) : 0;
  }
  if (stats.length) info += `<dl>${stats.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`;
  if (unknown && local.routes.length) info += `<p class="warn">${hexes(unknown)} on the way ${unknown === 1 ? 'is' : 'are'} unknown. ${esc(s.name)} will stop and ask if it meets danger.</p>`;
  put($('oInfo'), info);
  put($('oActs'), acts);
  drawPlan(local.routes.length ? s : null, c.id, local.hi);
  placeCard(c);
}

// Next to the hex on a computer, at the top or bottom on a phone, with a thin line to the hex
function placeCard(c) {
  const card = $('order');
  const v = wp(c, 0.1).project(W.cam);
  const sx = (v.x + 1) / 2 * W.w;
  const sy = (1 - v.y) / 2 * W.h;
  const bw = card.offsetWidth;
  const bh = card.offsetHeight;
  const bottom = innerHeight - $('dash').offsetHeight - 12;
  const small = W.w < 561;
  let px;
  let py;
  if (small) {
    px = (W.w - bw) / 2;
    py = sy > bottom - bh - 30 && sy > 108 + bh ? 108 : Math.max(70, bottom - bh);
  } else {
    px = sx < W.w * 0.55 ? sx + 90 : sx - 90 - bw;
    px = Math.max(40, Math.min(W.w - bw - 40, px));
    py = Math.max(70, Math.min(bottom - bh, sy - bh * 0.5));
  }
  card.style.transform = `translate(${px.toFixed(0)}px,${py.toFixed(0)}px)`;
  const ex = small ? px + bw / 2 : px > sx ? px : px + bw;
  const ey = small ? (py > sy ? py : py + bh) : py + 30;
  const mx = small ? ex : mix(sx, ex, 0.55);
  $('leadP').setAttribute('d', `M${sx.toFixed(0)},${sy.toFixed(0)} L${mx.toFixed(0)},${ey.toFixed(0)} L${ex.toFixed(0)},${ey.toFixed(0)}`);
}

// Route i: 0 straight, 1 the detour that avoids the known dangers
function orderGo(i) {
  const p = local.routes[i];
  const s = R.S.ships[local.ship];
  if (!p) return;
  give('send', {ship: s.id, cell: local.sel, safe: i === 1}).then(ok => ok && sent(s));
}

function sent(s) {
  V.shake = 1;
  local.sel = null;
  local.armed = null;
  local.hi = null;
  say(`${s.name} is on its way.`);
  tip(`${s.name} is on its way. Data counts only once it is home. Meanwhile, tap the gas giant near the station and build a harvester.`);
}

export function bindOrder() {
  const on = (selector, action) => $('order').addEventListener('click', e => {
    const b = e.target.closest(selector);
    if (b && !b.disabled) action(b);
  });
  on('[data-act]', b => {
    if (b.dataset.act === 'harvest') give('harvest', {cell: local.sel});
    if (b.dataset.act === 'garage') openGarage(local.ship, 'tank');
  });
  on('[data-ship]', b => local.ship = +b.dataset.ship);
  on('[data-go]', b => orderGo(+b.dataset.go));
  $('oX').onclick = () => local.sel = null;
  // Hovering a route button highlights that route on the map
  $('order').addEventListener('pointerover', e => {
    const b = e.target.closest('[data-go]');
    local.hi = b ? +b.dataset.go : null;
  });
  $('order').addEventListener('pointerleave', () => local.hi = null);
}
