// The big map as plain data: road grid, districts, buildings, hills, driving physics. No engine code, so it can be tested.
import { hash, rng, clamp } from './logic.js';

export const VMIN = -14, VMAX = 14, HMAX = 11; // 28 x 11 blocks of 100 m, then the highlands beyond
export const VX = i => 36 + 100 * i, HZ = j => j ? -(10 + 100 * j) : 0;
export const WORLD = { x0: -1400, x1: 1460, z0: -2150, z1: 56 };
const airport = (i, j) => i >= -13 && i <= -8 && j >= 6 && j <= 9;
/** Road pieces: hor(i,j) runs from VX(i) to VX(i+1); ver(i,j) runs from HZ(j) to HZ(j+1). */
export const hor = (i, j) => i >= VMIN && i < VMAX && j >= 0 && j <= HMAX && !(airport(i, j) && airport(i, j - 1));
export const ver = (i, j) => i >= VMIN && i <= VMAX && j >= 0 && j < HMAX && !(j === 0 && i === -1) && !(airport(i, j) && airport(i - 1, j));
export const halfH = j => j ? 6 : 4, halfV = i => i ? 6 : 4, lane = h => h === 4 ? 1.1 : 3;

export const DISTRICTS = { old: 'Old Town', centre: 'Central City', mid: 'Midtown', homes: 'Rosewood', industry: 'Ironworks', airport: 'Aurelia Airport', green: 'Greenfield', harbour: 'Harbour Side', hills: 'Highland Reserve', beach: 'Marina Coast' };
export function blockType(i, j) {
  if (j === 0 && (i === 0 || i === -1)) return 'old'; if (i === 1 && j === 0) return 'faith'; if (airport(i, j)) return 'airport';
  if (i === 5 && j === 3) return 'park'; if (i === 9 && j === 5) return 'stadium';
  if (j >= 8) return i > 2 && i < 9 && j === 8 ? 'homes' : 'green'; if (i >= 3 && i <= 8 && j <= 5) return 'centre'; if (i >= 2 && i <= 10 && j <= 7) return 'mid';
  if (i <= -5) return j <= 4 ? 'industry' : 'homes'; return 'homes';
}
export function districtAt(x, z) {
  if (z < HZ(HMAX) - 12) return 'hills'; if (x > -80 && x < 92 && z > -105) return 'old'; if (z > 8) return x > 836 ? 'harbour' : 'beach';
  const t = blockType(Math.floor((x - 36) / 100), z > -10 ? 0 : Math.floor((-z - 10) / 100)); return { faith: 'old', park: 'centre', stadium: 'mid' }[t] || t;
}
export function blockRect(i, j) { const r = { x0: VX(i) + halfV(i), x1: VX(i + 1) - halfV(i + 1), z1: HZ(j) - halfH(j), z0: HZ(j + 1) + 6 }; if (j === 0 && i === -2) r.x1 = -82; return r; }

// ---------- hills ----------
const sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
/** Height of the highlands. Flat at the city edge, up to about 90 m further north. */
export const hill = (x, z) => z > -1130 ? 0 : sm(-1130, -1500, z) * .85 * (44 + 24 * Math.sin(x * .0062 + 1) * Math.cos(z * .0071) + 14 * Math.sin(x * .013 + z * .009) + 9 * Math.cos(z * .017 - x * .006));
/** The pass: a long road from Midtown up through the hills and back down to Greenfield. */
export const PASS = [[436, -1112], [440, -1190], [400, -1290], [470, -1390], [420, -1500], [300, -1560], [330, -1680], [250, -1790], [90, -1810], [-20, -1730], [-90, -1830], [-240, -1860], [-330, -1760], [-300, -1630], [-420, -1560], [-520, -1640], [-660, -1600], [-690, -1460], [-600, -1370], [-650, -1260], [-660, -1180], [-664, -1112]];
export const SUMMIT = [90, -1810];
export const spline = (pts, n = 14) => { const o = [], q = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); for (let i = 0; i < pts.length - 1; i++) { const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(pts.length - 1, i + 2)]; for (let k = 0; k < n; k++) o.push([q(a[0], b[0], c[0], d[0], k / n), q(a[1], b[1], c[1], d[1], k / n)]); } o.push(pts[pts.length - 1]); return o; };
export const PASSLINE = spline(PASS);
export const nearPass = (x, z, r) => PASSLINE.some(p => Math.abs(p[0] - x) < r && Math.abs(p[1] - z) < r);

