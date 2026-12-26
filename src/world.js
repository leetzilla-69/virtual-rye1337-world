// The Residential District: street, houses, park, promenade, beach, distant city and hills.
import * as THREE from 'three';
import { M, G, Builder, wall, glazing, door, sign, trees, palms, canvasTex, noFlip } from './build.js';
import { HOUSES, hash, rng } from './logic.js';
import { hill } from './citydata.js';
import { seabed } from './seasim.js';

const ROAD_X = 36;
/** Bare ground height, before floors are added. The beach falls away to the sea. */
export const terrain = (x, z) => z < -1130 ? hill(x, z) : z < 46.2 ? 0 : seabed(x, z);

export function buildStreet(ctx) {
  const { scene, sp } = ctx, b = new Builder();
  // ---- ground ----
  b.flat('asphalt', -82, -4, 92, 4, 0).flat('asphalt', 32, 4, 40, 38, 0).flat('asphalt', 32, -104, 40, -4, 0);
  const side = (x0, x1, z0, z1) => { b.box('paving', (x0 + x1) / 2, -.05, (z0 + z1) / 2, x1 - x0, .17, z1 - z0); sp.floor(x0, z0, x1, z1, .12); };
  side(-82, 32, -7, -4); side(40, 92, -7, -4); side(-82, 32, 4, 7); side(40, 92, 4, 7); side(29, 32, 7, 40); side(40, 43, 7, 40); side(29, 32, -104, -7); side(40, 43, -104, -7);
  const kerb = (x0, x1, z) => b.box('kerb', (x0 + x1) / 2, -.05, z, x1 - x0, .19, .16); for (const z of [-4.02, 4.02]) { kerb(-82, 32, z); kerb(40, 92, z); }
  for (const x of [32.02, 39.98]) { b.box('kerb', x, -.05, 21, .16, .19, 34); b.box('kerb', x, -.05, -54, .16, .19, 100); }
  // promenade and beach
  b.box('deck', 30, -.6, 43, 2900, .72, 6.2); sp.floor(-1420, 39.9, 1480, 46.1, .12); b.box('kerb', 30, -.7, 46.15, 2900, .86, .3);
  const beach = new THREE.PlaneGeometry(2900, 34, 420, 24); beach.rotateX(-Math.PI / 2); { const p = beach.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) + 30, z = p.getZ(i) + 63; p.setY(i, (z < 46.2 ? -(z - 46.2) * .055 : seabed(x, z)) + (z > 47 && z < 60 ? Math.sin(x * .7 + z) * .03 + Math.sin(x * .23) * .05 : 0)); } beach.computeVertexNormals(); } b.geo('sand', beach, 30, 0, 63);
  // paint
  for (let x = -82; x < 89; x += 6) if (x < 27 || x > 43) b.flat('linePaint', x, -.07, x + 3, .07, .006);
  for (const s of [-1, 1]) { b.flat('linePaint', -82, s * 3.7 - .05, 31, s * 3.7 + .05, .006); b.flat('linePaint', 41, s * 3.7 - .05, 92, s * 3.7 + .05, .006); }
  for (const cx of [2.3, -24]) for (let i = 0; i < 7; i++) b.flat('linePaint', cx - 1.5, -3.5 + i * 1.08, cx + 1.5, -2.95 + i * 1.08, .008);
  for (let i = 0; i < 7; i++) b.flat('linePaint', 32.5 + i * 1.08, 5, 33.05 + i * 1.08, 6.6, .008);
  for (let z = 9; z < 36; z += 6) b.flat('linePaint', ROAD_X - .07, z, ROAD_X + .07, z + 3, .006);
  for (const x of [33.2, 34.6, 36, 37.4, 38.8]) { b.cyl('dark', x, 0, 38.6, .09, .08, .85); b.ball('yellow', x, .86, 38.6, .09); sp.solid(x, 0, 38.6, .3, 1, .3, { low: 1 }); }

  // ---- street furniture ----
  const lamp = (x, z, dx, dz, h = 5.2) => { b.cyl('paintedMetal', x, .1, z, .11, .055, h).cyl('paintedMetal', x, .1, z, .17, .13, .5).box('paintedMetal', x + dx * .75, h + .02, z + dz * .75, dx ? 1.6 : .07, .07, dz ? 1.6 : .07).box('paintedMetal', x + dx * 1.35, h - .03, z + dz * 1.35, dx ? .75 : .26, .09, dz ? .75 : .26).box('lampOn', x + dx * 1.35, h - .06, z + dz * 1.35, dx ? .62 : .18, .03, dz ? .62 : .18); sp.solid(x, 0, z, .25, 5, .25, { low: 1 }); sp.lamps.push({ x: x + dx * 1.35, y: h - .5, z: z + dz * 1.35, power: 30, color: 0xffcf96, range: 15, on: n => n > .1 }); halo.push([x + dx * 1.35, z + dz * 1.35]); };
  const halo = []; for (let x = -72; x < 78; x += 18) if (Math.abs(x - 36) > 6) lamp(x, -4.6, 0, 1); for (let x = -63; x < 78; x += 18) if (Math.abs(x - 36) > 6) lamp(x, 4.6, 0, -1);
  for (const z of [14, 28]) lamp(31.5, z, 1, 0); for (let x = -70; x < 78; x += 14) lamp(x, 45.4, 0, -1, 4.2);
  const bench = (x, z, r, y = .12) => { const c = Math.cos(r), s = Math.sin(r), at = (u, v) => [x + u * c + v * s, z - u * s + v * c]; for (const u of [-.75, .75]) { const p = at(u, 0); b.box('dark', p[0], y, p[1], .06, .42, .44, r); const q = at(u, -.22); b.box('dark', q[0], y + .4, q[1], .06, .46, .05, r); } for (const v of [-.14, 0, .14]) { const p = at(0, v); b.box('teak', p[0], y + .42, p[1], 1.8, .035, .12, r); } for (const h of [.58, .74]) { const p = at(0, -.22); b.box('teak', p[0], y + h, p[1], 1.8, .1, .03, r); }
    const w = Math.abs(Math.sin(r)) > .5; sp.solid(x, y, z, w ? .5 : 1.8, .5, w ? 1.8 : .5, { low: 1 }); ctx.seat('bench' + x + '_' + z, [-.42, .42].map(u => { const p = at(u, .08); return [p[0], y, p[1], r]; }), .45, 'Sit on the bench'); };
  for (const [x, z, r] of [[-30.5, 25, -Math.PI / 2], [-56.4, 25, Math.PI / 2], [-20, 38.4, 0], [-36, 38.4, 0], [-50, 38.4, 0], [6, 41.2, 0], [20, 41.2, 0], [-6, 41.2, 0], [-28, -6.6, 0], [18.5, 7.2, Math.PI]]) bench(x, z, r, z > 39.9 || Math.abs(z) < 7.1 ? .12 : .0);
  const bin = (x, z) => { b.cyl('paintedMetal', x, .12, z, .2, .24, .8).cyl('steel', x, .92, z, .25, .22, .07); sp.solid(x, 0, z, .45, 1, .45, { low: 1 }); }; [[-26, -6.5], [-8, 6.5], [28, 6.5], [9, 41], [-34, 37.4], [31.2, -9]].forEach(p => bin(...p));
  // bus stop
  b.box('dark', -48, .12, 6.7, .08, 2.5, .08).box('dark', -44, .12, 6.7, .08, 2.5, .08).box('teal', -46, 2.6, 6.2, 4.6, .1, 1.5).box('glass', -46, .4, 6.75, 3.9, 2, .03).box('teak', -46, .5, 6.45, 3, .06, .36).box('dark', -46, .12, 6.45, .1, .4, .3); sp.solid(-46, 0, 6.72, 4.1, 2.5, .12, { glass: 1 });
  const bs = sign('Casuarina Road', { sub: 'Bus 7  Central City   ·   Bus 12  Marina Coast', bg: '#123c44' }); b.box(bs, -46, 2.16, 6.72, 2.2, .42, .05);
  // notice board (parcel job)
  b.box('teak', -11.5, .12, 7.5, .1, 2, .1).box('teak', -9.7, .12, 7.5, .1, 2, .1).box('teak', -10.6, .95, 7.52, 1.9, 1.1, .08).box('teak', -10.6, 2.06, 7.45, 2.1, .06, .35);
  b.box(new THREE.MeshStandardMaterial({ map: canvasTex(512, 300, (g, w, h) => { g.fillStyle = '#b98d5c'; g.fillRect(0, 0, w, h); const c = ['#fffaf0', '#f7d774', '#bfe0da', '#f3b8a4', '#fffaf0', '#dfe8c4']; c.forEach((q, i) => { g.save(); g.translate(55 + (i % 3) * 160, 24 + (i / 3 | 0) * 138); g.rotate((hash(i) - .5) * .12); g.fillStyle = q; g.fillRect(0, 0, 118, 112); g.fillStyle = '#374'; g.font = '700 20px Outfit,sans-serif'; g.fillText(['Parcels', 'Choir', 'Lost cat', 'Yoga', 'Festival', 'Bikes'][i], 12, 30); g.fillStyle = 'rgba(40,50,50,.35)'; for (let l = 0; l < 4; l++) g.fillRect(12, 46 + l * 14, 90 - l * 11, 5); g.restore(); }); }), roughness: .9 }), -10.6, 1.0, 7.46, 1.76, 1, .02); sp.solid(-10.6, 0, 7.5, 2, 2, .2, { low: 1 });

  // ---- houses ----
  const walls = ['pl_cream', 'pl_sage', 'pl_coral', 'pl_sky', 'pl_butter', 'pl_white', 'pl_brickish'], wins = ['winA', 'winB', 'winC'];
  const house = (cx, zf, face, i, no) => { // zf: front wall z, face: +1 looks to +z
    const w = 9.4, d = 9, h = 6.1, z = zf - face * d / 2, F = zf + face * .03, wl = walls[i % 7], rf = i % 3 === 1 ? 'roofGrey' : 'roof', o = v => zf + face * v;
    b.box('kerb', cx, -.05, z, w + .3, .4, d + .3).box(wl, cx, .3, z, w, h - .3, d); sp.solid(cx, 0, z, w, 9, d); if (i % 2) b.box('brick', cx, .35, zf - face * .02, w + .06, 2.75, .14);
    b.box('trim', cx, 3.1, z, w + .16, .16, d + .16);
    // hipped or gabled roof
    const ov = .6, rh = 2.3; if (i % 2) { const g = new THREE.CylinderGeometry(0, Math.SQRT1_2, 1, 4, 1); g.rotateY(Math.PI / 4); g.scale(w + ov * 2, rh, d + ov * 2); b.geo(rf, g, cx, h + rh / 2, z); } else { const L = w + ov * 2, half = d / 2 + ov, sl = Math.hypot(half, rh); for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(L, .12, sl); b.geo(rf, g, cx, h + rh / 2, z + s * half / 2, 0, s * Math.atan2(rh, half)); } for (const s of [-1, 1]) { const g = new THREE.BufferGeometry(), x = 0; g.setAttribute('position', new THREE.Float32BufferAttribute([x, 0, -d / 2 * s, x, 0, d / 2 * s, x, rh * .88, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, .5, 1], 2)); g.computeVertexNormals(); b.geo(wl, g, cx + s * w / 2 * -1, h, z); } }
    b.box('trim', cx, h - .12, z, w + ov * 2, .14, d + ov * 2);
    const win = (x, y, ww, hh, k, bay) => { const zz = o(.04); b.box('trim', x, y - .08, zz, ww + .22, hh + .16, .1).box(wins[(i + k) % 3], x, y, o(.075), ww, hh, .06).box('trim', x, y, o(.115), .06, hh, .04).box('trim', x, y + hh * .55, o(.115), ww, .05, .04).box('trim', x, y - .14, o(.16), ww + .34, .08, .24); if (bay) { b.box('teak', x - ww / 2 - .28, y - .02, o(.08), .4, hh + .06, .06).box('teak', x + ww / 2 + .28, y - .02, o(.08), .4, hh + .06, .06); b.box('terracotta', x, y - .36, o(.24), ww, .22, .24); b.geo('leafDark', G.ball(.16), x - ww * .3, y - .1, o(.26)).geo('coral', G.ball(.1), x, y - .06, o(.3)).geo('leafDark', G.ball(.17), x + ww * .3, y - .1, o(.26)); } };
    const sx = i % 2 ? 1 : -1; win(cx - 2.9 * sx, 3.95, 1.3, 1.35, 0, 1); win(cx, 3.95, 1.1, 1.35, 1); win(cx + 2.9 * sx, 3.95, 1.3, 1.35, 2, 1); win(cx - 2.6 * sx, 1.15, 2.1, 1.45, 1);
    const dx = cx + 2.1 * sx; b.box('trim', dx, .3, o(.05), 1.35, 2.5, .14).box(['teal', 'coral', 'walnut', 'yellow', 'blue'][i % 5], dx, .35, o(.1), 1.02, 2.15, .08).ball('brass', dx + .38, 1.35, o(.18), .04); b.box('kerb', dx, -.05, o(.7), 1.8, .3, 1.4).box('kerb', dx, -.05, o(1.55), 1.8, .15, .4);
    b.box(rf, dx, 2.95, o(.75), 2.3, .1, 1.7); for (const s of [-1, 1]) b.box('trim', dx + s * .98, .24, o(1.4), .11, 2.72, .11); b.box('lampOn', dx, 2.86, o(.6), .22, .06, .22); sp.floor(dx - .9, Math.min(o(0), o(1.4)), dx + .9, Math.max(o(0), o(1.4)), .25);
    b.box(sign(no, { w: 256, h: 128, font: '600 70px Outfit,sans-serif', bg: '#123c44' }), dx - .95, 1.7, o(.09), .42, .21, .03);
    b.flat('paving', dx - .7, Math.min(o(1.7), face * 7), dx + .7, Math.max(o(1.7), face * 7), .012);
    // low wall, hedge, gate gap
    const zg = face * 7.25; for (const [a, e] of [[cx - 5.6, dx - .8], [dx + .8, cx + 5.6]]) if (e - a > .1) { b.box('brick', (a + e) / 2, 0, zg, e - a, .55, .22).box('kerb', (a + e) / 2, .55, zg, e - a + .06, .07, .3); sp.solid((a + e) / 2, 0, zg, e - a, .8, .25, { low: 1 }); hedges.push([(a + e) / 2, zg - face * -.45, e - a - .2, .7]); }
    b.box('white', cx + 4.95 * sx * -1, .3, z, .5, 1, .8); return [dx, zf, face];
  };
  const hedges = []; ctx.houseDoors = HOUSES.map(([x, no], i) => house(x, -10.4, 1, i, no)); [50, 62, 74].forEach((x, i) => { house(x, -10.4, 1, i + 3, 'No. ' + (20 + i * 2)); house(x, 10.4, -1, i + 1, 'No. ' + (19 + i * 2)); });
  for (const [x, z, w, d] of [[-75, -15, .4, 16], [77.4, -14, .4, 14], [77.4, 14, .4, 14]]) sp.solid(x, 0, z, w, 2, d);
  // back boundary so nobody walks off the set
  for (const [x0, x1] of [[-76, -7.25], [5.05, 29], [43, 78]]) { b.box('teak', (x0 + x1) / 2, 0, -23.5, x1 - x0, 1.9, .1); sp.solid((x0 + x1) / 2, 0, -23.5, x1 - x0, 6, .4, { low: 1 }); }

  // ---- park ----
  const path = pts => { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], 0, p[1]))), n = 48, P = [], U = [], I = []; for (let i = 0; i <= n; i++) { const p = c.getPoint(i / n), t = c.getTangent(i / n); for (const s of [-1, 1]) { P.push(p.x - t.z * s * 1.1, .008, p.z + t.x * s * 1.1); U.push(0, 0); } if (i) { const k = i * 2; I.push(k - 2, k, k - 1, k - 1, k, k + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); if (g.attributes.normal.getY(0) < 0) { g.setIndex(I.map((_, i) => I[i - (i % 3) + 2 - (i % 3)])); g.computeVertexNormals(); } b.geo('sand', g); };
  path([[-42, 7], [-42, 11], [-50, 15], [-57, 25], [-51, 34], [-42, 37.5], [-42, 40]]); path([[-42, 11], [-34, 15], [-30, 25], [-34, 34], [-42, 37.5]]); path([[-22, 7], [-22, 11], [-25, 19], [-30, 25], [-26, 32], [-20, 37.5], [-20, 40]]);
  // pond
  const blob = (r, y, m, k = 1) => { const p = []; for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283; p.push([-43 + Math.cos(a) * r * (1.05 + .12 * Math.sin(a * 3 + 1)), 25 + Math.sin(a) * r * .86 * (1 + .1 * Math.sin(a * 2))]); } b.poly(m, p, .02 * k, y); return p; };
  blob(8.7, -.01, 'kerb', 2); const water = new THREE.MeshStandardMaterial({ color: 0x2f6a62, roughness: .06, metalness: .2, envMapIntensity: 1.4 }); water.userData.size = 0; blob(8.2, .035, water, .5); for (let i = -2; i <= 2; i++) sp.solid(-43 + i * 3, 0, 25, 3.2, .6, Math.sqrt(Math.max(0, 1 - (i / 3.1) ** 2)) * 14.4, { low: 1 });
  for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283 + hash(i) * .15; const s = .2 + hash(i * 3) * .32, g = G.ball(s, 7, 5); g.scale(1.2, .7, 1); b.geo('kerb', g, -43 + Math.cos(a) * 9 * (1.05 + .12 * Math.sin(a * 3 + 1)), .05, 25 + Math.sin(a) * 7.8 * (1 + .1 * Math.sin(a * 2)), a); }
  for (let i = 0; i < 14; i++) { const g = G.cyl(.28 + hash(i) * .2, .28, .02, 12); b.geo('leafDark', g, -47 + hash(i * 5) * 5, .06, 27 + hash(i * 9) * 3); if (i % 3 === 0) b.ball('fab_rose', -47 + hash(i * 5) * 5, .13, 27 + hash(i * 9) * 3, .1, .8); }
  // pavilion
  for (const [x, z] of [[-17.6, 21.6], [-12.4, 21.6], [-17.6, 26.4], [-12.4, 26.4]]) { b.box('teak', x, 0, z, .18, 2.7, .18); sp.solid(x, 0, z, .2, 2.7, .2, { low: 1 }); } b.box('deck', -15, 0, 24, 6, .12, 5.6); sp.floor(-18, 21.2, -12, 26.8, .12); { const g = new THREE.CylinderGeometry(.18, Math.SQRT1_2, 1, 4, 1); g.rotateY(Math.PI / 4); g.scale(7.4, 1.7, 7); b.geo('roof', g, -15, 3.5, 24); } b.box('teak', -15, 2.6, 24, 5.6, .14, 5.2);
  // playground: slide and swings
  b.flat('sand', -28, 11.6, -13, 18.6, .01); b.box('coral', -26.5, 0, 15, .12, 2.3, .12).box('coral', -25.1, 0, 15, .12, 2.3, .12).box('coral', -26.5, 0, 16.3, .12, 2.3, .12).box('coral', -25.1, 0, 16.3, .12, 2.3, .12).box('teal', -25.8, 1.4, 15.65, 1.5, .1, 1.4); { const g = new THREE.CylinderGeometry(0, Math.SQRT1_2, 1, 4, 1); g.rotateY(Math.PI / 4); g.scale(2, .8, 2); b.geo('yellow', g, -25.8, 2.7, 15.65); } { const g = G.box(.75, .06, 3); b.geo('steel', g, -25.8, .8, 13.6, 0, -.52); } for (let i = 0; i < 5; i++) b.box('steel', -27.0 + i * .0, .25 + i * .25, 15.65, .08, .05, .7); sp.solid(-25.8, 0, 14.6, 1.6, 2.2, 3.8, { low: 1 });
  for (const x of [-20.6, -15.4]) for (const s of [-1, 1]) b.geo('teal', G.cyl(.05, .05, 2.7), x, 1.28, 15 + s * .55, 0, s * -.4); b.box('teal', -18, 2.46, 15, 5.3, .09, .09); for (const x of [-19.2, -16.8]) { for (const s of [-.22, .22]) b.box('dark', x + s, .5, 15, .015, 1.96, .015); b.box('coral', x, .47, 15, .5, .04, .22); } for (const x of [-20.6, -15.4]) sp.solid(x, 0, 15, .3, 2.4, 1.3, { low: 1 });

  // ---- promenade rail with gaps to the beach ----
  for (let x = -76; x < 78; x += 2) { if ([-42, 2, 36].some(q => Math.abs(x + 1 - q) < 2.2)) continue; b.box('paintedMetal', x, .12, 45.85, .06, 1, .06).box('teak', x + 1, 1.1, 45.85, 2, .05, .12); for (const y of [.42, .68, .92]) b.box('steel', x + 1, y, 45.85, 2, .012, .012); sp.solid(x + 1, 0, 45.85, 2, 1.1, .1, { low: 1 }); }
  for (const x of [-41, 3, 37]) b.box('deck', x, -.75, 46.9, 3.8, .72, 1.4);
  // beach life
  for (const [x, z, m, r] of [[-30, 50.5, 'coral', .2], [-14, 51.5, 'teal', -.3], [12, 50.5, 'yellow', .1], [24, 51.8, 'coral', .4], [52, 51, 'teal', 0]]) { const y = terrain(x, z); b.cyl('white', x, y, z, .03, .03, 2.4, 8); const g = new THREE.ConeGeometry(1.6, .55, 10, 1, true); M[m].side = THREE.DoubleSide; b.geo(m, g, x, y + 2.35, z); for (const s of [-.9, .9]) { b.box('teak', x + s, y + .22, z + .3, .62, .05, 1.5, r).geo('trim', G.box(.6, .05, .8), x + s + Math.sin(r) * -.95, y + .46, z - .72, r, .7); for (const q of [-.5, .5]) b.box('teak', x + s, y, z + .3 + q, .55, .24, .05, r); } }
  // jetty and boats
  b.box('deck', 58, .0, 58, 2.6, .12, 25); for (let z = 48; z < 71; z += 4) for (const s of [-1.1, 1.1]) b.cyl('teak', 58 + s, -2.5, z, .1, .1, 2.9, 8); sp.floor(56.7, 45.5, 59.3, 70.5, .12); for (const s of [-1.35, 1.35]) sp.solid(58 + s, -1, 58.5, .1, 1.7, 23, { low: 1 }); sp.solid(58, -1, 70.6, 2.8, 2, .2, { low: 1 });
  ctx.boats = [[68, 60, .3, 'white'], [51.5, 66, -.5, 'coral'], [-20, 84, 1.2, 'white'], [30, 118, 1.7, 'teal']].map(([x, z, r, m]) => { const q = new Builder(), hull = new THREE.SphereGeometry(1, 16, 10, 0, 6.29, Math.PI / 2, Math.PI / 2); hull.scale(.85, .7, 2.5); q.geo(m, hull, 0, .35, 0).box('teak', 0, .28, 0, 1.35, .06, 3.4).box('walnut', 0, .36, .6, 1.3, .06, .3).cyl('trim', 0, .3, -.3, .04, .03, 4.4, 8); const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute([0, .9, -.35, 0, 4.4, -.35, 0, 1, -2.2], 3)); s.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 0, 1, 1, 0], 2)); s.computeVertexNormals(); const w = new THREE.MeshStandardMaterial({ color: 0xfaf4e6, side: THREE.DoubleSide, roughness: .9 }); w.userData.size = 0; q.geo(w, s); const g = q.group(); g.children.forEach(c => c.matrixAutoUpdate = true); g.position.set(x, -.3, z); g.rotation.y = r; scene.add(g); return g; });

  // ---- parked cars ----
  for (const [x, z, c, i] of [[-62, -3, 0xb9c4c9, 0], [-38, -3, 0x9c2f28, 1], [-14.5, 3, 0x27405c, 2], [20, -3, 0xe8e2d4, 0], [56, 3, 0x456b52, 1], [66, -3, 0x2a2c30, 2]]) { const k = car(c, i); k.position.set(x, 0, z); k.rotation.y = z < 0 ? Math.PI / 2 : -Math.PI / 2; k.updateMatrixWorld(true); scene.add(k); sp.solid(x, 0, z, 4.2, 1.4, 1.75, { low: 1 }); }

  const g = b.group(); scene.add(g);

  // ---- planting ----
  const T = []; for (let x = -66; x < 28; x += 12) if (Math.abs(x + 2) > 9) T.push([x, 6.4 + (x % 24 ? 1.6 : 1.8), .85]); for (const x of [-62, -50, -38, -26, 19, 56, 68]) T.push([x, -8.9, .72]); [[-65, 14], [-68, 24], [-64, 34], [-52, 11.5], [-35, 9.4], [-34.5, 30.5], [-27, 21.5], [-24, 34], [-13, 32], [-12.5, 12], [-15, 37], [-70, 31], [-10.2, 28], [2, 30], [14, 29], [24, 32], [27, 22], [-3, 33], [9, 34], [19, 27], [47, 20], [58, 24], [70, 22], [52, 32], [66, 33]].forEach(([x, z], i) => T.push([x, z, .85 + hash(i) * .5]));
  for (const t of T) sp.solid(t[0], 0, t[1], .4, 3, .4, { low: 1 });
  scene.add(trees(T, [[0, 4.2, 0, 1.7], [1.1, 3.7, .3, 1.15], [-1, 3.8, -.5, 1.2], [.2, 3.6, -1.1, 1.05], [-.2, 5.2, .1, 1.1], [-.3, 3.6, 1, 1]], [[0, 0, 0, .05, 2, 0, .17, .12], [.05, 1.9, 0, .8, 3.3, .2, .09, .04], [.05, 1.8, 0, -.7, 3.5, -.3, .08, .04], [.05, 2, 0, 0, 4, 0, .11, .05]], 330, .42, 3));
  const back = []; for (let i = 0; i < 90; i++) { const x = -76 + hash(i) * 200, z = -27 - hash(i * 7) * 70; if (Math.abs(x - 36) > 9) back.push([x, z, 1 + hash(i * 3) * .8]); }
  scene.add(trees(back, [[0, 3.6, 0, 1.9], [.9, 3, .5, 1.3], [-.9, 3.1, -.4, 1.3], [0, 4.9, 0, 1.2]], [[0, 0, 0, 0, 2.6, 0, .16, .1]], 90, .8, 9));
  const PL = []; for (let x = -74; x < 78; x += 9) if (Math.abs(x - 36) > 5 && Math.abs(x - 58) > 4) PL.push([x + hash(x) * 2, 47.4 + hash(x + 5) * 1.4, .85 + hash(x + 9) * .35, -.12]); PL.push([-12, 40.6 - 1.2, 1], [44.5, 38, 1.05], [28, 38, .95]); for (const t of PL) sp.solid(t[0] + .8, -1, t[1], .4, 3, .4, { low: 1 }); scene.add(palms(PL));
  // hedges: trimmed boxes of leaf cards
  const HG = []; for (const [x, z, w, d] of hedges) for (let u = -w / 2 + .3; u < w / 2; u += .62) HG.push([x + u, z, 1]); for (let x = 18; x < 29; x += .62) HG.push([x - 0, 18.2, 1.1]); const hg = trees(HG, [[0, .35, 0, .42], [.2, .62, 0, .36], [-.2, .55, .05, .36]], null, 46, .17, 21); scene.add(hg);
  // flowers
  const fr = rng(77), F = []; for (let i = 0; i < 420; i++) { const bed = [[-18, 9.3, 5, .9], [-36, 21, 1.5, 4], [-58, 31, 3, 2], [-6, 8.1, 5, .5], [24, 8, 2, .4], [-24, 28, 2, 2]][i % 6]; F.push([bed[0] + (fr() - .5) * 2 * bed[2], bed[1] + (fr() - .5) * 2 * bed[3]]); }
  const fg = new THREE.IcosahedronGeometry(.045, 1), fm = new THREE.InstancedMesh(fg, new THREE.MeshStandardMaterial({ roughness: .8 }), F.length), sm = new THREE.InstancedMesh(new THREE.ConeGeometry(.035, .24, 4), M.leafDark, F.length), mx = new THREE.Matrix4(); F.forEach(([x, z], i) => { const h = .16 + hash(i) * .12; fm.setMatrixAt(i, mx.makeTranslation(x, h, z)); fm.setColorAt(i, new THREE.Color([0xf2c14e, 0xe4573d, 0xffffff, 0xd98aa8, 0x8a6fc0][Math.floor(hash(i * 3) * 5)])); sm.setMatrixAt(i, mx.makeTranslation(x, h - .13, z)); }); scene.add(fm, sm);
  // grass tufts in the park (skipped on low quality)
  const tg = new THREE.BufferGeometry(); { const P = [], N = [], I = []; for (let k = 0; k < 5; k++) { const a = k * 1.3, x = Math.cos(a) * .06, z = Math.sin(a) * .06, dx = Math.cos(a) * .07, dz = Math.sin(a) * .07, q = P.length / 3; P.push(x - dz * .16, 0, z + dx * .16, x + dz * .16, 0, z - dx * .16, x + dx, .1 + k * .012, z + dz); N.push(0, 1, 0, 0, 1, 0, 0, 1, 0); I.push(q, q + 1, q + 2); } tg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); tg.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); tg.setIndex(I); }
  const nT = 9000, tmat = new THREE.MeshStandardMaterial({ color: 0x86a552, side: THREE.DoubleSide, roughness: 1 }), tm = new THREE.InstancedMesh(tg, tmat, nT); tmat.onBeforeCompile = noFlip; let q = 0; for (let i = 0; q < nT && i < nT * 3; i++) { const x = -72 + hash(i) * 60, z = 7.6 + hash(i + 7e5) * 31; if (Math.hypot((x + 43) / 1.1, (z - 25) / .95) < 9.6 || (x > -28.3 && x < -12 && z > 11 && z < 27)) continue; if (Math.abs(Math.hypot((x + 43.5) / 13.4, (z - 24.5) / 13) - 1) < .13 || Math.abs(x + 22 + (z - 11) * .35) < 1.6) continue; const s = .7 + hash(i * 3) * .9; tm.setMatrixAt(q, mx.makeRotationY(hash(i) * 6).scale(new THREE.Vector3(s, s, s)).setPosition(x, 0, z)); tm.setColorAt(q++, new THREE.Color().setHSL(.23 + hash(i * 9) * .05, .35, .5 + hash(i * 5) * .3)); } tm.count = q; tm.receiveShadow = true; scene.add(tm); ctx.grass = tm;

  // light pools under street lamps: cheap, visible at any distance
  const hl = canvasTex(128, 128, (g2, w) => { const r = g2.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,205,140,.55)'); r.addColorStop(.5, 'rgba(255,190,120,.16)'); r.addColorStop(1, 'rgba(255,190,120,0)'); g2.fillStyle = r; g2.fillRect(0, 0, w, w); });
  const hm = new THREE.MeshBasicMaterial({ map: hl, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, polygonOffset: true, polygonOffsetFactor: -4, fog: false }), hp = new THREE.PlaneGeometry(9, 9); hp.rotateX(-Math.PI / 2); const him = new THREE.InstancedMesh(hp, hm, halo.length); halo.forEach(([x, z], i) => him.setMatrixAt(i, mx.makeTranslation(x, .14, z))); him.renderOrder = 1; scene.add(him); ctx.haloMat = hm;

}

