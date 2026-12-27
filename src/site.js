// Walk-in buildings with several floors: rooms, stairs, lift, locked doors, and the people inside.
// A Site is described by data (see office.js and hospital.js). People walk on a grid made from the real walls and furniture.
import * as THREE from 'three';
import { M, G, Builder, wall, glazing, door, sign, canvasTex } from './build.js';
import { Person } from './people.js';
import { el } from './ui.js';
import { defaultLook, hash, minuteOf, dayOf, REAL_MS_PER_GAME_MIN } from './logic.js';

const SEC = REAL_MS_PER_GAME_MIN / 1000, WALK = 1.25 * SEC, CELL = .4; // metres per game minute; grid size
export const FH = 4, SLAB = .3, Y0 = .12;

export class Site {
  /** x0: west wall, z0: front wall (south). Depth v runs north. floors: how many are built. */
  constructor(ctx, o) { Object.assign(this, { ctx, sp: ctx.sp, scene: ctx.scene, spots: {}, doorsList: [], walls: [], paths: new Map(), rooms: [], anim: [] }, o); this.b = Array.from({ length: this.floors }, () => new Builder()); this.out = new Builder(); }
  X(u) { return this.x0 + u; } Z(v) { return this.z0 - v; } Y(f) { return Y0 + f * FH; }
  inside(p, m = 0) { return p.x > this.x0 - m && p.x < this.x0 + this.w + m && p.z < this.z0 + m && p.z > this.z0 - this.d - m; }
  floorOf(y) { return Math.max(0, Math.min(this.floors - 1, Math.floor((y - Y0 + .6) / FH))); }
  box(f, mat, u, y, v, w, h, d, ry = 0) { this.b[f].box(mat, this.X(u), this.Y(f) + y, this.Z(v), w, h, d, ry); return this; }
  cyl(f, mat, u, y, v, r0, r1, h, n) { this.b[f].cyl(mat, this.X(u), this.Y(f) + y, this.Z(v), r0, r1, h, n); return this; }
  solid(f, u, y, v, w, h, d, o) { return this.sp.solid(this.X(u), this.Y(f) + y, this.Z(v), w, h, d, o); }
  /** Something you can use. r is the reach. */
  use(f, id, u, v, r, label, act) { return this.sp.use(this.id + '_' + id, this.X(u), this.Y(f) + 1, this.Z(v), r, label, act); }
  spot(f, name, u, v, r = 0, o = {}) { this.spots[name] = { f, x: this.X(u), z: this.Z(v), y: this.Y(f), r, ...o }; return this; }
  lamp(f, u, v, power = 11, color = 0xfff1dc, range = 9) { this.box(f, 'shopLamp', u, 3.24, v, 1.2, .05, .3); this.sp.lamps.push({ x: this.X(u), y: this.Y(f) + 2.9, z: this.Z(v), power, color, range, inside: 1, on: () => true }); return this; }
  room(f, name, u0, v0, u1, v1) { this.rooms.push({ f, name, u0, v0, u1, v1 }); return this; }
  roomAt(p) { if (!this.inside(p)) return null; const f = this.floorOf(p.y), u = p.x - this.x0, v = this.z0 - p.z; return this.rooms.find(r => r.f === f && u >= r.u0 && u < r.u1 && v >= r.v0 && v < r.v1)?.name || null; }
  /** Wall along u (axis 'u', at depth v) or along v (axis 'v', at u). gaps: [from, to, kind] kind: door, open, glass, lock:fn */
  wall(f, axis, at, a, z, o = {}) {
    this.walls.push({ f, axis, at, a, z, gaps: o.gaps || [], glass: !!o.glass, h: o.h });
    const { mat = 'pl_inner', gaps = [], glass = false, h = 3.3 } = o, ax = axis === 'u' ? 'x' : 'z', At = ax === 'x' ? this.Z(at) : this.X(at), b = this.b[f], y = this.Y(f), conv = (p, q) => ax === 'x' ? [this.X(p), this.X(q)] : [this.Z(q), this.Z(p)], [A, B] = conv(a, z), holes = [];
    for (const [p, q, kind, lock] of gaps) { const [P, Q] = conv(p, q); holes.push([P, Q]); if (kind !== 'open') { const d = door(this.sp, this.scene, { axis: ax, at: At, a: P, z: Q, y, h: 2.2, kind: kind === 'glass' || kind === 'slide' ? 'slide' : 'swing', glass: kind === 'glass' || kind === 'slide', mat: o.doorMat || 'oak' }); d.solid.door = 1; if (lock) d.lock = lock; d.site = this; this.doorsList.push(d); } if (glass) glazing(b, this.sp, ax, At, P, Q, y + 2.2, y + h, 9, 'dark', true); }
    if (glass) { let u = A; for (const [P, Q] of [...holes].sort((m, n) => m[0] - n[0]).concat([[B, B]])) { if (P - u > .05) { b.box(mat, ax === 'x' ? (u + P) / 2 : At, y, ax === 'x' ? At : (u + P) / 2, ax === 'x' ? P - u : .1, glass === 'low' ? .9 : .12, ax === 'x' ? .1 : P - u); glazing(b, this.sp, ax, At, u, P, y + (glass === 'low' ? .9 : .12), y + h, 1.6, 'dark', false); ax === 'x' ? this.sp.solid((u + P) / 2, y, At, P - u, h, .12, { glass: 1 }) : this.sp.solid(At, y, (u + P) / 2, .12, h, P - u, { glass: 1 }); } u = Q; } }
    else wall(b, this.sp, ax, At, A, B, y, h, mat, o.mat2 || mat, holes.map(([P, Q]) => [P, Q, 0, 2.2]), .14); return this;
  }
  /** Slabs, ceilings, stairs and lift. Stairs at u 0..3.4, lift at 3.6..5.8, both against the back wall. */
  shell(names, mats) {
    const { w, d } = this, top = this.floors; this.v0 = d - 8;
    for (let f = 0; f < top; f++) {
      const y = this.Y(f), F = (u0, v0, u1, v1) => { this.sp.floor(this.X(u0), this.Z(v1), this.X(u1), this.Z(v0), y); if (f) { this.b[f].box('trim', this.X((u0 + u1) / 2), y - SLAB, this.Z((v0 + v1) / 2), u1 - u0, SLAB - .01, v1 - v0); this.sp.solid(this.X((u0 + u1) / 2), y - SLAB - .35, this.Z((v0 + v1) / 2), u1 - u0, SLAB + .3, v1 - v0); } this.b[f].flat(mats[f], this.X(u0), this.Z(v1), this.X(u1), this.Z(v0), y + .004); this.b[f].box('trim', this.X((u0 + u1) / 2), y + 3.3, this.Z((v0 + v1) / 2), u1 - u0, .05, v1 - v0); };
      F(0, 0, w, d - 8); F(3.4, d - 8, w, d);
      // stairs: up to a landing at the back, then up again to the front
      const V = d - 8, x = u => this.X(u), z = v => this.Z(v), st = this.b[f]; if (f < top - 1) { this.sp.floors.push({ x0: x(.08), x1: x(1.65), z0: z(V + 6.5), z1: z(V), y: y + 2, yEnd: y }, { x0: x(1.75), x1: x(3.35), z0: z(V + 6.5), z1: z(V), y: y + 2, yEnd: y + 4 }, { x0: x(.08), x1: x(3.35), z0: z(d), z1: z(V + 6.5), y: y + 2 }); for (let k = 0; k < 13; k++) { st.box('kerb', x(.86), y, z(V + .25 + k * .5), 1.5, (k + 1) * 2 / 13, .5); st.box('kerb', x(2.55), y + 2 + (13 - k - 1) * 2 / 13 - .1, z(V + .25 + k * .5), 1.5, 2 / 13 + .12, .5); } st.box('kerb', x(1.7), y + 1.85, z(d - .75), 3.2, .15, 1.5).box('steel', x(1.7), y + .9, z(V + 3.2), .06, 2.9, 6.4); this.sp.solid(x(1.7), y, z(V + 3.2), .1, 3.6, 6.4, { low: 1 }); }
      if (f === 0) this.sp.solid(x(2.55), y, z(V + .1), 1.6, 1.8, .15, { low: 1 }); if (f === 0) st.box('pl_inner', x(2.55), y, z(V + .1), 1.6, 1.9, .1); if (f === top - 1) { this.sp.solid(x(.86), y, z(V + .05), 1.62, 1.1, .12, { low: 1 }); st.box('steel', x(.86), y + 1, z(V + .05), 1.62, .05, .06).box('glass', x(.86), y + .1, z(V + .05), 1.6, .9, .03); }
      this.wall(f, 'v', 3.45, d - 8, d, { mat: 'pl_white' });
      // lift: the same cabin on each floor, so the ride needs no cut
      this.box(f, 'steel', 3.7, 0, d - 1.15, .08, 2.5, 2.1).box(f, 'steel', 5.75, 0, d - 1.15, .08, 2.5, 2.1).box(f, 'steel', 4.72, 0, d - .12, 2.1, 2.5, .08).box(f, 'dark', 4.72, .01, d - 1.15, 2, .02, 2).box(f, 'shopLamp', 4.72, 2.42, d - 1.15, 1.2, .04, 1.2).box(f, 'steel', 4.72, 2.46, d - 1.15, 2.1, .06, 2.1).box(f, 'chrome', 4.72, .95, d - .2, 1.7, .05, .05); this.sp.solid(this.X(5.8), y, this.Z(d - 1.15), .14, 3.3, 2.2); this.sp.solid(this.X(4.72), y, this.Z(d - .06), 2.1, 3.3, .14);
      const D = door(this.sp, this.scene, { axis: 'x', at: this.Z(d - 2.25), a: this.X(4.05), z: this.X(5.4), y, h: 2.2, kind: 'slide', mat: 'steel' }); D.solid.door = 1; D.lock = () => this.moving; D.site = this; D.lift = 1; this.doorsList.push(D); this.box(f, 'pl_white', 3.75, 0, d - 2.25, .6, 3.3, .12).box(f, 'pl_white', 5.62, 0, d - 2.25, .45, 3.3, .12).box(f, 'pl_white', 4.72, 2.2, d - 2.25, 1.4, 1.1, .12); this.solid(f, 3.75, 0, d - 2.25, .6, 3.3, .14); this.solid(f, 5.62, 0, d - 2.25, .45, 3.3, .14); this.box(f, 'chrome', 5.62, 1.1, d - 2.33, .1, .2, .03).lamp(f, 4.7, d - 4, 8);
      this.use(f, 'lift' + f, 4.72, d - 1.1, 1, () => this.moving ? null : 'Choose a floor', () => this.panel()); this.spot(f, 'lift_' + f, 4.72, d - 1.1, Math.PI); this.spot(f, 'liftfront_' + f, 4.72, d - 3.2, 0);
      const s = sign(names[f][0], { w: 512, h: 128, bg: '#23323a', font: '700 56px Outfit,sans-serif', sub: names[f][1] }); this.box(f, s, 1.75, 2.3, d - 8.02, 3, .75, .05);
    } this.floorNames = names;
  }
  /** Outside: mirrored glass you can see out of, not into; clear glass on the ground floor. holes: [side, from, to] stay open. */
  facade(o) {
    const { w, d } = this, H = o.storeys * FH, X = u => this.X(u), Z = v => this.Z(v), out = this.out, plane = (W, h, x, y, z, ry) => { const g = new THREE.PlaneGeometry(W, h); out.geo('mirror', g, x, y, z, ry); };
    const faces = [['u', 0, w, 0, 0], ['u', d, w, Math.PI, 0], ['v', 0, d, -Math.PI / 2, 0], ['v', w, d, Math.PI / 2, 0]];
    faces.forEach(([ax, at, len, ry], k) => { const holes = o.holes.filter(h => h[0] === k), side = (p, q, y0, y1, g) => { const c = (p + q) / 2; g ? 0 : plane(q - p, y1 - y0, ax === 'u' ? X(c) : X(at), Y0 + (y0 + y1) / 2, ax === 'u' ? Z(at) : Z(c), ry); };
      side(0, len, 3.5, H, 0); for (let f = 0; f < o.storeys; f++) { const y = Y0 + f * FH + 3.35; ax === 'u' ? out.box(o.band, X(w / 2), y, Z(at), w + .3, .65, .3) : out.box(o.band, X(at), y, Z(d / 2), .3, .65, d + .3); }
      for (let u = 0; u <= len + .01; u += len / Math.round(len / 4)) ax === 'u' ? out.box(o.pier, X(u), 0, Z(at), .28, H + Y0, .34) : out.box(o.pier, X(at), 0, Z(u), .34, H + Y0, .28);
      let u = 0; for (const h of [...holes].sort((a, b) => a[1] - b[1]).concat([[k, len, len]])) { if (h[1] - u > .05) { const A = ax === 'u' ? [X(u), X(h[1])] : [Z(h[1]), Z(u)]; glazing(out, this.sp, ax === 'u' ? 'x' : 'z', ax === 'u' ? Z(at) : X(at), A[0], A[1], Y0, Y0 + 3.4, 2, 'dark', false); } u = h[2]; }
      for (let f = 0; f < this.floors; f++) { let u = 0; for (const h of (f ? [] : [...holes].sort((a, b) => a[1] - b[1])).concat([[k, len, len]])) { const c = (u + h[1]) / 2, L = h[1] - u; if (L > .05) ax === 'u' ? this.sp.solid(X(c), this.Y(f), Z(at), L, FH, .2) : this.sp.solid(X(at), this.Y(f), Z(c), .2, FH, L); u = h[2]; } } });
    if (o.storeys > this.floors) this.sp.solid(X(w / 2), this.Y(this.floors) - .6, Z(d / 2), w, (o.storeys - this.floors) * FH + 1, d); out.box(o.roof || 'kerb', X(w / 2), H + Y0, Z(d / 2), w + .5, .4, d + .5); for (const [u, v, a, b2, c] of [[w * .3, d * .5, 5, 2.4, 4], [w * .62, d * .6, 7, 1.8, 3.5], [w * .8, d * .35, 3, 2.8, 3]]) out.box('steel', X(u), H + Y0 + .4, Z(v), a, b2, c); this.sp.solid(X(w / 2), H + Y0 - .2, Z(d / 2), w, .8, d);
  }
  finish() { this.groups = this.b.map(b => { const g = b.group(); this.scene.add(g); return g; }); this.scene.add(this.out.group()); }
  /** Only the floors you could see are drawn. */
  show(p) { const near = this.inside(p, 45), f = this.inside(p, 1) ? this.floorOf(p.y) : 0, st = this.inside(p) && p.x < this.x0 + 3.5 && p.z < this.z0 - this.d + 8.5; this.groups.forEach((g, i) => { g.visible = near && (i === f || (st && Math.abs(i - f) < 2) || (!this.inside(p, 1) && i === 0)); }); }

