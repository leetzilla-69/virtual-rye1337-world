// Everything on wheels and everybody on the pavement: your car, traffic, police, passers-by.
import * as THREE from 'three';
import { M } from './build.js';
import { car as makeCar } from './world.js';
import { quickCar } from './city.js';
import { Person } from './people.js';
import { hash, clamp, pushOut, defaultLook, LOOKS } from './logic.js';
import * as C from './citydata.js';

const PAINT = [0xd9dcd8, 0x9a3226, 0x2f4f6e, 0xe0b040, 0x2a2c30, 0x4f7a5a, 0xb9c4c9, 0x7a4a8a, 0xe4573d, 0x1f8a8a], R = Math.random, pick = a => a[R() * a.length | 0], wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const HOME_CAR = { x: -7, z: -3, r: Math.PI / 2, kind: 1, color: 0xe4573d };

export class Streets {
  constructor(o) { Object.assign(this, o); this.mine = this.spawn({ ...HOME_CAR, own: true }); this.car = null; this.host = null; this.traffic = []; this.police = []; this.walkers = []; this.remote = new Map(); this.stars = 0; this.calm = 0; this.near = 0; this.crash = 0; this.lampT = 0; this.level(2); }
  level(q) { this.nCars = [9, 16, 22][q]; this.nWalk = [5, 9, 14][q]; }
  spawn(o) { const m = quickCar(makeCar, o.color, o.kind, o.extra); this.scene.add(m); const c = { v: 0, steer: 0, y: 0, p: 0, m, ...o }; c.solid = this.sp.solid(c.x, 0, c.z, 2, 1.4, 2, { low: 1 }); this.pose(c, 1); return c; }
  remove(c) { this.scene.remove(c.m); c.solid.off = true; this.sp.move(c.solid, 0, 900, 1, 1); }
  pose(c, k = .3) { const f = 1.4, y0 = this.ground(c.x + Math.sin(c.r) * f, c.z + Math.cos(c.r) * f, c.y + .6), y1 = this.ground(c.x - Math.sin(c.r) * f, c.z - Math.cos(c.r) * f, c.y + .6); c.y += ((y0 + y1) / 2 - c.y) * k; c.p += (Math.atan2(y0 - y1, f * 2) - c.p) * k; c.m.position.set(c.x, c.y + (c.y > 1 ? .2 : 0), c.z); c.m.rotation.set(-c.p, c.r, clamp(c.steer * c.v * .003, -.05, .05), 'YXZ'); const s = Math.abs(Math.sin(c.r)), q = Math.abs(Math.cos(c.r)); c.solid.y0 = c.y; c.solid.y1 = c.y + 1.4; this.sp.move(c.solid, c.x, c.z, 1.75 * q + 4.1 * s, 1.75 * s + 4.1 * q); }

