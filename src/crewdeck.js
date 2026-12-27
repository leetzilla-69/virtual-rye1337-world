// The deck below the guests on the Aurelia Star: engine room, control room, crew cabins, mess, laundry, sick bay and stores.
// Planned and furnished with the same rules as the buildings of the city, but in the ship's own coordinates. Built when somebody first goes down.
import * as THREE from 'three';
import { M, Builder } from './build.js';
import { PIECES, Fit, Local, decorMaterials } from './decor.js';
import { PLACES } from './wares.js';
import { census, planFloor, roomAt } from './plans.js';
import { furnish } from './furnish.js';
import { hash } from './logic.js';

export const Y = -2.98, STAIR = [6.6, -36.6], SAYS = { Engineer: ['She has two hearts and I know both by name.', 'Hear that? No? Good. That is the right sound.'], Technician: ['Everything on this wall is supposed to be warm.'], Cook: ['Crew eats first. Then nobody burns the soup.'], Nurse: ['Mostly seasickness. And one sprained dance.'], Housekeeper: ['Four hundred towels a day. I dream in white.'], 'Crew member': ['My bunk is the best one. It has the pipe that hums.', 'Guests ask if we sleep on board. Where else?'] };
/** Adds the deck to ship S. folk gets the crew who are there. */
export function crewDeck(S, folk) {
  decorMaterials(); const s = census().find(q => q.kind === 'crew'), L = s.levels[0], P = planFloor(s, L, []), x0 = -P.W / 2, z0 = L.zs - P.D / 2, y = Y, H = L.H - .24, b = new Builder(), g = new THREE.Group(), kits = P.rooms.map(r => furnish(P, r)), solid = (x, z, w, d, h = H, o) => S.sp.solid(x0 + x, y, z0 + z, w, h, d, o);
  S.sp.floor(x0, z0, x0 + P.W, z0 + P.D, y); for (const r of P.rooms) b.flat(kits[r.i].finish0[0], x0 + r.x0, z0 + r.z0, x0 + r.x1, z0 + r.z1, y); b.box('trim', 0, y + H, L.zs, P.W, .06, P.D);
  const mat = (x, z) => { const r = roomAt(P, x, z); return r ? kits[r.i].finish0[1] : 'pl_white'; }; for (const w of P.walls) { const ax = w.ax === 'x', cuts = [w.a, w.b, ...w.gaps.flatMap(q => [q[0], q[1]])]; for (const r of P.rooms) for (const v of ax ? [r.x0, r.x1] : [r.z0, r.z1]) if (v > w.a && v < w.b) cuts.push(v); cuts.sort((p, q) => p - q); for (let j = 0; j < cuts.length - 1; j++) { const p = cuts[j], q = cuts[j + 1], c = (p + q) / 2, l = q - p; if (l < .01) continue; const gap = w.gaps.some(e => c > e[0] && c < e[1]), y1 = gap ? 2.1 : 0; for (const sd of [-1, 1]) ax ? b.box(mat(c, w.at + sd * .12), x0 + c, y + y1, z0 + w.at + sd * .035, l, H - y1, .07) : b.box(mat(w.at + sd * .12, c), x0 + w.at + sd * .035, y + y1, z0 + c, .07, H - y1, l); if (!gap) ax ? solid(c, w.at, l, .16) : solid(w.at, c, .16, l); } for (const [p, q] of w.gaps) for (const e of [p + .03, q - .03]) ax ? b.box('steel', x0 + e, y, z0 + w.at, .08, 2.1, .2) : b.box('steel', x0 + w.at, y, z0 + e, .2, 2.1, .08); }
  for (const [x, z, w, d] of [[P.W / 2, -.06, P.W, .12], [P.W / 2, P.D + .06, P.W, .12], [-.06, P.D / 2, .12, P.D], [P.W + .06, P.D / 2, .12, P.D]]) { b.box('pl_white', x0 + x, y, z0 + z, w, H, d); solid(x, z, w + .1, d + .1); } for (const s2 of [-1, 1]) for (let z = 2; z < P.D; z += 4.3) b.box('steel', s2 * (P.W / 2 - .04), y + H - .5, z0 + z, .1, .5, .2); for (const x of [-.55, .55]) b.box('steel', x, y + H - .16, L.zs, .09, .09, P.D - 1); b.box('yellow', 0, y + H - .12, L.zs, .06, .06, P.D - 1);
  g.add(b.group({ cast: false })); let n = 0, small = 0; const uses = []; for (const k of kits) { const f = { b: new Builder(), bits: { cube: [], tube: [], ball3: [] } }; for (const it of k.items) { const p = PIECES[it.name], o = p[4] || {}; n++; p[3](new Local(f, x0 + it.x, y + (it.o.y ?? (o.ceil ? H : o.wall ? o.y : 0)), z0 + it.z, it.ry), it.o, it.n); if (it.solid) solid((it.b[0] + it.b[2]) / 2, (it.b[1] + it.b[3]) / 2, it.b[2] - it.b[0], it.b[3] - it.b[1], it.h, it.h < 1.35 ? { low: 1 } : {}); for (const q of PLACES[it.name] || []) { if (q[4] === 'lie') continue; const c = Math.cos(it.ry), s2 = Math.sin(it.ry); S.seats.push({ x: x0 + it.x + q[0] * c + q[1] * s2, y, z: z0 + it.z - q[0] * s2 + q[1] * c, r: it.ry + q[2], h: q[3], label: 'Sit down' }); } if (it.solid) uses.push(it); } g.add(f.b.group({ cast: false })); Fit.prototype.done.call(f, g); small += f.small;
    const r = k.r, big = r.x1 - r.x0 > 9 ? 2 : 1, len = Math.max(1, Math.round((r.z1 - r.z0) / 8)); if (r.type !== 'corridor' || 1) for (let i = 0; i < big; i++) for (let j = 0; j < len; j++) S.lamps.push({ lx: x0 + r.x0 + (r.x1 - r.x0) * (i + .5) / big, ly: y + 2.4, lz: z0 + r.z0 + (r.z1 - r.z0) * (j + .5) / len, x: 0, y: 0, z: 0, power: 11, color: 0xfff0dc, range: 9, inside: 1, on: () => S.below }); }
  const NAMES = ['Arif', 'Beata', 'Chandra', 'Dinah', 'Emre', 'Fauzi', 'Gita', 'Hugo', 'Indra', 'Jess', 'Kiran', 'Lam', 'Maya', 'Nico', 'Omar', 'Pia', 'Rosli', 'Sana', 'Timo', 'Uma', 'Vik', 'Wani']; let m = 0; for (const k of kits) { const S2 = k.spots.filter(p => p.act !== 'lie' ? p.p < .55 : p.p < .4).slice(0, k.r.type === 'engine' ? 5 : 2); for (const p of S2) { const role = p.role === 'staff' ? k.type.who : p.role === 'guest' || p.role === 'any' ? k.type.who : p.role; folk.push([NAMES[m % NAMES.length], role, x0 + p.x, 4, z0 + p.z, p.r, p.act, p.h, { body: m % 2, top: 1, topColor: role === 'Cook' ? 0 : 1 }, SAYS[role] || SAYS['Crew member']]); m++; } }
  S.g.add(g); S.lower = g; S.crewCount = { rooms: P.rooms.length, pieces: n, small, people: m }; return { g, uses, x0, z0, P, kits };
}

