// Materials with procedural textures, and a builder that merges static geometry by material.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, hash } from './logic.js';

const cv = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export function canvasTex(w, h, draw, srgb = true) {
  const c = cv(w, h); draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}
// Tiling value noise, several octaves.
function noise(size, cells, oct, seed) {
  const out = new Float32Array(size * size); let amp = 1, tot = 0;
  for (let o = 0; o < oct; o++, cells *= 2, amp *= .55) {
    const g = new Float32Array(cells * cells); for (let i = 0; i < g.length; i++) g[i] = hash(i * 13 + seed * 977 + o * 31337);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const fx = x / size * cells, fy = y / size * cells, ix = fx | 0, iy = fy | 0; let u = fx - ix, v = fy - iy; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
      const a = g[iy * cells + ix], b = g[iy * cells + (ix + 1) % cells], c = g[((iy + 1) % cells) * cells + ix], d = g[((iy + 1) % cells) * cells + (ix + 1) % cells];
      out[y * size + x] += amp * (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v);
    }
    tot += amp;
  }
  for (let i = 0; i < out.length; i++) out[i] /= tot; return out;
}
/** fn(x,y,n) returns [r,g,b,height]; gives a colour map and a normal map. */
function surface(size, cells, oct, seed, fn, bump = 2) {
  const n = noise(size, cells, oct, seed), H = new Float32Array(size * size), c = cv(size), g = c.getContext('2d'), im = g.createImageData(size, size);
  for (let i = 0; i < H.length; i++) { const p = fn(i % size, i / size | 0, n[i], i); im.data.set([p[0], p[1], p[2], 255], i * 4); H[i] = p[3]; }
  g.putImageData(im, 0, 0);
  const c2 = cv(size), g2 = c2.getContext('2d'), nm = g2.createImageData(size, size), at = (x, y) => H[((y + size) % size) * size + (x + size) % size];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let dx = (at(x - 1, y) - at(x + 1, y)) * bump, dy = (at(x, y + 1) - at(x, y - 1)) * bump; const l = 1 / Math.hypot(dx, dy, 1);
    nm.data.set([(dx * l * .5 + .5) * 255, (dy * l * .5 + .5) * 255, (l * .5 + .5) * 255, 255], (y * size + x) * 4);
  }
  g2.putImageData(nm, 0, 0);
  const wrap = (cnv, s) => { const t = new THREE.CanvasTexture(cnv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (s) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return { map: wrap(c, true), normalMap: wrap(c2, false) };
}
const S = 256;
const tint = (r, g, b, k, h) => [r * k, g * k, b * k, h];

export const M = {};
export function makeMaterials() {
  // `size` = metres covered by one texture tile
  const std = (name, size, o) => { const m = new THREE.MeshStandardMaterial({ roughness: .85, ...o }); m.userData.size = size; m.name = name; return M[name] = m; };
  const plain = (name, color, rough = .7, metal = 0, o = {}) => std(name, 1, { color, roughness: rough, metalness: metal, ...o });
  std('asphalt', 4, { ...surface(512, 64, 3, 1, (x, y, n, i) => { const g = hash(i * 7) * 26, crack = Math.abs(n - .5) < .004 ? .7 : 1; return tint(74 + g, 75 + g, 79 + g, (.82 + n * .36) * crack, n * .5 + g / 40); }, 1.4), roughness: .92 });
  std('paving', 2.4, { ...surface(S, 8, 4, 2, (x, y, n) => { const q = S / 4, ed = Math.min(x % q, y % q); const t = hash((x / q | 0) * 7 + (y / q | 0) * 131); return tint(190, 182, 170, (.82 + n * .22 + t * .1) * (ed < 2 ? .62 : 1), ed < 2 ? 0 : .8 + n * .2); }, 2), roughness: .88 });
  std('kerb', 2, { ...surface(S, 32, 3, 3, (x, y, n) => tint(172, 170, 164, .8 + n * .35, n)), roughness: .9 });
  std('grass', 5, { ...surface(512, 24, 4, 4, (x, y, n, i) => { const k = .6 + n * .6 + hash(i * 3) * .28; return [84 * k + n * 24, 118 * k, 50 * k, k]; }, 2.4), roughness: 1 });
  std('sand', 5, { ...surface(S, 12, 5, 5, (x, y, n, i) => tint(226, 205, 165, .84 + n * .24 + hash(i) * .05, n + Math.sin(y / S * Math.PI * 16 + n * 6) * .12), 2.5), roughness: 1 });
  std('plaster', 3, { ...surface(S, 48, 3, 6, (x, y, n) => tint(255, 255, 255, .92 + n * .1, n), 1.2), roughness: .93 });
  for (const [k, c] of Object.entries({ cream: 0xf1e7d6, coral: 0xe2a48c, sage: 0xb3bf9f, sky: 0xa9c2cc, butter: 0xecd49a, white: 0xf4f2ec, brickish: 0xc08a72, inner: 0xefe9de, innerTeal: 0x7ea3a0, innerRose: 0xd9b9a8 })) { std('pl_' + k, 3, { map: M.plaster.map, normalMap: M.plaster.normalMap, color: c, roughness: .92 }); M['pl_' + k].normalScale.setScalar(k.startsWith('inner') ? .16 : .4); }
  const brick = surface(S, 16, 4, 7, (x, y, n) => { const row = y / 21.33 | 0, ox = (x + (row % 2) * 32) % S, e = Math.min(y % 21.33, ox % 64); if (e < 2.5) return tint(196, 186, 172, .85 + n * .2, 0); const t = hash(row * 17 + (ox / 64 | 0) * 5); return tint(176, 96, 70, .7 + t * .35 + n * .25, .8 + n * .3); }, 2.4);
  std('brick', 1.9, { ...brick, roughness: .93 });
  const tile = surface(S, 16, 3, 8, (x, y, n) => { const u = (x % 32) / 32, r = (y % 42.67) / 42.67, b = Math.sin(u * Math.PI); return tint(178, 84, 54, (.55 + b * .4) * (.75 + r * .25) * (.8 + n * .35), b + r * .6); }, 3);
  std('roof', 2.2, { ...tile, roughness: .85, side: THREE.DoubleSide });
  std('roofGrey', 2.2, { ...tile, color: 0x8f9aa0, roughness: .85, side: THREE.DoubleSide });
  const plank = (cr, cg, cb, sd) => surface(512, 8, 4, sd, (x, y, n) => { const w = 64, p = x / w | 0, yy = (y + hash(p) * 512) % 512, seg = yy / 256 | 0, e = Math.min(x % w, w - x % w, yy % 256); const gr = Math.sin((x + n * 60) * .45 + hash(p * 3 + seg) * 9) * .05; return tint(cr, cg, cb, (.8 + hash(p * 9 + seg * 5) * .28 + gr + n * .12) * (e < 1.3 ? .55 : 1), e < 1.3 ? 0 : .8 + gr); }, 1.5);
  std('oak', 1.8, { ...plank(188, 140, 94, 9), roughness: .55 });
  std('teak', 1.6, { ...plank(142, 88, 54, 10), roughness: .6 });
  std('deck', 1.6, { ...plank(172, 148, 120, 11), roughness: .85 });
  std('walnut', 1.4, { ...plank(104, 68, 46, 12), roughness: .5 });
  std('vinyl', 3, { ...surface(S, 40, 3, 21, (x, y, n, i) => tint(204, 218, 214, .93 + n * .07 + hash(i) * .03, n), .5), roughness: .35 });
  const sq = (c, g, n0) => surface(S, 12, 3, n0, (x, y, n) => { const e = Math.min(x % 128, y % 128); return tint(...(e < 2 ? g : c), .94 + n * .1, e < 2 ? 0 : 1); }, 1.6);
  std('shopTile', 1.6, { ...sq([226, 224, 216], [176, 172, 164], 13), roughness: .28 });
  std('bathTile', .6, { ...sq([196, 216, 214], [240, 240, 236], 14), roughness: .2 });
  std('fabric', .8, { ...surface(S, 64, 2, 15, (x, y, n) => { const w = ((x >> 1) + (y >> 1)) % 2; return tint(255, 255, 255, .84 + w * .1 + n * .1, w * .5 + n * .3); }, 1.2), roughness: 1 });
  for (const [k, c] of Object.entries({ teal: 0x2f6d75, coral: 0xd9654a, mustard: 0xd6a03c, linen: 0xe9e1d2, slate: 0x72828a, navy: 0x2f3d55, rose: 0xc98f92 })) std('fab_' + k, .8, { map: M.fabric.map, normalMap: M.fabric.normalMap, color: c, roughness: 1 });
  plain('field1', 0x8a8f4a, 1); plain('field2', 0x6f8a3e, 1); plain('white', 0xf3f1ec, .6); plain('dark', 0x24282c, .6); plain('black', 0x0f1113, .35); plain('steel', 0xb9bec2, .32, .85); plain('paintedMetal', 0x2c3a3f, .5, .3); plain('brass', 0xc79a4e, .3, .9);
  M.h_wall = M.pl_white.clone(); M.h_wall2 = M.pl_white.clone(); M.h_floor = M.oak.clone(); M.h_curtain = new THREE.MeshStandardMaterial({ color: 0xe9e1d2, roughness: 1, side: THREE.DoubleSide });
  plain('NEON', 0xff5fa8, .4, 0, { emissive: 0xff3f92, emissiveIntensity: 1.6 }); plain('NEON2', 0x6fe8ff, .4, 0, { emissive: 0x38c8f0, emissiveIntensity: 1.6 }); M.ART = new THREE.MeshStandardMaterial({ roughness: .9 }); M.ART.userData.size = 0;
  plain('stone', 0xd8d2c6, .35); plain('ceramic', 0xfbfaf6, .15); plain('trim', 0xfaf7f0, .6); plain('teal', 0x1f5c66, .55); plain('coral', 0xe4573d, .55); plain('leafDark', 0x3f6b37, .95); plain('soil', 0x4e3a2b, 1); plain('terracotta', 0xb8653f, .9); plain('yellow', 0xe8b23a, .6); plain('rubber', 0x1b1c1e, .9); plain('red', 0xc23b2c, .5); plain('blue', 0x3c6fa3, .5);
  plain('linePaint', 0xf0eee4, .8, 0, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  plain('glass', 0xbfd6da, .06, .1, { transparent: true, opacity: .24, depthWrite: false, envMapIntensity: 1.6 });
  plain('mirror', 0xa9bcc4, .06, .85, { envMapIntensity: 1.6, emissive: 0x2a343a }); plain('chrome', 0xe6eaec, .12, 1);
  plain('tail', 0xe01e14, .4, 0, { emissive: 0xc01008, emissiveIntensity: .5 });
  plain('lampOn', 0xfff2d8, .5, 0, { emissive: 0xffdca0, emissiveIntensity: 0 }); plain('ceilLamp', 0xfff7ea, .5, 0, { emissive: 0xfff0d6, emissiveIntensity: 1.4 }); plain('shopLamp', 0xffffff, .5, 0, { emissive: 0xffffff, emissiveIntensity: 1.6 });
  // Curtained windows that switch on in the evening, in two waves
  const curt = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#e8c890'; g.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) { g.fillStyle = `rgba(120,80,40,${.1 + (i % 2) * .16})`; g.fillRect(i * 8, 0, 4, h); } g.fillStyle = 'rgba(255,240,200,.55)'; g.fillRect(44, 0, 40, h); });
  for (const k of ['winA', 'winB', 'winC']) plain(k, 0x43565e, .1, .35, { emissive: 0xffffff, emissiveMap: curt, emissiveIntensity: 0, envMapIntensity: 1.3 });
  return M;
}

export function sign(text, o = {}) {
  const { w = 1024, h = 192, bg = '#1f5c66', fg = '#fff', font = '600 110px Outfit, sans-serif', sub, glow = .0 } = o;
  const t = canvasTex(w, h, g => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, sub ? h * .4 : h / 2 + 4, w * .92);
    if (sub) { g.font = `400 ${h * .2}px Outfit, sans-serif`; g.fillText(sub, w / 2, h * .78, w * .9); }
  });
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: .6, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: glow }); m.userData.size = 0; return m;
}

