/* The captain's view: at the seat, flying along with a ship, or above the whole system. */
import * as R from '../../rules.js';
import { me } from '../session.js';
import { $ } from '../dom.js';
import { T, W, calm } from './kit.js';
import { shipPos } from './sync.js';
import { drawHull } from './hull.js';

// Where the captain looks. az: angle, fwd: how far forward, goOver: 1 = whole system.
// mx, my: mouse position, px, py: the same, smoothed. shake: the view trembles after a hit.
export const V = {az: 0, goAz: null, fwd: 9, zoom: 1, over: 0, goOver: 0, follow: null, x: 0, z: 0, d: 20, p: 0.8, mx: 0, my: 0, px: 0, py: 0, shake: 0};

const mix = (a, b, k) => a + (b - a) * k;

// Puts the camera at distance d and pitch p from the point (x, z), looking along az
export function place(x, z, d, p, az) {
  const c = W.cam;
  c.position.set(x - Math.cos(az) * Math.cos(p) * d, Math.sin(p) * d, z - Math.sin(az) * Math.cos(p) * d);
  c.lookAt(x, 0, z);
  c.updateMatrixWorld();
}

// Searches the seat that frames your sector up to a bit beyond the longest range,
// with the station still visible at the bottom of the window
function seat(widthLimit, K) {
  const v = new T.Vector3();
  const a = R.MID[me()];
  const project = (f, l = 0) => v.set(Math.cos(a) * f - Math.sin(a) * l, 0, Math.sin(a) * f + Math.cos(a) * l).project(W.cam);
  const at = (f, d, p) => place(Math.cos(a) * f, Math.sin(a) * f, d, p, a);
  let bestError = 9;
  for (const xk of [1, 0.9, 0.8, 0.7, 0.62]) {
    if (bestError < 0.06) break;
    for (let p = 0.5; p <= 1.02; p += 0.04) {
      for (let d = 7; d < 70; d += 0.5) {
        let lo = -6;
        let hi = 24;
        for (let i = 0; i < 12; i++) {
          const f = (lo + hi) / 2;
          at(f, d, p);
          if (project(K * 1.75).y > 0.74) lo = f;
          else hi = f;
        }
        if (Math.abs(project(K * 0.866, K * 1.55).x) > widthLimit * xk) continue;
        const error = Math.abs(project(-0.3).y + 0.66);
        if (error < bestError) {
          bestError = error;
          W.seat = d;
          W.pitch = p;
          W.fwd = lo;
        }
        break;
      }
    }
  }
  V.fwd = W.fwd;
}

export function camera(dt) {
  const view = $('view');
  const w = innerWidth;
  const dh = $('dash').offsetHeight;
  const h = Math.max(120, innerHeight - dh + 26);
  const key = [w, h].join();
  // The window changed size: new seat, new whole-system distance, new hull
  if (W.size !== key) {
    const first = !W.w;
    W.size = key;
    W.w = w;
    W.h = h;
    W.r.setPixelRatio(Math.min(2, devicePixelRatio || 1));
    W.r.setSize(w, h, false);
    view.style.height = h + 'px';
    W.cam.aspect = w / h;
    W.cam.updateProjectionMatrix();
    seat(w / h < 0.95 ? 2.1 : 1.3, Math.min(R.CONFIG.radius, 2 + W.top + 0.6));
    const v = new T.Vector3();
    const edge = R.CONFIG.radius * Math.sqrt(3) + 1;
    for (W.far = 20; W.far < 120; W.far += 0.5) {
      place(0, 0, W.far, 1.05, V.az);
      const fits = [0, 1, 2, 3, 4, 5].every(i => {
        v.set(Math.cos(i * 1.047) * edge, 0, Math.sin(i * 1.047) * edge).project(W.cam);
        return Math.abs(v.x) < 0.95 && v.y < 0.8 && v.y > -0.92;
      });
      if (fits) break;
    }
    if (first) Object.assign(V, {x: Math.cos(V.az) * V.fwd, z: Math.sin(V.az) * V.fwd, d: W.seat, p: W.pitch});
    drawHull(w, innerHeight, dh);
  }
  const e = calm ? 1 : Math.min(1, dt * 6);
  const followed = V.follow !== null ? R.S.ships[V.follow] : null;
  let gx;
  let gz;
  let gd;
  let gp;
  if (R.S.over && R.S.over.won) {
    // The end: fly to the living planet
    const c = R.S.cells.find(c => c.kind === 'life');
    const [x, z] = R.pos(c);
    const a = Math.atan2(z, x);
    const q = Math.hypot(x, z) - 0.1;
    V.goAz = a;
    V.goOver = 0;
    W.key.intensity = 0.55;
    gx = Math.cos(a) * q;
    gz = Math.sin(a) * q;
    gd = 6.4;
    gp = 0.6;
  } else if (followed && followed.st === 'out') {
    const q = shipPos(followed);
    gx = q.x;
    gz = q.z;
    gd = 11 * V.zoom;
    gp = 0.6;
    V.goAz = Math.atan2(gz, gx);
  } else {
    if (followed) V.follow = null;
    gx = Math.cos(V.az) * V.fwd * (1 - V.goOver);
    gz = Math.sin(V.az) * V.fwd * (1 - V.goOver);
    gd = mix(W.seat, W.far, V.goOver) * V.zoom;
    gp = mix(W.pitch, 1.05, V.goOver);
  }
  if (V.goAz !== null) {
    const d = Math.atan2(Math.sin(V.goAz - V.az), Math.cos(V.goAz - V.az));
    V.az += d * e;
    if (Math.abs(d) < 0.004) {
      V.az = V.goAz;
      V.goAz = null;
    }
  }
  V.x = mix(V.x, gx, e);
  V.z = mix(V.z, gz, e);
  V.d = mix(V.d, gd, e);
  V.p = mix(V.p, gp, e);
  V.px = mix(V.px, V.mx, e);
  V.py = mix(V.py, V.my, e);
  V.shake = Math.max(0, V.shake - dt * 1.6);
  const jolt = calm ? 0 : V.shake * 0.02;
  place(V.x, V.z, V.d, V.p + V.py * 0.02, V.az + V.px * 0.03);
  if (jolt) {
    W.cam.rotation.z += Math.sin(performance.now() / 23) * jolt;
    W.cam.updateMatrixWorld();
  }
  // The hull moves a little against the mouse: the window feels deep
  const hx = (-V.px * 9).toFixed(1);
  const hy = (-V.py * 6 + Math.sin(performance.now() / 31) * jolt * 200).toFixed(1);
  $('hull').style.transform = calm ? '' : `translate(${hx}px,${hy}px)`;
  W.key.position.copy(W.cam.position);
}

// Back to the captain's seat, looking at your sector
export function seatBack() {
  V.follow = null;
  V.goOver = 0;
  V.zoom = 1;
  V.fwd = W.fwd;
  V.goAz = R.MID[me()];
}