/** Blocks kept free for buildings you can walk through: Bay Systems and Bay Hospital. */
export const RESERVED = [[5, 1], [6, 1]];

// ---------- buildings ----------
// {x,z,w,d,h,y, floor, bay, style, color}. style: 0 punched windows, 1 glass tower, 2 warehouse, 3 house
export function makeBuildings() {
  const B = [], R = [], add = (x, z, w, d, h, floor, bay, style, color, y = .12) => B.push({ x, z, w, d, h, floor, bay, style, color, y });
  const stone = [0xd9cfbf, 0xc7b8a2, 0xe6dfd2, 0xb79f8a, 0xa8b0b2, 0xcaa48c, 0x9fb0a8, 0xd8c39a], glass = [0x5f7f8f, 0x46646f, 0x6f8a94, 0x3f5560, 0x7a8f8a], pastel = [0xf1e7d6, 0xe2a48c, 0xb3bf9f, 0xa9c2cc, 0xecd49a, 0xf4f2ec, 0xd8b7a8], shed = [0x8d9aa0, 0xa9715a, 0x6f8478, 0xb7b1a2, 0x5d6f7c];
  for (let i = VMIN; i < VMAX; i++) for (let j = 0; j < HMAX; j++) {
    const t = blockType(i, j), b = blockRect(i, j), r = rng(i * 131 + j * 17 + 9001), pick = a => a[Math.floor(r() * a.length)], cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, W = b.x1 - b.x0, D = b.z1 - b.z0;
    if (RESERVED.some(q => q[0] === i && q[1] === j)) continue;
    if (t === 'centre') {
      const k = Math.max(0, 1 - Math.hypot(i - 5.5, j - 2) / 4.2); if (r() < .16 + k * .2) { const w = 40 + r() * 16, h = 60 + k * 90 + r() * 30; add(cx, cz, W - 10, D - 10, 9, 4.5, 4, 0, pick(stone)); add(cx, cz, w, w * .86, h, 3.6, 1.8, 1, pick(glass), 9.1); add(cx, cz, w * .6, w * .5, h * .16, 3.6, 1.8, 1, pick(glass), 9.1 + h); }
      else for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const h = 16 + k * 60 * (.4 + r()) + r() * 18, gl = r() < .4 + k * .2, w = W / 2 - 6 - r() * 7, d = D / 2 - 6 - r() * 7; add(cx + sx * (W / 2 - 4 - w / 2), cz + sz * (D / 2 - 4 - d / 2), w, d, h, 3.5, gl ? 1.9 : 3.2, gl ? 1 : 0, pick(gl ? glass : stone)); if (h > 42 && r() < .6) add(cx + sx * (W / 2 - 4 - w / 2), cz + sz * (D / 2 - 4 - d / 2), w * .62, d * .62, h * .3, 3.5, 2.4, gl ? 1 : 0, pick(stone), h + .12); }
    } else if (t === 'mid') { for (const sz of [-1, 1]) { let x = b.x0 + 4.5; while (x < b.x1 - 14) { const w = Math.min(14 + r() * 13, b.x1 - 4.5 - x), h = 8 + Math.floor(r() * 5) * 3.4, d = 22 + r() * 8; add(x + w / 2, cz + sz * (D / 2 - 4.5 - d / 2), w - .4, d, h, 3.4, 2.9, 0, pick(r() < .5 ? stone : pastel)); x += w + (r() < .2 ? 6 : 0); } } }
    else if (t === 'homes') { for (const sz of [-1, 1]) for (let k = 0; k < 5; k++) { if (r() < .08) continue; const w = 9 + r() * 2.5, d = 9 + r() * 2, x = b.x0 + W * (k + .5) / 5, z = cz + sz * (D / 2 - 9 - d / 2), h = r() < .7 ? 6 : 3.4; add(x, z, w, d, h, 3, 2.6, 3, pick(pastel)); R.push({ x, z, w: w + 1.2, d: d + 1.2, h: 2.4, y: h + .12, color: r() < .7 ? 0xa9583c : 0x6d7a80 }); } }
    else if (t === 'industry') { const n = r() < .5 ? 1 : 2; for (let k = 0; k < n; k++) { const w = (W - 14) / n - 6, h = 8 + r() * 7; add(b.x0 + 7 + (W - 14) * (k + .5) / n, cz, w, D - 26, h, 40, 5, 2, pick(shed)); if (r() < .4) add(b.x0 + 12 + (W - 14) * k / n, b.z0 + 6, 4, 4, 20 + r() * 14, 60, 9, 2, 0xb4b8ba); } }
    else if (t === 'green' && r() < .4) { const x = cx + (r() - .5) * 40, z = cz + (r() - .5) * 40; add(x, z, 13, 9, 5, 3, 3, 3, r() < .5 ? 0xa84f3c : 0xf1e7d6, 0); R.push({ x, z, w: 14.4, d: 10.4, h: 3.4, y: 5, color: 0x6d5a4c }); }
  }
  for (let i = VMIN; i < VMAX; i++) if (i < -2 || i > 0) { const r = rng(i * 77 + 5), x0 = VX(i) + 6, n = i >= 8 ? 0 : 2; for (let k = 0; k < n; k++) { const h = i > 1 ? 18 + r() * 34 : 8 + r() * 10; add(x0 + 22 + k * 44, 23, 30 + r() * 6, 16, h, 3.3, 3, r() < .3 ? 1 : 0, [0xf4f2ec, 0xf1e7d6, 0xa9c2cc, 0xecd49a][Math.floor(r() * 4)]); } }
  return { buildings: B, roofs: R };
}