// ---------- geometry with UVs in metres ----------
function metricUV(g, size) {
  if (!size) return g; const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    if (ay > ax && ay > az) uv.setXY(i, p.getX(i) / size, -p.getZ(i) / size); else if (ax > az) uv.setXY(i, p.getZ(i) / size, p.getY(i) / size); else uv.setXY(i, p.getX(i) / size, p.getY(i) / size);
  }
  return g;
}
export const G = {
  box: (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl: (r0, r1, h, n = 16) => new THREE.CylinderGeometry(r0, r1, h, n), ball: (r, a = 16, b = 12) => new THREE.SphereGeometry(r, a, b),
  /** Rounded slab: cushions, mattresses, appliances. */
  soft(w, h, d, r = .06, seg = 3) {
    r = Math.min(r, w / 2, h / 2, d / 2) * .98; const g = new THREE.BoxGeometry(w, h, d, seg * 2 + 1, seg * 2 + 1, seg * 2 + 1), p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3(), c = new THREE.Vector3(), H = [w / 2, h / 2, d / 2];
    const N = seg * 2 + 1, snap = (x, half) => { const i = Math.round((x / (half * 2) + .5) * N), e = half - r; return i <= seg ? -half + r * (1 - Math.cos(i / seg * Math.PI / 2)) : half - r * (1 - Math.cos((N - i) / seg * Math.PI / 2)); };
    for (let i = 0; i < p.count; i++) { v.set(snap(p.getX(i), H[0]), snap(p.getY(i), H[1]), snap(p.getZ(i), H[2])); c.set(THREE.MathUtils.clamp(v.x, -H[0] + r, H[0] - r), THREE.MathUtils.clamp(v.y, -H[1] + r, H[1] - r), THREE.MathUtils.clamp(v.z, -H[2] + r, H[2] - r)); v.sub(c); if (v.lengthSq() < 1e-9) v.set(n.getX(i), n.getY(i), n.getZ(i)); v.normalize(); n.setXYZ(i, v.x, v.y, v.z); v.multiplyScalar(r).add(c); p.setXYZ(i, v.x, v.y, v.z); }
    return g;
  },
};
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(1, 1, 1), _p = new THREE.Vector3();

export class Builder {
  constructor() { this.parts = new Map(); }
  geo(mat, g, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
    if (typeof mat === 'string') mat = M[mat]; if (!mat) throw Error('unknown material');
    g = g.index ? g.toNonIndexed() : g; for (const k in g.attributes) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    metricUV(g, mat.userData.size); _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s); g.applyMatrix4(_m);
    if (!this.parts.has(mat)) this.parts.set(mat, []); this.parts.get(mat).push(g); return this;
  }
  /** Box by its base centre: y is the bottom. */
  box(mat, x, y, z, w, h, d, ry = 0) { return this.geo(mat, G.box(w, h, d), x, y + h / 2, z, ry); }
  soft(mat, x, y, z, w, h, d, r, ry = 0) { return this.geo(mat, G.soft(w, h, d, r), x, y + h / 2, z, ry); }
  cyl(mat, x, y, z, r0, r1, h, n) { return this.geo(mat, G.cyl(r1, r0, h, n), x, y + h / 2, z); }
  ball(mat, x, y, z, r, sy = 1) { const g = G.ball(r); g.scale(1, sy, 1); return this.geo(mat, g, x, y, z); }
  /** Flat quad facing up, for ground and paint. */
  flat(mat, x0, z0, x1, z1, y) { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2); return this.geo(mat, g, (x0 + x1) / 2, y, (z0 + z1) / 2); }
  poly(mat, pts, h, y, bevel = 0) { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], -p[1]))), g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: !!bevel, bevelSize: bevel, bevelThickness: bevel, curveSegments: 8 }); g.rotateX(-Math.PI / 2); return this.geo(mat, g, 0, y, 0); }
  group(o = {}) {
    const g = new THREE.Group();
    for (const [mat, list] of this.parts) { const m = new THREE.Mesh(mergeGeometries(list), mat); const t = mat.transparent; m.castShadow = !t && o.cast !== false && mat !== M.linePaint; m.receiveShadow = !t; if (t) m.renderOrder = 2; m.matrixAutoUpdate = false; g.add(m); list.forEach(x => x.dispose()); }
    this.parts.clear(); return g;
  }
}