  // ---------- lift ----------
  panel() { const { ui } = this.api, f = this.floorOf(this.api.pos.y); ui.sheet('Lift', this.floorNames.map(([n, s], i) => el('button', { className: i === f ? 'alt' : 'go', disabled: i === f, text: `${n}: ${s}`, on: () => { ui.close(); this.ride(i); } })).concat((this.more || []).map(([n, s, go]) => el('button', { className: 'go', text: `${n}: ${s}`, on: () => { ui.close(); go(); } }))).reverse()); }
  ride(i) { const { g, sfx, ui, pos } = this.api, f = this.floorOf(pos.y); if (this.moving || i === f) return; this.moving = true; g.mode = 'busy'; clearTimeout(g.bt); g.act = 'idle'; sfx.open(); const T = g.quick ? 30 : 1100 + Math.abs(i - f) * 700; setTimeout(() => { sfx.lift?.(T / 1000); g.shake = T / 9000; }, g.quick ? 5 : 700); setTimeout(() => { pos.y += (i - f) * FH; const c = this.spots['lift_' + i]; if (Math.hypot(pos.x - c.x, pos.z - c.z) > 1) { pos.x = c.x; pos.z = c.z; } g.camJump = (i - f) * FH; sfx.ding(); g.mode = 'walk'; this.moving = false; ui.toast(`${this.floorNames[i][0]}: ${this.floorNames[i][1]}`); }, T + (g.quick ? 10 : 800)); }

