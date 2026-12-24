/* The garage panels: ship tabs, qualities, part categories, modules and paint. */
import * as R from '../../rules.js';
import { $, put, esc, tagsInView } from '../dom.js';
import { garage } from '../local.js';
import { give } from '../session.js';
import { ICONS, shipColour } from '../icons.js';
import { myShips } from '../ui/text.js';
import { drawNav } from '../ui/console.js';
import { drawTech } from '../ui/tech.js';
import { openSheet, closeGarage } from '../ui/sections.js';
import { previewMods, aimHangar, popPart } from './hangar.js';
import { isNew, seen } from '../news.js';

// The qualities shown as bars: name, value, best value, text
const QUALITIES = [
  ['Range', x => x.range, 14, x => x.range + ' hexes'],
  ['Speed', x => 24 / x.hours, 27, x => Math.round(24 / x.hours) + ' hexes a day'],
  ['Protection', x => 1 - x.armor, 0.8, x => Math.round(R.CONFIG.hazard.belt * x.armor * 100) + '% crash in asteroids'],
  ['Stealth', x => 16 - x.noise, 14, x => '+' + x.noise + ' noise per launch']
];

// Button text of a module, and whether it can be pressed (2: pressed opens Tech)
const FIT_BUTTON = {
  on: () => ['Fitted', 0],
  own: () => ['Fit it', 1],
  buy: x => [`Install for ${x.ore} ore`, 1],
  poor: x => [`Needs ${x.ore} ore`, 0],
  heavy: (x, s, i) => [`Too heavy by ${R.load({...s.mods, [garage.cat]: i}) - R.maxLoad()}`, 0],
  away: () => ['Ship is not docked', 0],
  locked: x => [`Research ${x.tech ? R.TECH[x.tech].name : ''}`, 2]
};

function statusLine(s) {
  if (s.st === 'out') return `Out exploring, ring ${R.S.cells[s.pos].ring}. Come back when it is docked to change parts.`;
  if (s.st === 'lost') return 'Lost in space. Rebuilding brings it back with its parts.';
  return 'In the hangar';
}

// The load bar: on = kept, new = added by the preview, gone = removed by it, bad = over the limit
function loadBar(now, next, cap) {
  const boxes = Array.from({length: Math.max(cap, next)}, (_, i) => {
    const kind = i < Math.min(now, next) ? 'on' : i < next ? 'new' : i < now ? 'gone' : '';
    return `<i class="${kind}${i >= cap ? ' bad' : ''}"></i>`;
  });
  return `<div class="load ${next > cap ? 'over' : ''}"><span>Load</span><div>${boxes.join('')}</div><b>${next} of ${cap}</b></div>`;
}

function qualityBar([name, value, best, text], now, next) {
  const x = Math.max(0.04, value(now) / best) * 100;
  const y = Math.max(0.04, value(next) / best) * 100;
  const up = y > x + 0.1;
  const down = y < x - 0.1;
  const change = up || down ? `<i class="${up ? 'up' : 'dn'}" style="width:${Math.abs(y - x)}%"></i>` : '';
  return `<div class="sb"><span>${name}</span><em class="${up ? 'up' : down ? 'dn' : ''}">${text(next)}</em><div><i style="width:${Math.min(x, y)}%"></i>${change}</div></div>`;
}

function bayText(spec) {
  if (spec.claw) return '+6 ore per asteroid zone or wreck';
  if (spec.scan) return 'Reads two hexes around';
  if (spec.vault) return '+50% data, safe in a crash';
  return 'Bay is empty';
}

function moduleCard(s, x, i) {
  const state = R.fitState(s, garage.cat, i);
  const [text, ok] = FIT_BUTTON[state](x, s, i);
  const tag = isNew('part', x.tech) ? '<em class="newtag">New</em>' : '';
  return `<div class="mod ${state}${garage.pre === i ? ' sel' : ''}" data-i="${i}"><b>${x.name}${tag}</b><p>${x.t}</p><span class="w">${x.w ? 'Load ' + x.w : 'No load'}</span><button data-fit="${i}" class="${ok === 2 ? 'line' : ''}" ${ok ? '' : 'disabled'}>${text}</button></div>`;
}

