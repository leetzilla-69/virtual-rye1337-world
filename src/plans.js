// The census of every structure in the world, and the floor plan of every storey you can walk into. Plain rules, no engine code:
// the same building always has the same rooms, for every player, and all of them can be tested without drawing.
import { seabed } from './seasim.js';
import * as C from './citydata.js';
import { HOUSES, hash } from './logic.js';
import { register, USES, USE } from './purpose.js';
import { SIGNS } from './streetplan.js';

const T = .24, CW = 2.2; // wall liner inside the facade; corridor width
/** What each sign over a shopfront sells inside. */
const SHOP = ['cafeshop', 'restaurant', 'bookshop', 'dental', 'clothes', 'pharmacy', 'cafeshop', 'restaurant', 'florist', 'optics', 'cycles', 'restaurant', 'phones', 'laundrette', 'kidshop', 'clinicshop', 'grocery', 'repair', 'bank', 'cafeshop', 'gymshop', 'salon', 'cookshop', 'restaurant', 'travel', 'paper', 'hardware', 'cafeshop', 'bakery', 'musicshop', 'kidshop', 'restaurant'];
const pickN = (a, n) => a[Math.floor(hash(n) * a.length) % a.length], cl = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------- the census ----------
let S0 = null;
/** Every structure: buildings of the city, old town, landmarks, vehicles you can board, and things that have no inside. */
export function census() {
  if (S0) return S0; const R = register(), out = [], at = new Map();
  for (const e of R) if (e.ground) { const o = e.o, s = { id: 'C' + String(e.n).padStart(4, '0'), n: e.n, name: e.name, use: e.use, uid: e.id, cat: USES[e.use].label, x: o.x, z: o.z, w: o.w, d: o.d, stages: [o], boxes: [e.n], kind: o.style === 2 && o.w < 6 ? 'chimney' : o.style === 2 ? 'works' : o.style === 3 ? 'house' : 'block', walk: !(o.style === 2 && o.w < 6), special: e.special }; if (!s.walk) s.name = `Chimney ${e.n}`; out.push(s); at.set(e.n, s); }
  for (const e of R) if (!e.ground) { const o = e.o, b = out.filter(s => Math.abs(s.x - o.x) < .6 && Math.abs(s.z - o.z) < .6 && s.w >= o.w - .1)[0]; if (b) { b.stages.push(o); b.boxes.push(e.n); at.set(e.n, b); } }
  for (const s of out) { s.stages.sort((a, b) => a.y - b.y); s.levels = s.walk ? levelsOf(s) : []; }
  const add = (id, name, cat, kind, o) => out.push({ id, name, cat, kind, walk: true, boxes: [], use: USE.house, uid: 'house', ...o });
  // the old town: thirteen terrace houses, each 9.4 x 9 m
  [...HOUSES.map(([x, no], i) => [x, -10.4, 1, i, no]), ...[50, 62, 74].flatMap((x, i) => [[x, -10.4, 1, i + 3, 'No. ' + (20 + i * 2)], [x, 10.4, -1, i + 1, 'No. ' + (19 + i * 2)]])].forEach(([x, zf, f, i, no], k) => { const sx = i % 2 ? 1 : -1; add('T' + String(k + 1).padStart(2, '0'), `Harvest Lane ${no}`, 'Terrace house', 'house', { n: 5000 + k, x, z: zf - f * 4.5, w: 9.4, d: 9, levels: [lev(0, .3, 3, x, zf - f * 4.5, 9.4, 9, { curtain: 1 }), lev(1, 3.3, 2.8, x, zf - f * 4.5, 9.4, 9, { curtain: 1 })], doors: [{ x: x + 2.1 * sx, z: zf, nx: 0, nz: f, kind: 'housedoor' }] }); });
  const L = (id, name, cat, kind, x, z, w, d, levels, doors, o = {}) => add(id, name, cat, kind, { n: 6000 + out.length, x, z, w, d, levels, doors, ...o });
  L('L01', 'Aurelia Airport', 'Airport terminal', 'terminal', -900, -690, 150, 30, [lev(0, .02, 5, -900, -690, 149, 29.4, { glass: ['N', 'S'] })], [-940, -900, -860].map(x => ({ x, z: -675, nx: 0, nz: 1, kind: 'door' })).concat({ x: -920, z: -705, nx: 0, nz: -1, kind: 'door' }), { use: USE.street, uid: 'street' });
  L('L02', 'Airport control tower', 'Control tower', 'tower', -1010, -690, 6, 6, [lev(0, .02, 3, -1010, -690, 4.2, 4.2), lev(1, 26.05, 3, -1010, -690, 7, 7, { glass: ['N', 'S', 'E', 'W'] })], [{ x: -1010, z: -686.6, nx: 0, nz: 1, kind: 'door' }], { use: USE.clinic, uid: 'clinic' });
  L('L03', 'Ferry terminal', 'Ferry terminal', 'ferry', 936, 34, 22, 6, [lev(0, .12, 4, 936, 34, 21.8, 5.8)], [{ x: 936, z: 31, nx: 0, nz: -1, kind: 'door' }, { x: 940, z: 37, nx: 0, nz: 1, kind: 'door' }], { use: USE.street, uid: 'street' });
  L('L04', "St Brendan's bell tower", 'Bell tower', 'belfry', 153.6, -19, 4, 4, [lev(0, .02, 3.6, 153.6, -19, 3.9, 3.9), lev(1, 4.6, 3.4, 153.6, -19, 3.9, 3.9), lev(2, 9.4, 3.2, 153.6, -19, 3.9, 3.9, { glass: ['N', 'S', 'E', 'W'] })], [{ x: 153.6, z: -17, nx: 0, nz: 1, kind: 'door' }], { use: USE.street, uid: 'tower' });
  { const x = -430, z = 440, y = seabed(x, z), w = lev(0, y, 3.4, x, z, 3.8, 3.8); L('L05', 'Lantern Rock lighthouse', 'Lighthouse', 'light', x, z, 5.2, 5.2, [w, { ...w, k: 1, y: y + 5 }, { ...w, k: 2, y: y + 10 }], [{ x, z: z - 2.6, nx: 0, nz: -1, kind: 'door' }], { use: USE.street, uid: 'tower' }); }
  [[-860, -745, 0], [-920, -745, 0], [-985, -748, 0], [-1130, -865, 1]].forEach(([x, z, r], i) => L('P0' + (i + 1), `Aurelia Air ${101 + i * 7}`, 'Passenger aircraft', 'plane', x, z, r ? 24 : 3.7, r ? 3.7 : 24, [lev(0, 2.55, 2.2, x, z, r ? 24 : 3.7, r ? 3.7 : 24, { plane: 1 })], [r ? { x: x + 8, z: z + 1.9, nx: 0, nz: 1, kind: 'air' } : { x: x + 1.9, z: z + 8, nx: 1, nz: 0, kind: 'air' }], { use: USE.street, uid: 'air' }));
  L('S01', 'Aurelia Star, crew deck', 'Cruise ship', 'crew', 0, 5000, 15.4, 84, [lev(0, 0, 3.04, 0, 5000, 15.4, 84, { zs: -9 })], [], { use: USE.clinic, uid: 'ship', host: 'ship' });
  // storeys that were shut: above the office, the hospital and Casuarina Court
  L('U01', 'Bay Systems, upper floor', 'Offices', 'block', 586, -138, 44, 30, [lev(3, 12.12, 3.5, 586, -138, 43.6, 29.6, { bay: 4, style: 1 })], [], { use: USE.offices, uid: 'offices', host: 'office', first: 3 });
  L('U02', 'Bay Hospital, upper floors', 'Clinic', 'block', 675, -141, 50, 34, [2, 3, 4].map(k => lev(k, .12 + k * 4, 3.5, 675, -141, 49.6, 33.6, { bay: 4, style: 1 })), [], { use: USE.clinic, uid: 'clinic', host: 'hospital', first: 2 });
  L('U03', 'Casuarina Court, floors 2 and 3', 'Flats', 'block', -2.5, -14, 15, 10, [0, 1].map(k => lev(k + 2, 6.55 + k * 3.2, 3, -2.5, -14, 14.8, 9.8, { curtain: 1 })), [], { use: USE.homes, uid: 'homes', host: 'court', first: 2 });
  return S0 = out;
}
const lev = (k, y, H, x, z, w, d, o = {}) => ({ k, y, H, x, z, w, d, bay: 3, style: -1, ...o });
function levelsOf(s) {
  const o0 = s.stages[0]; if (s.kind === 'works') return [lev(0, o0.y, Math.min(6.4, o0.h - .4), o0.x, o0.z, o0.w, o0.d, { style: 2 })];
  const L = []; for (const o of s.stages) { const n = Math.max(1, Math.floor(o.h / o.floor + .02)); for (let f = 0; f < n; f++) L.push(lev(L.length, o.y + f * o.floor, Math.min(o.floor, 3.7), o.x, o.z, o.w, o.d, { bay: o.bay, style: o.style, fl: o.floor, f })); } return L;
}
/** Things in the world that have no inside, so that nothing is left out of the count. */
export const OPEN = [['Bay Stadium', 'Open-air ground, entered through the tunnel; players, coaches, supporters', 1], ['City Park fountain and park', 'Open-air', 1], ['Park pavilion', 'Open shelter', 1], ['Bus shelters', 'Open shelters', 11], ['Harbour containers', 'Sealed freight', 70], ['Harbour cranes', 'Machines', 3], ['Summit lookout', 'Open platform', 1], ['Temple gate tower', 'Solid, passed under', 1], ['Inner shrine of the temple', 'Closed by custom; the doors open in prayer hours', 1], ['Beach kiosks', 'Open-fronted, stocked, served from outside', 2], ['Coral Cay huts and bar', 'Open-fronted, furnished, entered on foot', 5], ['Lighthouse gallery', 'Open balcony round the lamp', 1]];

