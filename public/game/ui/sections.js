/* Moving between the map, the sheets, the garage and Tech, and starting a new system. */
import * as R from '../../rules.js';
import { $ } from '../dom.js';
import { local, garage, holdTime, releaseTime } from '../local.js';
import { startGame } from '../session.js';
import { loadTasks } from '../tasks.js';
import { W, wipe } from '../world/kit.js';
import { V } from '../world/camera.js';
import { beam } from '../world/sync.js';
import { enterHangar, resetHangar } from '../garage/hangar.js';
import { drawGarage } from '../garage/panel.js';
import { drawPanels } from './panels.js';
import { drawTasks } from './sheets.js';

// Opens a sheet, or closes it if it is already open
export function openSheet(id) {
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
  // Time stops in Tech, like in the garage
  if (tech) holdTime();
  else releaseTime();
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
  else if (!R.S.ships[garage.ship] || R.S.ships[garage.ship].by) garage.ship = 0;
  if (cat) garage.cat = cat;
  garage.on = true;
  garage.pre = null;
  enterHangar(garage.cat);
  holdTime();
  local.fresh = false;
  $('ship').classList.add('ingarage');
  $('garage').hidden = false;
  drawGarage();
}

export function closeGarage() {
  garage.on = false;
  $('garage').hidden = true;
  $('ship').classList.remove('ingarage');
  releaseTime();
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

// A new game with a new seed. The 3D world is kept: only what shows S is reset
export function newSystem() {
  if (local.sheet) openSheet(local.sheet);
  startGame(loadTasks());
  Object.assign(local, {speed: 0, held: null, begun: false, sel: null, reveal: false, fresh: false, armed: null, ship: 0, note: null, tipped: false});
  garage.ship = 0;
  resetHangar();
  W.key.intensity = 0.12;
  W.sig = {};
  W.trk = null;
  W.planK = null;
  W.rng = null;
  W.berthK = null;
  W.cometK = null;
  W.models.clear();
  W.ships.clear();
  W.fleet = {};
  wipe(W.labels);
  Object.assign(V, {goAz: R.MID[0], goOver: 0, zoom: 1, follow: null});
  drawTasks();
  drawPanels();
}