// ---------- driving ----------
export const CARS = [{ name: 'Sedan', top: 27, acc: 7.5 }, { name: 'Hatchback', top: 25, acc: 7 }, { name: 'Sports car', top: 38, acc: 12 }];
/** One step of a car. gas -1..1, steer -1 (left)..1 (right). Speeds in m/s. */
export function driveStep(c, gas, steer, dt, brake = false, spec = CARS[0]) {
  const v = c.v, stop = brake || (gas < 0 && v > .5) || (gas > 0 && v < -.5);
  if (stop) c.v -= Math.sign(v) * Math.min(Math.abs(v), 17 * dt); else if (gas > 0) c.v += spec.acc * gas * (1 - v / spec.top) * dt; else if (gas < 0) c.v = Math.max(-7, v + gas * 5 * dt);
  if (!gas && !brake) c.v -= Math.sign(v) * Math.min(Math.abs(v), (1.2 + Math.abs(v) * .06) * dt);
  c.steer = (c.steer || 0) + (steer - (c.steer || 0)) * Math.min(1, dt * 7); const grip = .62 / (1 + (Math.abs(c.v) / 11) ** 1.5); c.r -= c.v * Math.tan(c.steer * grip) / 2.7 * dt; c.x += Math.sin(c.r) * c.v * dt; c.z += Math.cos(c.r) * c.v * dt; return c;
}

