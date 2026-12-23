/* The garage in 3D: a bright hangar with the chosen ship on a turning stand. */
import * as R from '../../rules.js';
import { $ } from '../dom.js';
import { garage } from '../local.js';
import { shipColour } from '../icons.js';
import { T, W, calm, canvasTex, lit, flat, mesh, wipe } from '../world/kit.js';
import { shipModel } from '../world/models.js';
import { modKey } from '../world/sync.js';

// The hangar camera. goYaw, goPitch: where it turns to show the chosen part
const view = {yaw: 0.7, pitch: 0.22, goYaw: 0.9, goPitch: 0.2, zoom: 1, turn: true, drag: false, pop: 0, part: null, key: null, keyShip: null, parkedKey: null, size: null};

// The best angle to see each part of the ship
const ANGLES = {tank: [1.0, 0.1], engine: [2.45, 0.26], hull: [0.42, 0.16], bay: [0.55, 0.62], paint: [0.75, 0.4]};

// The ship's modules, with the previewed one swapped in
export function previewMods(s) {
  if (garage.pre === null || garage.cat === 'paint') return s.mods;
  return {...s.mods, [garage.cat]: garage.pre};
}

// Turn the camera towards a part
export function aimHangar(cat) {
  view.turn = true;
  [view.goYaw, view.goPitch] = ANGLES[cat];
  view.zoom = 1;
}

// Entering the garage: start a little to the side, then turn in
export function enterHangar(cat) {
  aimHangar(cat);
  view.yaw = view.goYaw - 1.1;
  view.size = null;
}

// A part was just fitted: rebuild the model and make that part pop
export function popPart() {
  view.key = 'refit';
}

// A new game: forget the ships drawn before
export function resetHangar() {
  view.key = null;
  view.keyShip = null;
  view.parkedKey = null;
}