  // ---------- walking grid ----------
  grid(f) {
    if (this.grids?.[f]) return this.grids[f]; this.grids ||= []; const pad = f ? 0 : 9, nx = Math.ceil((this.w + pad * 2) / CELL), nz = Math.ceil((this.d + pad * 2) / CELL), a = new Uint8Array(nx * nz), x0 = this.x0 - pad, z0 = this.z0 - this.d - pad, y = this.Y(f), R = this.R || .3;
    for (const s of this.sp.solids) { if (s.door || (s.off && this.R) || s.y1 < y + .3 || s.y0 > y + 1.6 || s.x1 < x0 || s.x0 > x0 + nx * CELL || s.z1 < z0 || s.z0 > z0 + nz * CELL) continue; for (let i = Math.max(0, Math.ceil((s.x0 - R - x0) / CELL - .5)); i <= Math.min(nx - 1, Math.floor((s.x1 + R - x0) / CELL - .5)); i++) for (let j = Math.max(0, Math.ceil((s.z0 - R - z0) / CELL - .5)); j <= Math.min(nz - 1, Math.floor((s.z1 + R - z0) / CELL - .5)); j++) a[j * nx + i] = 1; }
    if (this.floors > 1) for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = x0 + (i + .5) * CELL, z = z0 + (j + .5) * CELL; if (x < this.x0 + 3.4 && x > this.x0 && z < this.z0 - this.d + 8 && z > this.z0 - this.d) a[j * nx + i] = 1; } // people use the lift, not the stairs
    return this.grids[f] = { a, nx, nz, x0, z0 };
  }
  free(g, x, z) { let i = Math.floor((x - g.x0) / CELL), j = Math.floor((z - g.z0) / CELL), best = null, m = 1e9; for (let r = 0; r < 9 && !best; r++) for (let q = -r; q <= r; q++) for (let k = -r; k <= r; k++) { if (Math.max(Math.abs(q), Math.abs(k)) !== r) continue; const a = i + q, b = j + k; if (a < 0 || b < 0 || a >= g.nx || b >= g.nz || g.a[b * g.nx + a]) continue; const d = q * q + k * k; if (d < m) { m = d; best = b * g.nx + a; } } return best; }
  /** Shortest walk on one floor as points, smoothed. */
  route(f, a, b) {
    const g = this.grid(f), s = this.free(g, a.x, a.z), e = this.free(g, b.x, b.z); if (s === null || e === null) return null; const D = new Float32Array(g.nx * g.nz).fill(1e9), P = new Int32Array(g.nx * g.nz).fill(-1), H = [], ex = e % g.nx, ez = e / g.nx | 0, h = i => Math.hypot(i % g.nx - ex, (i / g.nx | 0) - ez), push = (k, i) => { H.push([k, i]); let c = H.length - 1; while (c) { const p = (c - 1) >> 1; if (H[p][0] <= H[c][0]) break; [H[p], H[c]] = [H[c], H[p]]; c = p; } }, pop = () => { const t = H[0], l = H.pop(); if (H.length) { H[0] = l; let c = 0; for (;;) { let n = c * 2 + 1; if (n >= H.length) break; if (n + 1 < H.length && H[n + 1][0] < H[n][0]) n++; if (H[c][0] <= H[n][0]) break; [H[c], H[n]] = [H[n], H[c]]; c = n; } } return t; };
    D[s] = 0; push(h(s), s); while (H.length) { const [k, i] = pop(); if (i === e) break; if (k > D[i] + h(i) + .001) continue; const x = i % g.nx, z = i / g.nx | 0; for (let q = -1; q < 2; q++) for (let r = -1; r < 2; r++) { if (!q && !r) continue; const X = x + q, Z = z + r; if (X < 0 || Z < 0 || X >= g.nx || Z >= g.nz) continue; const n = Z * g.nx + X; if (g.a[n] || (q && r && (g.a[z * g.nx + X] || g.a[Z * g.nx + x]))) continue; const d = D[i] + (q && r ? 1.414 : 1); if (d < D[n]) { D[n] = d; P[n] = i; push(d + h(n), n); } } } if (D[e] > 1e8) return null;
    const c = []; for (let i = e; i >= 0; i = P[i]) c.unshift([g.x0 + (i % g.nx + .5) * CELL, g.z0 + ((i / g.nx | 0) + .5) * CELL]); const clear = (p, q) => { const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / .2); for (let k = 0; k <= n; k++) { const x = p[0] + (q[0] - p[0]) * k / n, z = p[1] + (q[1] - p[1]) * k / n; if (g.a[Math.floor((z - g.z0) / CELL) * g.nx + Math.floor((x - g.x0) / CELL)]) return false; } return true; };
    const o = [[a.x, a.z], c[0]]; let k = 0; while (k < c.length - 1) { let n = Math.min(c.length - 1, k + 40); while (n > k + 1 && !clear(c[k], c[n])) n--; o.push(c[n]); k = n; } o.push([b.x, b.z]); return o;
  }
  /** Walk between two named spots, through the lift when the floor changes. Legs: {f, pts, cum, len, lift}. */
  path(a, b) {
    const key = a + '>' + b; if (this.paths.has(key)) return this.paths.get(key); const A = this.spots[a], B = this.spots[b]; let out = null; if (A && B) { const leg = (f, p, q) => { const pts = this.route(f, p, q); if (!pts) return null; let len = 0; const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return { f, pts, cum, len }; }; const L = A.f === B.f ? [leg(A.f, A, B)] : [leg(A.f, A, this.spots['lift_' + A.f]), { f: A.f, lift: 1, len: 5 + Math.abs(A.f - B.f) * 2 }, leg(B.f, this.spots['lift_' + B.f], B)]; if (L.every(Boolean)) out = { L, len: L.reduce((s, l) => s + l.len, 0) }; }
    if (!out) console.warn('no way from', a, 'to', b); this.paths.set(key, out); return out;
  }
  /** Position along a day plan [[hour, spot, action]...] or an absolute timeline [[minute, spot, action]...]. */
  where(plan, t, speed = 1) {
    let i = 0; while (i + 1 < plan.length && plan[i + 1][0] <= t) i++; const c = plan[i], S = this.spots[c[1]]; if (!S) return null; const p = i ? plan[i - 1] : null, d = (t - c[0]) * WALK * speed, still = { x: S.x, y: S.y + (S.lift || 0), z: S.z, f: S.f, r: S.r, act: c[2], v: 0, seat: S.seat, spot: c[1] }; if (!p || p[1] === c[1]) return still;
    const quick = this.paths.has(p[1] + '>' + c[1]), max = 400; if (!quick && d > max) return still; if (!quick && this.budget <= 0) return { ...still, hide: true }; if (!quick) this.budget--; const W = this.path(p[1], c[1]); if (!W || d >= W.len) return still; let q = d; for (const l of W.L) { if (q >= l.len) { q -= l.len; continue; } if (l.lift) return { ...still, f: l.f, hide: true }; let k = 1; while (l.cum[k] < q) k++; const s = (q - l.cum[k - 1]) / (l.cum[k] - l.cum[k - 1] || 1), a = l.pts[k - 1], b = l.pts[k]; return { x: a[0] + (b[0] - a[0]) * s, z: a[1] + (b[1] - a[1]) * s, y: this.Y(l.f), f: l.f, r: Math.atan2(b[0] - a[0], b[1] - a[1]), act: c[3] || 'walk', v: 1.25 * speed, spot: c[1], seat: .45 }; } return still;
  }
}

