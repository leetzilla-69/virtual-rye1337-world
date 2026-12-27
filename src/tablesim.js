// The rules of eating out: menus, prices, the way of the waiter through the room, and what happens when. No drawing here.
import { RECIPES as KITCHEN, hash } from './logic.js';
import { BAR, CARD } from './clubsim.js';

/** Everything that can be ordered at a table. */
export const RECIPES = { ...KITCHEN, ...BAR };

/** Rooms where somebody comes to your table. */
export const SERVES = { restaurant: 1, cafeshop: 1, breakfast: 1, club: 1 };
/** Pieces you can eat at: how far from the middle a plate stands, and how high the top is. */
export const TABLES = { dinner: { r: .3, y: .778, line: 1 }, tableset: { r: .27, y: .757 }, table2: { r: .19, y: .747 }, high: { r: .15, y: 1.072, line: 1 } };
const KITCHENS = [
  { name: 'Kampung cooking', starters: ['soup', 'roti'], mains: ['nasilemak', 'ayam', 'curry', 'dhal'], sweets: ['cendol', 'pie'], drinks: ['tehtarik', 'smoothie', 'teao'] },
  { name: 'Harbour grill', starters: ['soup', 'fries'], mains: ['bass', 'burger', 'prawnmee'], sweets: ['pie', 'pancakes'], drinks: ['smoothie', 'coffee', 'teao'] },
  { name: 'Noodles and rice', starters: ['omelette', 'soup'], mains: ['prawnmee', 'friedrice', 'ayam', 'bass'], sweets: ['cendol', 'pancakes'], drinks: ['teao', 'tehtarik', 'smoothie'] },
  { name: 'Pasta and curry', starters: ['popcorn', 'soup'], mains: ['pasta', 'curry', 'dhal', 'burger'], sweets: ['pie', 'cendol'], drinks: ['coffee', 'teao', 'smoothie'] },
];
const CAFE = { name: 'All day at the table', starters: ['toast', 'sandwich', 'popcorn'], mains: ['pancakes', 'omelette', 'nasilemak'], sweets: ['pie', 'cendol'], drinks: ['coffee', 'tehtarik', 'teao', 'smoothie'] };
/** Each house keeps its own menu. */
export const menu = (type, seed) => type === 'restaurant' ? KITCHENS[Math.floor(hash(seed * 13 + 5) * KITCHENS.length)] : type === 'club' ? CARD : CAFE;
export const PARTS = [['starters', 'To start'], ['mains', 'Mains'], ['sweets', 'Something sweet'], ['drinks', 'To drink']];
export const isDrink = id => !!RECIPES[id]?.drink || id === 'tehtarik';
export const price = id => { const r = RECIPES[id]; return isDrink(id) ? 3 + Math.round((r.food + r.joy) / 12) : 4 + Math.round(r.food * .17 + r.joy * .12); };
export const total = list => list.reduce((a, id) => a + price(id), 0);
export const MAX = 4, BITES = 4;
/** What was ordered, in the order it is served: food first to last. The drink comes with the first plate. */
export function courses(m, picks) { const at = id => m.starters.includes(id) ? 0 : m.mains.includes(id) ? 1 : 2; return { food: picks.filter(id => !isDrink(id)).sort((a, b) => at(a) - at(b)), drink: picks.find(isDrink) || '' }; }
/** An order from another player: only known dishes, at most four. */
export const okList = L => Array.isArray(L) && L.length <= MAX && L.every(id => typeof id === 'string' && Object.hasOwn(RECIPES, id));

