/* Moving between the map, the sheets, the garage and Tech, and starting a new system. */
import * as R from '../../rules.js';
import { $ } from '../dom.js';
import { local, garage } from '../local.js';
import { testing, me } from '../session.js';
import { myShips } from './text.js';
import { W } from '../world/kit.js';
import { beam } from '../world/sync.js';
import { enterHangar } from '../garage/hangar.js';
import { drawGarage, leaveCat } from '../garage/panel.js';
import { firstCat } from '../news.js';
import { drawPanels } from './panels.js';
import { leaveTech } from './tech.js';

// Opens a sheet, or closes it if it is already open
export function openSheet(id) {
  if (local.inTech) leaveTech(); // the Tech sheet closes or stays: its tags on screen were seen, before it hides
  local.sheet = local.sheet === id ? null : id;
  if (local.sheet) {
    local.sel = null;
    local.armed = null;
  }
  document.querySelectorAll('.sheet').forEach(s => s.hidden = s.id !== local.sheet);
  document.querySelectorAll('[data-sheet]').forEach(b => b.setAttribute('aria-expanded', b.dataset.sheet === local.sheet));
  const tech = local.sheet === 'shTech';
  if (tech === local.inTech) return;
  local.inTech = tech;
  $('ship').classList.toggle('intech', tech);
  W.size = null;
}

export function openGarage(id, cat) {
  if (R.S.over) return;
  if (local.sheet) openSheet(local.sheet);
  local.sel = null;
  local.armed = null;
  beam(null);
  if (id !== undefined) garage.ship = id;
  else if (!R.S.ships[garage.ship] || R.S.ships[garage.ship].by !== me()) garage.ship = myShips()[0].id;
  // A new part waits: open on its category, whatever was asked
  garage.cat = firstCat() || cat || garage.cat;
  garage.on = true;
  garage.pre = null;
  enterHangar(garage.cat);
  $('ship').classList.add('ingarage');
  $('garage').hidden = false;
  drawGarage();
}

export function closeGarage() {
  leaveCat();
  garage.on = false;
  $('garage').hidden = true;
  $('ship').classList.remove('ingarage');
  W.size = null;
  local.ship = garage.ship;
  W.r.shadowMap.enabled = false;
  drawPanels();
}

// The three console tabs: map, garage, tech
export function section(k) {
  if (k === 'garage') {
    if (!garage.on) openGarage();
    return;
  }
  if (garage.on) closeGarage();
  if (k === 'tech') {
    if (local.sheet !== 'shTech') openSheet('shTech');
  } else if (local.sheet) {
    openSheet(local.sheet);
  }
  drawPanels();
}

// A new game makes a new link. Nobody can end a shared game: this one goes on, for the others too
export function newSystem() {
  location.href = location.pathname + (testing ? '?test=fast' : '');
}