  // ---------- getting in and out ----------
  options(pos) {
    const out = [], all = [this.mine, ...this.traffic, ...this.police]; let best = null, d = 3.1; for (const c of all) { const k = dist(c, pos); if (k < d && Math.abs(c.v) < 4 && Math.abs(c.y - pos.y) < 2) { d = k; best = c; } }
    if (best && !best.police) out.push([d - 1.6, best.own ? 'Drive your car' : best.parked ? `Take the ${C.CARS[best.kind].name.toLowerCase()}` : 'Take this car', () => this.enter(best)]);
    for (const [peer, r] of this.remote) if (Math.hypot(r.m.position.x - pos.x, r.m.position.z - pos.z) < 3.4) out.push([.1, 'Ride with ' + (this.g.net.others.get(peer)?.name || 'friend'), () => { this.host = peer; this.g.mode = 'ride'; this.g.act = 'ride'; this.sfx.open(); }]); return out;
  }
  enter(c) {
    const g = this.g; this.sfx.open(); if (!c.own) { this.traffic = this.traffic.filter(t => t !== c); if (!c.parked) { this.wanted(1, 'You took a car with its driver in it. The police know.'); const w = this.walkers.find(w => dist(w, g.pos) > 25); if (w) { w.x = c.x + 2; w.z = c.z + 1; w.flee = 4; } } if (this.old) this.remove(this.old); this.old = c; c.parked = false; c.seg = null; } this.car = c; c.solid.off = true; g.mode = 'drive'; g.act = 'drive'; g.speed = 0; g.setYaw(c.r + Math.PI); if (!g.p.seen.drive) { g.p.seen.drive = 1; this.ui.toast(document.body.classList.contains('touch') ? 'Left stick: up to go, down to brake, sideways to steer.' : 'W to go, S to brake, A and D to steer, Space for the handbrake.', 7000); }
  }
  leave() {
    const g = this.g, c = this.car || { ...g.pos, r: g.pos.r, v: 0 }; if (Math.abs(c.v) > 6) return this.ui.toast('Slow down first.'); c.v = 0; for (const s of [-1.75, 1.75]) { const q = { x: c.x + Math.cos(c.r) * s, z: c.z - Math.sin(c.r) * s, y: c.y || 0 }, z = { ...q }; pushOut(q, this.sp.near(q.x, q.z)); if (Math.hypot(q.x - z.x, q.z - z.z) < .8 || s > 0) { Object.assign(g.pos, { x: q.x, z: q.z, y: this.ground(q.x, q.z, (c.y || 0) + .6), r: c.r }); break; } }
    if (this.car) { this.car.solid.off = false; this.pose(this.car); } this.car = this.host = null; g.mode = 'walk'; g.act = 'idle'; this.sfx.open(); g.saveMe();
  }
  setMine(kind, color) { const c = this.mine; if (c.kind === kind && c.color === color) return; this.scene.remove(c.m); c.kind = kind; c.color = color; c.m = quickCar(makeCar, color, kind, c.extra); this.scene.add(c.m); this.pose(c, 1); }
  callCar() { const g = this.g, n = C.nearestNode(g.pos.x, g.pos.z), d = [0, 1, 2, 3].find(d => C.canGo(...n, d)), q = C.lanePoint(...n, d, 16); if (this.car) return; Object.assign(this.mine, { x: q[0], z: q[1], r: Math.atan2(...C.heading(d)), v: 0, y: 0 }); this.pose(this.mine, 1); g.way = { name: 'Your car', x: q[0], z: q[1] }; }

  // ---------- your car ----------
  drive(dt, gas, steer, brake) {
    const c = this.car, g = this.g, spec = C.CARS[c.kind], people = [...this.walkers, ...g.npcs().filter(n => n.body.root.visible), ...[...g.net.others.values()].filter(o => o.act !== 'drive' && o.act !== 'ride')];
    const fx = Math.sin(c.r), fz = Math.cos(c.r), look = 2.6 + Math.abs(c.v) * .32; for (const p of people) { const dx = p.x - c.x, dz = p.z - c.z, a = (dx * fx + dz * fz) * Math.sign(c.v || 1), s = Math.abs(dx * fz - dz * fx); if (a > 0 && a < look && s < 1.5 && Math.abs((p.y || 0) - c.y) < 2) { if (p.flee !== undefined) { p.flee = 2; p.dir = Math.sign(dx * fz - dz * fx) || 1; p.from = c.r; } if (a < 2.9 + Math.abs(c.v) * .12) { c.v -= Math.sign(c.v) * Math.min(Math.abs(c.v), 60 * dt); if (Math.abs(c.v) > 2 && !this.hornT) { this.hornT = 1.5; this.sfx.horn(); } } } }
    this.hornT = Math.max(0, (this.hornT || 0) - dt) || 0; const off = g.offRoad(c.x, c.z); C.driveStep(c, off && Math.abs(c.v) > 13 ? 0 : gas, steer, dt, brake, spec); const bx = c.x, bz = c.z; let hit = 0;
    for (const s of [1.25, -1.25]) { const q = { x: c.x + Math.sin(c.r) * s, z: c.z + Math.cos(c.r) * s, y: c.y }, ox = q.x, oz = q.z; pushOut(q, this.sp.near(q.x, q.z), .92, 1.2); const d = Math.hypot(q.x - ox, q.z - oz); if (d > .001) { hit = Math.max(hit, d); c.x += q.x - ox; c.z += q.z - oz; } } if (hit) { const loss = clamp(hit / Math.max(.02, Math.abs(c.v) * dt), 0, 1); if (Math.abs(c.v) * loss > 6 && !this.bumpT) { this.sfx.crash(Math.abs(c.v)); this.bumpT = .5; g.shake = .3; } c.v *= 1 - loss * .75; }
    this.bumpT = Math.max(0, (this.bumpT || 0) - dt); for (const t of [...this.traffic, ...this.police]) if (dist(t, c) < 3.2 && !this.crash && Math.abs(c.v) > 7) { this.crash = 5; this.sfx.crash(8); t.stun = 2.5; if (t.police) this.wanted(1, 'You hit a police car.'); else { this.dents = (this.dents || 0) + 1; if (this.dents >= 3) { this.dents = 0; this.wanted(1, 'Too many crashes. The police are coming.'); } } } this.crash = Math.max(0, this.crash - dt);
    c.x = clamp(c.x, C.WORLD.x0, C.WORLD.x1); c.z = clamp(c.z, C.WORLD.z0, 44); this.pose(c, 1 - Math.exp(-dt * 14)); Object.assign(g.pos, { x: c.x, y: c.y, z: c.z, r: c.r }); g.km = (g.km || 0) + Math.hypot(c.x - bx, c.z - bz) / 1000; return c;
  }