// ---------- through the room ----------
/** The same room for somebody with a tray: the dance floor is not a way. */
export function around(k) { if (!k.dance) return k; if (k.tray) return k.tray; const { a, nx, nz, st } = k.map, D = k.dance, side = Math.abs(Math.sin(D.ry)) > .5, hx = (side ? D.d : D.w) / 2, hz = (side ? D.w : D.d) / 2, b = a.slice(); for (let c = 0; c < nx * nz; c++) if (Math.abs(k.r.x0 + (c % nx + .5) * st - D.x) < hx && Math.abs(k.r.z0 + ((c / nx | 0) + .5) * st - D.z) < hz) b[c] = 0; return k.tray = { r: k.r, map: { ...k.map, a: b } }; }
/** The cell nearest to a point that can be walked to from the door. map comes from the furnishing: a[j * nx + i] === 2 is free. */
export function cell(k, x, z) { const { a, nx, nz, st } = k.map, X = k.r.x0, Z = k.r.z0; let b = -1, d = 1e9; for (let c = 0; c < nx * nz; c++) if (a[c] === 2) { const u = X + (c % nx + .5) * st - x, v = Z + ((c / nx | 0) + .5) * st - z, q = u * u + v * v; if (q < d) { d = q; b = c; } } return b; }
/** The shortest way between two points around the furniture, with the corners only. */
export function way(k, from, to) {
  const { a, nx, nz, st } = k.map, A = cell(k, ...from), B = cell(k, ...to), at = c => [k.r.x0 + (c % nx + .5) * st, k.r.z0 + ((c / nx | 0) + .5) * st]; if (A < 0 || B < 0) return null;
  const dist = new Float32Array(nx * nz).fill(1e9), prev = new Int32Array(nx * nz).fill(-1), buckets = [[A]]; dist[A] = 0; const free = (x, z) => x >= 0 && z >= 0 && x < nx && z < nz && a[z * nx + x] === 2;
  for (let q = 0; q < buckets.length; q++) for (const c of buckets[q] || []) { if (Math.floor(dist[c] * 2) !== q) continue; if (c === B) { q = 1e9; break; } const x = c % nx, z = c / nx | 0; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { if (!i && !j || !free(x + i, z + j) || i && j && !(free(x + i, z) && free(x, z + j))) continue; const n = (z + j) * nx + x + i, d = dist[c] + (i && j ? 1.415 : 1); if (d < dist[n] - 1e-4) { dist[n] = d; prev[n] = c; (buckets[Math.floor(d * 2)] ||= []).push(n); } } }
  if (A !== B && prev[B] < 0) return null; const P = []; for (let c = B; c >= 0; c = prev[c]) P.push(c); P.reverse();
  const see = (p, q) => { const x0 = p % nx, z0 = p / nx | 0, x1 = q % nx, z1 = q / nx | 0, n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) * 3); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; if (!free(Math.round(x), Math.round(z)) || !free(Math.floor(x), Math.floor(z)) || !free(Math.ceil(x), Math.ceil(z))) return false; } return true; };
  const out = [P[0]]; for (let i = 0; i < P.length - 1;) { let j = P.length - 1; while (j > i + 1 && !see(P[i], P[j])) j--; out.push(P[j]); i = j; } return out.map(at);
}
export const long = p => p.reduce((s, q, i) => i ? s + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0, 0);
/** Where somebody is after u metres of a way: x, z and the direction they look. */
export function along(p, u) { for (let i = 1; i < p.length; i++) { const dx = p[i][0] - p[i - 1][0], dz = p[i][1] - p[i - 1][1], l = Math.hypot(dx, dz); if (u <= l && l > 0) return [p[i - 1][0] + dx * u / l, p[i - 1][1] + dz * u / l, Math.atan2(dx, dz)]; u -= l; } const e = p[p.length - 1], f = p[p.length - 2] || e; return [e[0], e[1], Math.atan2(e[0] - f[0], e[1] - f[1])]; }

// ---------- when ----------
const PACE = 1.35;
/** The visits a waiter can make. w: ways between home (h), table (t) and kitchen (k). */
export const VISIT = {
  order: w => [['come', w.ht], ['take', 2.4], ['back', w.tk], ['cook', 5], ['bring', w.kt], ['serve', 1], ['home', w.th]],
  next: w => [['back', w.hk], ['cook', 2.5], ['bring', w.kt], ['serve', 1], ['home', w.th]],
  bill: w => [['come', w.ht], ['bill', 1.2], ['home', w.th]],
};
const dur = q => typeof q === 'number' ? q : long(q) / PACE;
/** What the waiter does t seconds after a visit began: the step, the way he walks and how far along. */
export function now(kind, w, t) { if (t < 0) return { st: 'idle' }; for (const [st, q] of VISIT[kind](w)) { const d = dur(q); if (t < d) return { st, way: typeof q === 'number' ? null : q, u: t * PACE, t }; t -= d; } return { st: 'idle', over: 1 }; }
/** Seconds until a step begins. */
export function until(kind, w, step) { let t = 0; for (const [st, q] of VISIT[kind](w)) { if (st === step) return t; t += dur(q); } return t; }
export const whole = (kind, w) => VISIT[kind](w).reduce((a, [, q]) => a + dur(q), 0);
/** When a new visit can begin, with one waiter for the room. An order joins one that is still being written down at the same table. */
export function begin(kind, table, busy, at) { let t = at; for (const v of busy) { if (kind === 'order' && v.kind === 'order' && v.table === table && at < v.t0 + until('order', v.w, 'back')) return v.t0; t = Math.max(t, v.t0 + whole(v.kind, v.w)); } return t; }