// ---------- doors ----------
/** Doors of one block, from the same plan that draws the shopfronts. */
export function blockDoors(plan, i, j) {
  const D = [], G = []; plan.block(i, j, (ty, x, y, z, ry, sx, sy, sz, c, ex) => { if (y > 6) return; if (ty === 'sign') G.push([x, z, ry, ex]); else if ((ty === 'shopdoor' || ty === 'housedoor' || ty === 'door') && y < .9) D.push({ x, z, nx: Math.round(Math.sin(ry)), nz: Math.round(Math.cos(ry)), kind: ty }); });
  for (const d of D) { let m = 3.4; for (const [x, z, , ex] of G) { const q = Math.hypot(x - d.x, z - d.z); if (q < m) { m = q; d.sign = ex; } } } return D;
}
const cache = new Map(); let cells = null;
const blockOf = (x, z) => [Math.floor((x - 36) / 100), z > 6 ? -1 : z > -10 ? 0 : Math.floor((-z - 10) / 100)];
/** All doors of a structure. sites: [name, x, z, nx, nz] painted doors of named places. */
export function doorsOf(s, plan, sites = []) {
  if (s.doors) return s.doors; const [i, j] = blockOf(s.x, s.z), k = i + ',' + j; if (!cache.has(k)) cache.set(k, blockDoors(plan, i, j)); const hw = s.w / 2, hd = s.d / 2, on = d => d.nx ? Math.abs(d.x - (s.x + d.nx * hw)) < .6 && Math.abs(d.z - s.z) < hd - .4 : Math.abs(d.z - (s.z + d.nz * hd)) < .6 && Math.abs(d.x - s.x) < hw - .4;
  const D = cache.get(k).filter(on).map(d => ({ ...d })); for (const q of sites) { const d = { x: q[1], z: q[2], nx: q[3], nz: q[4], kind: 'site', site: q[0] }; if (on(d)) { for (let i = D.length - 1; i >= 0; i--) if (D[i].nx === d.nx && D[i].nz === d.nz && Math.hypot(D[i].x - d.x, D[i].z - d.z) < 2.6) D.splice(i, 1); D.unshift(d); } }
  // no door drawn there: one in the middle of the side that looks at the street
  if (!D.length) { const b = j < 0 ? { x0: -1e9, x1: 1e9, z0: -1e9, z1: 39 } : C.blockRect(i, j), F = [[0, 1, b.z1 - s.z - hd], [0, -1, s.z - hd - b.z0], [1, 0, b.x1 - s.x - hw], [-1, 0, s.x - hw - b.x0]].sort((p, q) => p[2] - q[2])[0]; D.push({ x: s.x + F[0] * hw, z: s.z + F[1] * hd, nx: F[0], nz: F[1], kind: 'plain' }); }
  // doors too close to a corner or to each other lead to the same place; keep the first
  const K = []; for (const d of D) { if (K.some(e => e.nx === d.nx && e.nz === d.nz && Math.hypot(e.x - d.x, e.z - d.z) < 2.4)) continue; K.push(d); } return s.doors = K;
}
/** Structures near a place, for prompts. */
export function structuresNear(x, z, r = 4) { if (!cells) { cells = new Map(); for (const s of census()) if (s.walk) for (let a = Math.floor((s.x - s.w / 2 - 6) / 50); a <= Math.floor((s.x + s.w / 2 + 6) / 50); a++) for (let b = Math.floor((s.z - s.d / 2 - 6) / 50); b <= Math.floor((s.z + s.d / 2 + 6) / 50); b++) { const k = a + ',' + b; cells.has(k) ? cells.get(k).push(s) : cells.set(k, [s]); } } return (cells.get(Math.floor(x / 50) + ',' + Math.floor(z / 50)) || []).filter(s => Math.abs(x - s.x) < s.w / 2 + r && Math.abs(z - s.z) < s.d / 2 + r); }