/** World registry: what is solid, what you can stand on, what you can use. */
export class Space {
  constructor() { this.solids = []; this.floors = []; this.uses = []; this.doors = []; this.lamps = []; this.grid = new Map(); this.zones = []; }
  solid(x, y, z, w, h, d, o = {}) { const s = { x0: x - w / 2, x1: x + w / 2, y0: y, y1: y + h, z0: z - d / 2, z1: z + d / 2, ...o }; this.solids.push(s); this.index(s); return s; }
  index(s) { s.cells = []; for (let i = Math.floor((s.x0 - 1) / 8); i <= Math.floor((s.x1 + 1) / 8); i++) for (let j = Math.floor((s.z0 - 1) / 8); j <= Math.floor((s.z1 + 1) / 8); j++) { const k = i * 1000 + j; if (!this.grid.has(k)) this.grid.set(k, []); this.grid.get(k).push(s); s.cells.push(k); } }
  move(s, x, z, w, d) { for (const k of s.cells) { const a = this.grid.get(k); a.splice(a.indexOf(s), 1); } s.x0 = x - w / 2; s.x1 = x + w / 2; s.z0 = z - d / 2; s.z1 = z + d / 2; this.index(s); }
  remove(s) { for (const k of s.cells) { const a = this.grid.get(k), i = a ? a.indexOf(s) : -1; if (i >= 0) a.splice(i, 1); } const i = this.solids.indexOf(s); if (i >= 0) this.solids.splice(i, 1); }
  near(x, z) { return this.grid.get(Math.floor(x / 8) * 1000 + Math.floor(z / 8)) || []; }
  around(x, z) { const out = new Set(); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const s of this.grid.get((Math.floor(x / 8) + i) * 1000 + Math.floor(z / 8) + j) || []) out.add(s); return out; }
  floor(x0, z0, x1, z1, y, yEnd) { this.floors.push({ x0, x1, z0, z1, y, yEnd }); }
  use(id, x, y, z, r, label, act, o = {}) { const u = { id, x, y, z, r, label: typeof label === 'function' ? label : () => label, act, ...o }; this.uses.push(u); return u; }
}

