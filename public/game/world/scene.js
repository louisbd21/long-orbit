/* The map seen through the window: renderer, sky, hex tiles, borders and the station.
   Built once. syncWorld() then recolours it to match S. */
import * as R from '../../rules.js';
import { me } from '../session.js';
import { T, W, canvasTex, glow, lit, flat, mesh, RIM_VERTEX } from './kit.js';
import { V } from './camera.js';

export function buildWorld(canvas) {
  W.r = new T.WebGLRenderer({canvas, antialias: true});
  W.scene = new T.Scene();
  W.cam = new T.PerspectiveCamera(46, 1, 0.1, 420);
  for (const k of ['models', 'ships', 'raid', 'aim', 'plan', 'probes', 'labels', 'reach']) {
    W[k] = new T.Group();
    W.scene.add(W[k]);
  }
  V.az = R.MID[me()];
  W.scene.add(new T.AmbientLight('#9fc9cc', 0.4));
  // A far sun, on the captain's left
  const a = R.MID[me()];
  const sun = new T.DirectionalLight('#ffe9d2', 0.88);
  sun.position.set(Math.sin(a) - Math.cos(a) * 0.45, 0.85, -Math.cos(a) - Math.sin(a) * 0.45);
  W.scene.add(sun);
  // A light that follows the camera. Brighter on the living planet at the end
  W.key = new T.DirectionalLight('#ffffff', 0.12);
  W.scene.add(W.key);
  buildSky();
  buildTiles();
  buildStation();
}

function buildSky() {
  // Always the same clouds and stars: a fixed number sequence, never the game's dice
  let k = 7;
  const next = () => (k = k * 16807 % 2147483647) / 2147483647;
  const sky = canvasTex(2048, 1024, (g, w, h) => {
    const l = g.createLinearGradient(0, 0, 0, h);
    l.addColorStop(0, '#021014');
    l.addColorStop(0.5, '#04222a');
    l.addColorStop(1, '#021014');
    g.fillStyle = l;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 46; i++) {
      const x = next() * w;
      const y = h * (0.35 + next() * 0.6);
      const r = 90 + next() * 240;
      const c = ['#1f7f86', '#0f5a63', '#c96a5c', '#125c66'][i % 4];
      // Drawn three times, so the seam where the picture wraps around does not show
      for (const dx of [-w, 0, w]) {
        const q = g.createRadialGradient(x + dx, y, 0, x + dx, y, r);
        q.addColorStop(0, c + (i % 4 === 2 ? '1f' : '1c'));
        q.addColorStop(1, c + '00');
        g.fillStyle = q;
        g.fillRect(x + dx - r, y - r, r * 2, r * 2);
      }
    }
  });
  W.sky = mesh(new T.SphereGeometry(200, 40, 24), flat('#ffffff', {map: sky, side: T.BackSide, depthWrite: false}));
  W.scene.add(W.sky);
  for (const [n, size, color] of [[1500, 1.3, '#a9d6d6'], [260, 2.4, '#fff1e6']]) {
    const p = [];
    for (let i = 0; i < n; i++) {
      const u = next() * 6.2832;
      const y = next() * 2 - 1;
      const q = Math.sqrt(1 - y * y);
      p.push(Math.cos(u) * q * 180, y * 180, Math.sin(u) * q * 180);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    const material = new T.PointsMaterial({color, size: size * Math.min(2, devicePixelRatio || 1), sizeAttenuation: false});
    W.sky.add(new T.Points(g, material));
  }
}