export function drawGarage() {
  drawNav();
  const S = R.S;
  const s = S.ships[garage.ship];
  const mods = previewMods(s);
  const now = R.spec(s);
  const next = R.spec(s, mods);
  put($('gTabs'), myShips().map(x => `<button data-ship="${x.id}" aria-pressed="${x === s}">${esc(x.name)}</button>`).join(''));
  $('gOre').innerHTML = `<b>${Math.floor(S.ore)}</b> ore`;
  const rebuild = s.st === 'lost' ? `<button data-g="rebuild" ${S.ore < R.CONFIG.rebuild ? 'disabled' : ''}>Rebuild for ${R.CONFIG.rebuild} ore</button>` : '';
  const bars = QUALITIES.map(q => qualityBar(q, now, next)).join('');
  const bay = `<div class="sb"><span>Bay</span><em class="${mods.bay !== s.mods.bay ? 'up' : ''}">${bayText(next)}</em></div>`;
  // On a short screen (under 700 px high) the stats fold into this one line. Hidden on the others (garage.css)
  const fold = `<button class="fold" data-fold aria-expanded="${garage.unfold}">Load ${R.load(mods)} of ${R.maxLoad()}<span aria-hidden="true">${garage.unfold ? '▴' : '▾'}</span></button>`;
  $('gStats').classList.toggle('open', garage.unfold);
  put($('gStats'), `${fold}<h2>${esc(s.name)}</h2><p class="${s.st === 'lost' ? 'hot' : ''}">${statusLine(s)}</p>${rebuild}${loadBar(R.load(s.mods), R.load(mods), R.maxLoad())}${bars}${bay}`);
  const cats = Object.entries({...R.MODS, paint: {name: 'Paint'}}).map(([k, m]) => {
    const current = k === 'paint' ? R.PAINT[s.paint][0] : m.list[s.mods[k]].name;
    return `<button data-cat="${k}" aria-pressed="${garage.cat === k}">${ICONS[k]}<span><b>${m.name}</b><small>${current}</small></span></button>`;
  });
  put($('gCats'), cats.join(''));
  if (garage.cat === 'paint') {
    put($('gMods'), R.PAINT.map(([name], i) => `<button class="sw" data-paint="${i}" aria-pressed="${s.paint === i}"><i style="background:${shipColour({...s, paint: i})}"></i>${name}</button>`).join(''));
  } else {
    put($('gMods'), R.MODS[garage.cat].list.map((x, i) => moduleCard(s, x, i)).join(''));
  }
}

// The player leaves the open category (another category, another ship, or the map): the tags on screen
// were seen. Call it before the garage redraws or hides
export function leaveCat() {
  if (garage.cat === 'paint') return;
  seen('part', tagsInView($('gMods')).map(t => R.MODS[garage.cat].list[+t.closest('[data-i]').dataset.i].tech));
}

export function bindGarage() {
  const on = (selector, action) => $('garage').addEventListener('click', e => {
    const b = e.target.closest(selector);
    if (b && !b.disabled) action(b, e);
  });
  on('[data-ship]', b => {
    if (+b.dataset.ship !== garage.ship) leaveCat();
    garage.ship = +b.dataset.ship;
    garage.pre = null;
    drawGarage();
  });
  on('[data-cat]', b => {
    if (b.dataset.cat !== garage.cat) leaveCat();
    garage.cat = b.dataset.cat;
    garage.pre = null;
    aimHangar(garage.cat);
    $('gMods').scrollLeft = 0;
    drawGarage();
  });
  // ONLINE: the solo page wrote the paint straight into S. Now it is an order
  on('[data-paint]', b => {
    give('paint', {ship: garage.ship, color: +b.dataset.paint});
    drawGarage();
  });
  on('[data-fold]', () => {
    garage.unfold = !garage.unfold;
    drawGarage();
  });
  on('[data-g]', () => {
    give('rebuild', {ship: garage.ship});
    drawGarage();
  });
  // A click on a module previews it. A click on its button fits it, or opens Tech
  on('.mod', (b, e) => {
    const i = +b.dataset.i;
    const part = R.MODS[garage.cat].list[i];
    const s = R.S.ships[garage.ship];
    if (e.target.closest('[data-fit]:not(:disabled)')) {
      if (R.fitState(s, garage.cat, i) === 'locked') {
        closeGarage();
        openSheet('shTech');
        give('tech', {tech: part.tech});
        drawTech();
        return;
      }
      give('install', {ship: s.id, slot: garage.cat, part: i}).then(ok => {
        if (!ok) return;
        garage.pre = null;
        popPart();
      });
    } else {
      garage.pre = s.mods[garage.cat] === i ? null : i;
    }
    aimHangar(garage.cat);
    drawGarage();
  });
  // With a mouse, hovering a module previews it
  $('gMods').addEventListener('pointerover', e => {
    if (e.pointerType !== 'mouse') return;
    const card = e.target.closest('.mod');
    if (!card) return;
    const i = +card.dataset.i;
    const pre = R.S.ships[garage.ship].mods[garage.cat] === i ? null : i;
    if (garage.pre === pre) return;
    garage.pre = pre;
    $('gMods').querySelectorAll('.mod').forEach(m => m.classList.toggle('sel', +m.dataset.i === pre));
  });
  $('gMods').addEventListener('pointerleave', e => {
    if (e.pointerType !== 'mouse') return;
    garage.pre = null;
    drawGarage();
  });
  $('gX').onclick = closeGarage;
}
