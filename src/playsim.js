// Rules of the games people play at a real table, board or lane. Pure: a state and a move give the next state, so two browsers agree.
// Every game: start(), turn(s) → 0 | 1, valid(m), apply(s, m) → { s, anim, say }, over(s) → null | 0 | 1 | 'draw', ai(s, level, random), check(s) for states from outside.
import { roll, bowlState, bowlScore } from './life.js';
const num = (v, a, b) => Number.isFinite(v) && v >= a && v <= b, r4 = v => Math.round(v * 1e4) / 1e4, gauss = r => (r() + r() + r() + r() - 2) * .87;

// ---------- pool: eight-ball, in metres, table middle at 0, 0, long side along x ----------
export const TX = 1.07, TZ = .52, BR = .028, POCKETS = [[-TX, -TZ], [0, -TZ - .012], [TX, -TZ], [-TX, TZ], [0, TZ + .012], [TX, TZ]], PR = [.062, .052, .062, .062, .052, .062];
export const groupOf = i => i === 0 ? null : i === 8 ? 'e' : i < 8 ? 'f' : 's';
const RACK = [1, 9, 2, 10, 8, 3, 11, 4, 12, 5, 6, 13, 7, 14, 15];
/** One shot. b: 16 places or 0 when potted. Returns the path, the balls that fell and the first ball touched. */
export function shoot(b0, angle, power, keep = true) {
  const H = 1 / 300, B = b0.map(p => p ? { x: p[0], z: p[1], vx: 0, vz: 0 } : null), v = .5 + power * 4.3, fell = [], path = []; let first = 0; B[0].vx = Math.cos(angle) * v; B[0].vz = Math.sin(angle) * v; let knocks = [];
  for (let n = 0; n < 300 * 14; n++) {
    let go = false; for (let i = 0; i < 16; i++) { const p = B[i]; if (!p) continue; const s = Math.sqrt(p.vx * p.vx + p.vz * p.vz); if (s > 0) { const k = Math.max(0, s - (.28 + s * .16) * H) / s; p.vx *= k; p.vz *= k; if (s < .012) p.vx = p.vz = 0; else go = true; p.x += p.vx * H; p.z += p.vz * H; } }
    for (let i = 0; i < 16; i++) { const p = B[i]; if (!p) continue; for (let k = 0; k < 6; k++) { const dx = p.x - POCKETS[k][0], dz = p.z - POCKETS[k][1]; if (dx * dx + dz * dz < PR[k] * PR[k]) { fell.push(i); B[i] = null; knocks.push([n, 2]); break; } } if (!B[i]) continue; if (Math.abs(p.x) > TX - BR) { p.x = Math.sign(p.x) * (TX - BR); p.vx *= -.76; p.vz *= .96; knocks.push([n, 1]); } if (Math.abs(p.z) > TZ - BR) { p.z = Math.sign(p.z) * (TZ - BR); p.vz *= -.76; p.vx *= .96; knocks.push([n, 1]); } }
    for (let i = 0; i < 16; i++) for (let j = i + 1; j < 16; j++) { const p = B[i], q = B[j]; if (!p || !q) continue; const dx = q.x - p.x, dz = q.z - p.z, d2 = dx * dx + dz * dz; if (d2 >= 4 * BR * BR || !d2) continue; const d = Math.sqrt(d2), nx = dx / d, nz = dz / d, rel = (p.vx - q.vx) * nx + (p.vz - q.vz) * nz, o = (2 * BR - d) / 2; p.x -= nx * o; p.z -= nz * o; q.x += nx * o; q.z += nz * o; if (rel > 0) { const k = rel * .97; p.vx -= k * nx; p.vz -= k * nz; q.vx += k * nx; q.vz += k * nz; if (!first && i === 0) first = j; knocks.push([n, 0]); } }
    if (keep && n % 5 === 0) path.push(B.map(p => p ? [p.x, p.z] : 0)); if (!go) break;
  }
  return { b: B.map(p => p ? [r4(p.x), r4(p.z)] : 0), fell, first, path, knocks };
}
const free = (b, x, z) => b.every((p, i) => !i || !p || Math.hypot(p[0] - x, p[1] - z) > BR * 2.1);
export const POOL = {
  title: 'Pool', start: () => { const b = [[-.55, 0]]; let k = 0; for (let r = 0; r < 5; r++) for (let j = 0; j <= r; j++) b[RACK[k++]] = [r4(.5 + r * BR * 1.76), r4((j - r / 2) * BR * 2.03)]; return { b, t: 0, g: '', w: null, n: 0 }; },
  turn: s => s.t, valid: m => Array.isArray(m) && num(m[0], -10, 10) && num(m[1], 0, 1), over: s => s.w,
  group: (s, p) => s.g ? (p === 0 ? s.g : s.g === 'f' ? 's' : 'f') : '', left: (s, g) => s.b.filter((p, i) => p && groupOf(i) === g).length,
  apply(s, m) {
    const mine = POOL.group(s, s.t), need = mine ? (POOL.left(s, mine) ? mine : 'e') : '', q = shoot(s.b, m[0], m[1]), n = { b: q.b, t: s.t, g: s.g, w: null, n: s.n + 1 }, own = q.fell.filter(i => i && i !== 8); let foul = '';
    if (!q.first) foul = 'Nothing was hit.'; else if (need && groupOf(q.first) !== need) foul = 'Wrong ball first.'; if (q.fell.includes(0)) { foul = 'The white went down.'; n.b[0] = [-.55, 0]; for (let k = 1; !free(n.b, ...n.b[0]) && k < 40; k++) n.b[0] = [r4(-.55 - .01 * k), r4((k % 2 ? 1 : -1) * k * .012)]; }
    let say = foul; if (q.fell.includes(8)) { const good = !foul && need === 'e'; n.w = good ? s.t : 1 - s.t; return { s: n, anim: q, say: good ? 'The eight is down. Game.' : 'The eight went down too early.' }; }
    if (!foul && !n.g && own.length) { const g = groupOf(own[0]); n.g = s.t === 0 ? g : g === 'f' ? 's' : 'f'; say = g === 'f' ? 'Full colours.' : 'Stripes.'; }
    const g2 = POOL.group(n, s.t), stay = !foul && own.some(i => groupOf(i) === g2); if (!stay) n.t = 1 - s.t; else say ||= own.length > 1 ? 'Two at once!' : 'In.'; return { s: n, anim: q, say };
  },
  ai(s, lv = 1, r = Math.random) {
    const c = s.b[0], g = POOL.group(s, s.t), want = g ? (POOL.left(s, g) ? g : 'e') : '', L = []; for (let i = 1; i < 16; i++) { const p = s.b[i]; if (!p || (want ? groupOf(i) !== want : i === 8)) continue; for (let k = 0; k < 6; k++) { const px = POCKETS[k][0], pz = POCKETS[k][1], d = Math.hypot(px - p[0], pz - p[1]), gx = p[0] - (px - p[0]) / d * BR * 2, gz = p[1] - (pz - p[1]) / d * BR * 2, e = Math.hypot(gx - c[0], gz - c[1]), cos = ((gx - c[0]) * (px - p[0]) + (gz - c[1]) * (pz - p[1])) / (d * e || 1); if (cos < .3) continue; let clear = 1; const seg = (x0, z0, x1, z1, skip) => { const l = Math.hypot(x1 - x0, z1 - z0); s.b.forEach((q, j) => { if (!q || !j || j === i || skip === j) return; const u = ((q[0] - x0) * (x1 - x0) + (q[1] - z0) * (z1 - z0)) / (l * l || 1); if (u > 0 && u < 1 && Math.hypot(x0 + (x1 - x0) * u - q[0], z0 + (z1 - z0) * u - q[1]) < BR * 1.98) clear = 0; }); }; seg(c[0], c[1], gx, gz); seg(p[0], p[1], px, pz); L.push([clear * 3 + cos * 1.6 - d * .7 - e * .35, Math.atan2(gz - c[1], gx - c[0]), Math.min(1, .16 + (d + e * .6) * .24 / cos)]); } }
    L.sort((a, b) => b[0] - a[0]); const err = [.035, .013, .004][lv] * gauss(r); if (!s.n) return [err, .95]; if (!L.length) { const i = s.b.findIndex((p, j) => p && j && (!want || groupOf(j) === want)), p = s.b[i] || [0, 0]; return [Math.atan2(p[1] - c[1], p[0] - c[0]) + err, .4]; } return [r4(L[0][1] + err), r4(L[0][2])];
  },
  check: s => s && Array.isArray(s.b) && s.b.length === 16 && s.b.every(p => p === 0 || Array.isArray(p) && num(p[0], -1.2, 1.2) && num(p[1], -.7, .7)) && s.b[0] && [0, 1].includes(s.t) && ['', 'f', 's'].includes(s.g) && [null, 0, 1].includes(s.w) && num(s.n, 0, 999),
};

