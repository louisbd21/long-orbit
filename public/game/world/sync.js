/* Makes the 3D map match S. Reads S, never changes it.
   Each part keeps a short key and redraws only when its key changes. */
import * as R from '../../rules.js';
import { T, W, calm, glow, flat, mesh, wp, wipe, line, label } from './kit.js';
import { model, shipMesh, shipModel, cometMesh } from './models.js';
import { me } from '../session.js';
import { border } from './scene.js';
import { local, shownT } from '../local.js';
import { myShips } from '../ui/text.js';
import { shipColour } from '../icons.js';

// The look of a ship: its parts and its paint. A new key means a new model
export const modKey = (s, mods = s.mods) => Object.values(mods).join('') + s.paint;

// From dark teal (unlikely) to gold (very likely), on a log scale
const RAMP = ['#0f454b', '#1f8085', '#3fb9bb', '#e9b85a'];
function heat(p) {
  const x = Math.max(0, Math.min(2.999, Math.log(Math.max(p, 1e-6) / W.p0 / 0.35) / Math.log(3.2)));
  const i = Math.floor(x);
  return new T.Color(RAMP[i]).lerp(new T.Color(RAMP[i + 1]), x - i);
}

// Plate colour and edge colour of one hex
function tileColors(c, see, bad) {
  if (c.kind === 'life' && see === 2) return ['#4c8a34', '#a8f28a'];
  if (bad) return ['#4a1712', '#e0604a'];
  if (c.w > 0) {
    const p = heat(R.prob(c));
    if (!see) p.multiplyScalar(0.14);
    return [p, see ? '#8fdedd' : '#123f45'];
  }
  if (see === 2) return ['#0c4348', '#4fb0b2'];
  if (see === 1) return ['#08282d', '#2a7276'];
  return ['#010a0c', c.by === me() ? '#0d383d' : '#0a2a2f'];
}

// A small white diamond: "a sensor saw something here, but no ship went"
function marker(i) {
  const m = new T.Group();
  W.oct ??= new T.OctahedronGeometry(0.17);
  W.octM ??= flat('#ffffff');
  W.stem ??= new T.CylinderGeometry(0.012, 0.012, 0.75, 5);
  W.stemM ??= flat('#d9f4f2', {transparent: true, opacity: 0.6});
  const diamond = mesh(W.oct, W.octM, 0, 0.85);
  diamond.userData.spin = 1.4;
  diamond.userData.bob = i;
  const g = glow('#d9f4f2', 0.8, 0.6);
  g.position.y = 0.85;
  m.add(diamond, mesh(W.stem, W.stemM, 0, 0.38), g);
  return m;
}