// The holographic map: a plate and an outline per hex
function buildTiles() {
  const glowing = {transparent: true, blending: T.AdditiveBlending, depthWrite: false};
  const n = R.S.cells.length;
  const m = new T.Matrix4();
  const plate = new T.CircleGeometry(0.93, 6, Math.PI / 6);
  const edge = new T.RingGeometry(0.89, 0.94, 6, 1, Math.PI / 6);
  plate.rotateX(-Math.PI / 2);
  edge.rotateX(-Math.PI / 2);
  // One instanced mesh for all the hexes: one draw call instead of 540
  W.tiles = new T.InstancedMesh(plate, flat('#ffffff', glowing), n);
  W.edges = new T.InstancedMesh(edge, flat('#ffffff', glowing), n);
  R.S.cells.forEach((c, i) => {
    const [x, z] = R.pos(c);
    m.makeTranslation(x, 0, z);
    W.tiles.setMatrixAt(i, m);
    m.makeTranslation(x, 0.012, z);
    W.edges.setMatrixAt(i, m);
  });
  W.tiles.frustumCulled = false;
  W.edges.frustumCulled = false;
  W.scene.add(W.tiles, W.edges);
  R.CREW.forEach((crew, i) => W.scene.add(border(R.S.cells.filter(c => c.by === i), crew.color, 0.05, 0.82)));
  // The spinning ring around the chosen hex
  W.pick = new T.Group();
  const r1 = mesh(new T.RingGeometry(0.98, 1.06, 6, 1, Math.PI / 6), flat('#ffffff', {side: T.DoubleSide}));
  const r2 = mesh(new T.RingGeometry(1.2, 1.23, 48, 1, 0.3, 1.6), flat('#d9f4f2', {side: T.DoubleSide}));
  const r3 = r2.clone();
  r3.rotation.z = Math.PI;
  W.pickSpin = new T.Group();
  W.pickSpin.add(r2, r3);
  W.pick.add(r1, W.pickSpin);
  W.pick.rotation.x = -Math.PI / 2;
  W.scene.add(W.pick);
}

// A glowing outline around a group of hexes. only: draw an edge only towards these neighbours
export function border(cells, color, size, r, y = 0.02, only) {
  const inside = new Set(cells.map(c => c.id));
  const pieces = [];
  cells.forEach(c => {
    const [x, z] = R.pos(c);
    R.DIRS.forEach(([dq, dr], k) => {
      const nb = R.NEAR[c.id].find(i => R.S.cells[i].q === c.q + dq && R.S.cells[i].r === c.r + dr);
      if (nb !== undefined && inside.has(nb)) return;
      if (only && !only(R.S.cells[nb])) return;
      const a = k * Math.PI / 3;
      pieces.push([x + Math.cos(a) * r, z + Math.sin(a) * r, -a]);
    });
  });
  const im = new T.InstancedMesh(new T.BoxGeometry(size, size, 0.98), flat(color), pieces.length);
  const o = new T.Object3D();
  pieces.forEach(([x, z, a], i) => {
    o.position.set(x, y, z);
    o.rotation.y = a;
    o.updateMatrix();
    im.setMatrixAt(i, o.matrix);
  });
  im.frustumCulled = false;
  return im;
}