const H2 = Math.PI / 2, W = H2, E = -H2, S0 = Math.PI; // which wall the back stands against
/** More for the guest decks: [piece, x, z, turned, options]. */
const GUEST = {
  0: [['coldrack', -8.3, -41.4, W], ['sink', -3.6, -34.4, S0], ['counterK', 2.4, -34.42, S0], ['drinks', -1.4, -34.5, S0], ['prep', 0, -42.8, 0], ['cart', 4.6, -42.7, 0], ['barrels', -8, -36, 0], ['clock', -4.7, -34.1, S0], ['ext', 7.5, -34.12, S0],
    ['clothesrail', -5.2, 12.55, S0], ['till', -7.9, 12.4, S0], ['foos', 6.1, 10.3, 0], ['vending', 4.1, 12.4, S0], ['brochure', -3.05, 11.9, W], ['ext', 3.52, 12, W]],
  1: [['weights', 4.65, -15.6, W], ['gymrig', 5.4, -19.9, W], ['rower', 7.6, -9.4, E], ['balls', 8.5, -12.4, E], ['cooler', 4.62, -17.4, W], ['mirrorW', 4.38, -13.6, W], ['towels', 4.4, -18.4, W], ['ext', 4.42, -9.6, W],
    ['sofa', -8.35, -10.7, W], ['side', -8.5, -9.1, W], ['ivy', -8.55, -12.6, W], ['linen', -4.7, -16.4, E], ['candles', -4.6, -18.2, E], ['towels', -4.42, -14.4, E], ['tub', -5.5, -9.1, 0],
    ...[-1, 1].flatMap(s => [0, 1, 2, 3].flatMap(k => { const z = 10.4 + k * 7.4; return [['lowcab', s * 1.5, z + 3.95, s * W], ['luggage', s * 2.9, z + .4, 0], ['toilet', s * 2.4, z + 6.92, S0], ['towels', s * 2.6, z + 5.55, 0]]; })),
    ['ext', -1.02, 24.4, E], ['ext', 1.02, 31.8, W]],
  2: [['console', 6.6, 34.2, E], ['sofa', -7.35, 30.2, W], ['lowcab', -7.6, 33.2, W], ['cork', -2.7, 28.1, 0], ['clock', 2.2, 28.1, 0], ['ext', -1.5, 28.16, 0], ['cooler', -7.5, 28.4, 0], ['flag', 7.4, 28.5, 0], ['files', 4.2, 28.42, 0]],
};
export function guestExtras(S) {
  decorMaterials(); const f = { b: new Builder(), bits: { cube: [], tube: [], ball3: [] }, small: 0 }, g = new THREE.Group(); S.extras = { put: 0, no: [] };
  for (const [d, list] of Object.entries(GUEST)) for (const [n, x, z, ry, o0] of list) { const p = PIECES[n]; if (!p) continue; const o = p[4] || {}, y = [1.6, 5.2, 8.8][d], t = Math.abs(Math.sin(ry)) > .5, w = (t ? p[1] : p[0]) / 2, dd = (t ? p[0] : p[1]) / 2, solid = !o.wall && !o.flat;
    // never into something that stands there, a seat, or the spot where somebody uses a thing
    if (solid) { const hit = S.sp.solids.find(q => q.x0 < x + w && q.x1 > x - w && q.z0 < z + dd && q.z1 > z - dd && q.y1 > y + .1 && q.y0 < y + p[2]) || S.sp.uses.find(q => Math.abs(q.y - 1 - y) < .5 && Math.abs(q.x - x) < w + .3 && Math.abs(q.z - z) < dd + .3) || S.seats.find(q => Math.abs(q.y - y) < 1 && Math.abs(q.x - x) < w + .2 && Math.abs(q.z - z) < dd + .2); if (hit) { S.extras.no.push(`${n} ${x},${z}`); continue; } S.sp.solid(x, y, z, w * 2, p[2], dd * 2, p[2] < 1.35 ? { low: 1 } : {}); }
    p[3](new Local(f, x, y + (o.wall ? o.y : 0), z, ry), { ...o0 }, S.extras.put++);
    for (const q of PLACES[n] || []) if (q[4] !== 'lie') { const c = Math.cos(ry), s = Math.sin(ry); S.seats.push({ x: x + q[0] * c + q[1] * s, y, z: z - q[0] * s + q[1] * c, r: ry + q[2], h: q[3], label: 'Sit down' }); } }
  g.add(f.b.group({ cast: false })); Fit.prototype.done.call(f, g); S.inside.add(g); S.more = g;
}