function buildHangar() {
  const scene = new T.Scene();
  W.gs = scene;
  const add = (g, c, x = 0, y = 0, z = 0, o = {}) => {
    const m = mesh(g, typeof c === 'string' ? lit(c, {roughness: 0.7, ...o}) : c, x, y, z);
    m.receiveShadow = true;
    scene.add(m);
    return m;
  };
  const box = (w, h, d, c, x, y, z, o) => add(new T.BoxGeometry(w, h, d), c, x, y, z, o);
  scene.background = new T.Color('#c9d6d8');
  scene.fog = new T.Fog('#c9d6d8', 17, 40);
  W.gc = new T.PerspectiveCamera(32, 1, 0.1, 120);
  // Lights: soft sky light, one lamp with shadows, a warm rim from the back
  scene.add(new T.HemisphereLight('#ffffff', '#9fb3b7', 0.56));
  const lamp = new T.DirectionalLight('#fff6ea', 0.56);
  lamp.position.set(4, 9, 5);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(1024, 1024);
  Object.assign(lamp.shadow.camera, {left: -5, right: 5, top: 5, bottom: -5});
  lamp.shadow.radius = 5;
  lamp.shadow.bias = -0.002;
  scene.add(lamp);
  const rim = new T.PointLight('#ffe9d2', 0.1, 0, 0);
  rim.position.set(-6, 3, -9);
  scene.add(rim);
  // Floor tiles
  const tiles = canvasTex(1024, 1024, (g, w) => {
    g.fillStyle = '#b4c3c6';
    g.fillRect(0, 0, w, w);
    g.strokeStyle = '#a1b2b6';
    g.lineWidth = 3;
    for (let i = 0; i <= 8; i++) {
      g.beginPath();
      g.moveTo(i * 128, 0);
      g.lineTo(i * 128, w);
      g.moveTo(0, i * 128);
      g.lineTo(w, i * 128);
      g.stroke();
    }
  });
  tiles.wrapS = T.RepeatWrapping;
  tiles.wrapT = T.RepeatWrapping;
  tiles.repeat.set(3, 3);
  const floor = add(new T.PlaneGeometry(44, 44), lit('#ffffff', {map: tiles, roughness: 0.6}));
  floor.rotation.x = -Math.PI / 2;
  // The round stand, with its yellow light ring and marks
  add(new T.CylinderGeometry(2.7, 2.82, 0.16, 72), '#eef3f3', 0, 0.08);
  add(new T.CylinderGeometry(2.35, 2.35, 0.03, 72), '#0b3238', 0, 0.17, 0, {roughness: 0.4});
  const ring = add(new T.TorusGeometry(2.52, 0.03, 10, 90), flat('#ffd35c'), 0, 0.17);
  ring.rotation.x = Math.PI / 2;
  for (let i = 0; i < 24; i++) {
    const a = i * 0.2618;
    const mark = box(0.03, 0.012, i % 6 ? 0.12 : 0.3, flat(i % 6 ? '#8fdcf5' : '#f3f6f6'), Math.sin(a) * 2.12, 0.19, Math.cos(a) * 2.12);
    mark.rotation.y = a;
  }
  for (let i = 0; i < 5; i++) {
    const a = i * 1.2566 + 0.5;
    const stripe = box(0.24, 0.012, 1.1, '#e9b93f', Math.sin(a) * 3.7, 0.012, Math.cos(a) * 3.7);
    stripe.rotation.y = a;
  }
  // Back wall: a big bay open on the star and a ringed planet
  const sky = canvasTex(1024, 512, (g, w, h) => {
    const l = g.createLinearGradient(0, 0, w, h);
    l.addColorStop(0, '#021014');
    l.addColorStop(1, '#07343d');
    g.fillStyle = l;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) {
      g.fillStyle = i % 9 ? '#cfeaea' : '#ffd9c8';
      const s = i % 17 ? 1.4 : 3;
      g.fillRect(i * 397 % w, i * 211 % h, s, s);
    }
    let q = g.createRadialGradient(230, 170, 4, 230, 170, 120);
    q.addColorStop(0, '#ffffff');
    q.addColorStop(0.1, '#fff0d8');
    q.addColorStop(0.18, '#ffd9a866');
    q.addColorStop(1, '#ffd9a800');
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
    q = g.createLinearGradient(700, 200, 960, 420);
    q.addColorStop(0, '#e6b3c8');
    q.addColorStop(1, '#5a3450');
    g.fillStyle = q;
    g.beginPath();
    g.arc(820, 330, 120, 0, 7);
    g.fill();
    g.strokeStyle = '#f0cad8';
    g.lineWidth = 9;
    g.beginPath();
    g.ellipse(820, 330, 200, 34, -0.3, 0, 7);
    g.stroke();
  });
  add(new T.PlaneGeometry(17, 7), flat('#ffffff', {map: sky, fog: false}), 0, 4.3, -11.9);
  for (const [w, h, x, y] of [[23, 1.1, 0, 0.55], [23, 3, 0, 9.2], [3.4, 8, -9.9, 4.4], [3.4, 8, 9.9, 4.4], [0.35, 7, -2.9, 4.3], [0.35, 7, 2.9, 4.3]]) box(w, h, 0.7, '#e3eaeb', x, y, -11.6);
  box(17, 0.12, 0.2, flat('#ffd35c'), 0, 1.13, -11.2);
  // Side walls with pillars and lights
  for (const s of [-1, 1]) {
    box(0.6, 11, 26, '#d7e0e2', s * 11.5, 5, 0);
    for (let i = 0; i < 5; i++) {
      box(0.5, 9, 0.7, '#eef3f3', s * 11.1, 4.5, -9 + i * 4.4);
      box(0.12, 6, 0.12, flat('#ffffff'), s * 10.75, 4.4, -7 + i * 4.4);
    }
  }
  // The hangar door behind the camera, and the ceiling lights
  box(23, 11, 0.6, '#d7e0e2', 0, 5, 12.4);
  for (let i = 0; i < 6; i++) box(13, 0.07, 0.2, '#8ea4a9', 0, 0.9 + i * 1.3, 12.05);
  for (const s of [-1, 1]) box(0.5, 8, 0.5, '#ffd35c', s * 6.8, 4, 12);
  for (let i = 0; i < 4; i++) box(9, 0.12, 0.35, flat('#ffffff'), 0, 8.4, -7 + i * 3.6);
  W.arms = [-1.3, -2.8].map(angle => robotArm(scene, angle));
  // Crates
  for (const [x, y, z, s, c] of [[-6.9, 0.55, 2.2, 1.1, '#ff6f59'], [-7.2, 1.45, 2.0, 0.7, '#e3eaeb'], [-7.9, 0.5, 0.6, 1, '#1f7f86'], [7.2, 0.5, -4, 1, '#ffd35c'], [8.2, 0.6, -2.8, 1.2, '#e3eaeb']]) {
    const crate = box(s * 1.3, s, s, c, x, y, z);
    crate.castShadow = true;
    crate.rotation.y = x * 0.13;
    box(s * 1.32, s * 0.12, s * 1.02, '#0b3238', x, y, z).rotation.y = x * 0.13;
  }
  W.mech = mechanic();
  scene.add(W.mech);
  W.stand = new T.Group();
  W.stand.position.y = 1.35;
  scene.add(W.stand);
  W.parked = new T.Group();
  scene.add(W.parked);
}