/** Car body: side profile extruded, then narrowed at the glasshouse. Faces +z. */
export function car(color, kind = 0) {
  const p = [[[-2.05, .35], [-2.1, .72], [-1.95, .92], [-1.3, .98], [-.75, 1.4], [.55, 1.42], [1.15, .98], [1.95, .86], [2.12, .66], [2.1, .35]], [[-2.0, .35], [-2.08, .8], [-1.98, 1.35], [-1.6, 1.52], [.4, 1.54], [1.05, 1.02], [1.85, .9], [2.05, .7], [2.02, .35]], [[-2.15, .33], [-2.2, .74], [-2, .9], [-1.2, .95], [-.5, 1.34], [.35, 1.36], [1.1, .93], [2, .78], [2.2, .6], [2.18, .33]]][kind];
  const sh = new THREE.Shape(p.map(q => new THREE.Vector2(q[0], q[1]))), g = new THREE.ExtrudeGeometry(sh, { depth: 1.5, bevelEnabled: true, bevelSize: .07, bevelThickness: .1, bevelSegments: 3 }); g.translate(0, 0, -.75); const a = g.attributes.position; for (let i = 0; i < a.count; i++) if (a.getY(i) > 1.0) a.setZ(i, a.getZ(i) * (1 - (a.getY(i) - 1) * .42)); g.rotateY(-Math.PI / 2); g.computeVertexNormals();
  const paint = new THREE.MeshStandardMaterial({ color, roughness: .28, metalness: .35, envMapIntensity: 1.4 }); paint.userData.size = 0; const b = new Builder(); b.geo(paint, g);
  const bz = [-2.19, -2.17, -2.29][kind], roof = kind === 1 ? 1.54 : kind === 2 ? 1.36 : 1.42, y0 = kind === 1 ? 1.04 : 1.0, front = kind === 1 ? [1.04, .44] : kind === 2 ? [1.04, .38] : [1.1, .58], rear = kind === 1 ? [-1.94, -1.6] : kind === 2 ? [-1.12, -.5] : [-1.24, -.74];
  const quad = v => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([...v[0], ...v[1], ...v[2], ...v[0], ...v[2], ...v[3]], 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2)); q.computeVertexNormals(); return q; }; const wd = y => (.86) * (1 - Math.max(0, y - 1) * .42) + .004, r1 = roof - .07;
  b.geo('mirror', quad([[-wd(y0) + .1, y0 + .03, front[0] + .03], [wd(y0) - .1, y0 + .03, front[0] + .03], [wd(r1) - .1, r1, front[1] + .06], [-wd(r1) + .1, r1, front[1] + .06]])); { const [ya, za, yb, zb] = kind === 1 ? [.98, -2.13, 1.36, -2.05] : [y0 + .05, rear[0] - .09, r1 + .03, rear[1] - .19]; b.geo('mirror', quad([[wd(ya) - .1, ya, za], [-wd(ya) + .1, ya, za], [-wd(yb) + .1, yb, zb], [wd(yb) - .1, yb, zb]])); }
  for (const s of [-1, 1]) { const m = (front[1] + rear[1]) / 2 - .05, seg = (za, zb, zc, zd) => { const v = [[s * (wd(y0) + .012), y0 + .01, za], [s * (wd(y0) + .012), y0 + .01, zb], [s * (wd(r1) + .012), r1, zc], [s * (wd(r1) + .012), r1, zd]]; b.geo('mirror', quad(s > 0 ? [v[1], v[0], v[3], v[2]] : v)); }; seg(rear[0] + .22, m - .04, m - .04, rear[1] + .06); seg(m + .04, front[0] - .24, front[1] - .06, m + .04);
    for (const z of [-1.32, 1.36]) { const w = G.cyl(.33, .33, .24, 22); b.geo('rubber', w, s * .78, .33, z, 0, 0, Math.PI / 2); b.geo('chrome', G.cyl(.2, .2, .02, 14), s * .905, .33, z, 0, 0, Math.PI / 2); b.geo('dark', G.cyl(.06, .06, .03, 10), s * .915, .33, z, 0, 0, Math.PI / 2); } b.box('lampOn', s * .6, .66, 2.13, .36, .13, .1).box('tail', s * .6, .68, bz, .4, .14, .06).box('dark', s * .42, .2, bz + .08, .1, .07, .16).box('dark', s * .95, .98, .82, .16, .11, .08); }
  b.box('dark', 0, .36, 2.17, 1.2, .16, .06).box('dark', 0, .3, bz + .01, 1.66, .2, .1).box('white', 0, .5, bz, .52, .13, .05).box('chrome', 0, .86, bz + .04, .5, .025, .05).box('dark', 0, .22, 0, 1.5, .2, 3.8); return b.group();
}