// ---------- floor plans ----------
/** Cuts along a line so that every part is about `want` wide, the ends at least `end`, and no cut lands on a door. */
function split(len, want, end, avoid = [], seed = 0) {
  let inner = len - end * 2, n = inner > want * .7 ? Math.max(1, Math.round(inner / want)) : 0; const c = [0]; if (len >= end * 1.7) { if (n) { c.push(end); for (let i = 1; i < n; i++) c.push(end + inner * i / n + (hash(seed + i) - .5) * want * .16); c.push(len - end); } else if (len > want * 1.6 && len / 2 >= end) c.push(len / 2); } c.push(len);
  for (let i = c.length - 2; i > 0; i--) { for (const a of avoid) if (Math.abs(c[i] - a) < 1.3) c[i] = a + (c[i] < a ? -1.3 : 1.3); if (avoid.some(a => Math.abs(c[i] - a) < 1.25)) c.splice(i, 1); } for (let i = c.length - 2; i > 0; i--) if (c[i] - c[i - 1] < 2.7 || c[i + 1] - c[i] < 2.7) c.splice(i, 1); return c;
}
/**
 * The plan of one storey, in metres from its inner north-west corner (x east, z south).
 * rooms: { type, name, x0, z0, x1, z1, wet }, doors: { ax, at, p, q, open }, entries: outside doors, lift: where people arrive.
 */
export function planFloor(s, L, doors = []) {
  const W = L.w - T * 2, D = L.d - T * 2, ox = L.x - W / 2, oz = L.z - D / 2, P = { s, L, W, D, ox, oz, rooms: [], doors: [], entries: [], seed: s.n * 37 + L.k * 101 }, ground = L.k === (s.first || 0) && !s.host;
  if (ground) for (const d of doors) P.entries.push({ side: d.nx ? (d.nx > 0 ? 'E' : 'W') : d.nz > 0 ? 'S' : 'N', u: d.nx ? cl(d.z - oz, .9, D - .9) : cl(d.x - ox, .9, W - .9), sign: d.sign, kind: d.kind, site: d.site, d });
  const k = s.kind; if (k === 'house') house(P); else if (k === 'works') works(P); else if (k === 'terminal') terminal(P); else if (k === 'ferry') ferry(P); else if (k === 'tower' || k === 'belfry' || k === 'light') single(P, { tower: ['store', 'atc'], belfry: ['store', 'clockroom', 'bells'], light: ['store', 'keeper', 'clockroom'] }[k]); else if (k === 'plane') plane(P); else if (k === 'crew') crew(P); else block(P);
  for (const [i, r] of P.rooms.entries()) { r.i = i; r.w = r.x1 - r.x0; r.d = r.z1 - r.z0; r.seed = P.seed + i * 17 + Math.round(r.x0 * 3 + r.z0 * 7); r.out = [r.z0 < .05 && 'N', r.z1 > D - .05 && 'S', r.x0 < .05 && 'W', r.x1 > W - .05 && 'E'].filter(Boolean); }
  walls(P); for (const e of P.entries) for (const w of P.walls) { const h = e.side === 'N' || e.side === 'S', edge = e.side === 'N' || e.side === 'W' ? 0 : h ? D : W; if (w.ax === (h ? 'z' : 'x') && (Math.abs(w.a - edge) < .1 || Math.abs(w.b - edge) < .1) && Math.abs(e.u - w.at) < .85) e.u = w.at + (e.u < w.at ? -.85 : .85); }
  if (!P.rooms.some(r => r.type === 'lift') && k === 'block') P.stairIn = P.rooms.find(r => r.type === 'corridor')?.i; return P;
}
const room = (P, type, x0, z0, x1, z1, o = {}) => { const r = { type, x0, z0, x1, z1, ...o }; P.rooms.push(r); return r; };
/** An opening in the wall between two rooms, at u along it. */
const gate = (P, ax, at, u, w = 1, open = 0) => P.doors.push({ ax, at, p: u - w / 2, q: u + w / 2, open });
function walls(P) {
  const M = new Map(), { W, D } = P, line = (ax, at, a, b) => { const k = ax + at.toFixed(2); if (!M.has(k)) M.set(k, { ax, at, I: [] }); M.get(k).I.push([a, b]); };
  for (const r of P.rooms) if (!r.free) { if (r.z0 > .05) line('x', r.z0, r.x0, r.x1); if (r.z1 < D - .05) line('x', r.z1, r.x0, r.x1); if (r.x0 > .05) line('z', r.x0, r.z0, r.z1); if (r.x1 < W - .05) line('z', r.x1, r.z0, r.z1); }
  P.walls = []; for (const { ax, at, I } of M.values()) { I.sort((a, b) => a[0] - b[0]); const J = []; for (const [a, b] of I) { const l = J[J.length - 1]; if (l && a <= l[1] + .02) l[1] = Math.max(l[1], b); else J.push([a, b]); } for (const [a, b] of J) P.walls.push({ ax, at, a, b, gaps: P.doors.filter(d => d.ax === ax && Math.abs(d.at - at) < .02 && d.p >= a - .02 && d.q <= b + .02).map(d => [d.p, d.q, d.open]).sort((p, q) => p[0] - q[0]) }); }
}
const ent = (P, side, a, b) => P.entries.filter(e => e.side === side && e.u > a && e.u < b), us = (P, side) => P.entries.filter(e => e.side === side).map(e => e.u);

