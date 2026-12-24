/* Pointer, touch and keyboard on the map: turn the view, tap a hex,
   drag a ship or a probe from the console, keyboard shortcuts. */
import * as R from '../../rules.js';
import { $ } from '../dom.js';
import { local, garage, say } from '../local.js';
import { give, me } from '../session.js';
import { shipIcon, PROBE_ICON } from '../icons.js';
import { T, W } from '../world/kit.js';
import { V, seatBack } from '../world/camera.js';
import { beam, drawPlan } from '../world/sync.js';
import { hexes, energyAfter } from './text.js';
import { openSheet, openGarage, closeGarage, section } from './sections.js';
import { drawPanels } from './panels.js';
import { leaveCat } from '../garage/panel.js';

// Get a ship or the probe ready: the next tap on the map chooses where it goes
export function arm(k) {
  if (local.sheet) openSheet(local.sheet);
  local.sel = null;
  local.armed = local.armed === k ? null : k;
  if (local.armed === null) return;
  if (k !== 'probe') local.ship = k;
  if (V.goOver < 0.5 && V.follow !== k) {
    V.follow = null;
    V.goAz = R.MID[me()];
    V.fwd = W.fwd;
  }
  say(k === 'probe' ? `Pick a direction for the probe: ${[R.CONFIG.probeCost + ' energy', energyAfter(R.CONFIG.probeCost)].filter(Boolean).join(', ')}.` : `Pick a hex inside the white range line for ${R.S.ships[k].name}.`);
}

function shoot(angle) {
  if (angle === null) return;
  const why = !R.S.rack[me()] ? 'No probe ready yet.' : R.S.energy < R.CONFIG.probeCost ? 'Not enough energy for a probe.' : null;
  if (why) say(why); // known before sending: no need to ask the database
  else give('probe', {angle}).then(ok => {
    if (!ok) return; // not sent, or refused: session.js already said why
    V.shake = 0.6;
    say('Probe away.');
  });
  local.armed = null;
  beam(null);
}

// A ray from the camera through a point of the screen, or null if the map is not under it
function rayAt(x, y) {
  if (document.elementFromPoint(x, y) !== $('view')) return null;
  W.ray ??= new T.Raycaster();
  W.ray.setFromCamera({x: x / W.w * 2 - 1, y: 1 - y / W.h * 2}, W.cam);
  return W.ray;
}

// The hex under a point. A planet that stands over the next hex still counts for its own hex
function cellAt(x, y) {
  const ray = rayAt(x, y);
  if (!ray) return null;
  const tile = ray.intersectObject(W.tiles)[0];
  const ship = ray.intersectObjects(W.ships.children, true).find(q => q.object.isMesh && q.object.visible);
  if (ship) { // a ship in flight: the card of its hex shows it
    let o = ship.object;
    while (o.userData.ship === undefined && o.parent) o = o.parent;
    if (o.userData.ship !== undefined) return R.S.cells[R.S.ships[o.userData.ship].pos];
  }
  const hit = ray.intersectObjects(W.models.children, true).find(q => q.object.isMesh);
  if (hit) {
    let o = hit.object;
    while (o.userData.i === undefined && o.parent) o = o.parent;
    if (o.userData.i !== undefined) return R.S.cells[o.userData.i];
  }
  return tile ? R.S.cells[tile.instanceId] : null;
}

// The probe direction under a point
function angAt(x, y) {
  const ray = rayAt(x, y);
  const p = new T.Vector3();
  if (!ray || !ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), 0), p)) return null;
  return Math.atan2(p.z, p.x); // any direction: sectors are open
}

// Turn the head (dx) and move forward or back (dy)
function turn(dx, dy) {
  if (V.follow !== null) {
    V.fwd = Math.hypot(V.x, V.z);
    V.follow = null;
  }
  V.goAz = null;
  V.az -= dx * 1.9 / Math.max(500, W.w);
  V.fwd = Math.min(24, Math.max(-2, V.fwd + dy * 0.0021 * V.d));
}

function stopDrag() {
  local.drag = false;
  local.press = null;
  $('ghost').hidden = true;
  $('aim').hidden = true;
  beam(null);
}

