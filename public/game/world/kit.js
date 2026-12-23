/* Small Three.js helpers shared by the map and the garage. */
import * as R from '../../rules.js';

export const T = window.THREE;
export const W = {}; // the 3D objects kept from one frame to the next
export const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

// A texture painted with the 2D canvas
export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c);
  t.wrapS = T.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

function glowTex() {
  W.glow ??= canvasTex(64, 64, g => {
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, '#ffffffff');
    r.addColorStop(0.25, '#ffffff88');
    r.addColorStop(1, '#ffffff00');
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
  });
  return W.glow;
}

// A soft dot of light that always faces the camera
export function glow(color, size, opacity = 1) {
  const material = new T.SpriteMaterial({map: glowTex(), color, transparent: true, opacity, blending: T.AdditiveBlending, depthWrite: false});
  const s = new T.Sprite(material);
  s.scale.setScalar(size);
  return s;
}

// lit: reacts to the lights. flat: the same colour from every side
export const lit = (color, o) => new T.MeshStandardMaterial({color, roughness: 0.55, metalness: 0.1, ...o});
export const flat = (color, o) => new T.MeshBasicMaterial({color, ...o});

export function mesh(geometry, material, x = 0, y = 0, z = 0) {
  const o = new T.Mesh(geometry, material);
  o.position.set(x, y, z);
  return o;
}

// A hex, or a hex id, as a point in 3D
export function wp(c, y = 0.35) {
  const [x, z] = R.pos(typeof c === 'number' ? R.S.cells[c] : c);
  return new T.Vector3(x, y, z);
}

// Empties a group and frees the shapes it used. The shared rock shape is kept.
export function wipe(group) {
  for (const o of group.children.slice()) {
    group.remove(o);
    if (!o.traverse) continue;
    o.traverse(k => {
      if (k.geometry && k.geometry !== W.rocks && !k.isSprite) k.geometry.dispose();
    });
  }
}

// A smooth tube through some points: routes and beams
export function line(points, color, opacity = 1, radius = 0.035) {
  if (points.length < 2) return new T.Group();
  const curve = new T.CatmullRomCurve3(points, false, 'catmullrom', 0.12);
  const geometry = new T.TubeGeometry(curve, Math.min(240, points.length * 8), radius, 6);
  return mesh(geometry, flat(color, {transparent: true, opacity}));
}

// A floating text over a hex, for example a percentage. hot: in yellow
export function label(text, hot) {
  W.lab ??= {};
  const key = text + hot;
  W.lab[key] ??= canvasTex(160, 72, (g, w, h) => {
    g.font = '600 50px Saira, "Segoe UI", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineWidth = 10;
    g.strokeStyle = '#04191fdd';
    g.strokeText(text, w / 2, h / 2);
    g.fillStyle = hot ? '#ffd35c' : '#ffffff';
    g.fillText(text, w / 2, h / 2);
  });
  const s = new T.Sprite(new T.SpriteMaterial({map: W.lab[key], transparent: true, depthTest: false}));
  s.scale.set(1.5, 0.68, 1);
  s.renderOrder = 5;
  return s;
}

// Vertex shader of the glowing rims: atmospheres and the station shield
export const RIM_VERTEX = 'varying float f;void main(){vec4 p=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*normal);f=1.-abs(dot(n,normalize(-p.xyz)));gl_Position=projectionMatrix*p;}';