// A robot arm. Returns its elbow, which moves slowly
function robotArm(scene, angle) {
  const s = -1;
  const base = new T.Group();
  base.position.set(Math.sin(angle) * 4.7, 0, Math.cos(angle) * 4.7);
  base.rotation.y = Math.atan2(Math.cos(angle), -Math.sin(angle));
  const add = (parent, g, c, x, y, z) => {
    const m = mesh(g, lit(c, {roughness: 0.45}), x, y, z);
    m.castShadow = true;
    parent.add(m);
    return m;
  };
  add(base, new T.CylinderGeometry(0.5, 0.62, 0.5, 26), '#0b3238', 0, 0.25, 0);
  add(base, new T.BoxGeometry(0.42, 1.9, 0.42), '#f3f6f6', 0, 1.3, 0);
  const elbow = new T.Group();
  elbow.position.y = 2.3;
  add(elbow, new T.SphereGeometry(0.34, 22, 16), '#ffd35c', 0, 0, 0);
  add(elbow, new T.BoxGeometry(1.7, 0.28, 0.28), '#f3f6f6', -s * 0.95, 0.08, 0);
  add(elbow, new T.SphereGeometry(0.2, 18, 14), '#ffd35c', -s * 1.85, 0.08, 0);
  add(elbow, new T.CylinderGeometry(0.06, 0.1, 0.55, 14), '#0b3238', -s * 1.85, -0.28, 0);
  base.add(elbow);
  scene.add(base);
  return elbow;
}

// The mechanic in a coral suit, holding a tablet
function mechanic() {
  const H = new T.Group();
  const add = (g, c, x, y, z) => {
    const m = mesh(g, lit(c, {roughness: 0.7}), x, y, z);
    m.castShadow = true;
    H.add(m);
    return m;
  };
  add(new T.CapsuleGeometry(0.2, 0.42, 6, 16), '#ff6f59', 0, 1.14, 0).scale.z = 0.8;
  for (const s of [-1, 1]) {
    add(new T.CapsuleGeometry(0.085, 0.55, 5, 12), '#ff6f59', s * 0.11, 0.46, 0);
    add(new T.BoxGeometry(0.15, 0.12, 0.3), '#0b3238', s * 0.11, 0.07, 0.05);
  }
  const leftArm = add(new T.CapsuleGeometry(0.065, 0.42, 5, 12), '#ff6f59', -0.27, 1.12, 0.05);
  leftArm.rotation.z = -0.2;
  const rightArm = add(new T.CapsuleGeometry(0.065, 0.34, 5, 12), '#ff6f59', 0.24, 1.16, 0.18);
  rightArm.rotation.x = -1.2;
  add(new T.BoxGeometry(0.24, 0.32, 0.025), '#0b3238', 0.13, 1.28, 0.4).rotation.x = -0.5;
  W.mechHead = add(new T.SphereGeometry(0.155, 22, 18), '#c68a63', 0, 1.67, 0);
  add(new T.SphereGeometry(0.172, 22, 14, 0, 6.2832, 0, 1.5), '#f3f6f6', 0, 1.7, -0.01);
  add(new T.BoxGeometry(0.34, 0.07, 0.03), '#ffd35c', 0, 1.2, 0.165);
  H.position.set(-3.3, 0, -1.7);
  H.rotation.y = 1.1;
  H.scale.setScalar(1.05);
  return H;
}

