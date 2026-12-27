// Where every small thing in the city goes at graphics LEVEL 1. Plain data and rules, no engine code, so it can be tested.
// Nothing here has collision. Everything depends only on the block number and a fixed seed, never on play.
import { rng, HOUSES } from './logic.js';
import * as C from './citydata.js';

export const SEED = 1337;
const STONE = [0xe9e3d6, 0xcfc4b2, 0xf4f1ea, 0xb9b2a6], FRAME = [0xf2f0ea, 0x3a3d40, 0x6b5a48, 0xdfe3e2], AWN = [0xb5402f, 0x1f6f78, 0xd6a03c, 0x2f5d8a, 0x5f7d3a, 0x8a3f5f, 0xe4e0d4], ACCENT = [0x8a5f48, 0x5f7a80, 0xb98d5c, 0x7d8a68, 0x9a6a5a, 0xdcd4c4], LEAF = [0x5f8a3e, 0x4f7a3a, 0x7a9a48, 0x3f6b37];
export const SIGNS = ['Kopi Selera', 'Nasi House', 'Tide Books', 'Harbour Dental', 'Lotus Tailor', 'Bayview Pharmacy', 'Roti Corner', 'Golden Wok', 'Mina Florist', 'Coral Optics', 'Rye Cycles', 'Salt & Fern', 'Aurora Phones', 'Marina Laundry', 'Little Lagoon', 'Banyan Clinic', 'Sunny Mart', 'Pixel Repair', 'Anchor Bank', 'Teh Tarik Stop', 'Dockside Gym', 'Pearl Salon', 'Copper Pot', 'Satay Lane', 'North Star Travel', 'Paper Crane', 'Bay Hardware', 'Mangrove Cafe', 'Seri Bakery', 'Wave Music', 'Old Pier Toys', 'Lime Kitchen'];
export const SQUARES = ['KOPI', 'ROTI', '24H', 'INN', 'GYM', 'BOOK', 'SPA', 'CAFE', '50', 'NO', 'GIVE', 'STOP', 'P', 'WALK', 'BUS', 'ONE'];
export const STREETS = ['Harvest Lane', 'Tamarind St', 'Lantern Road', 'Pandan Street', 'Coral Avenue', 'Mercu Road', 'Anchor Street', 'Jasmine Way', 'Tanjung Road', 'Pelita Street', 'Kelapa Lane', 'Mercy Street', 'Orchid Road', 'Senja Street', 'Pier Road', 'Banyan Way'];
const FACES = [[0, 1], [0, -1], [1, 0], [-1, 0]];

/**
 * free(x, z, r): true when a small thing of radius r may stand on the ground there (nothing solid, no door, no prompt).
 * clear(x, z): true when a wall there carries no existing door, sign or prompt.
 */