// The docking station: a hub, three docks, solar panels
function buildStation() {
  const St = new T.Group();
  W.station = St;
  W.scene.add(St);
  const white = lit('#f3f6f6', {roughness: 0.4});
  const grey = lit('#8ea4a9', {roughness: 0.5, metalness: 0.3});
  const dark = lit('#12343b', {roughness: 0.4});
  const lamp = flat('#ffe7b0');
  const blue = flat('#8fdcf5');
  const red = flat('#ff6f59');
  const add = (parent, g, m, x, y, z) => {
    const o = mesh(g, m, x, y, z);
    parent.add(o);
    return o;
  };
  const cyl = (parent, r1, r2, h, m, y, n = 36) => add(parent, new T.CylinderGeometry(r1, r2, h, n), m, 0, y, 0);
  // Hub and control tower
  cyl(St, 0.1, 0.34, 0.5, grey, -0.5);
  cyl(St, 0.72, 0.5, 0.26, white, -0.14);
  cyl(St, 0.8, 0.8, 0.12, dark, 0.05);
  cyl(St, 0.62, 0.8, 0.22, white, 0.22);
  cyl(St, 0.36, 0.44, 0.34, white, 0.5);
  cyl(St, 0.4, 0.4, 0.1, dark, 0.7);
  cyl(St, 0.22, 0.4, 0.14, white, 0.82);
  cyl(St, 0.015, 0.025, 0.55, grey, 1.16, 8);
  add(St, new T.SphereGeometry(0.04, 10, 8), red, 0, 1.45, 0);
  W.beacon = glow('#ff6f59', 0.55, 0.9);
  W.beacon.position.y = 1.45;
  St.add(W.beacon);
  for (let i = 0; i < 26; i++) {
    const a = i / 26 * 6.2832;
    add(St, new T.BoxGeometry(0.02, 0.05, 0.075), i % 4 ? lamp : blue, Math.cos(a) * 0.8, 0.05, Math.sin(a) * 0.8).rotation.y = -a;
    if (i % 2) add(St, new T.BoxGeometry(0.02, 0.045, 0.06), lamp, Math.cos(a) * 0.4, 0.7, Math.sin(a) * 0.4).rotation.y = -a;
  }
  W.radar = new T.Group();
  W.radar.position.set(0, 0.96, 0);
  const dish = add(W.radar, new T.SphereGeometry(0.17, 20, 10, 0, 6.2832, 0, 0.9), lit('#f3f6f6', {side: T.DoubleSide}), 0.1, 0.1, 0);
  dish.rotation.z = 1.9;
  St.add(W.radar);
  // Three docks, one per commander, with clamps and lights in their colour
  R.MID.forEach((a, i) => {
    const q = new T.Group();
    const color = lit(R.CREW[i].color, {emissive: R.CREW[i].color, emissiveIntensity: 0.3});
    const box = (w, h, d, m, x, y, z) => add(q, new T.BoxGeometry(w, h, d), m, x, y, z);
    q.rotation.y = -a;
    box(1.75, 0.13, 0.3, white, 1.5, 0.05, 0);
    box(1.6, 0.035, 0.06, color, 1.55, 0.13, 0);
    box(1.7, 0.06, 0.2, dark, 1.5, -0.04, 0);
    box(0.2, 0.24, 0.56, white, 2.42, 0.06, 0);
    box(0.03, 0.12, 0.4, color, 2.53, 0.07, 0);
    for (const x of [1.22, 1.95]) {
      for (const s of [-1, 1]) {
        box(0.09, 0.05, 0.34, grey, x, 0.04, s * 0.3);
        box(0.22, 0.09, 0.05, white, x, 0.04, s * 0.48);
      }
    }
    for (let k = 0; k < 6; k++) {
      for (const s of [-1, 1]) add(q, new T.SphereGeometry(0.018, 6, 6), k % 2 ? lamp : blue, 0.95 + k * 0.29, 0.13, s * 0.13);
    }
    St.add(q);
  });
  // Between the docks: arms, tanks and solar panels
  const cells = canvasTex(128, 64, (g, w, h) => {
    g.fillStyle = '#123c66';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#1d5a8f';
    for (let x = 0; x < 8; x++) {
      for (let y = 0; y < 4; y++) g.fillRect(x * 16 + 1, y * 16 + 1, 14, 14);
    }
  });
  const solar = lit('#ffffff', {map: cells, roughness: 0.3, metalness: 0.2});
  R.MID.forEach(m => {
    const q = new T.Group();
    q.rotation.y = -(m + Math.PI / 3);
    add(q, new T.BoxGeometry(1.7, 0.06, 0.07), grey, 1.5, 0.12, 0);
    for (const x of [1.35, 2.02]) {
      for (const s of [-1, 1]) {
        const p = add(q, new T.BoxGeometry(0.56, 0.025, 0.72), solar, x, 0.14, s * 0.46);
        p.rotation.x = s * -0.1;
      }
    }
    for (const s of [-1, 1]) {
      const tank = add(q, new T.CapsuleGeometry(0.11, 0.2, 5, 14), white, 0.88, 0.18, s * 0.24);
      tank.rotation.z = Math.PI / 2;
    }
    St.add(q);
  });
  for (let i = 0; i < 3; i++) {
    const t = add(St, new T.TorusGeometry(1.08, 0.045, 10, 40, 1.3), white, 0, 0.05, 0);
    t.rotation.set(Math.PI / 2, 0, R.MID[i] + 0.4);
  }
  // The shield bubble, seen only while the shields are up
  const shieldMat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: {c: {value: new T.Color('#8fdcf5')}},
    vertexShader: RIM_VERTEX,
    fragmentShader: 'uniform vec3 c;varying float f;void main(){gl_FragColor=vec4(c,.08+.9*pow(f,2.2));}'
  });
  W.shield = mesh(new T.SphereGeometry(2.75, 40, 24), shieldMat, 0, 0.3);
  W.shield.visible = false;
  W.scene.add(W.shield);
}