// ---- blocks: offices, flats, hotels, clinics, colleges ----
const WANT = { homes: 8.6, offices: 8, hotel: 4.6, clinic: 5.4, college: 8.8 }, DEEP = { homes: 8.4, offices: 7.8, hotel: 7.2, clinic: 6, college: 8.6 };
const UP = {
  offices: ['openplan', 'openplan', 'office2', 'meetroom', 'openplan', 'director', 'openplan', 'pantry', 'design', 'callroom'], clinic: ['consult', 'exam', 'consult', 'ward4', 'treat', 'waiting', 'consult', 'lab', 'physio', 'dental', 'nurses', 'xroom'],
  college: ['classroom', 'classroom', 'complab', 'scilab', 'artroom', 'library', 'classroom', 'teachers', 'musicroom', 'lecture'], hotel: ['hotelroom'], homes: ['flat'],
};
const CORE = { homes: ['wash', 'bikes', 'store', 'meters'], offices: ['wc', 'print', 'server', 'store', 'focus', 'wc'], hotel: ['linen', 'store', 'icebar', 'plantroom'], clinic: ['wc', 'supply', 'nurses', 'store', 'wc'], college: ['wc', 'lockers', 'store', 'focus', 'wc'], street: ['wc', 'store'] }, HALL = { offices: 'atrium', college: 'hallbig', clinic: 'waitbig', hotel: 'ballroom', homes: 'garden' };
function block(P) {
  if (['bowling', 'cinema', 'karaoke', 'poolhall', 'arcadehall', 'club'].includes(P.s.special) && P.entries.length) return longhall(P, P.s.special);
  const { s, L, W, D, seed } = P, u = s.uid in WANT ? s.uid : 'offices', short = Math.min(W, D), ground = P.entries.length > 0, C2 = u === 'clinic' || u === 'college' ? 2.5 : CW, uns = P.units = [];
  if (short >= 24) { // ring: rooms along the glass, a corridor all round, a core in the middle
    const R = Math.min(DEEP[u], (short - C2 * 2 - 5) / 2), e = R + C2 * .5 + 1.4; P.ring = { R, C: C2 };
    for (const [side, z0, z1] of [['N', 0, R], ['S', D - R, D]]) { const c = split(W, WANT[u], e, ground ? us(P, side) : [], seed + (side === 'N' ? 1 : 2)); for (let i = 0; i < c.length - 1; i++) uns.push({ x0: c[i], z0, x1: c[i + 1], z1, face: side, cor: side === 'N' ? 'S' : 'N', lo: Math.max(c[i], R), hi: Math.min(c[i + 1], W - R) }); }
    for (const [side, x0, x1] of [['W', 0, R], ['E', W - R, W]]) { const c = split(D - R * 2, WANT[u], 3, ground ? us(P, side).map(v => v - R) : [], seed + (side === 'W' ? 3 : 4)); for (let i = 0; i < c.length - 1; i++) uns.push({ x0, z0: R + c[i], x1, z1: R + c[i + 1], face: side, cor: side === 'W' ? 'E' : 'W', lo: R + c[i], hi: R + c[i + 1] }); }
    for (const [x0, z0, x1, z1] of [[R, R, W - R, R + C2], [R, D - R - C2, W - R, D - R], [R, R + C2, R + C2, D - R - C2], [W - R - C2, R + C2, W - R, D - R - C2]]) room(P, 'corridor', x0, z0, x1, z1, { free: 1, uid: u });
    core(P, u, R + C2, R + C2, W - R - C2, D - R - C2);
  } else { // one corridor down the middle, or along one side of a narrow building
    const along = W >= D, Ln = along ? W : D, Sh = along ? D : W, one = Sh < 11.5, R = one ? Sh - 1.7 : (Sh - CW) / 2, A = along ? 'W' : 'N', B = along ? 'E' : 'S', ea = ground && us(P, A).length ? 6 : 0, eb = ground && us(P, B).length ? 6 : 0, put = (a0, b0, a1, b1, o) => along ? { x0: a0, z0: b0, x1: a1, z1: b1, ...o } : { x0: b0, z0: a0, x1: b1, z1: a1, ...o }, N = along ? 'N' : 'W', S = along ? 'S' : 'E', flip = one && ground && us(P, S).length && !us(P, N).length, c0 = one ? (flip ? 0 : R) : R, c1 = one ? (flip ? Sh - R : Sh) : R + CW;
    P.corr = [c0, c1]; room(P, 'corridor', ...(q => [q.x0, q.z0, q.x1, q.z1])(put(ea, c0, Ln - eb, c1)), { free: 1, uid: u, ends: [!ea && A, !eb && B] }); for (const [k, a0, a1, on] of [[A, 0, ea, ea], [B, Ln - eb, Ln, eb]]) if (on) { const c = split(Sh, 7, 3.4, [(c0 + c1) / 2, ...us(P, k)], seed + 5); for (let i = 0; i < c.length - 1; i++) uns.push(put(a0, c[i], a1, c[i + 1], { face: k, end: 1, cor: k === A ? B : A, lo: Math.max(c[i], c0), hi: Math.min(c[i + 1], c1) })); }
    const rows = one ? [flip ? [S, Sh - R, Sh, N] : [N, 0, R, S]] : [[N, 0, R, S], [S, R + CW, Sh, N]]; let lift = 0; for (const [side, b0, b1, cor] of rows) { let c = split(Ln - ea - eb, WANT[u], one || !uns.length ? 3.4 : 3.2, ground ? us(P, side).map(v => v - ea) : [], seed + (side === N ? 1 : 2)); if (!lift && c.length > 2) { const m = Math.floor((c.length - 1) / 2); lift = 1; for (let i = 0; i < c.length - 1; i++) uns.push(put(ea + c[i], b0, ea + c[i + 1], b1, { face: side, cor, lo: ea + c[i], hi: ea + c[i + 1], lift: i === m && !(ground && us(P, side).some(v => v - ea > c[i] && v - ea < c[i + 1])) })); if (!uns.some(q => q.lift)) lift = 0; } else for (let i = 0; i < c.length - 1; i++) uns.push(put(ea + c[i], b0, ea + c[i + 1], b1, { face: side, cor, lo: ea + c[i], hi: ea + c[i + 1] })); }
    if (!uns.some(q => q.lift)) { const q = uns.filter(q => !q.end).sort((a, b) => entIn(P, a).length - entIn(P, b).length || (a.x1 - a.x0) * (a.z1 - a.z0) - (b.x1 - b.x0) * (b.z1 - b.z0))[0]; if (q && uns.length > 1) q.lift = 1; } 
  }
  fill(P, u);
}
const entIn = (P, q) => ['N', 'S', 'W', 'E'].flatMap(f => { const h = f === 'N' || f === 'S', on = f === 'N' ? q.z0 < .05 : f === 'S' ? q.z1 > P.D - .05 : f === 'W' ? q.x0 < .05 : q.x1 > P.W - .05; return on ? ent(P, f, h ? q.x0 : q.z0, h ? q.x1 : q.z1) : []; });
/** Lift, stairs and the rooms without daylight. */
function core(P, u, x0, z0, x1, z1) {
  const w = x1 - x0, d = z1 - z0, lng = w >= d, Ln = lng ? w : d, Sh = lng ? d : w, put = (a, b, c, e) => lng ? [x0 + a, z0 + b, x0 + c, z0 + e] : [x0 + b, z0 + a, x0 + e, z0 + c], ax = lng ? 'x' : 'z', base = lng ? z0 : x0, o0 = lng ? x0 : z0, K = CORE[u] || CORE.street, list = P.entries.length && u !== 'homes' ? ['wc', 'store', 'staff', 'plantroom', 'security', 'mail'] : K; let n = 0;
  const bank = (b0, b1, side) => { const c = split(Ln, 4.6, side ? 4.4 : 5.4, [], P.seed + 9 + b0); for (let i = 0; i < c.length - 1; i++) { const lf = !P.liftDone && i === 0; P.liftDone ||= lf; room(P, lf ? 'lift' : list[(n++ + P.L.k) % list.length], ...put(c[i], b0, c[i + 1], b1)); const m = o0 + (c[i] + c[i + 1]) / 2; gate(P, ax, base + (side ? b1 : b0), m, lf ? 2 : 1, lf ? 1 : 0); } };
  if (Sh <= 9.5) bank(0, Sh, 0); else if (Sh <= 17) { bank(0, Sh / 2, 0); bank(Sh / 2, Sh, 1); } else { bank(0, 6, 0); bank(Sh - 6, Sh, 1); const h = room(P, HALL[u] || 'atrium', ...put(0, 6, Ln, Sh - 6), { hall: 1 }), oz = lng ? 'z' : 'x', c = base + Sh / 2; gate(P, oz, lng ? h.x0 : h.z0, c, 3, 1); gate(P, oz, lng ? h.x1 : h.z1, c, 3, 1); }
}
/** Gives every unit its purpose and its door to the corridor. */
function fill(P, u) {
  const { s, L, seed } = P, U = P.units, ground = P.entries.length > 0; U.forEach((q, i) => { q.e = ground ? entIn(P, q) : []; q.i = i; });
  if (ground) { const E = U.filter(q => q.e.length), site = E.find(q => q.e.some(e => e.site)), main = E.filter(q => q !== site).sort((a, b) => (b.hi - b.lo > 1.3) - (a.hi - a.lo > 1.3) || hash(seed + a.i) - hash(seed + b.i))[0] || E[0]; if (site) site.type = s.special || 'restaurant'; if (main && !main.type) main.type = s.special && !site && !['council', 'living'].includes(s.special) ? s.special : 'lobby'; for (const q of E) q.type ||= q.e[0].kind === 'shopdoor' || q.e[0].sign !== undefined ? SHOP[(q.e[0].sign ?? q.i) % SHOP.length] : 'lobby'; }
  const back = { homes: ['bikes', 'mail', 'wash', 'store', 'loungeH', 'security'], offices: ['meetroom', 'mail', 'security', 'pantry', 'office2'], hotel: ['breakfast', 'loungeH', 'office2', 'fitness'], clinic: ['waiting', 'consult', 'pharmdesk', 'exam'], college: ['canteen', 'teachers', 'library', 'classroom'] }[u] || ['store'], first = { hotel: ['breakfast', 'fitness', 'spa', 'confer'], homes: [] }[u] || []; let n = Math.floor(hash(seed) * 10), m = 0;
  for (const q of U) { const small = (q.x1 - q.x0) * (q.z1 - q.z0) < 14; if (q.lift && !q.type) { q.type = 'lift'; P.liftDone = 1; } if (!q.type) q.type = ground ? back[n++ % back.length] : L.k === 1 && m < first.length ? first[m++] : UP[u][(n++) % UP[u].length]; if (small && !['lift', 'lobby'].includes(q.type)) q.type = ground ? 'store' : u === 'homes' || u === 'hotel' ? 'store' : 'focus'; }
  if (s.uid === 'offices' && s.special === 'council' && L.k === 1) { const q = U.filter(q => q.type !== 'lift').sort((a, b) => (b.x1 - b.x0) * (b.z1 - b.z0) - (a.x1 - a.x0) * (a.z1 - a.z0))[0]; if (q) q.type = 'council'; }
  for (const q of U) { // the way in
    const h = q.cor === 'N' || q.cor === 'S', at = q.cor === 'N' ? q.z0 : q.cor === 'S' ? q.z1 : q.cor === 'W' ? q.x0 : q.x1, lo = q.lo + .75, hi = q.hi - .75, wide = q.type === 'lift' || q.type === 'lobby'; let v; if (hi >= lo - .3) { const mid = (q.lo + q.hi) / 2; v = wide || hi - lo < 1 ? mid : q.type === 'flat' || q.type === 'hotelroom' ? (hash(seed + q.i) < .5 ? Math.min(hi, lo + .3) : Math.max(lo, hi - .3)) : lo + (hi - lo) * (.2 + hash(seed + q.i * 3) * .6); gate(P, h ? 'x' : 'z', at, v, wide && q.hi - q.lo > 3 ? 1.9 : 1, wide ? 1 : 0); q.door = { side: q.cor, u: v }; }
    else { // beside the hall: through the neighbour that touches the corridor
      const cz = (P.corr[0] + P.corr[1]) / 2, mid = o => h ? (o.x0 + o.x1) / 2 : (o.z0 + o.z1) / 2, t = U.filter(o => o !== q && o.face === q.face && o.end && (h ? Math.abs(o.x1 - q.x0) < .02 || Math.abs(o.x0 - q.x1) < .02 : Math.abs(o.z1 - q.z0) < .02 || Math.abs(o.z0 - q.z1) < .02)).sort((a, b) => Math.abs(mid(a) - cz) - Math.abs(mid(b) - cz))[0]; if (t) { const v2 = h ? q.z0 + (q.z1 - q.z0) * .62 : q.x0 + (q.x1 - q.x0) * .62, a2 = h ? (Math.abs(t.x1 - q.x0) < .02 ? q.x0 : q.x1) : Math.abs(t.z1 - q.z0) < .02 ? q.z0 : q.z1; gate(P, h ? 'z' : 'x', a2, v2); q.door = { side: h ? (a2 === q.x0 ? 'W' : 'E') : a2 === q.z0 ? 'N' : 'S', u: v2 }; } }
    if (q.type === 'flat') flat(P, q); else if (q.type === 'hotelroom') hotel(P, q); else room(P, q.type, q.x0, q.z0, q.x1, q.z1, { door: q.door, sign: q.e[0]?.sign, site: q.e.find(e => e.site)?.site });
  }
}
/** Works in a unit's own directions: a along the corridor, b from the corridor to the window. */
function local(q) { const h = q.cor === 'N' || q.cor === 'S', A = h ? q.x1 - q.x0 : q.z1 - q.z0, B = h ? q.z1 - q.z0 : q.x1 - q.x0, far = q.cor === 'S' || q.cor === 'E', o = h ? q.x0 : q.z0, r = (a0, b0, a1, b1) => { const c0 = far ? B - b1 : b0, c1 = far ? B - b0 : b1; return h ? [q.x0 + a0, q.z0 + c0, q.x0 + a1, q.z0 + c1] : [q.x0 + c0, q.z0 + a0, q.x0 + c1, q.z0 + a1]; }, bAt = b => (h ? q.z0 : q.x0) + (far ? B - b : b); return { A, B, r, a: v => v - o, alongA: (b, a) => [h ? 'x' : 'z', bAt(b), o + a], alongB: (a, b) => [h ? 'z' : 'x', o + a, bAt(b)] }; }
let flatNo = 0;
function flat(P, q) {
  const l = local(q), { A, B } = l, da = q.door ? l.a(q.door.u) : A / 2, left = da > A / 2, wb = cl(A * .4, 2.8, 4.2), bb = cl(B * .36, 2.1, 2.7), no = `${P.L.k}${String.fromCharCode(65 + (q.i % 26))}`, two = A - wb * 2 > 4.4 && (left ? da < A - wb - .7 : da > wb + .7), o = { flat: no }; if (A < 5.6) { room(P, 'studio', q.x0, q.z0, q.x1, q.z1, { door: q.door, ...o }); return; }
  const a0 = left ? 0 : A - wb, a1 = a0 + wb, edge = left ? a1 : a0; room(P, 'bath', ...l.r(a0, 0, a1, bb), o); room(P, 'bedroom', ...l.r(a0, bb, a1, B), o); gate(P, ...l.alongB(edge, bb * .55), .85); gate(P, ...l.alongB(edge, bb + .8), .9);
  let m0 = left ? a1 : 0, m1 = left ? A : a0; if (two) { const c0 = left ? A - wb : 0, c1 = c0 + wb, e2 = left ? c0 : c1; room(P, 'bedroom2', ...l.r(c0, 0, c1, B), o); gate(P, ...l.alongB(e2, B * .4), .9); if (left) m1 = c0; else m0 = c1; } room(P, 'flatmain', ...l.r(m0, 0, m1, B), { ...o, door: q.door });
}
function hotel(P, q) { const l = local(q), { A, B } = l, da = q.door ? l.a(q.door.u) : A / 2, left = da > A / 2, bw = Math.min(2.1, A - 1.7), bd = Math.min(2.3, B * .4), o = { flat: `${P.L.k}${String(q.i + 1).padStart(2, '0')}` }; if (A < 3.4 || B < 5) { room(P, 'store', q.x0, q.z0, q.x1, q.z1, { door: q.door }); return; } const a0 = left ? 0 : A - bw; room(P, 'bathS', ...l.r(a0, 0, a0 + bw, bd), o); gate(P, ...l.alongB(left ? bw : a0, bd * .5), .8); room(P, 'hotelroom', q.x0, q.z0, q.x1, q.z1, { ...o, door: q.door, cut: l.r(a0, 0, a0 + bw, bd) }); }