  // ---------- police ----------
  wanted(n, why) { const was = this.stars; this.stars = clamp(this.stars + n, 0, 4); this.calm = 0; if (why) this.ui.toast(why, 5000); if (!was && this.stars) { this.sfx.msg(); this.lead = 35; } }
  clear(t) { this.stars = 0; this.near = 0; for (const p of this.police) this.remove(p); this.police = []; if (t) this.ui.toast(t, 6000); }
  chase(dt) {
    const g = this.g, me = this.car || g.pos; if (!this.stars) { if (this.police.length) this.clear(); return; }
    while (this.police.length < Math.min(3, this.stars)) { const n = this.edgeNode(me, 110, 200); if (!n) break; const d = [0, 1, 2, 3].find(d => C.canGo(...n, d)), q = C.lanePoint(...n, d, 10); this.police.push(this.spawn({ x: q[0], z: q[1], r: Math.atan2(...C.heading(d)), kind: 0, color: 0xf3f1ec, extra: 'police', police: true, v: 8 })); }
    let close = 1e9; for (const p of this.police) {
      const d = dist(p, me); close = Math.min(close, d); if (p.stun > 0) p.stun -= dt; if ((p.t = (p.t || 0) - dt) < 0) { p.t = 1.2; p.way = d < 45 ? null : C.guide(p.x, p.z, me.x, me.z).slice(1); if (d > 420) { const n = this.edgeNode(me, 110, 200); if (n) { p.x = C.VX(n[0]); p.z = C.HZ(n[1]); } } }
      if (d < 9 || Math.abs(p.v) > 12 || d < (p.min ?? 1e9) - 4) { p.min = d; p.idle = 0; } else if ((p.idle = (p.idle || 0) + dt) > 9) { const n = this.edgeNode(me, 70, 140); if (n) { const k = [0, 1, 2, 3].find(k => C.canGo(...n, k)), q = C.lanePoint(...n, k, 10); Object.assign(p, { x: q[0], z: q[1], r: Math.atan2(...C.heading(k)), v: 6, way: null, t: 0, stuck: 0, back: 0, idle: 0, min: 1e9 }); } }
      let tx = me.x, tz = me.z; if (p.way) { while (p.way.length > 1 && Math.hypot(p.way[0][0] - p.x, p.way[0][1] - p.z) < 9) p.way.shift(); [tx, tz] = p.way[0]; } const a = wrap(Math.atan2(tx - p.x, tz - p.z) - p.r), stop = d < 6 && Math.abs(me.v || 0) < 4; if (Math.abs(p.v) < .6 && !stop) p.stuck = (p.stuck || 0) + dt; else if (!(p.back > 0)) p.stuck = 0; if (p.stuck > 1.2) { p.back = 1.1; p.stuck = 0; } if (p.back > 0) p.back -= dt;
      const want = p.back > 0 ? -1 : Math.abs(a) > .7 && p.v > 6 ? -.6 : 1; C.driveStep(p, p.stun > 0 || stop ? 0 : want, clamp(-a * 1.8, -1, 1) * (p.back > 0 ? -1 : 1), dt, stop || p.stun > 0, { top: 24 + this.stars * 1.5, acc: 9 }); p.solid.off = true; for (const s of [1.2, -1.2]) { const q = { x: p.x + Math.sin(p.r) * s, z: p.z + Math.cos(p.r) * s, y: p.y }, ox = q.x, oz = q.z; pushOut(q, this.sp.near(q.x, q.z), .9, 1.2); p.x += q.x - ox; p.z += q.z - oz; if (Math.hypot(q.x - ox, q.z - oz) > .02) p.v *= .9; } p.solid.off = false; this.pose(p, 1 - Math.exp(-dt * 12));
    }
    this.siren = close; if (close < 8 && Math.abs(me.v ?? 0) < 3 && g.mode !== 'busy') this.near += dt; else this.near = Math.max(0, this.near - dt * 2);
    if (this.near > 2.6) { const fine = Math.min(g.p.money, 40 * this.stars); this.clear(); if (this.car) { this.car.v = 0; this.leave(); } g.L.pay(g.p, -fine, 'Police fine', g.t); g.busted(fine); return; }
    this.lead = close < 60 ? 0 : Math.max(0, (this.lead || 0) - dt); if (close > 95 && !this.lead) { this.calm += dt; if (this.calm > 11) { this.calm = 0; this.stars--; this.ui.toast(this.stars ? 'You are losing them.' : 'You lost the police.'); if (!this.stars) { this.g.p.stats.escapes = (this.g.p.stats.escapes || 0) + 1; this.clear(); } } } else this.calm = 0;
  }
  edgeNode(o, a, b) { for (let t = 0; t < 30; t++) { const an = R() * 6.28, d = a + R() * (b - a), n = C.nearestNode(o.x + Math.cos(an) * d, o.z + Math.sin(an) * d), k = Math.hypot(C.VX(n[0]) - o.x, C.HZ(n[1]) - o.z); if (k > a * .7 && k < b * 1.4) return n; } return null; }