/**
 * A straight wall with openings, in two skins so each side has its own finish.
 * axis 'x': runs along x at fixed z=at. axis 'z': runs along z at fixed x=at.
 * openings: [from, to, bottom, top] measured from the wall base.
 */
export function wall(b, sp, axis, at, a, z, y, h, matNeg, matPos, openings = [], t = .22, o = {}) {
  const put = (u0, u1, y0, y1) => {
    if (u1 - u0 < .01 || y1 - y0 < .01) return; const c = (u0 + u1) / 2, w = u1 - u0;
    for (const [m, s] of [[matNeg, -1], [matPos, 1]]) if (axis === 'x') b.box(m, c, y + y0, at + s * t / 4, w, y1 - y0, t / 2); else b.box(m, at + s * t / 4, y + y0, c, t / 2, y1 - y0, w);
    if (axis === 'x') sp.solid(c, y + y0, at, w, y1 - y0, t, o); else sp.solid(at, y + y0, c, t, y1 - y0, w, o);
  };
  let u = a; for (const [p, q, lo, hi] of [...openings].sort((m, n) => m[0] - n[0])) { put(u, p, 0, h); put(p, q, 0, lo); put(p, q, hi, h); u = q; } put(u, z, 0, h);
}
/** Framed glazing inside an opening; mullions every `step` metres. */
export function glazing(b, sp, axis, at, a, z, y0, y1, step = 1.2, frame = 'dark', solid = true, glass = 'glass') {
  const n = Math.max(1, Math.round((z - a) / step)), f = .06, B = (m, u, y, w, h, d) => axis === 'x' ? b.box(m, u, y, at, w, h, d) : b.box(m, at, y, u, d, h, w), mid = (a + z) / 2;
  for (let i = 0; i <= n; i++) B(frame, a + (z - a) * i / n, y0, f, y1 - y0, .09); B(frame, mid, y0, z - a, f, .1); B(frame, mid, y1 - f, z - a, f, .1);
  B(glass, mid, y0, z - a, y1 - y0, .02);
  if (solid) axis === 'x' ? sp.solid(mid, y0, at, z - a, y1 - y0, .1, { glass: 1 }) : sp.solid(at, y0, mid, .1, y1 - y0, z - a, { glass: 1 });
}
/** Door leaf that opens by itself when somebody is near. kind: 'swing' | 'slide' */
export function door(sp, scene, o) {
  const { axis, at, a, z, y, h = 2.15, mat = 'teak', kind = 'swing', dir = 1, glass = false } = o, w = z - a, piv = new THREE.Group(), b = new Builder();
  const along = kind === 'slide' ? 0 : w / 2;
  if (glass) { b.box('dark', along, 0, 0, w, .08, .05).box('dark', along, h - .06, 0, w, .06, .05).box('dark', along - w / 2 + .03, 0, 0, .06, h, .05).box('dark', along + w / 2 - .03, 0, 0, .06, h, .05).box('glass', along, .05, 0, w - .1, h - .1, .02); }
  else { b.box(mat, along, .01, 0, w - .02, h - .02, .05); for (const s of [-1, 1]) b.box('brass', w - .1, 1.0, s * .05, .12, .025, .03); }
  if (axis === 'z') piv.rotation.y = -Math.PI / 2; const base = piv.rotation.y; piv.add(b.group());
  const pos = kind === 'slide' ? (a + z) / 2 : a; axis === 'x' ? piv.position.set(pos, y, at) : piv.position.set(at, y, pos); scene.add(piv);
  const d = { axis, at, mid: (a + z) / 2, y, w, open: 0, solid: axis === 'x' ? sp.solid((a + z) / 2, y, at, w, h, .1) : sp.solid(at, y, (a + z) / 2, .1, h, w), want: 0,
    set(k) { this.open = k; this.solid.off = k > .35 && !this.shut; if (kind === 'slide') { const u = pos + dir * k * w * .95; axis === 'x' ? piv.position.x = u : piv.position.z = u; } else piv.rotation.y = base + dir * k * 1.5; } };
  sp.doors.push(d); return d;
}