/** One long hall with a strip of side rooms, for bowling. */
function longhall(P, type) {
  const { W, D, seed } = P, w = 5.4, left = us(P, 'N').concat(us(P, 'S')).some(u => u > W - w - 1) || us(P, 'E').length, x0 = left ? 0 : W - w, x1 = x0 + w, xe = left ? x1 : x0, c = split(D, 6, 5, us(P, left ? 'W' : 'E'), seed), t = ['lift', 'wc', 'store', 'staff', 'canteenS']; for (let i = 0; i < c.length - 1; i++) { room(P, t[i % 5], x0, c[i], x1, c[i + 1]); gate(P, 'z', xe, (c[i] + c[i + 1]) / 2, 1); } room(P, type, left ? x1 : 0, 0, left ? W : x0, D, { hall: 1 });
}
// ---- family houses ----
function house(P) {
  const { W, D, L, s, seed } = P, up = s.levels.length > 1, e = P.entries[0], side = e?.side || (s.doors?.[0] ? (s.doors[0].nz > 0 ? 'S' : 'N') : 'S'), H = side === 'S' || side === 'N', w = H ? W : D, d = H ? D : W, far = side === 'S' || side === 'E', r = (x0, z0, x1, z1) => { const a = far ? d - z1 : z0, b = far ? d - z0 : z1; return H ? [x0, a, x1, b] : [a, x0, b, x1]; }, zz = z => far ? d - z : z, gx = (z, x, g, o) => gate(P, H ? 'x' : 'z', zz(z), x, g, o), gz = (x, z, g, o) => gate(P, H ? 'z' : 'x', x, zz(z), g, o);
  const door = s.doors?.[0] ? cl(H ? s.doors[0].x - P.ox : s.doors[0].z - P.oz, .9, w - .9) : w / 2, hw = 1.25; let c = cl(door, 3.55 + hw - .4, w - 3.15 - hw); if (Math.abs(door - c) > .4) c = door < c ? cl(door + hw + 1, w / 2, w - 2.6 - hw) : cl(door - hw - 1, 2.6 + hw, w / 2); const x0 = c - hw, x1 = c + hw, hd = d * .68, mz = d * .54, m = hash(seed) < .5 && Math.abs(door - c) < .4, big = (m ? 1 : 0) ? [x1, w, 0, x0] : [0, x0, x1, w];
  const [a0, a1, b0, b1] = big, ea = a0 === 0 ? a1 : a0, eb = b0 === 0 ? b1 : b0; room(P, 'hall', ...r(x0, 0, x1, hd), { stairs: up, first: L.k === 0 }); P.houseStair = up; room(P, 'bath', ...r(x0, hd, x1, d)); gx(hd, m ? x0 + .65 : x1 - .65, .85);
  if (L.k === 0) { room(P, 'living', ...r(a0, 0, a1, mz)); room(P, 'kitchen', ...r(a0, mz, a1, d)); gz(ea, mz * .4, 1.5, 1); gx(mz, (a0 + a1) / 2, 1.2, 1); if (up) { room(P, 'dining', ...r(b0, 0, b1, mz)); room(P, hash(seed + 3) < .5 ? 'studyH' : 'washH', ...r(b0, mz, b1, d)); gz(eb, mz * .45, 1.3, 1); } else { room(P, 'bedroom', ...r(b0, 0, b1, mz)); room(P, 'kidroom', ...r(b0, mz, b1, d)); gz(eb, mz * .55, .9); } gz(eb, (mz + hd) / 2, .85); }
  else { room(P, 'bedroom', ...r(a0, 0, a1, mz)); room(P, 'kidroom', ...r(a0, mz, a1, d)); gz(ea, mz * .6, .9); gz(ea, (mz + hd) / 2, .85); room(P, hash(seed + 7) < .5 ? 'studyH' : 'kidroom', ...r(b0, 0, b1, mz)); room(P, 'bedroom2', ...r(b0, mz, b1, d)); gz(eb, mz * .6, .9); gz(eb, (mz + hd) / 2, .85); }
}
// ---- works, terminals, towers, aircraft ----
const TRADE = ['machine', 'machine', 'packing', 'cold', 'timber', 'print', 'boats', 'food'];
export const tradeOf = s => ({ mech: 'garage', Engineering: 'machine', 'Cold Store': 'cold', Boatworks: 'boats', Printing: 'print', Timber: 'timber', 'Food Factory': 'food', Logistics: 'packing' })[s.special] || { Engineering: 'machine', 'Cold Store': 'cold', Boatworks: 'boats', Printing: 'print', Timber: 'timber', 'Food Factory': 'food', Logistics: 'packing' }[Object.keys({ Engineering: 1, 'Cold Store': 1, Boatworks: 1, Printing: 1, Timber: 1, 'Food Factory': 1, Logistics: 1 }).find(k => s.name.includes(k))] || pickN(TRADE, s.n);
function works(P) {
  const { W, D, s, seed } = P, w = 5.4, left = us(P, 'N').concat(us(P, 'S')).some(u => u > W - w - 1) || us(P, 'E').length, x0 = left ? 0 : W - w, x1 = x0 + w, xe = left ? x1 : x0, c = split(D, 7, 5, us(P, left ? 'W' : 'E'), seed), t = ['office2', 'canteenS', 'lockers', 'wc', 'store', 'office2', 'qc', 'store', 'plantroom', 'staff']; for (let i = 0; i < c.length - 1; i++) { room(P, t[i % t.length], x0, c[i], x1, c[i + 1]); gate(P, 'z', xe, (c[i] + c[i + 1]) / 2, 1); }
  room(P, 'plant', left ? x1 : 0, 0, left ? W : x0, D, { hall: 1, trade: s.special === 'mech' ? 'garage' : tradeOf(s) });
}
function terminal(P) { const { W, D } = P; room(P, 'checkin', 0, 0, W, D, { hall: 1, free: 1, term: 1 }); }
function ferry(P) { const { W, D } = P; room(P, 'ferryhall', 0, 0, W - 6, D); room(P, 'ticket', W - 6, 0, W - 2.6, D); room(P, 'wc', W - 2.6, 0, W, D); gate(P, 'z', W - 6, D * .3, 1); gate(P, 'z', W - 2.6, D * .7, .9); }
function single(P, t) { room(P, t[P.L.k], 0, 0, P.W, P.D, { ladder: 1 }); }
/** Below the guests: engines aft, then rooms on both sides of one long passage. */
function crew(P) {
  const { W, D } = P, R = (W - 2) / 2, e = 19; room(P, 'engine', 0, 0, W, e); room(P, 'corridor', R, e, R + 2, D, { free: 1 }); gate(P, 'x', e, W / 2, 1.2);
  const A = ['enginectl', 'workshop', 'crewcabin', 'crewcabin', 'crewcabin', 'sickbay', 'crewcabin', 'crewcabin', 'crewcabin', 'store'], B = ['stairs', 'crewmess', 'crewgalley', 'linen', 'crewcabin', 'crewcabin', 'lockers', 'crewcabin', 'crewcabin', 'store'], n = 10, l = (D - e) / n; for (let i = 0; i < n; i++) { room(P, A[i], 0, e + i * l, R, e + (i + 1) * l); gate(P, 'z', R, e + (i + .5) * l, 1); room(P, B[i], R + 2, e + i * l, W, e + (i + 1) * l); gate(P, 'z', R + 2, e + (i + .5) * l, 1); }
}
function plane(P) { room(P, 'cabin', 0, 0, P.W, P.D, { free: 1 }); }