// While dragging a ship: what the hex under the finger would cost
function dragShip(press, x, y) {
  const c = cellAt(x, y);
  const s = R.S.ships[press.k];
  press.c = c;
  local.routes = [];
  let text = '';
  let bad = false;
  if (c && c.id === R.DOCK[s.by]) {
    bad = true;
    text = 'Your dock';
  } else if (c && c.vis === 2) {
    bad = true;
    text = 'Already explored';
  } else if (c) {
    const straight = R.plan(s, c.id, false);
    const detour = R.plan(s, c.id, true);
    if (straight) {
      local.routes = [straight];
      if (detour && !detour.far && detour.risk < straight.risk - 0.001) local.routes.push(detour);
      bad = local.routes.every(r => r.far);
      const n = hexes(straight.out.length);
      if (bad) text = `${n}, out of range`;
      else if (straight.risk > 0.001) text = `${n}, ${Math.round(straight.risk * 100)}% crash risk`;
      else text = `${n}, ${straight.unknown ? straight.unknown + ' unknown' : 'no known danger'}`;
    }
  }
  drawPlan(local.routes.length ? s : null, c ? c.id : null, null);
  return [text, bad];
}

function onDragMove(e) {
  const press = local.press;
  if (!press || press.id !== e.pointerId) return;
  if (!local.drag && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 8) {
    local.drag = true;
    local.armed = null;
    arm(press.k);
    $('ghost').innerHTML = press.k === 'probe' ? PROBE_ICON : shipIcon(R.S.ships[press.k]);
  }
  if (!local.drag) return;
  // On a phone the finger hides the point: aim a little above it
  const x = e.clientX;
  const y = e.clientY - (e.pointerType === 'touch' ? 46 : 0);
  $('ghost').hidden = false;
  $('ghost').style.transform = `translate(${x - 30}px,${y - 22}px)`;
  let text = '';
  let bad = false;
  if (press.k === 'probe') {
    press.a = angAt(x, y);
    beam(press.a);
    if (press.a !== null) text = `${R.probeSpec().reach} hexes, ${R.CONFIG.probeCost} energy`;
  } else {
    [text, bad] = dragShip(press, x, y);
  }
  const aim = $('aim');
  aim.hidden = !text;
  aim.classList.toggle('no', bad);
  aim.textContent = text;
  aim.style.transform = `translate(${Math.max(8, Math.min(W.w - aim.offsetWidth - 8, x - aim.offsetWidth / 2))}px,${y - 74}px)`;
}

// Drag a ship or a probe from the console. The events are on the parent, which never changes
function bindBays() {
  const bays = $('bays');
  bays.onpointerdown = e => {
    if (garage.on) {
      local.skip = false;
      return;
    }
    const b = e.target.closest('.bay');
    if (!b || b.classList.contains('out') || R.S.over) return;
    local.skip = false;
    local.press = {x: e.clientX, y: e.clientY, k: b.dataset.bay === 'probe' ? 'probe' : +b.dataset.bay, id: e.pointerId};
  };
  addEventListener('pointermove', onDragMove);
  addEventListener('pointerup', e => {
    const press = local.press;
    if (!press || press.id !== e.pointerId) return;
    if (!local.drag) {
      stopDrag();
      return;
    }
    local.skip = true;
    stopDrag();
    if (press.k === 'probe') shoot(press.a ?? null);
    else if (press.c) local.sel = press.c.id;
    local.armed = null;
  });
  addEventListener('pointercancel', () => {
    if (!local.press) return;
    stopDrag();
    local.armed = null;
  });
  // A tap on a bay: get it ready, follow the ship, or open the fleet
  bays.onclick = e => {
    const b = e.target.closest('.bay');
    if (local.skip) {
      local.skip = false;
      return;
    }
    if (!b || R.S.over) return;
    if (garage.on) {
      if (b.dataset.bay !== 'probe') {
        if (+b.dataset.bay !== garage.ship) leaveCat(); // another ship: the tags on screen were seen
        garage.ship = +b.dataset.bay;
        garage.pre = null;
        drawPanels();
        return;
      }
      closeGarage();
    }
    if (b.classList.contains('out')) {
      if (local.sheet !== 'shFleet') openSheet('shFleet');
      return;
    }
    const k = b.dataset.bay === 'probe' ? 'probe' : +b.dataset.bay;
    if (k !== 'probe' && R.S.ships[k].st === 'out') {
      V.follow = k;
      V.goOver = 0;
      V.zoom = 1;
      local.sel = null;
      if (local.sheet !== 'shFleet') openSheet('shFleet');
      return;
    }
    arm(k);
  };
}