  // ---------- traffic ----------
  leg(c, i, j, d, s = 0) { const a = C.lanePoint(i, j, d, 11), n = [i + C.DIRS[d][0], j + C.DIRS[d][1]], e = C.lanePoint(n[0], n[1], d, -11); c.i = n[0]; c.j = n[1]; c.d = d; c.seg = { a, e, len: Math.hypot(e[0] - a[0], e[1] - a[1]) }; c.s = s * c.seg.len; }
  turn(c) { const opts = [0, 1, 2, 3].filter(d => C.canGo(c.i, c.j, d) && d !== (c.d + 2) % 4), d = opts.length ? (opts.includes(c.d) && R() < .55 ? c.d : pick(opts)) : (c.d + 2) % 4, a = c.seg.e, e = C.lanePoint(c.i, c.j, d, 11), [hx, hz] = C.heading(c.d), k = d % 2 === c.d % 2 ? .5 : 1; const m = d === (c.d + 2) % 4 ? [a[0] + hx * 12, a[1] + hz * 12] : k === .5 ? [(a[0] + e[0]) / 2, (a[1] + e[1]) / 2] : hx ? [e[0], a[1]] : [a[0], e[1]]; c.seg = { a, m, e, len: Math.hypot(m[0] - a[0], m[1] - a[1]) + Math.hypot(e[0] - m[0], e[1] - m[1]), next: d }; c.s = 0; }
  at(g, k) { if (!g.m) return [g.a[0] + (g.e[0] - g.a[0]) * k, g.a[1] + (g.e[1] - g.a[1]) * k, g.e[0] - g.a[0], g.e[1] - g.a[1]]; const u = 1 - k, f = q => u * u * g.a[q] + 2 * u * k * g.m[q] + k * k * g.e[q], h = q => 2 * u * (g.m[q] - g.a[q]) + 2 * k * (g.e[q] - g.m[q]); return [f(0), f(1), h(0), h(1)]; }
  place(c, me, first) { const n = this.edgeNode(me, first ? 20 : 100, 210); if (!n) return false; const d = pick([0, 1, 2, 3].filter(d => C.canGo(...n, d))); c.parked = R() < .3; this.leg(c, n[0], n[1], d, .15 + R() * .7); const p = this.at(c.seg, c.s / c.seg.len); if (Math.hypot(p[0] - me.x, p[1] - me.z) < (first ? 14 : 75) || [...this.traffic, this.mine].some(o => o !== c && Math.hypot(o.x - p[0], o.z - p[1]) < 11)) return false; const h = d % 2 ? C.halfV(n[0]) : C.halfH(n[1]); if (h === 4) c.parked = false; c.r = Math.atan2(p[2], p[3]); c.x = p[0]; c.z = p[1]; c.v = 0; if (c.parked) { c.x += Math.cos(c.r) * 1.9; c.z -= Math.sin(c.r) * 1.9; } c.y = 0; c.wait = 0; this.pose(c, 1); return true; }
  flow(dt, me) {
    if (this.g.calm || C.districtAt(me.x, me.z) === 'hills') { for (const c of this.traffic) this.remove(c); this.traffic = []; return; }
    if (this.traffic.length < this.nCars) { const k = R() * 3 | 0, c = this.spawn({ x: 0, z: 800, r: 0, kind: k, color: R() < .12 ? 0xe0b040 : pick(PAINT), extra: '' }); if (this.place(c, me, !this.started)) this.traffic.push(c); else this.remove(c); } else this.started = 1; while (this.traffic.length > this.nCars) this.remove(this.traffic.pop());
    const block = [me, ...this.g.npcs().filter(n => n.body.root.visible), ...this.walkers, ...this.g.net.others.values(), this.mine, ...this.police, ...(this.old ? [this.old] : [])];
    for (const c of this.traffic) {
      if (dist(c, me) > 270) { this.place(c, me); continue; } if (c.parked) continue; const fx = Math.sin(c.r), fz = Math.cos(c.r); let stop = c.stun > 0; if (c.stun > 0) c.stun -= dt;
      for (const o of block) { const dx = o.x - c.x, dz = o.z - c.z, a = dx * fx + dz * fz; if (a > 1 && a < 5 + c.v * .9 && Math.abs(dx * fz - dz * fx) < 1.75) { stop = true; break; } } if (!stop) for (const o of this.traffic) if (o !== c && !o.parked) { const dx = o.x - c.x, dz = o.z - c.z, a = dx * fx + dz * fz; if (a > 0 && a < 5.5 + c.v * .7 && Math.abs(dx * fz - dz * fx) < 1.9 && (Math.abs(wrap(o.r - c.r)) < 1.2 || c.color + c.x > o.color + o.x)) { stop = true; break; } }
      const top = c.seg.m && c.seg.next !== c.d ? 6 : 11.5; c.v += ((stop ? 0 : top) - c.v) * (1 - Math.exp(-dt * (stop ? 5 : 1.1))); c.wait = c.v < .4 ? (c.wait || 0) + dt : 0; if (c.wait > 9 && dist(c, me) > 45) { this.place(c, me); continue; } c.s += c.v * dt; if (c.s >= c.seg.len) { if (c.seg.m) this.leg(c, c.i, c.j, c.seg.next); else this.turn(c); }
      const p = this.at(c.seg, clamp(c.s / c.seg.len, 0, 1)); c.x = p[0]; c.z = p[1]; c.r += wrap(Math.atan2(p[2], p[3]) - c.r) * (1 - Math.exp(-dt * 12)); this.pose(c, 1);
    }
  }