// ---------- darts: 301, exact finish, places in metres from the middle of the board ----------
export const DARTS_ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5], BOARD = .17;
export function dartScore(x, y) { const d = Math.hypot(x, y); if (d < .0075) return [50, 'Bullseye']; if (d < .017) return [25, 'Outer bull']; if (d > BOARD) return [0, 'Off the board']; const n = DARTS_ORDER[Math.floor(((Math.atan2(x, y) / (Math.PI * 2) + 1 + 1 / 40) % 1) * 20)]; return d > .096 && d < .108 ? [n * 3, 'Triple ' + n] : d > .159 ? [n * 2, 'Double ' + n] : [n, String(n)]; }
export const DARTS = {
  title: 'Darts', start: () => ({ p: [301, 301], t: 0, d: 0, v: 301, h: [], w: null }), turn: s => s.t, valid: m => Array.isArray(m) && num(m[0], -.6, .6) && num(m[1], -.6, .6), over: s => s.w,
  apply(s, m) { const [n, name] = dartScore(m[0], m[1]), q = { ...s, p: s.p.slice(), h: [...(s.d ? s.h : []), [r4(m[0]), r4(m[1])]], d: s.d + 1 }; q.p[s.t] -= n; let say = name; if (q.p[s.t] === 0) { q.w = s.t; return { s: q, anim: m, say: name + '. Game!' }; } if (q.p[s.t] < 0) { q.p[s.t] = s.d ? s.v : s.p[s.t]; q.d = 3; say = name + '. Too many, the turn does not count.'; } if (q.d >= 3) { q.t = 1 - s.t; q.d = 0; q.v = q.p[q.t]; } return { s: q, anim: m, say }; },
  ai(s, lv = 1, r = Math.random) { const left = s.p[s.t], k = [.08, .05, .028][lv], at = (n, d) => { const a = DARTS_ORDER.indexOf(n) / 20 * Math.PI * 2; return [Math.sin(a) * d, Math.cos(a) * d]; }, [x, y] = left > 60 ? at(20, .102) : left === 50 ? [0, 0] : left <= 20 ? at(left, .13) : left <= 40 && left % 2 === 0 ? at(left / 2, .165) : at(Math.min(20, left - 20 > 0 ? left - 20 : left), .13); return [r4(x + gauss(r) * k), r4(y + gauss(r) * k)]; },
  check: s => s && Array.isArray(s.p) && s.p.length === 2 && s.p.every(v => Number.isInteger(v) && v >= 0 && v <= 301) && [0, 1].includes(s.t) && [0, 1, 2, 3].includes(s.d) && num(s.v, 0, 301) && Array.isArray(s.h) && s.h.length < 4 && s.h.every(h => DARTS.valid(h)) && [null, 0, 1].includes(s.w),
};

