// One skinned mesh and one draw call per person. Bodies are built from rings; colour is per vertex.
import * as THREE from 'three';
import { LOOKS, hash } from './logic.js';

const BONES = [ // name, parent, position in the standing pose
  ['hips', null, 0, .95, 0], ['chest', 'hips', 0, 1.14, 0], ['head', 'chest', 0, 1.475, 0],
  ['armL', 'chest', .162, 1.385, 0], ['foreL', 'armL', .2, 1.12, 0], ['handL', 'foreL', .212, .87, 0], ['armR', 'chest', -.162, 1.385, 0], ['foreR', 'armR', -.2, 1.12, 0], ['handR', 'foreR', -.212, .87, 0],
  ['legL', 'hips', .088, .92, 0], ['shinL', 'legL', .092, .5, 0], ['footL', 'shinL', .092, .09, 0], ['legR', 'hips', -.088, .92, 0], ['shinR', 'legR', -.092, .5, 0], ['footR', 'shinR', -.092, .09, 0]];
const IX = Object.fromEntries(BONES.map((b, i) => [b[0], i]));
const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78 });

class Sculpt {
  constructor() { this.p = []; this.n = []; this.c = []; this.si = []; this.sw = []; this.ix = []; }
  add(g, color, weight, shade) { // weight(x,y,z) -> [bone, bone2, w2]
    const c = new THREE.Color(color), P = g.attributes.position, N = g.attributes.normal, base = this.p.length / 3;
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), w = weight(x, y, z), k = shade ? shade(x, y, z) : 1; this.p.push(x, y, z); this.n.push(N.getX(i), N.getY(i), N.getZ(i)); this.c.push(c.r * k, c.g * k, c.b * k); this.si.push(w[0], w[1] ?? 0, 0, 0); this.sw.push(1 - (w[2] || 0), w[2] || 0, 0, 0); }
    if (g.index) for (const i of g.index.array) this.ix.push(i + base); else for (let i = 0; i < P.count; i++) this.ix.push(i + base);
  }
  /** rings: [y, rx, rz, cx, cz], top to bottom or bottom to top */
  tube(rings, color, weight, seg = 14, shade) {
    const P = [], I = [], up = rings[1][0] > rings[0][0];
    const V = [], cat = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
    for (let i = 0; i < rings.length - 1; i++) for (let s = 0; s < 3; s++) V.push([0, 1, 2, 3, 4].map(k => cat((rings[i - 1] || rings[i])[k] || 0, rings[i][k] || 0, rings[i + 1][k] || 0, (rings[i + 2] || rings[i + 1])[k] || 0, s / 3))); V.push(rings[rings.length - 1]);
    V.forEach((r, i) => { for (let j = 0; j < seg; j++) { const a = j / seg * Math.PI * 2; P.push((r[3] || 0) + Math.cos(a) * r[1], r[0], (r[4] || 0) + Math.sin(a) * r[2]); if (i) { const k = (j + 1) % seg, a0 = (i - 1) * seg + j, a1 = (i - 1) * seg + k, b0 = i * seg + j, b1 = i * seg + k; up ? I.push(a0, b0, a1, a1, b0, b1) : I.push(a0, a1, b0, a1, b1, b0); } } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); this.add(g, color, weight, shade);
  }
  ball(x, y, z, rx, ry, rz, color, bone, a = 12, b = 8, mod) { const g = new THREE.SphereGeometry(1, a, b); g.scale(rx, ry, rz); if (mod) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = mod(p.getX(i), p.getY(i), p.getZ(i)); p.setXYZ(i, v[0], v[1], v[2]); } g.computeVertexNormals(); } g.translate(x, y, z); this.add(g, color, () => [bone]); }
  mesh() {
    const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n);
    g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('color', f(this.c, 3)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', f(this.sw, 4)); g.setIndex(this.ix);
    const bones = BONES.map(() => new THREE.Bone()), abs = BONES.map(b => new THREE.Vector3(b[2], b[3], b[4]));
    BONES.forEach((b, i) => { if (b[1]) { const p = IX[b[1]]; bones[p].add(bones[i]); bones[i].position.copy(abs[i]).sub(abs[p]); } else bones[i].position.copy(abs[i]); });
    const m = new THREE.SkinnedMesh(g, mat); m.add(bones[0]); m.updateMatrixWorld(true); m.bind(new THREE.Skeleton(bones)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return [m, bones];
  }
}