// Drag to turn the head, pinch or wheel to zoom, tap to choose a hex
function bindView() {
  const view = $('view');
  const pointers = new Map();
  let moved = 0;
  let pinch = 0;
  const zoom = k => V.zoom = Math.min(1.6, Math.max(0.3, V.zoom * k));
  view.onpointerdown = e => {
    view.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
    if (pointers.size === 1) moved = 0;
    pinch = 0;
    view.classList.add('drag');
  };
  view.onpointermove = e => {
    const from = pointers.get(e.pointerId);
    if (!from) return;
    const dx = e.clientX - from[0];
    const dy = e.clientY - from[1];
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
    moved += Math.abs(dx) + Math.abs(dy);
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinch) zoom(pinch / d);
      pinch = d;
    } else if (moved > 6) {
      turn(dx, dy);
    }
  };
  view.onpointercancel = e => pointers.delete(e.pointerId);
  view.onpointerup = e => {
    if (!pointers.has(e.pointerId)) return;
    pointers.delete(e.pointerId);
    view.classList.remove('drag');
    // It was a drag, not a tap
    if (moved > 6 || R.S.over) return;
    if (local.armed === 'probe') {
      shoot(angAt(e.clientX, e.clientY));
      return;
    }
    const c = cellAt(e.clientX, e.clientY);
    local.armed = null;
    if (local.sheet) openSheet(local.sheet);
    local.sel = c ? c.id : null;
  };
  view.addEventListener('wheel', e => {
    e.preventDefault();
    zoom(e.deltaY > 0 ? 1.08 : 0.93);
  }, {passive: false});
  // The mouse moves the view a little, and shows where an armed probe would go
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    V.mx = e.clientX / innerWidth * 2 - 1;
    V.my = e.clientY / innerHeight * 2 - 1;
    if (!pointers.size && !local.drag && !garage.on) beam(local.armed === 'probe' ? angAt(e.clientX, e.clientY) : null);
  });
}

// Look left or right, whole system, best chance
function bindLook() {
  $('lkL').onclick = () => {
    V.goAz = R.MID[W.L];
    local.sel = null;
  };
  $('lkR').onclick = () => {
    V.goAz = R.MID[W.R];
    local.sel = null;
  };
  $('sys').onclick = () => {
    const away = V.goOver > 0.5 || V.follow !== null;
    seatBack();
    if (!away) V.goOver = 1;
  };
  $('bBest').onclick = () => {
    if (local.sheet) openSheet(local.sheet);
    const c = R.best();
    const [x, z] = R.pos(c);
    local.sel = c.id;
    if (V.goOver >= 0.5) return;
    V.follow = null;
    V.goAz = Math.atan2(z, x);
    V.fwd = Math.max(W.fwd, Math.hypot(x, z) - W.seat * 0.25);
  };
}

const MOVES = {arrowleft: [60, 0], q: [60, 0], a: [60, 0], arrowright: [-60, 0], d: [-60, 0], arrowup: [0, 60], z: [0, 60], w: [0, 60], arrowdown: [0, -60], s: [0, -60]};

function bindKeys() {
  addEventListener('keydown', e => {
    if (e.target.matches('input') || e.ctrlKey || e.metaKey) return;
    const k = e.key.toLowerCase();
    if (garage.on) {
      if (k === 'escape' || k === 'g') closeGarage();
      if (k === 't') section('tech');
      return;
    }
    // In Tech, only the keys that leave it
    if (local.inTech && !['t', 'g', 'f', 'escape'].includes(k)) return;
    if (MOVES[k]) turn(...MOVES[k]);
    if (k === 'm') $('sys').click();
    if (k === 'f') openSheet('shFleet');
    if (k === 'g') openGarage();
    if (k === 't') openSheet('shTech');
    if (k === 'p' && R.S.rack[me()]) arm('probe');
    if (k === 'escape') {
      local.sel = null;
      local.armed = null;
      beam(null);
      if (local.sheet) openSheet(local.sheet);
    }
  });
}

export function bindInput() {
  bindBays();
  bindView();
  bindLook();
  bindKeys();
}