// ---------- plants ----------
let leafMat, frondMat;
/** Foliage keeps its volume normals on both faces of a card. */
export const noFlip = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace(/normal \*= faceDirection/g, 'normal *= 1.')); };
export function plantMaterials() {
  const leaf = canvasTex(256, 256, (g, w) => {
    const r = rng(5); for (let i = 0; i < 150; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * w * .4, x = w / 2 + Math.cos(a) * d, y = w / 2 + Math.sin(a) * d, s = 9 + r() * 12; g.save(); g.translate(x, y); g.rotate(r() * 6.28); const l = 24 + r() * 26; g.fillStyle = `hsl(${88 + r() * 26},${36 + r() * 18}%,${l}%)`; g.beginPath(); g.ellipse(0, 0, s, s * .42, 0, 0, 6.28); g.fill(); g.strokeStyle = 'rgba(210,230,160,.25)'; g.beginPath(); g.moveTo(-s, 0); g.lineTo(s, 0); g.stroke(); g.restore(); }
  });
  leafMat = new THREE.MeshStandardMaterial({ map: leaf, alphaTest: .45, side: THREE.DoubleSide, roughness: .9 });
  const frond = canvasTex(256, 128, (g, w, h) => { g.strokeStyle = '#6b7a35'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke(); for (let i = 6; i < w; i += 5) { const l = Math.sin(Math.pow(i / w, .7) * Math.PI) * h * .5 + 4; g.strokeStyle = `hsl(${84 + (i % 15)},42%,${26 + (i * 7 % 16)}%)`; g.lineWidth = 3.6; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(i, h / 2); g.quadraticCurveTo(i + 12, h / 2 + s * l * .6, i + 26, h / 2 + s * l); g.stroke(); } } });
  frondMat = new THREE.MeshStandardMaterial({ map: frond, alphaTest: .35, side: THREE.DoubleSide, roughness: .8 });
  const wind = m => { m.onBeforeCompile = s => { noFlip(s); s.uniforms.uT = windU.t; s.uniforms.uW = windU.w; s.vertexShader = 'uniform float uT,uW;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    #ifdef USE_INSTANCING
    vec3 wp=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
    #else
    vec3 wp=(modelMatrix*vec4(position,1.)).xyz;
    #endif
    float sw=sin(uT*1.7+wp.x*.6+wp.z*.4)+.5*sin(uT*3.9+wp.x*1.9+wp.y*2.);transformed.xz+=sw*(.015+.05*uW)*clamp(wp.y*.3,0.,1.6);`); }; };
  wind(leafMat); wind(frondMat);
}
/** The leaf-card material that all trees and hedges share. */
export const leaves = () => leafMat;
export const windU = { t: { value: 0 }, w: { value: .3 } };
/** Leaf cards on blobs, with outward normals so the crown shades like a volume. */
export function crown(blobs, cards, size, seed) {
  const r = rng(seed), P = [], N = [], U = [], v = new THREE.Vector3(), n = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), top = blobs.reduce((m, q) => Math.max(m, q[1] + q[3]), 0), bot = blobs.reduce((m, q) => Math.min(m, q[1] - q[3]), 99);
  for (let i = 0; i < cards; i++) {
    const q = blobs[i % blobs.length]; n.set(r() * 2 - 1, r() * 1.7 - .7, r() * 2 - 1).normalize(); v.copy(n).multiplyScalar(q[3] * (.72 + r() * .3)); v.y *= .82; v.add(a.set(q[0], q[1], q[2]));
    a.set(r() - .5, r() - .5, r() - .5).cross(n).normalize(); b.crossVectors(n, a); a.lerp(n, (r() - .5) * .8).normalize(); const s = size * (.7 + r() * .6);
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { P.push(v.x + (a.x * x + b.x * y) * s, v.y + (a.y * x + b.y * y) * s, v.z + (a.z * x + b.z * y) * s); const k = (v.y - bot) / (top - bot); N.push(n.x * .8, n.y * .7 + k * .6, n.z * .8); U.push((x + 1) / 2, (y + 1) / 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.normalizeNormals(); return g;
}
export function trees(list, blobs, trunk, cards, size, seed) {
  const g = new THREE.Group(), mk = (geo, mat) => { const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((t, i) => { _m.compose(_p.set(t[0], t[3] || 0, t[1]), _q.setFromEuler(_e.set(0, hash(i * 77 + seed) * 6.28, 0)), new THREE.Vector3(1, 1, 1).multiplyScalar(t[2] || 1)); m.setMatrixAt(i, _m); m.setColorAt(i, new THREE.Color().setHSL(.24 + hash(i + seed) * .05, .25, .78 + hash(i * 3 + seed) * .2)); }); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); g.add(m); return m; };
  const c = mk(crown(blobs, cards, size, seed), leafMat);
  if (trunk) { const parts = trunk.map(([x0, y0, z0, x1, y1, z1, r0, r1]) => { const d = new THREE.Vector3(x1 - x0, y1 - y0, z1 - z0), h = d.length(), q = new THREE.CylinderGeometry(r1, r0, h, 8, 1); q.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); q.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return q; }); const t = mk(mergeGeometries(parts), new THREE.MeshStandardMaterial({ color: 0x9a8470, roughness: 1 })); t.instanceColor = null; }
  return g;
}
export function palms(list) {
  const P = [], N = [], U = [], I = [], seg = 7, H = 6.4;
  for (let f = 0; f < 15; f++) { const a = f * 2.4, up = .75 - (f / 15) * 1.0, L = 2.5, base = P.length / 3; for (let i = 0; i <= seg; i++) { const k = i / seg, r = L * k * (1 - .12 * k), y = H + up * L * k - 1.9 * k * k, w = .42; for (const s of [-1, 1]) { P.push(Math.cos(a) * r - Math.sin(a) * w * s, y - .16, Math.sin(a) * r + Math.cos(a) * w * s); N.push(Math.cos(a) * .3, .9, Math.sin(a) * .3); U.push(k, (s + 1) / 2); } if (i) { const q = base + i * 2; I.push(q - 2, q - 1, q, q - 1, q + 1, q); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  const curve = new THREE.CatmullRomCurve3([[.9, 0, 0], [.55, 1.8, 0], [.15, 4, 0], [0, H, 0]].map(p => new THREE.Vector3(...p))), trunk = new THREE.TubeGeometry(curve, 10, .13, 8), out = new THREE.Group();
  for (const [geo, mat] of [[g, frondMat], [trunk, new THREE.MeshStandardMaterial({ color: 0xa89478, roughness: 1 })]]) { const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((t, i) => { _m.compose(_p.set(t[0], t[3] || 0, t[1]), _q.setFromEuler(_e.set(0, hash(i * 91) * 6.28, 0)), new THREE.Vector3(1, 1, 1).multiplyScalar(t[2] || 1)); m.setMatrixAt(i, _m); }); m.castShadow = true; m.computeBoundingSphere(); out.add(m); }
  return out;
}