function sculpt(l) {
  const s = new Sculpt(), skin = LOOKS.skin[l.skin], hairC = LOOKS.hairColor[l.hairColor], topC = l.dress || LOOKS.topColor[l.topColor], botC = l.dress || LOOKS.bottomColor[l.bottomColor], shoe = l.dress || LOOKS.shoeColor[l.shoeColor], top = LOOKS.top[l.top], bot = LOOKS.bottom[l.bottom], hair = LOOKS.hair[l.hair];
  const b = l.build, dark = c => '#' + new THREE.Color(c).multiplyScalar(.72).getHexString(), scarf = hair === 'scarf', fem = LOOKS.body[l.body] === 'female', beard = fem ? 'none' : LOOKS.beard[l.beard], slim = fem ? .88 : 1;
  const body = (x, y) => y > 1.44 ? [IX.chest, IX.head, smooth(1.44, 1.52, y)] : [IX.hips, IX.chest, smooth(1.0, 1.2, y)];
  const loose = top === 'hoodie' ? .02 : top === 'blouse' ? .012 : .006;
  // torso
  const hem = top === 'blouse' ? .8 : .87;
  const torso = fem
    ? [[hem, .186 * b + loose, .134 * b + loose], [.95, .178 * b + loose, .13 * b + loose], [1.05, .14 * b + loose, .106 * b + loose], [1.13, .126 * b + loose, .098 * b + loose], [1.21, .138 * b + loose, .11 * b + loose, 0, .008], [1.285, .149 * b + loose, .126 * b + loose, 0, .018], [1.35, .152 * b + loose, .108 * b, 0, .008], [1.4, .13, .084], [1.435, .086, .072], [1.46, .062, .061]]
    : [[hem, .181 * b + loose, .132 * b + loose], [.95, .173 * b + loose, .126 * b + loose], [1.06, .142 * b + loose, .106 * b + loose], [1.18, .15 * b + loose, .11 * b + loose], [1.3, .166 * b + loose, .116 * b + loose], [1.37, .174 * b, .102], [1.41, .142, .088], [1.44, .092, .076], [1.46, .066, .063]];
  s.tube(torso, topC, body, 20, (x, y) => .88 + .12 * smooth(.85, 1.2, y));
  s.tube([[1.4, .062, .06], [1.46, .055, .057], [1.5, .052, .056, 0, .004], [1.55, .05, .054, 0, .01]], skin, body, 12);
  if (top === 'shirt') { s.tube([[1.43, .078, .072], [1.475, .068, .068, 0, .004]], dark(topC), body, 14); for (let i = 0; i < 5; i++) s.ball(0, 1.34 - i * .085, .117 * b + loose - (i > 1 ? .004 : 0) + (i === 0 ? -.004 : 0), .006, .006, .004, '#f5f0e6', i < 2 ? IX.chest : IX.hips, 6, 4); }
  if (top === 'hoodie') { s.ball(0, 1.42, -.075, .105, .075, .055, dark(topC), IX.chest, 12, 8); s.ball(0, .98, .118 * b, .085, .05, .022, dark(topC), IX.hips, 10, 6); }
  if (top === 'blouse') s.tube([[.9, .162 * b + .016, .12 * b + .016], [.925, .162 * b + .018, .12 * b + .018], [.95, .16 * b + .016, .12 * b + .016]], dark(topC), body, 16);
  // arms
  const longSleeve = top !== 'tee', bare = !!l.dress;
  for (const [k, sx] of [['L', 1], ['R', -1]]) {
    const A = IX['arm' + k], F = IX['fore' + k], H = IX['hand' + k], w = (x, y) => y > .93 ? [A, F, 1 - smooth(1.06, 1.18, y)] : [F, H, 1 - smooth(.84, .9, y)];
    const cx = y => sx * ((fem ? .149 : .164) + (1.385 - y) * (fem ? .13 : .1)), e = .005 + loose * .7;
    const R = [[1.418, .018], [1.412, .034], [1.38, .045 * b], [1.32, .049 * b], [1.2, .046 * b], [1.12, .041], [1.02, .039], [.9, .029], [.86, .027]].map(q => [q[0], q[1] * slim]);
    s.tube(R.map(([y, r]) => [y, r, r, cx(y), 0]), skin, w, 10);
    if (!bare) { const cut = longSleeve ? .885 : 1.2, S = [[1.424, .002], ...R].filter(q => q[0] > cut).map(([y, r]) => [y, r < .01 ? r : r + e, r < .01 ? r : r + e, cx(y), 0]); const lr = longSleeve ? .034 + e : .05 * b + e + .006; S.push([cut, lr, lr, cx(cut), 0]); S.push([cut + .012, lr - .012, lr - .012, cx(cut), 0]); s.tube(S, topC, w, 12); }
    const hx = cx(.82); s.tube([[.88, .024, .028, cx(.88)], [.835, .02, .038, hx], [.79, .018, .04, hx], [.745, .014, .032, hx, .004], [.71, .007, .014, hx, .006]], skin, () => [H], 10); s.ball(hx - sx * .006, .82, .038, .011, .032, .013, skin, H, 6, 6);
  }
  // legs
  for (const [k, sx] of [['L', 1], ['R', -1]]) {
    const T = IX['leg' + k], C = IX['shin' + k], F = IX['foot' + k], cx = y => sx * (.088 + (.92 - y) * .008);
    const w = (x, y) => y > .8 ? [T, IX.hips, smooth(.86, .97, y) * .7] : y > .25 ? [T, C, 1 - smooth(.44, .57, y)] : [C, F, 1 - smooth(.07, .12, y)];
    s.tube([[.92, .082 * b, .09 * b], [.8, .08 * b, .086 * b], [.64, .066 * b, .072 * b], [.5, .052, .056], [.38, .053, .06, 0, -.008], [.22, .038, .044, 0, -.004], [.1, .034, .04], [.05, .034, .042]].map(r => [r[0], r[1], r[2], cx(r[0]), r[4] || 0]), skin, w, 12);
    if (bot !== 'skirt' && !l.dress) { const end = bot === 'shorts' ? .54 : .085, R = [[.96, .078 * b, .098 * b], [.86, .09 * b, .1 * b], [.7, .082 * b, .088 * b], [.54, .073, .078], [.36, .068, .073, 0, -.004], [.085, .06, .068]].filter(r => r[0] >= end); const q = R[R.length - 1]; R.push([end + .01, q[1] - .012, q[2] - .012]); s.tube(R.map(r => [r[0], r[1], r[2], cx(r[0]), r[4] || 0]), botC, w, 14, (x, y) => .82 + .18 * smooth(.05, .5, y)); }
    s.ball(cx(.05), .048, .042, .047, .05, .128, shoe, F, 12, 8, (x, y, z) => [x * (1 - .18 * smooth(.02, .12, z) - .12 * smooth(.02, .12, -z)), Math.max(-.03, y * (1 - .35 * smooth(0, .12, z))), z]); s.ball(cx(.05), .016, .042, .05, .018, .132, shoe === '#f4f1ea' ? '#d8d2c6' : '#efe9dc', F, 12, 6);
  }
  s.tube([[.86, .148 * b, .112 * b], [.93, .156 * b, .114 * b], [.985, .14 * b, .104 * b]], botC, () => [IX.hips], 16); s.ball(0, .87, 0, .14 * b, .06, .105 * b, botC, IX.hips);
  // an evening dress for the staff of the club: close at the hips, to just above the knee, with a sash
  if (l.dress) { const legs = (x, y) => [IX.hips, x > 0 ? IX.legL : IX.legR, (1 - smooth(.62, .95, y)) * smooth(0, .09, Math.abs(x)) * .9]; s.tube([[.99, .15 * b, .113 * b], [.9, .176 * b, .13 * b], [.86, .184 * b, .142 * b], [.76, .186 * b, .152 * b], [.64, .18 * b, .156 * b], [.55, .182 * b, .16 * b]], botC, legs, 24, (x, y, z) => .9 + .1 * Math.sin(Math.atan2(z, x) * 9)); s.tube([[1.085, .148 * b, .115 * b], [1.12, .142 * b, .112 * b], [1.155, .143 * b, .114 * b]], '#e9c46a', body, 20); s.tube([[1.462, .06, .06], [1.47, .061, .061], [1.478, .06, .06]], '#e9c46a', body, 14); }
  if (bot === 'skirt' && !l.dress) s.tube([[.98, .148 * b, .11 * b], [.9, .172 * b, .126 * b], [.7, .195 * b, .16 * b], [.48, .215 * b, .185 * b], [.42, .222 * b, .192 * b]], botC, (x, y) => [IX.hips, x > 0 ? IX.legL : IX.legR, (1 - smooth(.6, .95, y)) * smooth(0, .09, Math.abs(x)) * .85], 22, (x, y, z) => .86 + .14 * Math.sin(Math.atan2(z, x) * 11));
  // head
  const HY = 1.602, h = IX.head;
  s.ball(0, HY, .008, .083, .117, .1, skin, h, 22, 18, (x, y, z) => { const j = smooth(0, .11, -y); return [x * (1 - (fem ? .38 : .27) * j), y, z * (1 - .08 * j) + (y < -.03 && z > 0 ? .008 * j : 0) - (z < 0 ? .03 * j * z / -.1 * -1 : 0)]; });
  s.ball(0, HY - .02, .108, .011 * slim, .02, .014 * slim, skin, h, 8, 8); s.ball(0, HY - .03, .113, .014 * slim, .009, .011 * slim, skin, h, 8, 6); for (const q of [-1, 1]) {
    if (!scarf) s.ball(q * .083, HY - .008, .002, .01, .024, .015, skin, h, 8, 8);
    s.ball(q * .032, HY + .012, .0885, .0178, .0122, .0098, '#fbf8f2', h, 10, 8); s.ball(q * .0315, HY + .012, .0945, .0094, .0102, .005, LOOKS.eye[l.eye], h, 10, 8); s.ball(q * .0312, HY + .012, .0975, .0046, .0052, .003, '#090706', h, 8, 6); s.ball(q * .029, HY + .0155, .1, .0016, .0016, .0012, '#ffffff', h, 5, 4);
    s.ball(q * .032, HY + .0225, .0925, .019, .0032, .009, fem ? '#1d1310' : dark(skin), h, 10, 6); if (fem) s.ball(q * .0495, HY + .0215, .086, .0055, .0022, .006, '#1d1310', h, 6, 4); s.ball(q * .033, HY + .042, .0915, .0185, fem ? .0022 : .0042, .006, scarf ? '#2a1a12' : dark(hairC), h, 10, 6);
  }
  const lip = '#' + new THREE.Color(skin).lerp(new THREE.Color(fem ? '#b03a40' : '#a8433c'), fem ? .6 : .32).getHexString(); s.ball(0, HY - .0575, .0955, .0205, .0042, .0075, lip, h, 10, 6); s.ball(0, HY - .064, .0955, .017, .0052, .0075, lip, h, 10, 6);
  if (beard !== 'none') {
    const bc = beard === 'stubble' ? '#' + new THREE.Color(skin).lerp(new THREE.Color(hairC), .38).getHexString() : hairC, t = beard === 'beard' ? .009 : beard === 'stubble' ? .0022 : 0;
    if (t) s.ball(0, HY, .008, .083 + t, .117 + t, .1 + t, bc, h, 30, 24, (x, y, z) => { const j = smooth(0, .11, -y), line = -.032 - .03 * smooth(.03, .06, z) * (1 - smooth(.03, .06, Math.abs(x))) , keep = y < line && z > -.03 && !(Math.abs(x) < .024 && y > -.071 && z > .05), k = keep ? 1 : .6; return [x * (1 - .27 * j) * k, y * k, (z * (1 - .08 * j) + (y < -.03 && z > 0 ? .008 * j : 0)) * k]; });
    if (beard !== 'stubble') for (const q of [-1, 1]) s.ball(q * .013, HY - .047, .1, .017, .0055, .009, hairC, h, 10, 6);
  }
  // hair: a shell pulled inside the head where the face shows
  const shell = (rx, ry, rz, line, side, color = hairC, rough = 0) => s.ball(0, HY + .014, -.004, rx, ry, rz, color, h, 30, 22, (x, y, z) => { const yy = y / ry, face = z > .012 && yy < line + Math.abs(x / rx) * .12, nape = yy < side; if (face || nape) return [x * .6, y * .6, z * .6]; const k = 1 + rough * (Math.sin(x * 190) * Math.cos(z * 170 + y * 120)); return [x * k, y * k, z * k]; });
  if (hair === 'short') shell(.09, .117, .108, .5, -.42, hairC, .012);
  if (hair === 'side') { shell(.092, .122, .11, .48, -.45, hairC, .015); s.ball(.028, HY + .1, .058, .062, .03, .05, hairC, h, 12, 8); s.ball(-.03, HY + .105, .03, .055, .026, .06, hairC, h, 12, 8); }
  if (hair === 'curly') { shell(.092, .12, .108, .5, -.45); for (let i = 0; i < 46; i++) { const a = i * 2.4, y = 1 - i / 34, r = Math.sqrt(Math.max(0, 1 - y * y)), x = Math.cos(a) * r, z = Math.sin(a) * r; if (z > .1 && y < .42 || y < -.4) continue; s.ball(x * .098, HY + .02 + y * .118, z * .108 - .004, .026, .024, .026, i % 3 ? hairC : dark(hairC), h, 7, 6); } }
  if (hair === 'bob') { shell(.098, .122, .115, .46, -.62); for (const q of [-1, 1]) s.tube([[HY + .06, .02, .05, q * .078, -.01], [HY - .02, .022, .062, q * .086, -.012], [HY - .085, .02, .058, q * .084, -.006], [HY - .105, .008, .03, q * .08, -.004]], hairC, () => [h], 10); s.tube([[HY + .03, .085, .05, 0, -.058], [HY - .06, .09, .052, 0, -.056], [HY - .11, .08, .04, 0, -.05]], hairC, () => [h], 14); }
  if (hair === 'long') { shell(.095, .122, .112, .46, -.6); const w = (x, y) => [h, IX.chest, 1 - smooth(1.36, 1.56, y)]; for (const q of [-1, 1]) s.tube([[HY + .06, .018, .045, q * .078, -.012], [HY - .05, .02, .05, q * .088, -.03], [HY - .16, .022, .04, q * .092, -.045]], hairC, w, 8); s.tube([[HY + .04, .085, .048, 0, -.062], [HY - .08, .092, .045, 0, -.07], [HY - .2, .1, .036, 0, -.098], [1.3, .09, .028, 0, -.122], [1.2, .05, .014, 0, -.125]], hairC, w, 14); }
  if (hair === 'bun') { shell(.091, .118, .109, .5, -.4); s.ball(0, HY + .1, -.088, .046, .044, .044, hairC, h, 12, 10); s.ball(0, HY + .078, -.07, .03, .012, .03, dark(topC), h, 10, 6); }
  if (scarf) { const c = LOOKS.topColor[(l.hairColor + 1) % 8]; shell(.1, .128, .118, .4, -1.2, c); s.tube([[HY + .07, .095, .1, 0, -.012], [HY + .0, .1, .088, 0, -.026], [HY - .07, .092, .084, 0, -.02]], c, () => [h], 20, (x, y, z) => 1); s.tube([[HY - .085, .074, .082, 0, .014], [HY - .13, .085, .088, 0, .008], [1.44, .12, .105], [1.37, .165, .128, 0, .004], [1.3, .172, .14, 0, .008]], c, (x, y) => [IX.chest, h, smooth(1.42, 1.56, y)], 20, (x, y, z) => .9 + .1 * Math.sin(y * 90 + x * 25)); }
  return s;
}

