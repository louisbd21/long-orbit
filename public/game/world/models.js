/* The 3D models: what stands on a hex, the ships, the comets. */
import * as R from '../../rules.js';
import { T, W, canvasTex, glow, lit, flat, mesh, RIM_VERTEX } from './kit.js';

const PALETTES = {
  gas: [['#f29a7c', '#ffd9b8', '#d9694f'], ['#cf87ab', '#ffd3df', '#a05a86'], ['#e8c274', '#fff1c9', '#c4894a'], ['#7fb9c9', '#d6f0f2', '#4b8ba3']],
  rock: [['#b3917e', '#8a6858', '#d9bba5'], ['#93a5b5', '#677b8c', '#c3d1db'], ['#c2745a', '#8e4c3b', '#e3a88b']]
};

// The thin glowing air around a planet
function atmosphere(radius, color) {
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: {c: {value: new T.Color(color)}},
    vertexShader: RIM_VERTEX,
    fragmentShader: 'uniform vec3 c;varying float f;void main(){gl_FragColor=vec4(c,.75*pow(f,2.6));}'
  });
  return mesh(new T.SphereGeometry(radius * 1.07, 56, 40), material);
}

function planet(c) {
  const kind = c.kind;
  const life = kind === 'life';
  const p = life ? ['#2f93c2', '#7ed957', '#4fae3e'] : PALETTES[kind][c.id % PALETTES[kind].length];
  // Each planet has its own fixed number sequence, so it always looks the same
  let k = c.id * 7919 + 11;
  const next = () => (k = k * 16807 % 2147483647) / 2147483647;
  // A soft blob: a continent, a cloud, a stain
  const blob = (g, w, x, y, r, color) => {
    g.fillStyle = color;
    for (const dx of [-w, 0, w]) {
      g.beginPath();
      for (let i = 0; i <= 14; i++) {
        const a = i / 14 * 6.2832;
        const q = r * (0.72 + 0.35 * Math.sin(a * 3 + x) * Math.cos(a * 2 + y));
        g.lineTo(x + dx + Math.cos(a) * q * 1.5, y + Math.sin(a) * q);
      }
      g.fill();
    }
  };
  const skin = canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = p[0];
    g.fillRect(0, 0, w, h);
    if (kind === 'gas') {
      // Wavy bands and one big storm
      for (let b = 0; b < 9; b++) {
        const y0 = h * (b + 0.2) / 9;
        const thick = h / 9 * (0.3 + next() * 0.5);
        const f = 1 + b % 3;
        g.fillStyle = p[1 + b % 2] + 'cc';
        g.beginPath();
        for (let x = 0; x <= w; x += 8) g.lineTo(x, y0 + Math.sin(x / w * 6.2832 * f + b) * 3);
        for (let x = w; x >= 0; x -= 8) g.lineTo(x, y0 + thick + Math.sin(x / w * 6.2832 * (f + 1) + b) * 3);
        g.fill();
      }
      g.fillStyle = p[2];
      g.beginPath();
      g.ellipse(w * 0.6, h * 0.62, 30, 13, 0, 0, 7);
      g.fill();
    } else if (life) {
      // Land, forests, clouds and ice caps
      for (let i = 0; i < 9; i++) blob(g, w, next() * w, h * (0.2 + next() * 0.6), 24 + next() * 30, p[1]);
      for (let i = 0; i < 12; i++) blob(g, w, next() * w, h * (0.25 + next() * 0.5), 7 + next() * 10, p[2]);
      g.fillStyle = '#ffffffd9';
      for (let i = 0; i < 16; i++) {
        g.beginPath();
        g.ellipse(next() * w, h * (0.15 + next() * 0.7), 26 + next() * 40, 4 + next() * 4, 0, 0, 7);
        g.fill();
      }
      g.fillRect(0, 0, w, 16);
      g.fillRect(0, h - 16, w, 16);
    } else {
      // Stains and craters
      for (let i = 0; i < 16; i++) blob(g, w, next() * w, next() * h, 10 + next() * 26, p[1 + i % 2] + '99');
      for (let i = 0; i < 14; i++) {
        const x = next() * w;
        const y = h * (0.15 + next() * 0.7);
        const r = 4 + next() * 9;
        g.fillStyle = p[1];
        g.beginPath();
        g.arc(x, y, r, 0, 7);
        g.fill();
        g.fillStyle = p[2];
        g.beginPath();
        g.arc(x + 2, y + 2, r * 0.7, 0, 7);
        g.fill();
      }
    }
  });
  const radius = life ? 0.8 : kind === 'gas' ? 0.82 : 0.52;
  const G = new T.Group();
  const ball = mesh(new T.SphereGeometry(radius, 56, 40), lit('#ffffff', {map: skin, roughness: 0.85}));
  ball.userData.spin = 0.18;
  // The axis leans away from the station
  const axis = new T.Group();
  const [ox, oz] = R.pos(c);
  const ol = Math.hypot(ox, oz) || 1;
  axis.quaternion.setFromAxisAngle(new T.Vector3(oz / ol, 0, -ox / ol), 0.6);
  axis.rotateZ(0.22);
  axis.add(ball);
  G.add(axis, atmosphere(radius, life ? '#bff0ff' : p[1]));
  G.position.y = radius + 0.3;
  G.userData.r = radius;
  if (kind === 'gas' && c.id % 2 && !c.harv) {
    const ring = mesh(new T.RingGeometry(radius * 1.3, radius * 1.75, 60), flat(p[1], {side: T.DoubleSide, transparent: true, opacity: 0.6}));
    ring.rotation.x = -Math.PI / 2;
    axis.add(ring);
  }
  return G;
}