const lookOf = (id, o = {}) => { const s = [...id].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7), h = k => hash(s + k * 97), fem = o.body ?? (h(1) < .5 ? 1 : 0); return { ...defaultLook(), body: fem, beard: fem ? 0 : [0, 0, 1, 2, 3][Math.floor(h(2) * 5)], skin: Math.floor(h(3) * 6), hair: fem ? [3, 4, 5, 6, 4][Math.floor(h(4) * 5)] : [0, 1, 2, 0][Math.floor(h(4) * 4)], hairColor: Math.floor(h(5) * 4), eye: Math.floor(h(6) * 4), top: h(7) < .7 ? 1 : 3 * fem, topColor: Math.floor(h(8) * 8), bottom: 0, bottomColor: [0, 1, 5, 2][Math.floor(h(9) * 4)], shoeColor: 1, height: .92 + h(10) * .14, build: .9 + h(11) * .2, ...o }; };
/** Draws the people of all sites near you. A few bodies are shared out to whoever is closest. */
export class Crowd {
  constructor(scene) { this.scene = scene; this.sites = []; this.live = new Map(); this.pool = []; this.max = 14; this.list = []; this.force = new Map(); }
  /** src(t) returns [{id, name, role, plan, look, clock:'day'|'abs', speed}] */
  add(site, src) { this.sites.push({ site, src, at: -1e9, people: [] }); }
  update(dt, t, pos) {
    const want = []; this.list.length = 0;
    for (const s of this.sites) { s.site.show(pos); if (!s.site.inside(pos, 38)) { s.on = false; continue; } if (!s.on || t - s.at > 2 || t < s.at) { s.on = true; s.at = t; s.people = s.src(t); } s.site.budget = 2; const f = s.site.inside(pos, 1) ? s.site.floorOf(pos.y) : 0;
      for (const p of s.people) { const w = s.site.where(p.plan, p.clock === 'abs' ? t : minuteOf(t) / 60 * 60, p.speed); if (!w || w.hide || w.act === 'away') continue; const fz = this.force.get(p.id); if (fz) this.errand(p.id, fz, w, s.site); w.p = p; w.site = s.site; this.list.push(w); if (w.f !== f && Math.abs(w.y - pos.y) > 2.2) continue; w.d = Math.hypot(w.x - pos.x, w.z - pos.z); if (w.d < 34) want.push(w); } }
    want.sort((a, b) => a.d - b.d); want.length = Math.min(want.length, this.max); const keep = new Set(want.map(w => w.p.id)); for (const [id, b] of this.live) if (!keep.has(id)) { b.root.visible = false; this.live.delete(id); this.pool.push([id, b]); } let made = 0;
    for (const w of want) { let b = this.live.get(w.p.id); if (!b) { const k = this.pool.findIndex(q => q[0] === w.p.id); if (k >= 0) b = this.pool.splice(k, 1)[0][1]; else { if (made) continue; made++; const look = lookOf(w.p.id, w.p.look); if (this.pool.length > 26) { b = this.pool.shift()[1]; b.dress(look); } else { b = new Person(look); this.scene.add(b.root); } } b.root.visible = true; b.x = w.x; b.z = w.z; b.r = w.r; this.live.set(w.p.id, b); } const q = Math.hypot(w.x - b.x, w.z - b.z), k = q > 5 ? 1 : 1 - Math.exp(-dt * 9); b.x += (w.x - b.x) * k; b.z += (w.z - b.z) * k; let a = (w.r - b.r + Math.PI) % (Math.PI * 2); if (a < 0) a += Math.PI * 2; b.r += (a - Math.PI) * (1 - Math.exp(-dt * 7)); if (w.p.id === this.talking) b.r += (Math.atan2(pos.x - b.x, pos.z - b.z) - b.r) * .2; b.w = w; b.root.position.set(b.x, w.y, b.z); b.root.rotation.y = b.r; const lying = w.act === 'lie'; b.update(dt, w.act === 'walk' ? 'idle' : lying ? 'rest' : w.act, lying || w.act === 'ride' ? 0 : w.v || (q > .3 && q <= 5 ? 1 : 0), w.seat ?? .45); }
  }
  /** Sends somebody to a spot on their floor for a while, then back to their own day. Only on this device. */
  send(site, id, spot, secs, act, done) { const w = this.list.find(q => (q.p.id === id || q.p.id === 'h_' + id) && q.site === site), S = site.spots[spot]; if (!w || !S || w.f !== S.f || this.force.has(w.p.id)) return false; const pts = site.route(S.f, w, S); if (!pts) return false; this.force.set(w.p.id, { S, act, secs, done, legs: this.legs(pts), t0: performance.now(), back: null }); return true; }
  legs(pts) { let len = 0; const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return { pts, cum, len }; }
  errand(id, z, w, site) { const V = 1.7, t = (performance.now() - z.t0) / 1000, along = (L, d) => { let k = 1; while (k < L.cum.length - 1 && L.cum[k] < d) k++; const f = Math.min(1, (d - L.cum[k - 1]) / (L.cum[k] - L.cum[k - 1] || 1)), a = L.pts[k - 1], b = L.pts[k]; Object.assign(w, { x: a[0] + (b[0] - a[0]) * f, z: a[1] + (b[1] - a[1]) * f, y: z.S.y, f: z.S.f, r: Math.atan2(b[0] - a[0], b[1] - a[1]), v: V, act: 'walk', hide: false }); }; const go = z.legs.len / V; if (t < go) return along(z.legs, t * V); if (t < go + z.secs) return void Object.assign(w, { x: z.S.x, z: z.S.z, y: z.S.y, f: z.S.f, r: z.S.r, v: 0, act: z.act }); if (z.done) { z.done(); z.done = null; } if (!z.back) { const p = w.f === z.S.f && site.route(z.S.f, z.S, w); if (!p) return void this.force.delete(id); z.back = this.legs(p); z.b0 = performance.now(); } const b = (performance.now() - z.b0) / 1000 * V; if (b >= z.back.len) return void this.force.delete(id); along(z.back, b); }
  near(pos, r = 1.9) { let best = null, d = r; for (const w of this.list) { if (Math.abs(w.y - pos.y) > 1.2) continue; const k = Math.hypot(w.x - pos.x, w.z - pos.z); if (k < d) { d = k; best = w; } } return best && { ...best, d }; }
  find(id) { return this.list.find(w => w.p.id === id) || null; }
  /** Doors open for them too. */
  *walkers() { for (const [, b] of this.live) if (b.w?.v) yield { x: b.x, y: b.w.y, z: b.z }; }
}
/** Turns a list of hours into minutes, joined to the end of yesterday so nobody jumps at midnight. */
export const dayPlan = (e, day, make) => { const y = make(e, day - 1), last = y[y.length - 1], d = make(e, day); return [[-900, last[1], last[2]], ...d.map(p => [p[0] * 60, ...p.slice(1)])]; };
export { minuteOf, dayOf, canvasTex, sign, glazing, G, M, THREE };
