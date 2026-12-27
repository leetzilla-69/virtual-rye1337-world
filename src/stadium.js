// Bay Stadium: a pitch you can walk onto through the tunnel, benches, goals, floodlights, team shelters, and the people who play, coach and watch.
import * as THREE from 'three';
import { M } from './build.js';
import { hash } from './logic.js';
export const CX = 986, CZ = -560, Y = .14; const Q = Math.PI / 2, HX = 18, HZ = 11, EX = 27.6, EZ = 19.6;
export function buildStadium(ctx, b, sp, big) {
  const cx = CX, cz = CZ, line = (x, z, w, d) => b.box('white', cx + x, Y, cz + z, w, .012, d), G = .12;
  b.flat('grass', cx - 24, cz - 16, cx + 24, cz + 16, Y);
  for (let i = 0; i < 6; i++) b.box('leafDark', cx - 15 + i * 6, Y - .004, cz, 3, .008, HZ * 2); for (const s of [-1, 1]) { line(0, s * HZ, HX * 2 + G, G); line(s * HX, 0, G, HZ * 2); line(s * (HX - 5), 0, G, 12); for (const u of [-1, 1]) line(s * (HX - 2.5), u * 6, 5, G); line(s * (HX - 3.6), 0, .22, .22); }
  line(0, 0, G, HZ * 2); { const r = new THREE.RingGeometry(3.4, 3.52, 48); r.rotateX(-Q); b.geo('white', r, cx, Y + .014, cz); }
  // goals with nets, corner flags
  for (const s of [-1, 1]) { const x = cx + s * HX; for (const u of [-2.4, 2.4]) b.cyl('white', x, Y, cz + u, .06, .06, 2.1, 10).cyl('steel', x + s * 1.2, Y, cz + u, .03, .03, 1.2, 6); b.box('white', x, Y + 2.1, cz, .12, .12, 4.92); for (let i = 0; i < 13; i++) b.box('white', x + s * 1.2, Y, cz - 2.4 + i * .4, .012, 1.2, .012); for (let i = 0; i < 5; i++) b.box('white', x + s * 1.2, Y + .1 + i * .26, cz, .012, .012, 4.8); sp.solid(x + s * .6, Y, cz, 1.3, 2.1, 4.9, {}); for (const u of [-1, 1]) b.cyl('white', x, Y, cz + u * HZ, .02, .02, 1.3, 6).box('coral', x + .16, Y + 1.05, cz + u * HZ, .3, .22, .02); }
  // spectator benches in three steps on both long sides, one seat each metre
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const z = s * (13.4 + k * .95), L = 24 - k * 3, y = Y + k * .38; for (const e of s > 0 ? [-1, 1] : [0]) { const w = e ? (L - 7) / 2 : L, x = e * (3.5 + w / 2); if (w < 1) continue; if (k) { b.box('kerb', cx + x, Y, cz + z, w, k * .38, .95); sp.solid(cx + x, Y, cz + z, w, k * .38, .95, { low: 1 }); } b.box(k % 2 ? 'teal' : 'coral', cx + x, y + .4, cz + z + s * .1, w, .06, .36); for (let i = 0; i <= w / 2; i++) b.box('steel', cx + x - w / 2 + .1 + i * (w - .2) / Math.floor(w / 2), y, cz + z + s * .1, .06, .4, .3); if (!k) sp.solid(cx + x, y, cz + z + s * .1, w, .45, .36, { low: 1 });
    if (!k) for (let i = 0; i < Math.floor(w / 4); i++) { const X = cx + x - w / 2 + 2 + i * 4; ctx.seat(`stadium_${s}_${e}_${i}`, [-.5, .5].map(u => [X + u, y, cz + z + s * .1, s > 0 ? Math.PI : 0]), .46, 'Sit and watch the match'); } } }
  // team shelters, water, balls
  for (const s of [-1, 1]) { const x = cx + s * 15.6, z = cz - 12.6; b.box('glass', x, Y + .1, z - .8, 4, 2, .05).box('trim', x, Y + 2.1, z - .3, 4.1, .06, 1.2).box('coral', x, Y + .4, z - .4, 3.6, .07, .4).box('steel', x, Y, z - .4, 3.4, .4, .08); sp.solid(x, Y, z - .5, 4, 2, .8, {}); for (let i = 0; i < 3; i++) b.ball('white', x - s * 3 + i * .3, Y + .11, z + .2, .11); }
  // advertising boards, floodlights
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.box(['teal', 'coral', 'yellow'][i], cx + s * 20.4, Y, cz - 5 + i * 5, .08, .8, 4.6);
  for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const x = cx + u * 33, z = cz + v * 26; b.cyl('steel', x, 0, z, .3, .42, 24, 12).box('dark', x, 23, z, 4, 2.2, .4); for (let i = 0; i < 8; i++) b.ball('ceilLamp', x - 1.5 + (i % 4), 23.6 + (i >> 2), z - v * .25, .26); sp.lamps.push({ x: cx + u * 15, y: 9, z: cz + v * 9, power: 90, color: 0xf4f8ff, range: 30, on: n => n > .15 }); }
  // way in: a tunnel under the south stand
  for (const s of [-1, 1]) { b.box('kerb', cx + s * 3.3, 0, cz + 26, .4, 3.7, 13); sp.solid(cx + s * 3.3, 0, cz + 26, .4, 4, 13, {}); b.box('ceilLamp', cx + s * 3.08, 3, cz + 26, .03, .1, 11); } b.box('kerb', cx, 3.7, cz + 26, 7, .2, 13); big('Players and guests', cx, 3.95, cz + 32.5, 6.6, .6, 'x', { bg: '#1f5c66' }); b.flat('paving', cx - 3.1, cz + 16, cx + 3.1, cz + 33, Y + .004); b.box('kerb', cx + 5.6, 0, cz + 30, 4.2, 3.7, 3); sp.solid(cx - 5.5, 0, cz + 30, 4, 11, 3, {}); sp.solid(cx + 5.5, 0, cz + 30, 4, 11, 3, {}); b.box('kerb', cx - 5.6, 0, cz + 30, 4.2, 3.7, 3);
  big('Training 8 to 12, match 15 to 21', cx, 13.4, cz - 26.4, 22, 2, 'x', { bg: '#14304a', font: '600 60px Outfit,sans-serif' });
  // the foot of the stands is a wall
  for (let k = 0; k < 40; k++) { const a = (k + .5) / 40 * Math.PI * 2, x = Math.sin(a) * EX, z = Math.cos(a) * EZ; if (z > 0 && Math.abs(x) < 4) continue; sp.solid(cx + x, 0, cz + z, 3.6, 2.2, 3, {}); } void M;
}
/** Who is there when: training in the morning, a match in the afternoon and evening, a groundsman at dawn. */
export function stadiumPeople(at, go) {
  const kit = c => ({ top: 0, topColor: c, bottom: 1 }), p = (x, z) => [CX + x, CZ + z];
  for (const [a, b, n] of [[8, 12, 8], [15, 21, 12]]) for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1, h = k => hash(i * 31 + k * 7 + a), x = s * (2 + h(1) * 10), z = -8 + h(2) * 16, P = [p(x, z), p(x + s * 4 * h(3) - 2, z + 5 * h(4)), p(x - s * (5 + 6 * h(5)), Math.max(-10, Math.min(10, z + 4 - 8 * h(6)))), p(x - s * 3 * h(7), Math.max(-10, z - 5 * h(8)))]; go('Footballer', P, 2.6 + h(9) * 1.6, a, b, { y: Y, loop: 1, shift: i * 5, look: kit(i % 2 ? 1 : 4) }); }
  for (const s of [-1, 1]) { at('Goalkeeper', ...[CX + s * 17.2, Y, CZ], -s * Q, 'idle', 0, 15, 21, { look: kit(6) }); at('Coach', CX + s * 12.6, Y, CZ - 11.9, 0, s > 0 ? 'talk' : 'wave', 0, 8, 21, { look: { top: 1, topColor: 1 } }); }
  for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, k = i % 3, x = (s > 0 ? (i % 4 < 2 ? -1 : 1) * (4.2 + hash(i) * (4.6 - k)) : -9 + hash(i * 3) * 18 + (i % 5) * .2); at('Supporter', CX + x, Y + k * .38, CZ + s * (13.4 + k * .95), s > 0 ? Math.PI : 0, ['sit', 'sittalk', 'sitdrink', 'eat', 'sitphone'][i % 5], .46, i % 6 ? 15 : 8, i % 6 ? 21 : 12); }
  at('Steward', CX - 2.4, Y, CZ + 31, 0, 'idle', 0, 7.5, 21.5, { look: { top: 1, topColor: 5 } }); go('Groundskeeper', [p(-17, -9), p(17, -9), p(17, -3), p(-17, -3), p(-17, 3), p(17, 3), p(17, 9), p(-17, 9)], 1, 5.5, 7.6, { y: Y, turn: 1 });
}