  // ---------- passers-by: they walk round their block and jump clear of cars ----------
  walk(dt, me) {
    const zone = C.districtAt(me.x, me.z), want = zone === 'hills' || zone === 'airport' || zone === 'green' || this.g.calm ? 0 : zone === 'old' ? 3 : this.nWalk; while (this.walkers.length > want) this.scene.remove(this.walkers.pop().body.root);
    if (this.walkers.length < want) { const k = R() * 1e5 | 0, f = R() < .5 ? 1 : 0, h = q => hash(k + q), at = (q, n) => Math.floor(h(q) * n), l = { ...defaultLook(), body: f, beard: at(1, 4), skin: at(2, 6), hair: f ? 2 + at(3, 5) : at(3, 3), hairColor: at(4, 6), top: at(5, 4), topColor: at(6, 8), bottom: f ? at(7, 3) : at(7, 2), bottomColor: at(8, 6), shoeColor: at(9, 4), height: .92 + h(10) * .14, build: .92 + h(11) * .16 }; const body = new Person(l); this.scene.add(body.root); this.walkers.push({ body, x: 1e6, z: 0, y: 0, r: 0, flee: 0, sp: 1.1 + h(12) * .5 }); }
    for (const w of this.walkers) {
      if (dist(w, me) > 125) { let ok = false; for (let t = 0; t < 8 && !ok; t++) { const a = R() * 6.28, d = 38 + R() * 60, x = me.x + Math.cos(a) * d, z = me.z + Math.sin(a) * d, i = Math.floor((x - 36) / 100), j = z > -10 ? 0 : Math.floor((-z - 10) / 100); if (i < C.VMIN || i >= C.VMAX || j >= C.HMAX) continue; const t2 = C.blockType(i, j); if (t2 === 'old' || t2 === 'airport' || t2 === 'green') continue; const b = C.blockRect(i, j); w.b = { x0: b.x0 + 1.5, x1: b.x1 - 1.5, z0: b.z0 + 1.5, z1: b.z1 - 1.5 }; w.s = R() * 300; w.way = R() < .5 ? 1 : -1; ok = true; const p = this.ring(w); if (Math.hypot(p[0] - me.x, p[1] - me.z) < 24) ok = false; else { w.x = p[0]; w.z = p[1]; } } if (!ok) { w.body.root.visible = false; continue; } }
      w.body.root.visible = true; let v = w.sp; if (w.flee > 0) { w.flee -= dt; v = 4.4; const r = (w.from || 0) + (w.dir || 1) * 1.57; w.x += Math.sin(r) * v * dt; w.z += Math.cos(r) * v * dt; w.r = r; const q = { x: w.x, z: w.z, y: w.y }; pushOut(q, this.sp.near(q.x, q.z)); w.x = q.x; w.z = q.z; } else { w.s += w.way * v * dt; const p = this.ring(w), dx = p[0] - w.x, dz = p[1] - w.z, d = Math.hypot(dx, dz); if (d > .02) { const k = Math.min(1, v * 1.5 * dt / d); w.x += dx * k; w.z += dz * k; w.r += wrap(Math.atan2(dx, dz) - w.r) * Math.min(1, dt * 8); } }
      w.y = this.ground(w.x, w.z, .4); w.body.root.position.set(w.x, w.y, w.z); w.body.root.rotation.y = w.r; if (dist(w, me) < 60 || (this.f = (this.f || 0) + 1) % 3 === 0) w.body.update(dt, 'idle', v);
    }
  }
  ring(w) { const b = w.b, W = b.x1 - b.x0, D = b.z1 - b.z0, L = 2 * (W + D); let s = ((w.s % L) + L) % L; return s < W ? [b.x0 + s, b.z0] : (s -= W) < D ? [b.x1, b.z0 + s] : (s -= D) < W ? [b.x1 - s, b.z1] : [b.x0, b.z1 - (s - W)]; }