// What stands on a hex: a planet, rocks, a wreck, a storm, a nest, a harvester
export function model(c) {
  const G = new T.Group();
  const white = lit('#f3f6f6');
  const add = (g, m, x, y, z) => {
    const o = mesh(g, typeof m === 'string' ? lit(m) : m, x, y, z);
    G.add(o);
    return o;
  };
  if (['gas', 'rock', 'life'].includes(c.kind)) G.add(planet(c));
  if (c.kind === 'life') {
    const g = glow('#a8f28a', 4, 0.5);
    g.position.y = 1;
    G.add(g);
  }
  if (c.kind === 'belt') {
    W.rocks ??= rocks();
    W.rockMat ??= lit('#cbb5a2', {flatShading: true});
    const o = add(W.rocks, W.rockMat, 0, 0, 0);
    o.rotation.y = c.id * 1.7;
    o.userData.spin = c.id % 2 ? 0.12 : -0.1;
  }
  if (c.kind === 'wreck') {
    const a = add(new T.CapsuleGeometry(0.14, 0.7, 4, 14), '#b9c6c8', -0.12, 0.5, 0);
    a.rotation.set(0.4, 0.3, 1.1);
    const b = add(new T.TorusGeometry(0.3, 0.05, 8, 24, 3.6), '#8fa3a7', 0.3, 0.45, 0.1);
    b.rotation.set(1, 0.6, 0);
    const l = glow('#ff6f59', 0.5);
    l.position.set(-0.3, 0.75, 0.1);
    G.add(l);
  }
  if (c.kind === 'storm') {
    for (let i = 0; i < 8; i++) {
      const s = glow(i % 3 ? '#7f97e0' : '#d8e2ff', 0.9 + i % 3 * 0.35, 0.5);
      s.position.set(Math.cos(i * 2.4) * 0.42, 0.4 + i % 3 * 0.16, Math.sin(i * 2.4) * 0.42);
      G.add(s);
    }
  }
  if (c.kind === 'nest') {
    for (let i = 0; i < 7; i++) {
      const a = i * 0.898;
      const o = add(new T.ConeGeometry(0.1, 0.85, 4), lit('#4a1820', {flatShading: true}), Math.cos(a) * 0.28, 0.45, Math.sin(a) * 0.28);
      o.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6);
    }
    const l = glow('#ff4a36', 1.3);
    l.position.y = 0.5;
    G.add(l);
  }
  if (c.harv) G.add(harvester(c, white));
  return G;
}

// A harvester: a white ring with yellow pods, turning around the site
function harvester(c, white) {
  const big = c.kind === 'gas';
  const radius = big ? 1.1 : c.kind === 'rock' ? 0.76 : 0.7;
  const H = new T.Group();
  const ring = mesh(new T.TorusGeometry(radius, 0.045, 10, 60), white);
  ring.rotation.x = Math.PI / 2;
  H.add(ring);
  for (let i = 0; i < 4; i++) {
    const a = i * 1.571;
    H.add(mesh(new T.CapsuleGeometry(0.075, 0.16, 4, 12), lit('#ffd35c', {emissive: '#ffd35c', emissiveIntensity: 0.45}), Math.cos(a) * radius, 0, Math.sin(a) * radius));
  }
  H.userData.spin = 0.9;
  H.position.y = big ? 1.12 : c.kind === 'rock' ? 0.82 : 0.5;
  const tilt = new T.Group();
  tilt.rotation.z = 0.16;
  tilt.add(H);
  return tilt;
}