export function makePlan({ free = () => true, clear = () => true, trees = [], lamps = [] } = {}) {
  const { buildings: B, roofs: RF } = C.makeBuildings(), grid = new Map(), byBlock = new Map(), roofAt = new Map(RF.map(r => [r.x + ',' + r.z, r])), k2 = (x, z) => Math.floor(x / 40) * 1e4 + Math.floor(z / 40);
  const of = (x, z) => [Math.floor((x - 36) / 100), z > 6 ? -1 : z > -10 ? 0 : Math.floor((-z - 10) / 100)], put = (m, k, v) => m.has(k) ? m.get(k).push(v) : m.set(k, [v]);
  for (const o of B) { put(byBlock, of(o.x, o.z).join(), o); for (let x = Math.floor((o.x - o.w / 2 - 2) / 40); x <= Math.floor((o.x + o.w / 2 + 2) / 40); x++) for (let z = Math.floor((o.z - o.d / 2 - 2) / 40); z <= Math.floor((o.z + o.d / 2 + 2) / 40); z++) put(grid, x * 1e4 + z, o); }
  const TB = new Map(), LB = new Map(); for (const t of trees) put(TB, of(t[0], t[1]).join(), t); for (const l of lamps) put(LB, of(l[0], l[1]).join(), l);
  const inside = (x, y, z, not) => (grid.get(k2(x, z)) || []).some(o => o !== not && Math.abs(x - o.x) < o.w / 2 && Math.abs(z - o.z) < o.d / 2 && y > o.y - .1 && y < o.y + o.h);

  function building(o, t, r, P) {
    const pick = a => a[Math.floor(r() * a.length)], base = o.y < 1, top = o.y + o.h, stone = pick(STONE), frame = pick(FRAME), accent = pick(ACCENT), kind = Math.floor(r() * 4), awn = pick(AWN), city = t === 'centre' || t === 'mid' || t === 'coast', nF = Math.floor(o.h / o.floor + .02), sample = r() * 1e6 | 0;
    for (const [nx, nz] of FACES) {
      const W = nx ? o.d : o.w, ry = Math.atan2(nx, nz), at = (u, e) => nx ? [o.x + nx * (o.w / 2 + e), o.z + u] : [o.x + u, o.z + nz * (o.d / 2 + e)], fr = rng(sample + nx * 7 + nz * 31), open = (u, y) => { const q = at(u, .9); return !inside(q[0], y, q[1], o); }, item = (ty, u, y, e, sx = 1, sy = 1, sz = 1, c = 0xffffff, ex = 0) => { const q = at(u, e); P(ty, q[0], y, q[1], ry, sx, sy, sz, c, ex); };
      const seen = open(0, o.y + 2) || open(0, top - 1); if (!seen) continue; const streetSide = base && open(0, o.y + 2) && !inside(...(q => [q[0], o.y + 2, q[1]])(at(0, 5)), o), low = u => clear(...at(u, .5));
      if (o.style === 2) { // warehouse or chimney
        if (W < 6) { for (let y = 5; y < o.h - 2; y += 6) item('strip', 0, o.y + y, .06, W + .24, .3, .14, 0x9aa0a2); if (nx === 1) item('ladder', 0, o.y + 2.6, .16, 1, (o.h - 3) / 3, 1); continue; }
        item('strip', 0, top - .55, .12, W + .5, .6, .26, 0x59646a); item('strip', 0, o.y, .05, W + .1, 1.1, .12, 0x8d8a82); for (let u = -W / 2 + 3; u < W / 2 - 2; u += 10) { item('fin', u, o.y + 1.1, .06, .22, o.h - 1.7, .16, 0x707a7e); if (Math.floor(u) % 2) for (let y = 0; y + 3 < o.h - 1; y += 3) item('pipe', u + .5, o.y + y, .12, 1, 3, 1, 0x8f979a); }
        if (streetSide) for (let u = -W / 2 + 8; u < W / 2 - 6; u += 13) if (low(u)) { item('roller', u, o.y, .08, 1, 1, 1, pick([0xb9bec0, 0x3f6d86, 0xb0563f, 0x8f9a5a])); item('walllamp', u, o.y + 4.6, .1); if (fr() < .6) item('door', u + 4.6, o.y, .06, 1, 1, 1, 0x4a5a60); if (fr() < .5) { const q = at(u + 5.6, 1.1); if (free(q[0], q[1], .7)) P(fr() < .5 ? 'drums' : 'crates', q[0], o.y, q[1], fr() * 6, 1, 1, 1, pick([0x2f5d8a, 0xb5402f, 0xc9b088])); } }
        for (let u = -W / 2 + 5; u < W / 2 - 4; u += 9) item('louvre', u, o.y + o.h - 2.6, .05, 1.6, 1.4); continue;
      }
      if (o.style === 1) { // glass tower: fins and floor bands only, one long piece each
        for (let u = Math.ceil(-W / 2 / (o.bay * 2)) * o.bay * 2; u <= W / 2; u += o.bay * 2) if (open(u, top - 1)) item('fin', u, o.y + (base ? o.floor : 0), .1, .09, o.h - (base ? o.floor : 0), .22, 0xaeb9bd); for (let f = base ? 1 : 0; f <= nF; f += 4) item('strip', 0, o.y + f * o.floor - .16, .13, W + .34, .32, .3, 0x9aa6aa); item('strip', 0, top - .3, .16, W + .5, 1.1, .36, 0x7d888c);
      } else if (o.style === 3) { // house
        const Y = o.y; for (const s of [-1, 1]) { let y = 0; for (; y + 2.4 < o.h; y += 3) item('pipe', s * (W / 2 - .14), Y + y, .1, .8, 3, .8, 0xe8e6de); } item('strip', 0, Y + o.h - .16, .52, W + 1.2, .13, .14, 0xe9e7df); if (nF > 1) item('strip', 0, Y + o.floor - .08, .03, W + .08, .14, .08, 0xf2efe6); item('strip', 0, Y, .03, W + .08, .4, .08, 0x9a958a);
        for (let f = 0; f < nF; f++) for (let k = Math.ceil(-W / 2 / o.bay); k * o.bay + o.bay <= W / 2 + .3; k++) { const u = (k + .5) * o.bay; if (Math.abs(u) + o.bay * .28 > W / 2) continue; const y = Y + (f + .3) * o.floor; item('win', u, y, .02, o.bay * .46, o.floor * .5, 1, frame === 0x3a3d40 ? 0xf2f0ea : frame); if (kind < 2) item('shutter', u, y, .03, o.bay * .46, o.floor * .5, 1, accent); if (kind === 2 && fr() < .6) item('winbox', u, y - .34, .16, o.bay * .46, 1, 1, pick([0xffffff, 0xffe0c0])); if (kind === 3 && f && fr() < .3) item('ac', u, y - .72, .05); }
      } else { // punched windows
        const first = base && o.floor < 6 ? 1 : 0, hi = Math.min(nF, first + Math.floor(30 / o.floor)); item('strip', 0, o.y + nF * o.floor - .12, .14, W + .5, Math.max(.4, top - o.y - nF * o.floor + .1) + .5, .34, stone); item('strip', 0, top + .42, .2, W + .72, .16, .5, stone);
        if (base) item('strip', 0, o.y, .04, W + .1, .22, .12, 0x8a857b); if (first && city) item('strip', 0, o.y + o.floor - .1, .1, W + .3, .2, .26, stone); if (kind === 1) for (let f = first + 1; f < nF; f++) item(f < 9 ? 'strip' : 'fin', 0, o.y + f * o.floor - .07, .06, W + .16, .14, .14, stone);
        for (let k = Math.ceil(-W / 2 / o.bay), n = 0; k * o.bay <= W / 2; k++, n++) { const u = k * o.bay; if ((kind === 1 || (kind === 0 && n % 3 === 0)) && Math.abs(u) < W / 2 - .2) item('fin', u, o.y + first * o.floor, .07, .34, (nF - first) * o.floor, .16, stone); }
        for (const s of [-1, 1]) if (fr() < .75 && open(s * (W / 2 - .3), o.y + 2)) for (let f = 0; f < Math.min(nF, 9); f++) item('pipe', s * (W / 2 - .3), o.y + f * o.floor, .13, 1, o.floor, 1, kind === 2 ? 0x8a5a44 : 0x9aa2a4);
        const col = Math.floor(fr() * 3);
        for (let k = Math.ceil(-W / 2 / o.bay), n = 0; (k + 1) * o.bay <= W / 2 + .35; k++, n++) { const u = (k + .5) * o.bay; if (Math.abs(u) + o.bay * .33 > W / 2 || !open(u, o.y + o.floor * (first + .5))) continue; const suits = (kind === 0 || kind === 2) && t !== 'centre' && n % 3 === col && W > 9, w = o.bay * .6, h = o.floor * .56;
          for (let f = first; f < hi; f++) { const y = o.y + (f + .26) * o.floor; item('win', u, y, .02, w, h, 1, frame); if (kind === 3) item('panel', u, y - o.floor * .37, .035, w, o.floor * .24, 1, accent); if (suits && f > 0 && streetish(at(u, 2.2), o)) item(kind ? 'balcG' : 'balcB', u, o.y + f * o.floor + .02, 0, o.bay * .94, 1, 1, kind ? 0xffffff : 0x3c4448); else if (kind === 2 && fr() < .3) item('awnS', u, y + h, .03, w + .3, 1, 1, awn); if (f > 0 && !suits && fr() < (t === 'centre' ? .12 : .26)) item('ac', u + (fr() - .5) * .5, y - .74, .05); else if (f > 0 && fr() < .05) item('louvre', u, y - .7, .04, .7, .45); } }
      }
      if (city && base && o.style < 1.5 && o.floor < 6 && streetSide) { // shops along the pavement, two or three bays each
        const k0 = Math.ceil(-W / 2 / o.bay), k1 = Math.floor(W / 2 / o.bay + .02); for (let k = k0; k < k1;) { const n = Math.min(k1 - k, Math.max(2, Math.round((o.bay < 2.5 ? 6 : 7.5) / o.bay) - (fr() < .3 ? 1 : 0))), u = (k + n / 2) * o.bay, w = n * o.bay, c = pick(AWN), sg = Math.floor(fr() * SIGNS.length); let ok = true; for (let q = -w / 2; q <= w / 2; q += 1.5) ok &&= low(u + q);
          for (let q = 0; q < n; q++) if (low((k + q + .5) * o.bay)) item(q === (n >> 1) ? 'shopdoor' : 'shopwin', (k + q + .5) * o.bay, o.y + .05 * o.floor, .03, o.bay * .88, o.floor * .75, 1, frame);
          if (ok && w > 3.2) { item('strip', u, o.y + o.floor * .815, .1, w - .3, o.floor * .15, .2, fr() < .5 ? 0x24343a : c); item('sign', u, o.y + o.floor * .89, .215, Math.min(3.2, w - .6), Math.min(3.2, w - .6) / 5.6, 1, 0xffffff, sg); if (fr() < .68) item('awning', u, o.y + o.floor * .8, .12, w - .5, 1, 1, c); if (fr() < .5) item('blade', u + w / 2 - .2, o.y + o.floor * 1.12, .05, 1, 1, 1, 0xffffff, fr() * 8 | 0); if (fr() < .5) item('walllamp', u - w / 2 + .2, o.y + o.floor * .72, .06); for (const s of [-1, 1]) if (fr() < .4) { const q = at(u + s * (w / 2 - .4), .42); if (free(q[0], q[1], .26, o)) P('pot', q[0], o.y, q[1], fr() * 6, 1, 1, 1, pick(LEAF)); } }
          k += n; }
      }
    }
    // ---- roofs ----
    if (o.style === 3) { const f = roofAt.get(o.x + ',' + o.z); if (f) { const s = r() < .5 ? -1 : 1, an = Math.atan2(f.h, f.d / 2); if (r() < .55) P('chimney', o.x + s * o.w * .2, f.y + .7, o.z - o.d * .16, 0, 1, 1, 1, r() < .5 ? 0xa9583c : 0xd8d0c2); if (r() < .4) P('solar', o.x, f.y + f.h * .42, o.z + f.d * .29 + .03, 0, 1, 1, 1, 0xffffff, an); if (r() < .5) P('dish', o.x - s * o.w * .3, f.y + .55, o.z + o.d * .3, r() * 6); if (r() < .4) P('mast', o.x, f.y + f.h - .2, o.z, 0, .5, .35, .5); } return; }
    if (inside(o.x, top + .5, o.z, o)) { // something taller stands on this roof: only the rim is free
      for (let k = 0; k < 6; k++) { const s = k % 2 ? 1 : -1, x = o.x + s * (o.w / 2 - 2.4), z = o.z + (r() - .5) * (o.d - 6); if (![-2, 2].some(e => inside(x + e, top + .5, z, o) || inside(x, top + .5, z + e, o))) P(k < 3 ? 'hvac' : 'planterbed', x, top, z, k < 3 ? 0 : Math.PI / 2, 1, 1, 1, k < 3 ? 0xffffff : pick(LEAF)); } return; }
    if (o.w < 6) { P('beacon', o.x, top, o.z); return; }
    const spot = m => [o.x + (r() - .5) * (o.w - m), o.z + (r() - .5) * (o.d - m)], used = [], place = (ty, m, rad, sx = 1, sy = 1, c = 0xffffff, ry = r() < .5 ? 0 : Math.PI / 2) => { for (let n = 0; n < 5; n++) { const [x, z] = spot(m); if (used.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] + rad)) continue; used.push([x, z, rad]); P(ty, x, top, z, ry, sx, sy, sx, c); return; } }, area = o.w * o.d;
    if (o.style === 2) { for (let k = 0; k < Math.min(9, area / 260); k++) place('turbine', 6, 2, 1.4, 1.4); place('hvac', 8, 3, 1.5, 1.3); for (let k = 0; k < 3; k++) place('skylight', 10, 3.4, 1, 1, 0xffffff, 0); return; }
    place('bulkhead', 8, 3, 1, 1, stone); for (let k = 0; k < Math.min(6, 1 + area / 150); k++) place('hvac', 5, 1.8); for (let k = 0; k < Math.min(5, area / 90); k++) place('vents', 3, .8); if (r() < .4) place('tank', 7, 2, 1, 1, pick([0xdfe5e6, 0x6f8f9a, 0xb08a5c])); if (r() < .5) place('dish', 4, .9); if (r() < (o.h > 40 ? .9 : .3)) { place('mast', 8, 1, 1, o.h > 60 ? 2.2 : 1); if (o.h > 40) P('beacon', o.x, top, o.z); } if (r() < .3) for (let k = 0; k < 3; k++) place('solarflat', 6, 2.2, 1, 1, 0xffffff, 0);
  }
  const streetish = (q, o) => !inside(q[0], o.y + 5, q[1], o);

  // ---- pavements, kerbs and what stands along them ----
  function edges(i, j, t, a, r, P) {
    const W = a.x1 - a.x0, D = a.z1 - a.z0, E = [[C.hor(i, j), W, 0, u => [a.x0 + u, a.z1], [0, 1]], [C.hor(i, j + 1), W, Math.PI, u => [a.x1 - u, a.z0], [0, -1]], [C.ver(i, j), D, -Math.PI / 2, u => [a.x0, a.z0 + u], [-1, 0]], [C.ver(i + 1, j), D, Math.PI / 2, u => [a.x1, a.z1 - u], [1, 0]]], y = t === 'homes' || t === 'park' ? .012 : .12, raised = y > .1;
    for (const [on, L, ry, f, n] of E) {
      if (!on) continue; const at = (u, inset) => { const q = f(u); return [q[0] - n[0] * inset, q[1] - n[1] * inset]; }, st = (ty, u, inset, rad, c = 0xffffff, ex = 0, turn = 0) => { const q = at(u, inset); if (free(q[0], q[1], rad)) { P(ty, q[0], y, q[1], ry + turn, 1, 1, 1, c, ex); return true; } };
      { const q = at(L / 2, .14); P('strip', q[0], 0, q[1], ry, L, raised ? .145 : .075, .3, 0xbdb8ac); const e = at(L / 2, -.42); P('paint', e[0], .013, e[1], ry, L - 6, 1, .1, 0xf0eee4); }
      for (let u = 14; u < L - 8; u += 27) { const q = at(u, -.24); P('drain', q[0], .012, q[1], ry); } for (const u of [1.9, L - 1.9]) { const q = at(u, .62); P('tactile', q[0], y + .004, q[1], ry); }
      if (t === 'homes' || t === 'industry') { const ps = [7, 31, 55, L - 7].filter(u => n[1] === 1); let last = null; for (const u of ps) { const q = at(u, .4); if (!free(q[0], q[1], .3)) { last = null; continue; } P(r() < .2 ? 'poleT' : 'pole', q[0], 0, q[1], ry); if (last) { const l = Math.hypot(q[0] - last[0], q[1] - last[1]); P('wire', (q[0] + last[0]) / 2, 7.55, (q[1] + last[1]) / 2, ry, l, 1, 1); } last = q; } }
      if (t === 'park') { for (let u = 9; u < L - 8; u += 15) { st('bench', u, 3.2, .8); st('shrub', u + 4, 3.6 + r(), .4, LEAF[u % 4 | 0]); st('flowers', u + 7, 3.3, .3); } }
      const pool = t === 'centre' ? ['bin', 'bollard', 'bollard', 'planter', 'bike', 'hydrant', 'kiosk', 'meter'] : t === 'industry' ? ['ubox', 'hydrant', 'bin'] : t === 'homes' || t === 'park' ? ['bin', 'hydrant', 'postbox', 'ubox'] : ['bin', 'planter', 'meter', 'bike', 'hydrant', 'postbox', 'ubox', 'bollard']; for (let u = 6 + r() * 4; u < L - 6; u += (t === 'centre' || t === 'mid' ? 5 : 15) + r() * 5) { const ty = pool[Math.floor(r() * pool.length)]; if (ty === 'bollard') for (let k = 0; k < 3; k++) st(ty, u + k * 1.5, .5, .2); else st(ty, u, ['bike', 'planter', 'kiosk'].includes(ty) ? .62 : .5, .45, ty === 'planter' ? LEAF[r() * 4 | 0] : 0xffffff); }
      if (t === 'centre' || t === 'mid' || t === 'faith' || t === 'stadium') for (let u = 10 + r() * 5; u < L - 9; u += 12 + r() * 9) { if (r() < .55) st('bench', u, 3.3, .9); else { st('planterbed', u, 3.4, 1, LEAF[r() * 4 | 0]); } }
      st('rsign', 5.2, .5, .3, 0xffffff, [8, 9, 12, 15][r() * 4 | 0], Math.PI / 2 * (r() < .5 ? 1 : -1)); if (r() < .5) st('rsign', L * .56, .5, .3, 0xffffff, [8, 9, 13][r() * 3 | 0], Math.PI / 2);
    }
  }

  // ---- junction at the south-west corner of the block, and the two roads that leave it ----
  function roads(i, j, r, P) {
    const x = C.VX(i), z = C.HZ(j), hh = C.halfH(j), hv = C.halfV(i), oldRoad = j === 0 && (i === -1 || i === -2 || i === 0), arms = [0, 1, 2, 3].filter(d => C.canGo(i, j, d)), big = ['centre', 'mid', 'stadium'].some(t => [[i, j], [i - 1, j], [i, j - 1], [i - 1, j - 1]].some(q => q[1] >= 0 && C.blockType(...q) === t));
    if (arms.length > 2 && !(j === 0 && i <= 0 && i >= -1)) for (const d of arms) { // a car on this arm drives towards the junction with heading -dir
      const [ox, oz] = C.heading(d), hx = -ox, hz = -oz, own = d % 2 ? hv : hh, cross = d % 2 ? hh : hv, ry = Math.atan2(-hx, -hz), p = (al, lf) => [x + ox * al + hz * lf, z + oz * al - hx * lf];
      const zc = p(cross + 2.6, 0); P('zebra', zc[0], .017, zc[1], ry, own / 6, 1, 1); const s = p(cross + 4.9, own / 2); P('paint', s[0], .018, s[1], ry, own - .7, 1, .38, 0xf0eee4); if (big) { const ar = p(cross + 9, own / 2); P('arrow', ar[0], .018, ar[1], ry + Math.PI); }
      const c = p(cross + .7, own + .7); if (!free(c[0], c[1], .32)) continue; const code = ((i + 20) * 40 + j) * 2 + d % 2;
      if (big && arms.length > 2) { P('traffic', c[0], 0, c[1], ry, own / 6, 1, 1); P('lens', c[0], 0, c[1], ry, own / 6, 1, 1, 0xffffff, code); } else P('rsign', c[0], 0, c[1], ry, 1, 1, 1, 0xffffff, 10 + (d % 2)); if (d === 0) P('nameplate', c[0] + 1.1, 0, c[1] - .1, 0, 1, 1, 1, 0xffffff, ((i + 14) * 5 + j * 3) % 16);
    }
    if (oldRoad) return; if (C.hor(i, j)) for (const u of [28, 71]) { const q = r() * 2 - 1; P('manhole', x + u, .012, z + q * 2 + (q < 0 ? -1.4 : 1.4)); } if (C.ver(i, j)) for (const u of [33, 67]) P('manhole', x + (r() < .5 ? 2.6 : -2.6), .012, z - u);
    for (const [a, w] of [[C.hor(i, j), 0], [C.ver(i, j), 1]]) if (a) for (let k = 0; k < 2; k++) { const u = 18 + r() * 60, s = (r() - .5) * 6; P('patch', w ? x + s : x + u, .008, w ? z - u : z + s, r() * .3 + w * Math.PI / 2, 1 + r() * 2.4, 1, .8 + r()); }
  }

  /** The home street, which was modelled by hand: only what is missing there. */
  function oldTown(i, r, P) {
    if (i === 0) return; const hs = [...HOUSES.map((h, k) => [h[0], -10.4, 1, k]), ...[50, 62, 74].flatMap((x, k) => [[x, -10.4, 1, k + 3], [x, 10.4, -1, k + 1]])];
    for (const [x, zf, f, k] of hs) { const z = zf - f * 4.5, ry = f > 0 ? 0 : Math.PI, s = k % 2 ? 1 : -1; P('strip', x, 5.94, zf + f * .56, ry, 10.6, .13, .14, 0xe9e7df); for (const q of [-1, 1]) for (let y = 0; y < 5.5; y += 2.95) P('pipe', x + q * 4.78, y, z + f * 4.1, q * Math.PI / 2, .85, 2.95, .85, 0xe4e1d8); P('ac', x + s * 4.72, 3.4, z - f * 1.2, s * Math.PI / 2); P('ac', x - s * 4.72, 3.6, z + f * .6, -s * Math.PI / 2); P('louvre', x + s * 4.72, 5.1, z + f * 1.6, s * Math.PI / 2, .6, .4); if (k % 2) P('chimney', x + 2.2, 6.7, z, 0, 1, 1, 1, 0xa9583c); else P('dish', x - 2.6, 6.75, z + f * 2.3, ry + .5); }
    for (const [x, y] of [[-10.25, 7.3], [-10.25, 10.5]]) for (const z of [-16.4, -12]) P('ac', x, y, z, -Math.PI / 2); for (let f = 0; f < 4; f++) for (const z of [-18.6, -9.6]) P('pipe', -10.14, .15 + f * 3.2, z, -Math.PI / 2, 1, 3.2, 1, 0x9aa2a4); P('hvac', -4.5, 13.05, -12, 0); P('vents', -1, 13.05, -16.6, 0); P('dish', 3.5, 13.05, -11.4, 1); P('mast', -8.8, 13.05, -11, 0);
    const px = [-74, -50.2, -25, -12.4, 8, 29.4]; let last = null; for (const x of px) { if (!free(x, -6.72, .2)) { last = null; continue; } P(x === -25 ? 'poleT' : 'pole', x, 0, -6.72, 0); if (last !== null) P('wire', (x + last) / 2, 7.55, -6.72, 0, x - last); last = x; }
    for (let x = -68; x < 28; x += 34) P('drain', x, .012, 3.72, 0); for (const [x, z] of [[-55, 1.6], [-8, -1.8], [24, 1.4], [62, -1.5]]) P('manhole', x, .012, z); for (const [x, z, c, e] of [[-60, 4.5, 0, 8], [10.5, 4.5, 0, 9], [46, -4.5, 0, 8]]) if (free(x, z, .25)) P('rsign', x, .12, z, Math.PI / 2, 1, 1, 1, 0xffffff, e);
    for (const [x, z, ty] of [[-57, 6.6, 'postbox'], [-70.5, 6.5, 'hydrant'], [47, 6.5, 'bin'], [57, 6.5, 'planterbed'], [68, 6.5, 'planterbed'], [47.4, -6.5, 'hydrant']]) if (free(x, z, .5)) P(ty, x, .12, z, 0, 1, 1, 1, ty === 'planterbed' ? LEAF[1] : 0xffffff);
  }

  /** All pieces of one block: calls P(type, x, y, z, ry, sx, sy, sz, color, extra). j = -1 is the seafront strip. */
  function block(i, j, P) {
    if (i < C.VMIN || i >= C.VMAX || j < -1 || j > C.HMAX + 8) return; const r = rng(SEED * 977 + i * 1931 + j * 389 + 5);
    if (j >= C.HMAX) return hills(i, j, r, P); const t = j < 0 ? 'coast' : C.blockType(i, j);
    if (t === 'coast') { if (i < -2 || i > 0) { const x0 = C.VX(i) + 6; for (let u = 2; u < 90; u += 9 + r() * 5) { if (free(x0 + u, 37.6, .9)) P(r() < .5 ? 'bench' : 'planterbed', x0 + u, .12, 37.6, 0, 1, 1, 1, LEAF[r() * 4 | 0]); } for (let u = 0; u < 98; u += 14) if (free(x0 - 6 + u, 40.7, .3)) P('bollamp', x0 - 6 + u, .12, 40.7, 0); P('strip', x0 + 44, 0, 7.14, 0, 100, .145, .3, 0xbdb8ac); P('strip', x0 + 44, 0, 38.86, 0, 100, .145, .3, 0xbdb8ac); } }
    else if (t === 'old') { oldTown(i, r, P); roads(i, j, r, P); }
    else { const a = C.blockRect(i, j); roads(i, j, r, P); if (t !== 'green' && t !== 'airport') edges(i, j, t, a, r, P);
      const W = a.x1 - a.x0, D = a.z1 - a.z0; if (t === 'homes') { for (const o of byBlock.get(i + ',' + j) || []) { const s = o.z > (a.z0 + a.z1) / 2 ? 1 : -1, zf = o.z + s * o.d / 2, ry = s > 0 ? 0 : Math.PI, ze = s > 0 ? a.z1 - 2.6 : a.z0 + 2.6, len = Math.abs(ze - zf), hc = LEAF[r() * 4 | 0]; if (clear(o.x, zf + s * .5)) { P('housedoor', o.x, o.y, zf + s * .05, ry, 1, 1, 1, AWN[r() * AWN.length | 0]); P('path', o.x, .016, (zf + ze) / 2 + s * .4, ry, 1.3, 1, len - .8); P('mailbox', o.x + 1.2, 0, ze - s * .5, ry); }
          for (const u of [-3.6, -2.5, 2.5, 3.6]) if (r() < .8 && free(o.x + u, zf + s * .7, .2, o)) P(r() < .3 ? 'flowers' : 'shrub', o.x + u, 0, zf + s * .75, r() * 6, .8 + r() * .5, .7 + r() * .4, .8 + r() * .5, hc); for (let u = -8; u <= 8; u += .95) if (Math.abs(u) > 1.6 && Math.abs(u) < 7.4 + r() && free(o.x + u, ze - s * .35, .3)) P('hedge', o.x + u, 0, ze - s * .45, ry, 1, 1, 1, hc); if (r() < .5 && free(o.x + 6.6, o.z + s * 2, 1.2)) P('shed', o.x + 6.9, 0, o.z - s * 3, ry, 1, 1, 1, ACCENT[r() * 6 | 0]); }
        for (let k = 0; k < 26; k++) { const x = a.x0 + 5 + r() * (W - 10), z = (a.z0 + a.z1) / 2 + (r() - .5) * 16; if (free(x, z, .6)) P(r() < .5 ? 'shrub' : 'tuft', x, 0, z, r() * 6, 1 + r() * .6, .8 + r() * .5, 1 + r() * .6, LEAF[r() * 4 | 0]); } }
      if (t === 'park' || t === 'green') for (let k = 0; k < (t === 'park' ? 170 : 90); k++) { const x = a.x0 + 4 + r() * (W - 8), z = a.z0 + 4 + r() * (D - 8), v = r(); if (free(x, z, .5) && !inside(x, 1, z)) P(v < .6 ? 'tuft' : v < .75 ? 'flowers' : v < .95 ? 'shrub' : 'rock', x, 0, z, r() * 6, .8 + r() * .8, .7 + r() * .7, .8 + r() * .8, v > .95 ? 0xa8a498 : LEAF[r() * 4 | 0]); }
    }
    for (const o of byBlock.get(i + ',' + j) || []) building(o, t, rng(SEED + Math.round(o.x * 31 + o.z * 17 + o.y * 7)), P);
    for (const q of TB.get(i + ',' + j) || []) if (q[3] > .1 && q[3] < .2) P('grate', q[0], q[3] + .006, q[1], 0); for (const q of LB.get(i + ',' + j) || []) P(t === 'centre' || t === 'mid' || t === 'coast' ? 'lampban' : 'lampfoot', q[0], .1, q[1], q[2] * Math.PI / 2, 1, 1, 1, AWN[(i + j + 40) % 6]);
  }
  /** Highlands: bushes, grass and boulders, only on gentle ground and never on the road. */
  function hills(i, j, r, P) { const x0 = C.VX(i), z0 = C.HZ(C.HMAX) - 22 - (j - C.HMAX) * 100; for (let k = 0; k < 150; k++) { const x = x0 + r() * 100, z = z0 - r() * 100, y = C.hill(x, z), slope = Math.max(Math.abs(C.hill(x + 1.5, z) - y), Math.abs(C.hill(x, z + 1.5) - y)) / 1.5, v = r(), s = .9 + r(); if (slope > .55 || C.nearPass(x, z, 8) || Math.hypot(x - C.SUMMIT[0], z - C.SUMMIT[1]) > 0 && Math.hypot(x - C.SUMMIT[0], z - C.SUMMIT[1]) < 32) continue; P(v < .62 ? 'tuft' : v < .86 ? 'shrub' : v < .93 ? 'flowers' : 'rock', x, y - .06, z, r() * 6, s, s * (.7 + r() * .4), s, v >= .93 ? 0x9a978c : LEAF[r() * 4 | 0]); } }
  return { block, cells: () => { const o = []; for (let i = C.VMIN; i < C.VMAX; i++) for (let j = -1; j < C.HMAX + 9; j++) o.push([i, j]); return o; }, centre: (i, j) => j < 0 ? [C.VX(i) + 50, 23] : j >= C.HMAX ? [C.VX(i) + 50, C.HZ(C.HMAX) - 72 - (j - C.HMAX) * 100] : [C.VX(i) + 50, C.HZ(j) - (j ? 50 : 55)], inside };
}