/** Which room a point is in. */
export const roomAt = (P, x, z) => P.rooms.find(r => !r.cut && x >= r.x0 && x < r.x1 && z >= r.z0 && z < r.z1) || P.rooms.find(r => x >= r.x0 && x < r.x1 && z >= r.z0 && z < r.z1);
/** Where somebody stands after coming through outside door e, and which way they look. */
export function inside(P, e) { const g = 1.05; return e.side === 'N' ? [e.u, g, 0] : e.side === 'S' ? [e.u, P.D - g, Math.PI] : e.side === 'W' ? [g, e.u, Math.PI / 2] : [P.W - g, e.u, -Math.PI / 2]; }
export { T, HALL };

/** Window openings along a side: [from, to, sill, head]. They sit where the facade shows its windows. */
export function windows(P, side) { if (/^(cinema|karaoke|club)$/.test(P.s.special) && !P.L.k) return []; /* dark rooms */
  const { L, W, D } = P, len = side === 'N' || side === 'S' ? W : D, O = [], top = L.H - .2; if (L.glass?.includes(side)) { for (let u = .3; u < len - 1; u += 3) O.push([u, Math.min(len - .3, u + 2.8), .5, Math.min(top, 3)]); return O; } if (L.plane) { if (len > 10) for (let u = 1.2; u < len - 1.6; u += 1.05) O.push([u, u + .34, .95, 1.45]); return O; } if (L.curtain) return len > 7 ? [[len * .5 - 3, len * .5 - 1.8, .85, 2.2], [len * .5 + 1.8, len * .5 + 3, .85, 2.2]] : []; if (L.style === 2 || L.style === -1) return O; if (L.host || !L.fl) { for (let u = .4; u < len - 1; u += 3) O.push([u, Math.min(len - .3, u + 2.7), .6, top]); return O; }
  const shop = L.f === 0 && L.style < 1.5 && L.fl < 6, [a, b, lo, hi, gf] = shop ? [.06, .94, .05, .8, L.style === 1 ? 0 : .49] : L.style === 1 ? [.05, .95, .1, .94, 0] : L.style === 3 ? [.27, .73, .3, .8, .28] : [.2, .8, .26, .82, .33], hw = len / 2 + T, n = Math.ceil(hw / L.bay) + 1; for (let k = -n; k <= n; k++) { const c = (k + .5) * L.bay; if (gf && Math.abs(c) + L.bay * gf > hw + .02) continue; const u0 = Math.max(.06, len / 2 + (k + a) * L.bay), u1 = Math.min(len - .06, len / 2 + (k + b) * L.bay); if (u1 - u0 > .25) O.push([u0, u1, lo * L.fl, Math.min(top, hi * L.fl)]); } return O;
}