export function renderGarage(now, dt) {
  const w = innerWidth;
  const h = innerHeight;
  const size = [w, h].join();
  if (!W.gs) buildHangar();
  const s = R.S.ships[garage.ship];
  if (view.size !== size) {
    view.size = size;
    W.r.setPixelRatio(Math.min(2, devicePixelRatio || 1));
    W.r.setSize(w, h, false);
    $('view').style.height = h + 'px';
    W.gc.aspect = w / h;
  }
  W.r.shadowMap.enabled = true;
  W.r.shadowMap.type = T.PCFSoftShadowMap;
  // The ship on the stand, rebuilt only when its look changes
  const mods = previewMods(s);
  const key = s.id + modKey(s, mods) + s.st;
  if (view.key !== key) {
    const sameShip = view.key !== null && view.keyShip === s.id;
    view.key = key;
    view.keyShip = s.id;
    wipe(W.stand);
    const m = shipModel(mods, shipColour(s));
    m.scale.setScalar(2.9);
    m.traverse(o => {
      if (!o.isMesh) return;
      // A lost ship is a wireframe, a ship away is a faint hologram
      if (s.st === 'lost') o.material = flat('#1f6f74', {wireframe: true});
      if (s.st === 'out') {
        o.material = flat('#2f8f94', {transparent: true, opacity: 0.24, depthWrite: false});
        o.castShadow = false;
      }
    });
    W.stand.add(m);
    view.pop = sameShip ? 0 : 1;
    view.part = m.userData.part[garage.cat];
  }
  // The other docked ships, parked at the back
  const parked = R.S.ships.filter(x => x.by === s.by && x !== s && x.st === 'dock');
  const parkedKey = parked.map(x => x.id + modKey(x)).join();
  if (view.parkedKey !== parkedKey) {
    view.parkedKey = parkedKey;
    wipe(W.parked);
    parked.forEach((x, i) => {
      const m = shipModel(x.mods, shipColour(x));
      m.scale.setScalar(2.3);
      m.position.set(i ? 6.4 : -6.2, 1, -6.6);
      m.rotation.y = i ? -0.7 : 0.8;
      W.parked.add(m);
    });
  }
  const e = calm ? 1 : Math.min(1, dt * 5);
  if (view.part) {
    view.pop = calm ? 1 : Math.min(1, view.pop + dt * 4);
    const q = view.pop;
    view.part.scale.setScalar(q >= 1 ? 1 : 0.6 + 0.4 * q + Math.sin(q * 3.14) * 0.16);
  }
  if (!view.drag && view.turn) {
    const d = Math.atan2(Math.sin(view.goYaw - view.yaw), Math.cos(view.goYaw - view.yaw));
    view.yaw += d * e * 0.7;
    view.pitch += (view.goPitch - view.pitch) * e * 0.7;
  }
  if (!calm) {
    W.stand.position.y = 1.35 + Math.sin(now / 900) * 0.035;
    W.arms.forEach((a, i) => {
      a.rotation.y = Math.sin(now / 1700 + i * 2) * 0.16;
      a.rotation.z = Math.sin(now / 2300 + i) * 0.05;
    });
    W.mechHead.rotation.y = Math.sin(now / 1300) * 0.3;
  }
  // Frame the ship in the space left free by the panels
  const wide = w >= 760;
  const stats = $('gStats');
  const left = wide ? stats.offsetWidth + 30 : 0;
  const top = wide ? 60 : stats.offsetTop + stats.offsetHeight;
  const bottom = h - $('gBot').offsetTop - 10;
  const freeW = w - left;
  const freeH = Math.max(120, h - top - bottom);
  const d = 2.05 / (Math.tan(0.279) * Math.min(1, freeW / h / 1.0, freeH / h * 1.12));
  const D = Math.min(30, d) * view.zoom;
  const c = W.gc;
  c.position.set(Math.sin(view.yaw) * Math.cos(view.pitch) * D, 1.25 + Math.sin(view.pitch) * D, Math.cos(view.yaw) * Math.cos(view.pitch) * D);
  // Never go through the walls
  c.position.x = Math.max(-10.4, Math.min(10.4, c.position.x));
  c.position.z = Math.max(-10.6, c.position.z);
  c.lookAt(0, 1.2, 0);
  c.setViewOffset(w, h, -left / 2, (bottom - top) / 2, w, h);
  W.r.render(W.gs, c);
}

// Drag to turn around the ship, wheel to zoom
export function bindHangar() {
  const stage = $('gStage');
  let from = null;
  stage.onpointerdown = e => {
    stage.setPointerCapture(e.pointerId);
    from = [e.clientX, e.clientY];
    view.drag = true;
    view.turn = false;
  };
  stage.onpointermove = e => {
    if (!from) return;
    view.yaw -= (e.clientX - from[0]) * 0.008;
    view.pitch = Math.max(0.02, Math.min(1.1, view.pitch + (e.clientY - from[1]) * 0.005));
    from = [e.clientX, e.clientY];
  };
  stage.onpointerup = () => {
    from = null;
    view.drag = false;
  };
  stage.onpointercancel = stage.onpointerup;
  stage.onwheel = e => {
    e.preventDefault();
    view.zoom = Math.max(0.6, Math.min(1.5, view.zoom * (e.deltaY > 0 ? 1.07 : 0.94)));
  };
}