export function buildApartments(ctx) {
  // Casuarina Court, outside: x -10..5, z -19..-9, four storeys. Rooms are in home.js.
  const { scene, sp } = ctx, b = new Builder(), X0 = -10, X1 = 5, Z0 = -19, Z1 = -9, F = 3.35, S = 3.2, TOP = .15 + S * 4;
  b.box('kerb', -2.5, -.05, -14, 15.4, .2, 10.4); sp.floor(X0, Z0, X1, Z1 + .3, .15);
  // front, ground floor: lobby entrance and window; first floor: balcony door and bedroom window
  wall(b, sp, 'x', Z1, X0, X1, .15, S, 'pl_inner', 'brick', [[-3, -1.4, 0, 2.35], [-6.6, -4.2, .8, 2.4], [.2, 3.6, .8, 2.4]]); glazing(b, sp, 'x', Z1, -6.6, -4.2, .95, 2.55); glazing(b, sp, 'x', Z1, .2, 3.6, .95, 2.55);
  wall(b, sp, 'x', Z1, X0, -7.2, F, S, 'pl_inner', 'pl_cream', [[-9.4, -7.9, .9, 2.3]]); wall(b, sp, 'x', Z1, -7.2, X1, F, S, 'h_wall', 'pl_cream', [[-5.5, -1.5, .02, 2.45], [1.3, 3.9, .85, 2.35]]); glazing(b, sp, 'x', Z1, -5.5, -3.5, F + .02, F + 2.45, 1); glazing(b, sp, 'x', Z1, 1.3, 3.9, F + .85, F + 2.35, .87); glazing(b, sp, 'x', Z1, -9.4, -7.9, F + .9, F + 2.3, .75);
  wall(b, sp, 'z', X0, Z0, Z1, .15, S * 2, 'pl_cream', 'pl_inner'); wall(b, sp, 'z', X1, Z0, Z1, .15, S, 'pl_inner', 'pl_cream'); wall(b, sp, 'z', X1, Z0, Z1, F, S, 'h_wall', 'pl_cream');
  wall(b, sp, 'x', Z0, X0, X1, .15, S, 'pl_cream', 'pl_inner', [[2.2, 3.7, 0, 2.3]]); wall(b, sp, 'x', Z0, X0, -7.2, F, S, 'pl_cream', 'pl_inner'); wall(b, sp, 'x', Z0, -7.2, X1, F, S, 'h_wall', 'h_wall', [[-6.35, -5.2, 0, 2.15]]); // openings to the north wing
  b.box('pl_cream', -2.5, F + S, -14, 15.2, TOP - F - S, 10.2); sp.solid(-2.5, F + S + .1, -14, 15.2, TOP - F - S, 10.2);
  for (const y of [F - .1, F + S - .1, F + S * 2 - .1, TOP - .1]) for (const s of [-1, 1]) b.box('trim', -2.5, y, -14 + s * 5.18, 15.5, .16, .16).box('trim', -2.5 + s * 7.68, y, -14, .16, .16, 10.5); b.box('pl_cream', -2.5, TOP, -14, 15.2, .7, 10.2).box('trim', -2.5, TOP + .7, -14, 15.5, .1, 10.5); b.box('steel', 1, TOP + .8, -15, 2, 1.2, 1.4).cyl('white', -7, TOP + .7, -15, 1.1, 1.1, 1.8, 20);
  // balconies on the upper floors, one real one at our flat
  const balcony = (y, x0, x1, real) => { const c = (x0 + x1) / 2, w = x1 - x0; b.box('kerb', c, y - .16, -8.05, w, .16, 1.9).box('dark', c, y + 1.02, -7.14, w, .05, .06); for (let i = 0; i <= 4; i++) b.box('dark', x0 + .03 + (w - .06) * i / 4, y, -7.14, .05, 1.05, .05); b.box('glass', c, y + .1, -7.14, w, .88, .02); for (const s of [x0 + .03, x1 - .03]) b.box('dark', s, y + 1.02, -8.05, .05, .05, 1.85).box('glass', s, y + .1, -8.05, .02, .88, 1.8); if (real) { sp.floor(x0, -9.2, x1, -7.1, y); sp.solid(c, y, -7.12, w, 1.1, .08, { low: 1 }); for (const s of [x0, x1]) sp.solid(s, y, -8.05, .08, 1.1, 1.9, { low: 1 }); b.box('deck', c, y, -8.05, w - .1, .02, 1.8); } };
  balcony(F, -6.5, -.5, 1); for (const k of [1, 2]) { const y = F + S * k; balcony(y, -6.5, -.5); b.box('dark', -3.5, y, -8.92, 4.2, 2.45, .08).box(k % 2 ? 'winB' : 'winA', -4.5, y + .06, -8.87, 1.9, 2.3, .05).box(k % 2 ? 'winB' : 'winA', -2.5, y + .06, -8.87, 1.9, 2.3, .05).box('trim', 2.6, y + .75, -8.93, 2.8, 1.7, .1).box(k % 2 ? 'winC' : 'winB', 2.6, y + .85, -8.87, 2.6, 1.5, .06).box('dark', 2.6, y + .85, -8.84, .06, 1.5, .05).box('trim', -8.65, y + .8, -8.93, 1.7, 1.6, .1).box('winC', -8.65, y + .9, -8.87, 1.5, 1.4, .06); b.box('white', 4.3, y + .2, -8.72, .85, .6, .34).box('dark', 4.3, y + .28, -8.54, .5, .44, .02); b.box('terracotta', -5.9, y, -7.5, .4, .4, .4).ball('leafDark', -5.9, y + .7, -7.5, .4); }
  for (let y = F; y < TOP; y += .001 + S) for (let i = 0; i < 9; i++) b.box('teak', -7.35 + i * .085, y + .1, -8.86, .04, S - .3, .16); // timber screens
  // canopy, name, path, planters
  b.box('dark', -2.2, 2.65, -8.1, 3, .12, 1.9).box('teak', -2.2, 2.62, -8.1, 2.9, .03, 1.8); b.box(sign('Casuarina Court', { w: 1024, h: 150, bg: '#123c44', font: '600 92px Outfit,sans-serif' }), 2.6, 2.78, -8.86, 3.2, .42, .06); b.box('ceilLamp', -2.2, 2.6, -8.1, .5, .02, .5);
  b.flat('paving', -3.6, -8.9, -.8, -7, .014); for (const x of [-8.6, 1.2, 3.9]) { b.box('terracotta', x, 0, -8.3, 1.5, .45, .6).box('soil', x, .45, -8.3, 1.4, .02, .5); sp.solid(x, 0, -8.3, 1.5, .8, .6, { low: 1 }); } const pl = trees([[-9, -8.3, .9, .4], [-8.3, -8.3, .8, .4], [.8, -8.3, .85, .4], [1.5, -8.3, .9, .4], [3.5, -8.3, .9, .4], [4.2, -8.3, .8, .4]], [[0, .4, 0, .42], [.1, .75, 0, .3]], null, 60, .2, 31); scene.add(pl);
  scene.add(b.group());
  door(sp, scene, { axis: 'x', at: Z1, a: -3, z: -2.2, y: .15, h: 2.3, kind: 'slide', dir: -1, glass: true }); door(sp, scene, { axis: 'x', at: Z1, a: -2.2, z: -1.4, y: .15, h: 2.3, kind: 'slide', dir: 1, glass: true });
  door(sp, scene, { axis: 'x', at: Z1 + .07, a: -3.5, z: -1.5, y: F + .02, h: 2.4, kind: 'slide', dir: -1, glass: true });
}