// A simple ship: the bots' ships and the raiders (foe)
export function shipMesh(color, foe) {
  const G = new T.Group();
  const s = new T.Shape();
  s.moveTo(0, 0.32);
  s.lineTo(foe ? 0.62 : 0.5, foe ? 0.2 : -0.3);
  s.lineTo(foe ? 0.3 : 0.44, -0.42);
  s.lineTo(0, -0.24);
  s.lineTo(foe ? -0.3 : -0.44, -0.42);
  s.lineTo(foe ? -0.62 : -0.5, foe ? 0.2 : -0.3);
  s.closePath();
  const wings = mesh(new T.ExtrudeGeometry(s, {depth: 0.03, bevelEnabled: false}), lit(foe ? '#9c2c3a' : color, foe ? {emissive: '#7a1c28', emissiveIntensity: 0.5} : {}));
  wings.rotation.x = Math.PI / 2;
  const body = mesh(new T.SphereGeometry(0.15, 20, 14), lit(foe ? '#d5545c' : '#f7fafa'), 0, 0.03, 0);
  body.scale.set(1, 0.8, 3.6);
  const visor = mesh(new T.SphereGeometry(0.09, 14, 10), flat(foe ? '#ff4a36' : '#0b3238'), 0, 0.09, 0.24);
  visor.scale.z = 1.6;
  const engine = glow(foe ? '#ff4a36' : '#bdf3ff', 0.7);
  engine.position.z = -0.56;
  G.add(wings, body, visor, engine);
  return G;
}