// Tiles, models, percentages, range line and chosen hex
export function syncWorld() {
  const S = R.S;
  W.sig ??= {};
  W.p0 = 1 / Math.max(1, S.cells.filter(c => c.by === S.life && c.ring >= R.CONFIG.lifeFrom).length); // the sector the clue names
  const C = new T.Color();
  let changed = false;
  S.cells.forEach((c, i) => {
    const see = local.reveal ? 2 : c.vis;
    const bad = see && R.CONFIG.hazard[c.kind];
    const chance = c.w > 0 ? Math.round(Math.log(R.prob(c)) * 6) : 'x';
    const sig = see + '|' + c.harv + '|' + chance;
    if (W.sig[i] === sig) return;
    const oldLook = (W.sig[i] || '').split('|').slice(0, 2).join();
    const newLook = sig.split('|').slice(0, 2).join();
    W.sig[i] = sig;
    changed = true;
    const [plate, edge] = tileColors(c, see, bad);
    W.tiles.setColorAt(i, C.set(plate));
    W.edges.setColorAt(i, C.set(edge));
    // Only the chance changed: keep the model, a new one costs time
    if (oldLook === newLook) return;
    const old = W.models.children.find(m => m.userData.i === i);
    if (old) W.models.remove(old);
    let m = null;
    if ((see === 2 && c.kind !== 'empty') || bad) m = model(c);
    else if (see === 1 && c.kind !== 'empty' && c.w <= 0 && !(c.by === S.life && c.ring >= R.CONFIG.lifeFrom)) m = marker(i);
    if (!m) return;
    const [x, z] = R.pos(c);
    m.position.set(x, 0, z);
    m.userData.i = i;
    W.models.add(m);
  });
  if (changed) {
    W.tiles.instanceColor.needsUpdate = true;
    W.edges.instanceColor.needsUpdate = true;
    wipe(W.labels);
    // The 26 best hexes read by a sensor get a percentage
    const likely = S.cells.filter(c => c.w > 0 && c.vis === 1 && R.prob(c) >= 0.015).sort((a, b) => b.w - a.w).slice(0, 26);
    likely.forEach((c, i) => {
      const s = label(R.pct(R.prob(c)).replace(/\.\d/, ''), i === 0);
      s.position.copy(wp(c, c.kind === 'empty' ? 0.3 : 1.25));
      W.labels.add(s);
    });
  }
  // The white line: how far the chosen ship can go
  const range = R.spec(S.ships[local.ship]).range;
  if (W.rng !== range) {
    W.rng = range;
    wipe(W.reach);
    const dock = S.cells[R.DOCK[me()]];
    const inRange = S.cells.filter(c => R.dist(c, dock) <= range); // in every sector: they are open
    W.reach.add(border(inRange, '#f3f6f6', 0.06, 0.84, 0.05, x => !!x));
    // The camera frames the sector up to the longest range: a new tank moves the seat back
    const top = Math.max(...myShips().map(s => R.spec(s).range));
    if (W.top !== top) {
      W.top = top;
      W.size = null;
    }
  }
  const chosen = local.sel !== null ? S.cells[local.sel] : null;
  W.pick.visible = !!chosen;
  if (chosen) {
    const [x, z] = R.pos(chosen);
    W.pick.position.set(x, 0.05, z);
  }
}

// Where to draw a ship now
export function shipPos(s) {
  if (s.st === 'dock') {
    const a = R.MID[s.by];
    return new T.Vector3(Math.cos(a) * 2.6, 0.4, Math.sin(a) * 2.6);
  }
  const here = wp(s.pos, 0.75);
  if (!s.route.length || s.ask) return here;
  // Between two hexes at the DISPLAY time, so it glides instead of jumping every half hour.
  // Held at the next hex until the step that makes it arrive there.
  const k = Math.min(1, Math.max(0, (shownT() - s.leg) / s.dur));
  return here.lerp(wp(s.route[0], 0.75), k);
}

// Each docked ship sits against its pier
function syncBerths() {
  const S = R.S;
  const key = S.ships.map(s => s.id + s.st + modKey(s)).join();
  if (W.berthK === key) return;
  W.berthK = key;
  if (!W.berth) {
    W.berth = new T.Group();
    W.scene.add(W.berth);
  }
  wipe(W.berth);
  const count = [0, 0, 0];
  S.ships.forEach(s => {
    const k = count[s.by]++;
    if (s.st !== 'dock') return;
    const m = shipModel(s.mods, shipColour(s));
    const a = R.MID[s.by];
    const along = k > 1 ? 1.25 : 1.85;
    const side = (k % 2 ? 1 : -1) * 0.74;
    m.scale.setScalar(0.78);
    m.position.set(Math.cos(a) * along - Math.sin(a) * side, 0.1, Math.sin(a) * along + Math.cos(a) * side);
    m.rotation.y = Math.PI / 2 - a;
    W.berth.add(m);
  });
}

// Ships, routes, comets, probes and raiders
export function syncShips() {
  const S = R.S;
  syncBerths();
  W.fleet ??= {};
  for (const s of S.ships) {
    let m = W.fleet[s.id];
    if (m && m.userData.k !== modKey(s)) {
      W.ships.remove(m);
      m = null;
    }
    if (!m) {
      m = shipModel(s.mods, shipColour(s)); // its commander's colour until it is painted
      W.fleet[s.id] = m;
      m.userData.k = modKey(s);
      m.userData.ship = s.id; // a tap on it shows its card
      m.scale.setScalar(1.45);
      W.ships.add(m);
    }
    m.visible = s.st === 'out' && !(S.over && S.over.won);
    if (!m.visible) continue;
    m.position.copy(shipPos(s));
    // A ship waiting for orders bobs up and down
    if (s.ask && !calm) m.position.y += Math.sin(performance.now() / 260) * 0.08;
    if (s.route.length) {
      const g = new T.Object3D();
      g.position.copy(m.position);
      const next = wp(s.route[0], m.position.y);
      if (next.distanceTo(m.position) > 0.05) {
        g.lookAt(next);
        m.quaternion.slerp(g.quaternion, calm ? 1 : 0.16);
      }
    }
  }
  syncRoutes();
  syncComets();
  syncProbes();
  syncRaid();
}