// ---------- bowling: five frames each, on the real lane ----------
export const BOWL = {
  title: 'Bowling', start: () => ({ r: [[], []], t: 0, up: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], w: null }), turn: s => s.t, over: s => s.w, valid: m => Array.isArray(m) && num(m[0], -.45, .45) && num(m[1], -.12, .12) && num(m[2], -1, 1),
  apply(s, m) { const q = roll(m[0], m[1], m[2], s.up, true), k = q.down.length, n = { r: s.r.map(a => a.slice()), t: s.t, up: s.up.filter(i => !q.down.includes(i)), w: null }, was = bowlState(s.r[s.t]); n.r[s.t].push(k); const now = bowlState(n.r[s.t]); let say = k === 10 ? 'Strike!' : now.up === 10 && !n.up.length ? 'Spare!' : k ? k + (k > 1 ? ' pins' : ' pin') : 'Nothing falls'; if (now.done || now.f !== was.f) { n.t = 1 - s.t; n.up = BOWL.start().up; } else if (now.up === 10) n.up = BOWL.start().up; if (n.r.every(a => bowlState(a).done)) { const [a, b] = n.r.map(a => bowlScore(a)); n.w = a === b ? 'draw' : a > b ? 0 : 1; } return { s: n, anim: q, say }; },
  ai: (s, lv = 1, r = Math.random) => { const k = [1.5, .8, .4][lv], side = s.up.length < 10 ? (s.up.reduce((a, i) => a + [0, -1, 1, -2, 0, 2, -3, -1, 1, 3][i], 0) / s.up.length) * .1 : .06; return [r4(Math.max(-.45, Math.min(.45, side + gauss(r) * .05 * k))), r4(Math.max(-.1, Math.min(.1, gauss(r) * .009 * k))), 0]; },
  check: s => s && Array.isArray(s.r) && s.r.length === 2 && s.r.every(a => Array.isArray(a) && a.length < 13 && a.every(v => Number.isInteger(v) && v >= 0 && v <= 10)) && [0, 1].includes(s.t) && Array.isArray(s.up) && s.up.length <= 10 && s.up.every(i => Number.isInteger(i) && i >= 0 && i < 10) && [null, 0, 1, 'draw'].includes(s.w),
};