// ---------- poses. Angles in radians: legs/arms swing forward with negative x. ----------
const Z = { hips: [0, 0, 0], chest: [0, 0, 0], head: [0, 0, 0], armL: [0, 0, .1], foreL: [-.15, 0, 0], handL: [0, 0, 0], armR: [0, 0, -.1], foreR: [-.15, 0, 0], handR: [0, 0, 0], legL: [0, 0, 0], shinL: [0, 0, 0], footL: [0, 0, 0], legR: [0, 0, 0], shinR: [0, 0, 0], footR: [0, 0, 0] };
const SIT = { legL: [-1.5, 0, .08], legR: [-1.5, 0, -.08], shinL: [1.45, 0, 0], shinR: [1.45, 0, 0], armL: [-.5, 0, .12], armR: [-.5, 0, -.12], foreL: [-.75, .25, 0], foreR: [-.75, -.25, 0], chest: [-.04, 0, 0] };
const sin = Math.sin, abs = Math.abs;
/** The beat of the room, set by the club. Dancers and the band follow it. */
export const BEAT = { b: 0, on: false, slow: false };
const POSE = {
  idle: t => ({ chest: [.02 + sin(t * 1.6) * .012, 0, 0], head: [0, sin(t * .37) * .16, 0], armL: [sin(t * 1.6) * .02, 0, .09], armR: [sin(t * 1.6 + 1) * .02, 0, -.09] }),
  sit: t => ({ ...SIT, head: [0, sin(t * .4) * .18, 0] }),
  ride: t => ({ ...SIT, head: [.02, sin(t * .3) * .2, 0] }),
  sitdrink: t => { const k = Math.max(0, sin(t * .8)); return { ...SIT, armR: [-.55 - k * .75, 0, -.1], foreR: [-1.2 - k * .95, -.3, 0], head: [-k * .12, 0, 0] }; },
  eat: t => { const k = .5 + .5 * sin(t * 2.6); return { ...SIT, chest: [.1, 0, 0], armR: [-.6 - k * .35, 0, -.12], foreR: [-1.1 - k * 1, -.35, 0], armL: [-.7, 0, .14], foreL: [-.85, .3, 0], head: [.12 - k * .08, 0, 0] }; },
  drink: t => { const k = Math.max(0, sin(t * .9)); return { armR: [-.35 - k * .9, 0, -.12], foreR: [-1.35 - k * .8, -.3, 0], head: [-k * .14, sin(t * .3) * .15, 0] }; },
  lie: t => ({ armL: [-.15, 0, .2], armR: [-.9, 0, -.12], foreR: [-1.4, -.4, 0], legR: [-.12, 0, 0], shinR: [.25, 0, 0], chest: [sin(t * 1.1) * .02, 0, 0] }),
  type: t => ({ ...SIT, chest: [.05, 0, 0], head: [.08, sin(t * .23) * .22, 0], armL: [-.62, 0, .1], armR: [-.62 + Math.max(0, sin(t * .31)) * .06, -.05, -.1], foreL: [-.95 + sin(t * 9) * .045, .22, 0], foreR: [-.95 + sin(t * 8.1 + 1) * .05, -.22 - Math.max(0, sin(t * .5)) * .25, 0] }),
  sittalk: t => { const k = Math.max(0, sin(t * .43)); return { ...SIT, head: [sin(t * 1.9) * .05 * k, sin(t * .37) * .5, 0], armR: [-.55 - k * .25, 0, -.14], foreR: [-1 - k * (.5 + sin(t * 4) * .2), -.2, 0] }; },
  sitphone: t => ({ ...SIT, head: [.02, .12, -.14], armR: [-.75, 0, -.28], foreR: [-2.15, -.35, 0], armL: [-.6, 0, .1], foreL: [-.95 + sin(t * 3) * .05, .3, 0] }),
  write: t => ({ chest: [.08, 0, 0], head: [.35, 0, 0], armL: [-.5, 0, .1], foreL: [-1.25, .5, 0], armR: [-.55, 0, -.05], foreR: [-1.35 + sin(t * 5) * .06, -.45 + sin(t * 2.3) * .08, 0] }),
  cue: t => ({ chest: [.62, 0, 0], head: [-.42, 0, 0], armL: [-1.75, .1, .12], foreL: [-.1, 0, 0], armR: [-.35, 0, -.25], foreR: [-1.25 + sin(t * 2) * .07, 0, 0], legL: [-.3, 0, .06], legR: [.12, 0, -.08] }),
  dart: t => ({ chest: [.05, -.2, 0], armR: [-1.45, 0, -.08], foreR: [-1.35 + sin(t * 2.4) * .1, 0, 0], legL: [-.1, 0, .05], legR: [.12, 0, -.06] }),
  bowl: t => ({ chest: [.2, 0, 0], armR: [-.75 + sin(t * 1.4) * .06, 0, -.05], foreR: [-1.1, 0, 0], armL: [-.7, 0, .05], foreL: [-1.15, .3, 0], legL: [-.15, 0, .04], shinL: [.25, 0, 0] }),
  sing: t => ({ hips: [0, sin(t * 2.4) * .08, 0], chest: [-.05, 0, sin(t * 2.4) * .05], head: [-.12, sin(t * .8) * .2, 0], armR: [-.95, 0, -.05], foreR: [-1.75, -.35, 0], armL: [-.5 + sin(t * 1.2) * .3, 0, .35], foreL: [-.6, 0, 0] }),
  push: t => ({ chest: [.08, 0, 0], armL: [-.75, 0, .08], armR: [-.75, 0, -.08], foreL: [-.55, 0, 0], foreR: [-.55, 0, 0] }),
  sitbed: t => ({ ...SIT, chest: [.02, 0, 0], head: [0, sin(t * .3) * .35, 0], armL: [-.25, 0, .16], armR: [-.25, 0, -.16], foreL: [-.6, .2, 0], foreR: [-.6, -.2, 0] }),
  rest: t => ({ armL: [-.05, 0, .16], armR: [-.05, 0, -.16], foreL: [-.35, .5, 0], foreR: [-.35, -.5, 0], head: [.18, sin(t * .2) * .3, 0], chest: [sin(t * 1.1) * .02, 0, 0] }),
  chop: t => { const k = abs(sin(t * 7)); return { chest: [.18, 0, 0], head: [.32, 0, 0], armR: [-.55 - k * .22, 0, -.14], foreR: [-1.15 - k * .2, -.25, 0], armL: [-.6, 0, .08], foreL: [-1.1, .45, 0] }; },
  stir: t => ({ chest: [.12, 0, 0], head: [.3, 0, 0], armR: [-.75 + sin(t * 4) * .09, 0, -.12 + sin(t * 4 + 1.57) * .1], foreR: [-1.05, -.2, 0], armL: [-.35, 0, .3], foreL: [-1.3, .7, 0] }),
  work: t => ({ chest: [.06, 0, 0], head: [.1, sin(t * .5) * .3, 0], armR: [-.6 + sin(t * 1.4) * .12, sin(t * .7) * .2, -.1], foreR: [-1 + sin(t * 1.9) * .15, 0, 0], armL: [-.55, 0, .1], foreL: [-1, .2, 0] }),
  reach: t => ({ chest: [.05, 0, 0], armR: [-1.45, 0, -.05], foreR: [-.35, 0, 0] }),
  browse: t => { const k = smooth(.2, .9, sin(t * .7)); return { head: [.12, sin(t * .5) * .35, 0], armR: [-.1 - k * 1.2, 0, -.1], foreR: [-.2 - k * .4, 0, 0] }; },
  phone: t => ({ head: [.36, -.05, 0], armR: [-.55, 0, -.06], foreR: [-1.65, -.45, 0], armL: [0, 0, .1] }),
  photo: t => ({ head: [.05, 0, 0], armR: [-1.15, -.1, -.1], foreR: [-1.2, -.35, 0], armL: [-1.15, .1, .1], foreL: [-1.2, .35, 0] }),
  carry: t => ({ armL: [-.45, 0, .12], armR: [-.45, 0, -.12], foreL: [-1.05, .2, 0], foreR: [-1.05, -.2, 0] }),
  wave: t => ({ armR: [-.2, 0, -2.45], foreR: [-.25, 0, -.35 + sin(t * 9) * .4], head: [0, 0, -.08] }),
  hug: t => ({ chest: [.16, 0, 0], head: [.1, .35, 0], armL: [-1.25, 0, .35], armR: [-1.05, 0, -.35], foreL: [-.75, 1, 0], foreR: [-.75, -1, 0] }),
  dance: t => { const b = t * 7; return { hips: [0, sin(b / 2) * .3, sin(b) * .08], chest: [0, -sin(b / 2) * .35, 0], head: [abs(sin(b)) * .1, 0, sin(b / 2) * .1], armL: [-1.1 + sin(b) * .4, 0, .5], armR: [-1.1 - sin(b) * .4, 0, -.5], foreL: [-1.3, 0, 0], foreR: [-1.3, 0, 0], legL: [-.25 * abs(sin(b / 2)), 0, .1], shinL: [.5 * abs(sin(b / 2)), 0, 0], legR: [-.25 * abs(sin(b / 2 + 1.57)), 0, -.1], shinR: [.5 * abs(sin(b / 2 + 1.57)), 0, 0] }; },
  groove: () => { const b = BEAT.b * Math.PI * (BEAT.slow ? .5 : 1), s = sin(b), d = abs(sin(b)); return { hips: [0, s * .28, s * .07], chest: [.02, -s * .3, 0], head: [d * .1, 0, s * .06], armL: [-.7 + s * .45, 0, .4], armR: [-.7 - s * .45, 0, -.4], foreL: [-1.35, 0, 0], foreR: [-1.35, 0, 0], legL: [-.3 * Math.max(0, s), 0, .09], shinL: [.6 * Math.max(0, s), 0, 0], legR: [-.3 * Math.max(0, -s), 0, -.09], shinR: [.6 * Math.max(0, -s), 0, 0] }; },
  handsup: () => { if (BEAT.slow) return POSE.groove(); const b = BEAT.b * Math.PI, s = sin(b), d = abs(sin(b)); return { chest: [-.06, s * .15, s * .08], head: [-.12, 0, 0], armL: [-2.75, 0, .35 + s * .15], armR: [-2.75, 0, -.35 + s * .15], foreL: [-.25, 0, 0], foreR: [-.25, 0, 0], legL: [-.16 * d, 0, .1], shinL: [.32 * d, 0, 0], legR: [-.16 * d, 0, -.1], shinR: [.32 * d, 0, 0] }; },
  spin: () => ({ head: [0, .3, 0], armL: [-1.1, .5, .3], foreL: [-1.2, .6, 0], armR: [-2.7, 0, -.1], foreR: [-.3, 0, 0], legL: [-.1, 0, .03], shinL: [.35, 0, 0], legR: [0, 0, -.03] }),
  slow: () => { const s = sin(BEAT.b * Math.PI / 2); return { hips: [0, 0, s * .06], chest: [.05, 0, -s * .04], head: [.05, .35, .1], armL: [-1.15, 0, .3], foreL: [-.7, .7, 0], armR: [-1.05, 0, -.3], foreR: [-.75, -.75, 0], legL: [0, 0, .05 + s * .05], legR: [0, 0, -.05 + s * .05] }; },
  guitar: () => { const s = BEAT.on ? sin(BEAT.b * Math.PI * 2) : 0, n = BEAT.on ? sin(BEAT.b * Math.PI) : 0; return { hips: [0, n * .1, 0], chest: [.05, n * .1, 0], head: [.14 + abs(n) * .1, .25, 0], armL: [-.75, 0, .75], foreL: [-1.15, -.2, 0], armR: [-.35, 0, -.22], foreR: [-1.35 + s * .22, -.75, 0], legL: [-.08, 0, .14], legR: [.06, 0, -.14] }; },
  keys: () => { const s = BEAT.on ? sin(BEAT.b * Math.PI * 2) : 0, n = BEAT.on ? sin(BEAT.b * Math.PI) : 0; return { chest: [.12, n * .08, 0], head: [.22 + abs(n) * .08, n * .1, 0], armL: [-.62 + s * .06, 0, .16], armR: [-.62 - s * .06, 0, -.16], foreL: [-.95 - s * .07, .12, 0], foreR: [-.95 + s * .07, -.12, 0] }; },
  sitdrum: () => { const a = BEAT.on ? Math.max(0, sin(BEAT.b * Math.PI * 2)) : 0, c = BEAT.on ? Math.max(0, sin(BEAT.b * Math.PI)) : 0; return { ...SIT, chest: [.1, 0, 0], head: [.12 + c * .1, sin(BEAT.b * .4) * .2, 0], armL: [-.75 - c * .4, .2, .2], foreL: [-1.2 + c * .4, .3, 0], armR: [-.95 - a * .3, -.2, -.3], foreR: [-1.05 + a * .4, -.2, 0] }; },
  tray: t => ({ head: [0, sin(t * .5) * .2, 0], armL: [-.35, 0, .16], foreL: [-1.75, -.35, 0], armR: [0, 0, -.1], hips: [0, 0, .03] }),
  stretch: t => { const k = sin(t * .8); return { chest: [0, 0, k * .28], armL: [0, 0, k < 0 ? 2.7 : .15], armR: [0, 0, k > 0 ? -2.7 : -.15], foreL: [-.3, 0, 0], foreR: [-.3, 0, 0], legL: [0, 0, .16], legR: [0, 0, -.16] }; },
  exercise: t => { const k = sin(t * .9), j = sin(t * .45); return { legL: [-.45, 0, .2], shinL: [.7, 0, 0], legR: [-.3, 0, -.2], shinR: [.6, 0, 0], chest: [0, j * .5, 0], armL: [-1.1 - k * .3, .4 * j, .5], armR: [-1.1 + k * .3, .4 * j, -.5], foreL: [-.6, 0, 0], foreR: [-.6, 0, 0] }; },
  talk: t => ({ head: [sin(t * 2.1) * .05, 0, 0], armR: [-.3 + sin(t * 2.3) * .12, 0, -.12], foreR: [-1.1 + sin(t * 3.1) * .25, -.2, 0], armL: [0, 0, .1] }),
  pet: t => ({ chest: [.55, 0, 0], legL: [-1.35, 0, .1], shinL: [2.0, 0, 0], legR: [-.6, 0, -.1], shinR: [1.9, 0, 0], armR: [-.95, 0, -.05 + sin(t * 3) * .12], foreR: [-.4, 0, 0], head: [.1, 0, 0] }),
  handsL: t => ({ armL: [-.12, 0, .34], foreL: [-.2, 0, 0], armR: [sin(t * 1.6) * .02, 0, -.09], head: [0, .3 + sin(t * .4) * .15, 0] }),
  handsR: t => ({ armR: [-.12, 0, -.34], foreR: [-.2, 0, 0], armL: [sin(t * 1.6) * .02, 0, .09], head: [0, -.3 + sin(t * .4) * .15, 0] }),
  eat2: t => { const k = .5 + .5 * sin(t * 9); return { chest: [.1, 0, 0], armR: [-.8, 0, -.05], foreR: [-1.95 - k * .12, -.5 + k * .1, 0], armL: [-.35, 0, .12], foreL: [-1.1, .3, 0], head: [.08, 0, 0] }; },
  jog: t => { const S = sin(t * 10), C = Math.cos(t * 10); return { chest: [.12, S * .15, 0], legL: [-S * .6, 0, 0], legR: [S * .6, 0, 0], shinL: [.3 + Math.max(0, C) * 1.1, 0, 0], shinR: [.3 + Math.max(0, -C) * 1.1, 0, 0], armL: [S * .6, 0, .12], armR: [-S * .6, 0, -.12], foreL: [-1.5, 0, 0], foreR: [-1.5, 0, 0] }; },
  swim: t => { const S = sin(t * 4), C = Math.cos(t * 4); return { armL: [-2.6 + S * .7, 0, .2], armR: [-2.6 - S * .7, 0, -.2], foreL: [-.3 - Math.max(0, C) * .8, 0, 0], foreR: [-.3 - Math.max(0, -C) * .8, 0, 0], legL: [sin(t * 9) * .3, 0, .04], legR: [-sin(t * 9) * .3, 0, -.04], head: [-.3, S * .4, 0] }; },
  tread: t => ({ armL: [-.7 + sin(t * 2.4) * .2, 0, 1.0 + sin(t * 2.4) * .3], armR: [-.7 + sin(t * 2.4) * .2, 0, -1.0 - sin(t * 2.4) * .3], foreL: [-.6, 0, 0], foreR: [-.6, 0, 0], legL: [-.5 + sin(t * 3) * .35, 0, .15], legR: [-.5 - sin(t * 3) * .35, 0, -.15], shinL: [.9, 0, 0], shinR: [.9, 0, 0], head: [-.12, sin(t * .5) * .4, 0] }),
  dive: t => ({ armL: [-.05, 0, .18], armR: [-.05, 0, -.18], foreL: [-.15, 0, 0], foreR: [-.15, 0, 0], legL: [sin(t * 6) * .34, 0, .04], legR: [-sin(t * 6) * .34, 0, -.04], shinL: [.15 + Math.max(0, sin(t * 6 + .8)) * .3, 0, 0], shinR: [.15 + Math.max(0, -sin(t * 6 + .8)) * .3, 0, 0], footL: [.5, 0, 0], footR: [.5, 0, 0], head: [-.75, sin(t * .5) * .15, 0] }),
  hover: t => ({ armL: [-.8, 0, .7 + sin(t * 1.3) * .15], armR: [-.8, 0, -.7 - sin(t * 1.3) * .15], foreL: [-.7, 0, 0], foreR: [-.7, 0, 0], legL: [.1 + sin(t * 1.6) * .15, 0, .1], legR: [.1 - sin(t * 1.6) * .15, 0, -.1], shinL: [.6, 0, 0], shinR: [.6, 0, 0], head: [-.6, sin(t * .4) * .3, 0] }),
  sitpaddle: t => { const k = sin(t * 3.4); return { ...SIT, legL: [-1.35, 0, .12], legR: [-1.35, 0, -.12], shinL: [.35, 0, 0], shinR: [.35, 0, 0], chest: [.1, k * .35, 0], armL: [-1.1 + k * .35, 0, .35], armR: [-1.1 - k * .35, 0, -.35], foreL: [-.7, .3, 0], foreR: [-.7, -.3, 0] }; },
  standpaddle: t => { const k = sin(t * 2.6); return { chest: [.22 + k * .1, .25, 0], armR: [-1.25 + k * .4, 0, -.05], foreR: [-.35, 0, 0], armL: [-1.7 + k * .3, -.4, .1], foreL: [-.8, .5, 0], legL: [-.15, 0, .16], legR: [-.15, 0, -.16], shinL: [.3, 0, 0], shinR: [.3, 0, 0] }; },
  standrest: t => ({ armR: [-.9, 0, -.05], foreR: [-.7, 0, 0], armL: [-1.1, -.3, .1], foreL: [-1.0, .4, 0], legL: [-.08, 0, .16], legR: [-.08, 0, -.16], shinL: [.16, 0, 0], shinR: [.16, 0, 0], head: [0, sin(t * .4) * .3, 0] }),
  sithelm: t => ({ ...SIT, armL: [-.95, 0, .12], armR: [-.95 + sin(t * .9) * .05, 0, -.12], foreL: [-.75, .15, 0], foreR: [-.75, -.15, 0], head: [0, sin(t * .3) * .2, 0] }),
  helmstand: t => ({ armL: [-.8, 0, .14], armR: [-.8 + sin(t * .9) * .05, 0, -.14], foreL: [-.75, .15, 0], foreR: [-.75, -.15, 0], legL: [0, 0, .09], legR: [0, 0, -.09], head: [0, sin(t * .3) * .25, 0] }),
  fish: t => ({ chest: [.03, 0, 0], armR: [-.85 + sin(t * .9) * .03, 0, -.12], foreR: [-.75, -.2, 0], armL: [-.75, 0, .1], foreL: [-1.15, .55, 0], head: [.1, sin(t * .35) * .15, 0] }),
  sitfish: t => ({ ...SIT, armR: [-.95 + sin(t * .9) * .03, 0, -.12], foreR: [-.65, -.2, 0], armL: [-.8, 0, .1], foreL: [-1.1, .55, 0] }),
  shower: t => ({ armL: [-2.3, 0, .25], armR: [-2.3, 0, -.25], foreL: [-1.5 + sin(t * 5) * .15, 0, 0], foreR: [-1.5 - sin(t * 5) * .15, 0, 0], head: [-.12, 0, 0] }),
};
const DROP = { exercise: -.1, pet: -.42, dance: 0 };