// Current trips: yellow going out, white coming home, red glow at a danger
function syncRoutes() {
  const S = R.S;
  const out = S.ships.filter(s => s.by === me() && s.st === 'out');
  const key = out.map(s => [s.id, s.pos, s.route.length, s.home, !!s.ask].join()).join('|') + S.ver;
  if (W.trk === key) return;
  W.trk = key;
  wipe(W.aim);
  out.forEach(s => {
    W.aim.add(line([s.pos, ...s.route].map(i => wp(i, 0.5)), s.home ? '#f3f6f6' : '#ffd35c', 0.75, 0.028));
    if (s.target !== null && !s.home) {
      const ring = mesh(new T.RingGeometry(0.3, 0.4, 24), flat('#ffd35c', {side: T.DoubleSide}));
      ring.rotation.x = -Math.PI / 2;
      ring.position.copy(wp(s.target, 0.08));
      W.aim.add(ring);
    }
    if (s.ask) {
      const g = glow('#ff6f59', 2.6, 0.9);
      g.position.copy(wp(s.ask.cell, 0.6));
      W.aim.add(g);
    }
  });
}

// Comets (switched off in the rules): the ice core, its path and the hours on it
function syncComets() {
  const S = R.S;
  const key = S.comets.map(k => k.id + '_' + k.at).join();
  if (W.cometK !== key) {
    W.cometK = key;
    W.lane ??= new T.Group();
    if (!W.lane.parent) W.scene.add(W.lane);
    wipe(W.lane);
    S.comets.forEach(k => {
      const now = k.at >= 0 ? [k.path[k.at], ...R.NEAR[k.path[k.at]]].map(id => [id, 1]) : [];
      const ahead = k.path.slice(k.at + 1, k.at + 11).map((id, n) => [id, 0, k.at + 1 + n]);
      for (const [id, isNow, i] of [...now, ...ahead]) {
        const shape = isNow ? new T.CircleGeometry(0.9, 6, Math.PI / 6) : new T.RingGeometry(0.56, 0.68, 6, 1, Math.PI / 6);
        const opacity = isNow ? 0.38 : 0.85 - (i - k.at) * 0.06;
        const m = mesh(shape, flat(isNow ? '#6fc4ff' : '#b8e6ff', {transparent: true, opacity, side: T.DoubleSide, depthWrite: false}));
        m.rotation.x = -Math.PI / 2;
        m.position.copy(wp(id, 0.09));
        W.lane.add(m);
        if (!isNow && (i - k.at) % 3 === 0) {
          const l = label(Math.round((i - k.at) * k.h) + ' h');
          l.position.copy(wp(id, 0.4));
          l.scale.multiplyScalar(0.68);
          W.lane.add(l);
        }
      }
    });
  }
  W.ice ??= new Map();
  for (const [id, g] of W.ice) {
    if (S.comets.some(k => k.id === id)) continue;
    W.scene.remove(g);
    W.ice.delete(id);
  }
  S.comets.forEach(k => {
    let g = W.ice.get(k.id);
    if (!g) {
      g = cometMesh();
      W.ice.set(k.id, g);
      W.scene.add(g);
    }
    const f = Math.max(0, Math.min(k.path.length - 1.001, (shownT() - k.t0) / k.h - 0.5));
    const i = Math.floor(f);
    const a = wp(k.path[i], 0.95);
    const b = wp(k.path[i + 1], 0.95);
    g.position.copy(a).lerp(b, f - i);
    g.lookAt(g.position.clone().add(b.sub(a)));
    g.userData.core.rotation.x += 0.012;
    g.userData.core.rotation.z += 0.007;
  });
}