// ---------- singing: words arrive on the beat, on one of three heights. All words are our own ----------
export const LYRICS = [
  ['Harbour lights are coming on', 'one by one along the bay', 'every boat has found a home', 'every gull has gone away', 'Hold my hand and count them slow', 'gold on water, gold on stone', 'I have seen a hundred towns', 'this is where I am not alone'],
  ['Rain on Casuarina Road', 'taps a tune upon the tin', 'leave your shoes beside the door', 'let the smell of rain come in', 'Someone put the kettle on', 'someone hums a song I know', 'let it rain till half past ten', 'I have nowhere else to go'],
  ['Kopi at six and the street is awake', 'steam on the window and bread on a plate', 'Uncle is telling the story again', 'this time the fish was as big as a train', 'Stir it up slowly and pass me the spoon', 'morning is yellow and over too soon', 'one for the road and then one for the pier', 'nobody hurries on mornings like here'],
  ['Night drive, windows open wide', 'coast road running by our side', 'radio is playing low', 'nobody asks where we go', 'Turn left where the city ends', 'follow where the shoreline bends', 'headlights on a silver sea', 'just the road and you and me'],
];
export function chart(i, bpm) { const e = 30 / bpm, out = [], L = LYRICS[i]; L.forEach((line, k) => { const W = line.split(' '), t0 = 8 + k * 16, st = W.length > 7 ? 1.75 : 2; W.forEach((w, j) => out.push({ t: (t0 + j * st) * e, w, line: k, lane: (i * 5 + k * 3 + j * (k % 2 ? 2 : 1) + (j >> 1)) % 3 })); }); return out; }
export const songLength = (i, bpm) => (8 + LYRICS[i].length * 16 + 4) * 30 / bpm;
export const judge = dt => { const a = Math.abs(dt); return a < .1 ? 3 : a < .2 ? 1 : 0; };
export const GAMES = { pool: POOL, darts: DARTS, bowl: BOWL };