export class Person {
  constructor(look) { this.root = new THREE.Group(); this.phase = 0; this.act = 'idle'; this.t = hash(Math.random() * 1e6 | 0) * 20; this.speed = 0; this.held = null; this.dress(look); }
  dress(look) {
    if (this.mesh) { this.root.remove(this.mesh); this.mesh.geometry.dispose(); this.mesh.skeleton.dispose(); }
    this.look = look; const [m, bones] = sculpt(look).mesh(); this.mesh = m; this.b = Object.fromEntries(BONES.map((b, i) => [b[0], bones[i]])); m.scale.set(look.height * (.5 + look.build / 2), look.height, look.height); this.root.add(m); if (this.gearK) { const k = this.gearK; this.gearK = null; this.gear(k); } if (this.held) this.b.handR.add(this.held);
  }
  hold(obj) { if (this.held) this.b.handR.remove(this.held); this.held = obj; if (obj) this.b.handR.add(obj); }
  /** Mask and snorkel, and for scuba a tank. Only worn in the water. */
  gear(k) { if (this.gearK === k && this.gearO?.[0]?.parent?.parent === (k === 'none' ? undefined : this.b.head.parent)) return; for (const o of this.gearO || []) o.parent?.remove(o); this.gearO = []; this.gearK = k; if (k === 'none') return; const mk = (c, r = .5, t = 1) => new THREE.MeshStandardMaterial({ color: c, roughness: r, transparent: t < 1, opacity: t }), add = (bone, geo, mt, x, y, z, rx = 0) => { const o = new THREE.Mesh(geo, mt), B = BONES[IX[bone]]; o.position.set(x - B[2], y - B[3], z - B[4]); o.rotation.x = rx; o.castShadow = true; const g = new THREE.Group(); g.add(o); this.b[bone].add(g); this.gearO.push(g); g.visible = false; return g; }; const dark = mk(0x20272b), c = k === 'scuba' ? 0xf2c93a : 0xe4573d;
    add('head', new THREE.BoxGeometry(.17, .075, .06), dark, 0, 1.628, .098); add('head', new THREE.BoxGeometry(.15, .055, .01), mk(0x9fd8e0, .1, .75), 0, 1.628, .131); if (k === 'snorkel') add('head', new THREE.CylinderGeometry(.012, .012, .32, 7), mk(c), .115, 1.7, .03); else { add('chest', new THREE.CylinderGeometry(.085, .085, .46, 14), mk(c, .3), 0, 1.22, -.2); add('chest', new THREE.SphereGeometry(.085, 14, 8), mk(c, .3), 0, 1.45, -.2); add('chest', new THREE.BoxGeometry(.3, .4, .06), dark, 0, 1.22, -.12); } for (const [b, x] of [['footL', .092], ['footR', -.092]]) { add(b, new THREE.BoxGeometry(.13, .02, .42), mk(c), x, .02, .24); } }
  wet(on) { for (const o of this.gearO || []) o.visible = on; }
  /** seat = height of the seat above the feet when sitting */
  update(dt, act, speed, seat = .45) {
    this.t += dt; this.speed += (speed - this.speed) * Math.min(1, dt * 10); const v = this.speed, t = this.t, b = this.b; let P, y = 0, k = 1 - Math.exp(-dt * 11);
    const sitting = act === 'sit' || act === 'eat' || act === 'type' || act === 'ride' || act?.startsWith('sit');
    if (v > .15) {
      const run = smooth(2.2, 4.4, v), stride = 1.35 + run * 1.15; this.phase += v / this.look.height * dt / stride * Math.PI * 2; const a = this.phase, S = sin(a), C = Math.cos(a), amp = (.46 + run * .28) * smooth(.1, 1.1, v), knee = s => Math.max(0, s) * (.95 + run * .75) + .1 + run * .2;
      const hold = act === 'carry' || act === 'drink' || act === 'push', tray = act === 'tray', hand = act === 'handsL' ? 'L' : act === 'handsR' ? 'R' : null;
      P = { hips: [run * .1, S * -.07, C * .025], chest: [.03 + run * .1, S * .16, 0], head: [-run * .1, -S * .08, 0], legL: [-S * amp - run * .12, 0, 0], legR: [S * amp - run * .12, 0, 0], shinL: [knee(C), 0, 0], shinR: [knee(-C), 0, 0], footL: [S * .22 - .05, 0, 0], footR: [-S * .22 - .05, 0, 0], armL: [S * amp * .85, 0, .1], armR: [-S * amp * .85, 0, -.1], foreL: [-.25 - run * 1.15, 0, 0], foreR: [-.25 - run * 1.15, 0, 0] };
      if (hold) { P.armL = [-.45, 0, .12]; P.foreL = [-1.05, .2, 0]; P.armR = [-.45, 0, -.12]; P.foreR = [-1.05, -.2, 0]; } if (tray) { P.armL = [-.35, 0, .16]; P.foreL = [-1.75, -.35, 0]; } if (hand) { P['arm' + hand] = [-.12, 0, hand === 'L' ? .34 : -.34]; P['fore' + hand] = [-.2, 0, 0]; } y = abs(C) * (.022 + run * .05) - .03 - run * .03; k = 1 - Math.exp(-dt * 22);
    } else { P = (POSE[act] || POSE.idle)(t); y = DROP[act] || 0; if (sitting) y = seat / this.look.height - .85; }
    for (const n in Z) { const r = P[n] || Z[n], q = b[n].rotation; q.x += (r[0] - q.x) * k; q.y += (r[1] - q.y) * k; q.z += (r[2] - q.z) * k; }
    const hp = b.hips.position; hp.y += (.95 + y - hp.y) * k;
    const lie = (act === 'lie' || act === 'rest') && v < .15; this.mesh.rotation.x += ((lie ? -Math.PI / 2 : act === 'swim' || act === 'dive' ? 1.45 : act === 'hover' ? 1.15 : 0) - this.mesh.rotation.x) * k; this.mesh.position.y += ((lie ? seat + .12 : act === 'swim' || act === 'dive' ? .98 : act === 'hover' ? .85 : 0) - this.mesh.position.y) * k; this.mesh.position.z += ((lie ? .85 : 0) - this.mesh.position.z) * k;
  }
}