// Probes: a flash of light with a trail
function syncProbes() {
  const S = R.S;
  while (W.probes.children.length > S.probes.length) W.probes.remove(W.probes.children[0]);
  while (W.probes.children.length < S.probes.length) {
    const g = new T.Group();
    const trail = mesh(new T.CylinderGeometry(0.05, 0.004, 1, 8), flat('#bdf3ff', {transparent: true, opacity: 0.8}));
    trail.rotation.x = Math.PI / 2;
    trail.position.z = -0.5;
    const b = new T.Group();
    b.add(trail);
    g.add(glow('#bdf3ff', 1.8), glow('#ffffff', 0.7), b);
    g.userData.b = b;
    W.probes.add(g);
  }
  S.probes.forEach((p, i) => {
    const g = W.probes.children[i];
    // Display time, but never past the end of its flight
    const t = Math.min(shownT(), p.end);
    const d = 3.46 + (t - p.start) / R.CONFIG.probeHours * Math.sqrt(3);
    g.position.set(Math.cos(p.ang) * d, 0.7, Math.sin(p.ang) * d);
    g.userData.b.rotation.y = Math.PI / 2 - p.ang;
    g.userData.b.scale.z = Math.min(5, d - 3);
  });
}

// Raiders fly in from far away, and the shield bubble
function syncRaid() {
  const r = R.S.raid;
  W.shield.visible = !!(r && r.shield);
  if (!!r !== W.raid.children.length > 0) {
    W.raid.clear();
    if (r) {
      for (let i = 0; i < 7; i++) {
        const m = shipMesh('#c23a42', true);
        m.scale.setScalar(i ? 1.4 : 2.4);
        W.raid.add(m);
      }
    }
  }
  if (!r) return;
  const k = Math.min(1, (shownT() - r.start) / (r.at - r.start));
  const d = 30 - 27 * k;
  const a = R.MID[0] + r.ang;
  W.raid.children.forEach((m, i) => {
    const q = Math.ceil(i / 2);
    const b = a + (i % 2 ? 1 : -1) * q * 1.7 / d;
    const e = d + q;
    m.position.set(Math.cos(b) * e, 2 + q * 0.15, Math.sin(b) * e);
    m.lookAt(0, 1, 0);
  });
}

// Aiming a probe: the hexes it will read
export function beam(ang) {
  const key = ang === null ? null : ang.toFixed(2) + R.S.ver;
  if (W.beamK === key) return;
  W.beamK = key;
  if (!W.beam) {
    W.beam = new T.Group();
    W.scene.add(W.beam);
  }
  wipe(W.beam);
  if (ang === null) return;
  W.ringG ??= new T.RingGeometry(0.72, 0.86, 6, 1, Math.PI / 6);
  const m = flat('#bdf3ff', {side: T.DoubleSide, transparent: true, opacity: 0.95});
  R.probeHits(ang).forEach(([i]) => {
    const r = mesh(W.ringG.clone(), m);
    r.rotation.x = -Math.PI / 2;
    r.position.copy(wp(i, 0.07));
    W.beam.add(r);
  });
  const L = 3.46 + R.probeSpec().reach * Math.sqrt(3);
  const from = new T.Vector3(Math.cos(ang) * 2.6, 0.4, Math.sin(ang) * 2.6);
  const to = new T.Vector3(Math.cos(ang) * L, 0.4, Math.sin(ang) * L);
  W.beam.add(line([from, to], '#bdf3ff', 0.9, 0.04));
}

// The possible routes to the chosen hex. hi: the one under the mouse
export function drawPlan(s, to, hi) {
  const key = s && to !== null ? [s.id, s.st, s.pos, s.route.length, to, R.S.ver, hi].join() : null;
  if (W.planK === key) return;
  W.planK = key;
  wipe(W.plan);
  if (!key) return;
  const from = s.st === 'dock' ? R.DOCK[s.by] : R.moving(s) ? s.route[0] : s.pos;
  local.routes.forEach((p, i) => {
    const on = hi === null || hi === i;
    const color = p.far ? '#ff6f59' : i ? '#d9f4f2' : '#ffd35c';
    W.plan.add(line([from, ...p.out].map(c => wp(c, 0.42 + i * 0.05)), color, on ? 1 : 0.25, on ? 0.05 : 0.03));
    if (!on) return;
    p.out.filter(c => R.danger(R.S.cells[c])).forEach(c => {
      const g = glow('#ff6f59', 1.9, 0.9);
      g.position.copy(wp(c, 0.5));
      W.plan.add(g);
    });
  });
}