// ---------- road graph ----------
export const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]]; // steps in (i, j); j grows to the north
export const canGo = (i, j, d) => d === 0 ? hor(i, j) : d === 2 ? hor(i - 1, j) : d === 1 ? ver(i, j) : ver(i, j - 1);
export const heading = d => [[1, 0], [0, -1], [-1, 0], [0, 1]][d]; // world x, z
/** Lane point beside node (i,j) for a car driving in direction d. off>0 is past the node, off<0 before it. Traffic keeps left. */
export function lanePoint(i, j, d, off) { const [hx, hz] = heading(d), l = lane(d % 2 ? halfV(i) : halfH(j)); return [VX(i) + hx * off + hz * l, HZ(j) + hz * off - hx * l]; }
export const nearestNode = (x, z) => { let i = clamp(Math.round((x - 36) / 100), VMIN, VMAX), j = z > -55 ? 0 : clamp(Math.round((-z - 10) / 100), 1, HMAX); for (let r = 0; r < 6; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (Math.max(Math.abs(a), Math.abs(b)) === r && [0, 1, 2, 3].some(d => canGo(i + a, j + b, d))) return [i + a, j + b]; return [0, 0]; };
export function roadPath(a, b) { const K = (i, j) => i * 100 + j, prev = new Map([[K(...a), null]]), q = [a]; while (q.length) { const n = q.shift(); if (n[0] === b[0] && n[1] === b[1]) { const o = []; let c = n; while (c) { o.unshift(c); c = prev.get(K(...c)); } return o; } for (let d = 0; d < 4; d++) if (canGo(n[0], n[1], d)) { const m = [n[0] + DIRS[d][0], n[1] + DIRS[d][1]]; if (!prev.has(K(...m))) { prev.set(K(...m), n); q.push(m); } } } return null; }
/** Points to follow from x,z to tx,tz along the roads, for GPS and police. */
export function guide(x, z, tx, tz) { const near = Math.hypot(tx - x, tz - z) < 60, out = [[x, z]]; if (!near) { const top = p => p[1] < HZ(HMAX) - 8, onPass = p => { let b = 0, m = 1e9; PASSLINE.forEach((q, i) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < m) { m = d; b = i; } }); return b; }; const a = [x, z], b = [tx, tz], E = PASSLINE.length - 1;
  if (top(a) && top(b)) { const i = onPass(a), k = onPass(b); out.push(...(i < k ? PASSLINE.slice(i, k + 1) : PASSLINE.slice(k, i + 1).reverse())); } else if (top(a)) { const i = onPass(a), up = i < E / 2, w = up ? PASSLINE.slice(0, i + 1).reverse() : PASSLINE.slice(i), e = w[w.length - 1]; out.push(...w, ...(roadPath(nearestNode(...e), nearestNode(tx, tz)) || []).map(n => [VX(n[0]), HZ(n[1])])); } else if (top(b)) { const k = onPass(b), up = k < E / 2, w = up ? PASSLINE.slice(0, k + 1) : PASSLINE.slice(k).reverse(); out.push(...(roadPath(nearestNode(x, z), nearestNode(...w[0])) || []).map(n => [VX(n[0]), HZ(n[1])]), ...w); } else out.push(...(roadPath(nearestNode(x, z), nearestNode(tx, tz)) || []).map(n => [VX(n[0]), HZ(n[1])])); } out.push([tx, tz]);
  const on = (p, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz; if (!l) return true; const k = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / l; return k > .02 && k < 1 && Math.hypot(a[0] + dx * k - p[0], a[1] + dz * k - p[1]) < 11; }; // never double back to a junction you are already past
  if (out.length > 3 && on(out[0], out[1], out[2])) out.splice(1, 1); if (out.length > 3 && on(out[out.length - 1], out[out.length - 2], out[out.length - 3])) out.splice(-2, 1); return out; }

export const SPOTS = { "St Brendan's Church": [163, -9], 'Kadaloram Temple': [233, -45], 'City Hall': [586, -110], 'Police station': [486, -310], 'City Park': [586, -262], 'Stadium': [986, -462], 'Airport': [-900, -612], 'Ironworks': [-614, -210], 'Ferry terminal': [936, 14], 'Summit lookout': SUMMIT, 'Greenfield farms': [-164, -960], 'Marina hotels': [336, 6] };