  // ---------- other players' cars ----------
  others(dt) {
    const net = this.g.net; for (const [k, r] of this.remote) { const o = net.others.get(k); if (!o || o.act !== 'drive') { this.scene.remove(r.m); this.remote.delete(k); if (this.host === k) this.leave(); } }
    for (const o of net.others.values()) if (o.act === 'drive' && o.car) { let r = this.remote.get(o.peer); const key = o.car[0] + '_' + o.car[1]; if (r && r.key !== key) { this.scene.remove(r.m); r = null; } if (!r) { const m = quickCar(makeCar, o.car[1], o.car[0], ''); this.scene.add(m); this.remote.set(o.peer, r = { m, key }); } r.m.position.set(o.x, o.y, o.z); r.m.rotation.y = o.r; }
  }
  update(dt, input) {
    const g = this.g, me = this.car || g.pos; if (g.mode === 'drive' && this.car) this.drive(dt, input.gas, input.steer, input.brake); if (g.mode === 'ride') { const o = g.net.others.get(this.host); if (o && o.act === 'drive') Object.assign(g.pos, { x: o.x, y: o.y, z: o.z, r: o.r }); else this.leave(); }
    this.others(dt); this.flow(dt, me); this.walk(dt, me); this.chase(dt); if (this.old && this.old !== this.car && dist(this.old, me) > 320) { this.remove(this.old); this.old = null; }
  }
}