// One shape for a whole asteroid field: fast even with a hundred fields
function rocks() {
  const p = [];
  const q = new T.Vector3();
  for (let i = 0; i < 11; i++) {
    const g = new T.DodecahedronGeometry(0.09 + i * 37 % 5 * 0.04, 0);
    const a = i * 2.4;
    const d = 0.14 + i * 0.062;
    const b = g.attributes.position;
    for (let k = 0; k < b.count; k++) {
      q.fromBufferAttribute(b, k);
      p.push(q.x + Math.cos(a) * d, q.y * 0.9 + 0.3 + i % 4 * 0.14, q.z + Math.sin(a) * d);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.computeVertexNormals();
  return g;
}

// An ice comet: a lumpy core, a glow and a long tail
export function cometMesh() {
  const G = new T.Group();
  const geo = new T.IcosahedronGeometry(0.42, 2);
  const p = geo.attributes.position;
  const v = new T.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const q = 0.86 + 0.2 * Math.sin(v.x * 11) * Math.cos(v.y * 9 + v.z * 7);
    p.setXYZ(i, v.x * q * 1.15, v.y * q, v.z * q);
  }
  geo.computeVertexNormals();
  const core = mesh(geo, lit('#dff3ff', {flatShading: true, roughness: 0.25, emissive: '#4c9fd0', emissiveIntensity: 0.35}));
  G.add(core, glow('#9fdcff', 3.4, 0.85), glow('#ffffff', 1.5, 0.7));
  G.userData.core = core;
  W.tailTex ??= canvasTex(8, 128, (g, w, h) => {
    const l = g.createLinearGradient(0, 0, 0, h);
    l.addColorStop(0, '#fff');
    l.addColorStop(0.35, '#777');
    l.addColorStop(1, '#000');
    g.fillStyle = l;
    g.fillRect(0, 0, w, h);
  });
  for (const [r, length, color, opacity] of [[0.36, 5.2, '#8fd4ff', 0.55], [0.17, 7, '#ffffff', 0.45]]) {
    const material = flat(color, {map: W.tailTex, transparent: true, opacity, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide});
    const tail = mesh(new T.CylinderGeometry(r, r * 2.2, length, 22, 1, true), material);
    tail.rotation.x = Math.PI / 2;
    tail.position.z = -length / 2;
    G.add(tail);
  }
  for (let i = 0; i < 12; i++) {
    const s = glow('#dff3ff', 0.16 + i % 3 * 0.07, 0.8);
    s.position.set(Math.sin(i * 2.4) * (0.2 + i * 0.03), Math.cos(i * 2.4) * (0.2 + i * 0.03), -0.7 - i * 0.36);
    G.add(s);
  }
  return G;
}

// The player's ship: every fitted part can be seen
export function shipModel(mods, paint) {
  const G = new T.Group();
  const white = lit('#f7fafa', {roughness: 0.32});
  const grey = lit('#8ea4a9', {roughness: 0.45, metalness: 0.4});
  const dark = lit('#12343b', {roughness: 0.35, metalness: 0.3});
  const color = lit(paint, {roughness: 0.35});
  const part = {};
  // Each piece belongs to a slot, so the garage can make a new part pop
  const on = (slot, g, m, x = 0, y = 0, z = 0) => {
    const o = mesh(g, m, x, y, z);
    o.castShadow = true;
    part[slot] ??= new T.Group();
    part[slot].add(o);
    return o;
  };
  // Body
  const profile = [[0.001, -0.5], [0.1, -0.5], [0.15, -0.34], [0.165, -0.02], [0.13, 0.26], [0.065, 0.47], [0.001, 0.58]].map(([x, y]) => new T.Vector2(x, y));
  const outline = new T.SplineCurve(profile).getPoints(26).map(p => new T.Vector2(Math.max(0.001, p.x), p.y));
  const hull = on('body', new T.LatheGeometry(outline, 30), white);
  hull.rotation.x = Math.PI / 2;
  hull.scale.z = 0.82;
  const glass = on('body', new T.SphereGeometry(0.1, 22, 16), lit('#0b3238', {roughness: 0.08, metalness: 0.5}), 0, 0.085, 0.2);
  glass.scale.set(0.8, 0.75, 1.75);
  const ring = on('body', new T.CylinderGeometry(0.168, 0.168, 0.05, 30, 1, true), color, 0, 0, -0.12);
  ring.rotation.x = Math.PI / 2;
  ring.scale.z = 0.84;
  const sh = new T.Shape();
  sh.moveTo(0.08, 0.16);
  sh.lineTo(0.52, -0.26);
  sh.lineTo(0.54, -0.42);
  sh.lineTo(0.1, -0.32);
  sh.closePath();
  const wing = new T.ExtrudeGeometry(sh, {depth: 0.022, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2});
  wing.rotateX(Math.PI / 2);
  for (const s of [1, -1]) {
    const w = on('body', wing, color, 0, 0.005, 0);
    w.scale.x = s;
    // A mirrored wing shows its back faces: draw both sides
    if (s < 0) w.material = lit(paint, {roughness: 0.35, side: T.DoubleSide});
    const tip = on('body', new T.BoxGeometry(0.02, 0.16, 0.18), white, s * 0.53, 0.05, -0.35);
    tip.rotation.x = -0.25;
    on('body', new T.BoxGeometry(0.2, 0.012, 0.05), white, s * 0.3, 0.012, -0.19).rotation.y = s * 0.76;
  }
  const cyl = (slot, r, length, m, x, y, z, r2 = r) => {
    const o = on(slot, new T.CylinderGeometry(r2, r, length, 22), m, x, y, z);
    o.rotation.x = Math.PI / 2;
    return o;
  };
  const flame = (x, y, z, r, c) => {
    const d = on('engine', new T.CircleGeometry(r, 20), flat(c), x, y, z);
    d.rotation.y = Math.PI;
    d.castShadow = false;
    const g = glow(c, r * 6.5, 0.85);
    g.position.set(x, y, z - 0.04);
    part.engine.add(g);
  };
  // Engines: one standard, two silent, three sprint
  if (mods.engine === 0) {
    cyl('engine', 0.09, 0.12, dark, 0, 0, -0.55, 0.075);
    flame(0, 0, -0.615, 0.07, '#bdf3ff');
  }
  if (mods.engine === 1) {
    for (const s of [-1, 1]) {
      cyl('engine', 0.075, 0.34, dark, s * 0.17, 0.05, -0.42, 0.06);
      const t = on('engine', new T.TorusGeometry(0.085, 0.014, 10, 26), flat('#8fdcf5'), s * 0.17, 0.05, -0.58);
      t.castShadow = false;
      flame(s * 0.17, 0.05, -0.596, 0.04, '#5fa9c4');
    }
  }
  if (mods.engine === 2) {
    for (const [x, y, r] of [[0, 0.1, 0.095], [-0.17, -0.02, 0.085], [0.17, -0.02, 0.085]]) {
      cyl('engine', r, 0.36, grey, x, y, -0.5, r * 0.62);
      cyl('engine', r * 1.06, 0.05, color, x, y, -0.6);
      flame(x, y, -0.685, r * 0.8, '#ffb36b');
    }
  }
  // Tanks: white capsules with a band of paint
  const cap = (r, length, x, y, z) => {
    const o = on('tank', new T.CapsuleGeometry(r, length, 6, 18), white, x, y, z);
    o.rotation.x = Math.PI / 2;
    cyl('tank', r * 1.03, 0.04, color, x, y, z);
  };
  if (mods.tank === 1) {
    for (const s of [-1, 1]) cap(0.05, 0.24, s * 0.25, -0.05, -0.16);
  }
  if (mods.tank >= 2) {
    for (const s of [-1, 1]) cap(0.075, 0.4, s * 0.26, -0.07, -0.14);
  }
  if (mods.tank === 3) {
    for (const s of [-1, 1]) {
      cap(0.06, 0.34, s * 0.43, -0.055, -0.26);
      cap(0.055, 0.3, s * 0.1, -0.17, -0.12);
    }
  }
  // Hull: side plates, or a shield ring
  if (mods.hull === 1) {
    for (const s of [-1, 1]) {
      const p = on('hull', new T.BoxGeometry(0.03, 0.12, 0.42), grey, s * 0.165, 0.0, 0.08);
      p.rotation.y = s * -0.14;
      const q = on('hull', new T.BoxGeometry(0.036, 0.03, 0.34), color, s * 0.17, 0.0, 0.08);
      q.rotation.y = s * -0.14;
    }
  }
  if (mods.hull === 2) {
    on('hull', new T.TorusGeometry(0.36, 0.022, 12, 60), grey, 0, 0, 0.12);
    const u = on('hull', new T.TorusGeometry(0.36, 0.011, 8, 60), flat('#8fdcf5'), 0, 0, 0.145);
    u.castShadow = false;
    for (let i = 0; i < 4; i++) {
      const a = i * 1.571 + 0.785;
      const b = on('hull', new T.BoxGeometry(0.02, 0.24, 0.05), grey, Math.cos(a) * 0.24, Math.sin(a) * 0.24, 0.12);
      b.rotation.z = a - Math.PI / 2;
    }
  }
  // Bay: grapple arms, scanner dish, or data vault
  if (mods.bay === 1) {
    for (const s of [-1, 1]) {
      const arm = on('bay', new T.BoxGeometry(0.035, 0.035, 0.36), grey, s * 0.1, -0.12, 0.42);
      arm.rotation.y = s * 0.16;
      for (const k of [-1, 1]) {
        const claw = on('bay', new T.ConeGeometry(0.02, 0.13, 6), lit('#ffd35c'), s * 0.13 + k * 0.025, -0.12, 0.64);
        claw.rotation.set(Math.PI / 2, 0, k * -0.35);
      }
      on('bay', new T.SphereGeometry(0.034, 12, 10), dark, s * 0.125, -0.12, 0.58);
    }
  }
  if (mods.bay === 2) {
    on('bay', new T.CylinderGeometry(0.02, 0.03, 0.14, 12), grey, 0, 0.19, -0.14);
    const dish = on('bay', new T.SphereGeometry(0.17, 26, 12, 0, 6.2832, 0, 0.95), lit('#f7fafa', {side: T.DoubleSide, roughness: 0.4}), 0, 0.42, -0.2);
    dish.rotation.x = Math.PI + 0.75;
    on('bay', new T.SphereGeometry(0.026, 12, 10), flat('#ff6f59'), 0, 0.335, -0.075);
  }
  if (mods.bay === 3) {
    on('bay', new T.BoxGeometry(0.17, 0.11, 0.26), dark, 0, 0.165, -0.2);
    on('bay', new T.BoxGeometry(0.18, 0.02, 0.2), color, 0, 0.21, -0.2);
    for (let i = 0; i < 3; i++) on('bay', new T.BoxGeometry(0.176, 0.016, 0.03), flat('#8fdcf5'), 0, 0.165, -0.28 + i * 0.075).castShadow = false;
  }
  Object.values(part).forEach(p => G.add(p));
  G.userData.part = part;
  return G;
}
