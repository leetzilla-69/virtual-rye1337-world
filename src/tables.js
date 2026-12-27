// Eating out at the table: sit down, read the menu, the waiter comes, courses, a toast, a taste of the other plate, the bill.
// Everybody tells the others only about their own place: what was ordered, since when, and how much is eaten. Both browsers work out the waiter from that.
import * as THREE from 'three';
import * as T from './tablesim.js';
import { defaultLook, hash } from './logic.js';
import { dishMesh as kitchenMesh } from './home.js';
import { BAR } from './clubsim.js';
import { GLAM, WAITRESS, barMesh } from './clubwear.js';
import { Builder } from './build.js';
import { Person } from './people.js';
import { el } from './ui.js';

const RECIPES = T.RECIPES, dishMesh = id => BAR[id] ? barMesh(id) : kitchenMesh(id);
const NAMES = ['Aida', 'Marco', 'Selvi', 'Jun', 'Nadia', 'Hakim', 'Mei', 'Arun'], num = Number.isFinite, clean = (t, n) => String(t || '').slice(0, n), and = L => L.length > 1 ? L.slice(0, -1).join(', ') + ' and ' + L.at(-1) : L[0] || '', low = s => s[0].toLowerCase() + s.slice(1);
const P = t => el('p', { text: t }), btn = (t, f, c = 'go') => el('button', { className: c, text: t, on: f });

export class Tables {
  constructor(o) { Object.assign(this, o); this.me = null; this.them = new Map(); this.shown = new Map(); this.beat = 0; this.man = null; this.ways = new Map(); this.debt = 0; }

  // ---------- where ----------
  /** Called when somebody sits down inside a building. Gives the table its name, or nothing when nobody serves there. */
  spot(I, it, r) { const t = T.TABLES[it.name]; if (!t || !T.SERVES[r.type]) return null; const h = I.here; return { key: `${h.s.id}/${h.i}/${r.i}/${I.kit(r).items.indexOf(it)}`, room: `${h.s.id}/${h.i}/${r.i}`, type: r.type, x: h.x0 + it.x, y: h.y, z: h.z0 + it.z, ry: it.ry, name0: I.title(r) === 'Restaurant' || I.title(r) === 'Cafe' ? h.s.name : I.title(r), seed: h.s.n + r.i * 3, kind: it.name }; }
  /** The room the player is in, if somebody serves there. */
  room() { const h = this.g.rooms.here; if (!h) return null; const x = this.pos.x - h.x0, z = this.pos.z - h.z0, r = h.P.rooms.find(r => T.SERVES[r.type] && x > r.x0 - .1 && x < r.x1 + .1 && z > r.z0 - .1 && z < r.z1 + .1); if (!r || !h.rooms.has(r.i)) return null; return { h, r, k: this.g.rooms.kit(r), id: `${h.s.id}/${h.i}/${r.i}` }; }
  company() { return this.me ? [...this.them.values()].filter(q => q.key === this.me.key) : []; }
  all() { return this.me ? [this.me, ...this.them.values()] : [...this.them.values()]; }
  /** Nobody new sits down at a table where a player already sits. */
  holds(x, z, id) { return this.all().some(q => Math.hypot(q.x - x, q.z - z) < 1.25) && !this.old?.has(id); }
  seated(s) { if (!s.table) return; const a = s.table; this.old = new Set(this.g.rooms.people.map(p => p.id)); this.me = { ...a, seat: [this.pos.x, this.pos.z], st: 'look', food: [], drink: '', n: 0, bite: 0, v: null, eaten: [], cd: false, sip: 0, name: this.g.p.name }; this.tell(); }
  left() { const m = this.me; if (!m) return; if (m.eaten.length || m.st === 'here') this.settle(this.owed(), false); this.me = null; this.net.emit('act', { k: 'tab', v: 'bye' }); }

  // ---------- the menu ----------
  options(c) {
    if (this.g.mode !== 'walk' || !this.g.rooms.here) return; for (const [peer, q] of this.them) { const o = this.net.others.get(peer); if (o && Math.abs(q.y - this.pos.y) < 1 && Math.hypot(q.x - this.pos.x, q.z - this.pos.z) < 3) { const s = this.find(q.key); if (s) c.push([-3, `Sit with ${o.name}`, () => s()]); } }
  }
  find(key) { const I = this.g.rooms, h = I.here, [, , ri, ii] = this.cut(key), r = h?.rooms.get(+ri)?.r, it = r && I.kit(r).items[+ii]; return h && key.startsWith(`${h.s.id}/${h.i}/`) && it ? () => I.sitAt(it, r) : null; }
  cut(key) { const q = key.split('/'); return [q.slice(0, -3).join('/'), q.at(-3), q.at(-2), q.at(-1)]; }
  acts() {
    const m = this.me; if (!m) return []; const o = [], with_ = this.company();
    if (m.st === 'here' && m.n < m.food.length) o.push({ label: `Eat ${low(RECIPES[m.food[m.n]].name)}`, act: () => this.eat() }); if (['look', 'done', 'here'].includes(m.st) && !(m.st === 'here' && m.n < m.food.length)) o.push({ label: m.eaten.length ? 'Order something more' : 'See the menu', act: () => this.menu() });
    const f = with_.find(q => q.st === 'here' && q.food[q.n] && !this.tried?.has(q.food[q.n] + q.n)); if (f) o.push({ label: `Taste ${f.name}'s ${low(RECIPES[f.food[f.n]].name)}`, act: () => this.taste(f) }); if (m.drink && m.st !== 'wait' && m.sip < 3) o.push(with_.length ? { label: 'Raise a glass', act: () => this.toast() } : { label: `Drink your ${low(RECIPES[m.drink].name)}`, act: () => this.drink() });
    if (this.owed() && m.st !== 'wait' && m.n >= m.food.length && !m.v) o.unshift({ label: 'Ask for the bill', act: () => this.ask() }); return [...o.slice(0, 2), { label: 'More', act: () => this.more(o.slice(2)) }];
  }
  more(rest = []) { const m = this.me, near = [...this.net.others.entries()].filter(([p]) => this.them.get(p)?.key !== m.key).map(([, o]) => o); this.ui.sheet(m.name0, [P(this.words()), ...rest.map(q => btn(q.label, () => { this.ui.close(); q.act(); })), btn(m.cd ? 'Blow out the candle' : 'Light the candle', () => { this.ui.close(); m.cd = !m.cd; for (const q of this.company()) q.cd = m.cd; this.sfx.tap(); this.tell(m.cd ? 'lit' : 'out'); }, 'alt'), ...near.map(o => btn(`Ask ${o.name} to come and eat`, () => this.invite(o), 'alt')), this.owed() && !rest.some(q => /bill/.test(q.label)) ? btn(`Ask for the bill, A$${this.owed()}`, () => { this.ui.close(); this.ask(); }, 'alt') : null]); }
  words() { const m = this.me, w = this.company().map(q => q.name); return `${w.length ? `You sit with ${and(w)}. ` : ''}${m.st === 'wait' ? `${this.who()} is on it.` : m.st === 'here' ? 'Your food is on the table.' : 'Take your time.'}`; }
  who() { if (this.me?.type === 'club') return WAITRESS[0]; return NAMES[Math.floor(hash((this.me?.seed || 0) + 41) * NAMES.length)]; }
  invite(o) { const m = this.me; this.ui.close(); this.net.emit('act', { k: 'tab', v: 'inv', to: o.peer, x: Math.round(m.x), z: Math.round(m.z), pl: clean(m.name0, 40) }); this.ui.toast(`Asked ${o.name} to come to ${m.name0}.`); }
  menu() {
    const m = this.me, card = T.menu(m.type, m.seed), picks = [], { ui } = this, draw = () => { const sum = T.total(picks), poor = sum + this.owed() > this.g.p.money; ui.sheet(m.name0, [P(`${card.name}. ${this.who()} will come to your table.`), ...T.PARTS.flatMap(([k, t]) => [el('h3', { text: t }), ...card[k].map(id => ui.row('#' + RECIPES[id].color.toString(16).padStart(6, '0'), RECIPES[id].name, picks.includes(id) ? 'On your order' : '', el('b', { text: picks.includes(id) ? '✓' : 'A$' + T.price(id) }), () => { if (picks.includes(id)) picks.splice(picks.indexOf(id), 1); else { if (T.isDrink(id)) { const d = picks.findIndex(T.isDrink); if (d >= 0) picks.splice(d, 1); } if (picks.length >= T.MAX) return ui.toast('Four things are enough for one person.'); picks.push(id); } this.sfx.tap(); draw(); }))]), picks.length ? btn(poor ? `A$${sum}. You do not have enough money` : `Order, A$${sum}`, () => { if (poor) return this.sfx.bad(); ui.close(); this.order(picks); }) : P('Up to four things. You pay at the end.')]); }; draw();
  }
  order(picks) { const m = this.me; if (!m || !T.okList(picks) || !picks.length) return; const c = T.courses(T.menu(m.type, m.seed), picks); m.food = c.food; m.drink = c.drink || ''; m.sip = 0; m.dp = 0; m.n = 0; m.bite = 0; m.st = 'wait'; if (!this.visit('order')) this.serve(); this.tell(); }

  // ---------- the waiter ----------
  /** The ways between the waiter's place, the kitchen and a table. */
  path(key) {
    const q = this.room(); if (!q || !key.startsWith(q.id + '/')) return null; const id = key; if (this.wayRoom !== q.k) { this.ways.clear(); this.wayRoom = q.k; } if (this.ways.has(id)) return this.ways.get(id); const { k, r } = q, it = k.items[+this.cut(key)[3]]; if (!it) return null;
    const cook = k.spots.find(s => s.stand && /range|stove/.test(s.item || '')) || k.spots.find(s => s.stand && /bar|counter/.test(s.item || '')) || k.spots.find(s => s.stand && s.item), g = k.spots.find(s => s.role === 'Waiter' && !s.item), kit = cook ? [cook.x, cook.z] : [r.x0 + .8, r.z0 + .8], home = g ? [g.x, g.z] : [(kit[0] + (r.x0 + r.x1) / 2) / 2, (kit[1] + (r.z0 + r.z1) / 2) / 2], t = [it.x, it.z], w = { ht: T.way(T.around(k), home, t), tk: T.way(T.around(k), t, kit), kt: T.way(T.around(k), kit, t), hk: T.way(T.around(k), home, kit), th: T.way(T.around(k), t, home), home }; const ok = w.ht && w.tk && w.kt && w.hk && w.th; this.ways.set(id, ok ? w : null); return ok ? w : null;
  }
  speed() { return this.g.quick ? 12 : 1; }
  time() { return performance.now() / 1000 * this.speed(); }
  visit(kind) { const m = this.me, w = this.path(m.key); if (!w) return false; const L = []; for (const q of this.all()) if (q.v && q.key.startsWith(m.room + '/')) { const u = this.path(q.key); if (u) L.push({ kind: q.v.kind, table: q.key, t0: q.v.t0, w: u }); } m.v = { kind, t0: T.begin(kind, m.key, L, this.time()) }; return true; }
  serve() { const m = this.me; if (m.v && m.v.kind !== 'bill') m.v.on = true; if (m.food.length) { m.st = 'here'; this.ui.toast(m.v?.kind === 'next' ? `${RECIPES[m.food[m.n]].name}. Enjoy.` : `${this.who()} brings ${and([...m.food.slice(0, 1), ...(m.drink ? [m.drink] : [])].map(id => low(RECIPES[id].name)))}.`); } else { m.st = 'here'; this.ui.toast(`${this.who()} brings your ${low(RECIPES[m.drink].name)}.`); m.eaten.push(m.drink); m.dp = 1; } if (m.drink && !m.dp) { m.eaten.push(m.drink); m.dp = 1; } this.sfx.ding(); this.tell(); }
  tick(dt) {
    if ((this.beat += dt) > 3) { this.beat = 0; this.tell(); const n = performance.now(); for (const [k, q] of this.them) if (n - q.seen > 11000 || !this.net.others.has(k)) this.them.delete(k); }
    const m = this.me; if (m && (this.g.mode !== 'seat' && this.g.mode !== 'busy' || !this.g.rooms.here)) this.left(); if (m?.v) { const w = this.path(m.key), t = this.time() - m.v.t0; if (w) { if (m.v.kind !== 'bill' && !m.v.on && t > T.until(m.v.kind, w, 'serve')) this.serve(); if (m.v.kind === 'bill' && !m.v.on && t > T.until('bill', w, 'bill')) { m.v.on = true; this.bill(); } if (t > T.whole(m.v.kind, w) + .5) m.v = null; } }
    this.staff(dt); this.draw();
  }
  staff(dt) {
    const q = this.room(); if (!q) { if (this.man) this.man.root.visible = false; return; } const m = this.man ||= this.hire(), seed = q.h.s.n + q.r.i * 3; if (this.manOf !== q.id) { this.manOf = q.id; const n = hash(seed + 41); m.dress(q.r.type === 'club' ? GLAM[0] : { ...defaultLook(), body: [0, 1, 1, 0, 1, 1, 0, 1][0 | n * 8] ? 0 : 1, hair: 1 + (0 | n * 97) % 4, skin: 1 + (0 | n * 53) % 3, top: 1, topColor: 0 }); m.at = null; } m.root.visible = true;
    let d = null, w = null; for (const p of this.all()) if (p.v && p.key.startsWith(q.id + '/')) { const u = this.path(p.key), s = u && T.now(p.v.kind, u, this.time() - p.v.t0); if (s && s.st !== 'idle' && (!d || p.v.t0 < d.t0)) { d = { ...s, t0: p.v.t0, p }; w = u; } }
    if (!w) { const it = q.k.items.findIndex(i => T.TABLES[i.name]); w = it >= 0 ? this.path(`${q.id}/${it}`) : null; } let x, z, r, v = 0, act = 'idle'; if (!w) { m.root.visible = false; return; }
    if (!d) { [x, z] = w.ht[0]; r = Math.atan2(this.pos.x - q.h.x0 - x, this.pos.z - q.h.z0 - z); } else if (d.way) { [x, z, r] = T.along(d.way, d.u); v = 1.3; if (d.st === 'bring') act = 'carry'; } else { const e = d.st === 'cook' ? w.tk.at(-1) : w.ht.at(-1); [x, z] = e; r = d.st === 'cook' ? r ?? m.root.rotation.y : Math.atan2(d.p.x - q.h.x0 - x, d.p.z - q.h.z0 - z); act = d.st === 'cook' ? 'stir' : d.st === 'take' || d.st === 'bill' ? 'phone' : 'reach'; }
    const X = q.h.x0 + x, Z = q.h.z0 + z; if (!m.at) m.at = [X, Z]; m.root.position.set(X, q.h.y, Z); let a = r - m.root.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); m.root.rotation.y += a * Math.min(1, dt * 9); m.update(dt, act, v); this.tray.visible = d?.st === 'bring'; if (this.tray.visible) { const id = d.p.v.kind === 'next' ? d.p.food[d.p.n] : d.p.food[0] || d.p.drink; if (id && this.trayDish !== id) { this.trayDish = id; this.plate?.removeFromParent(); this.plate = dishMesh(id); this.plate.position.y = .015; this.tray.add(this.plate); } }
    this.step = d?.st || 'idle';
  }
  hire() { const m = new Person({ ...defaultLook() }), b = new Builder(); b.cyl('dark', 0, 0, 0, .2, .2, .014, 28); this.tray = b.group(); this.tray.position.set(0, 1.03, .36); m.root.add(this.tray); this.scene.add(m.root); return m; }

  // ---------- eating ----------
  eat() {
    const m = this.me, id = m.food[m.n], r = RECIPES[id], secs = this.g.quick ? .04 : 6, k = m.n, w = this.company(); clearInterval(this.bites); this.bites = setInterval(() => { if (this.me !== m || m.n !== k || this.g.mode !== 'busy') return clearInterval(this.bites); if (m.bite < T.BITES - 1) { m.bite++; this.tell(); } }, secs * 250);
    this.busy('eat', secs, () => { clearInterval(this.bites); if (this.me !== m) return; m.eaten.push(id); m.n++; m.bite = 0; const last = m.n >= m.food.length; this.need({ food: r.food * .9, joy: r.joy + (w.length ? 8 : 0) + (m.cd ? 3 : 0), social: w.length ? 16 : 0 }, last ? `${r.name}. Not a crumb left.` : `${r.name}. ${this.who()} brings the next plate.`); if (last) { m.st = 'done'; this.stat(w); } else { m.st = 'wait'; if (!this.visit('next')) this.serve(); } this.tell(); });
  }
  stat(w) { const s = this.g.p.stats.table ||= { n: 0, two: 0 }; s.n++; if (w.length) s.two++; if (w.length && s.two === 1) this.ui.toast(`Your first dinner out with ${and(w.map(q => q.name))}.`); }
  drink() { const m = this.me, r = RECIPES[m.drink]; this.busy('sitdrink', this.g.quick ? .02 : 2.5, () => { m.sip++; this.need({ joy: r.joy / 3, energy: (r.energy || 6) / 3 }); this.tell(); }); }
  toast() { const m = this.me; this.net.emit('act', { k: 'tab', v: 'cheers' }); this.clink(this.company()[0]?.name); this.drink(); m.cheers = 1; }
  clink(n) { this.sfx.note?.(1320); setTimeout(() => this.sfx.note?.(1760), 90); if (n) this.ui.toast(`Cheers, ${n}!`); this.need({ joy: 6, social: 8 }); }
  taste(f) { const id = f.food[f.n]; (this.tried ||= new Set()).add(id + f.n); this.net.emit('act', { k: 'tab', v: 'taste', to: f.peer, id }); this.busy('eat', this.g.quick ? .02 : 2, () => this.need({ food: 5, joy: 10, social: 10 }, `${RECIPES[id].name} from ${f.name}'s plate. Better than yours, of course.`)); }

  // ---------- the bill ----------
  owed() { return this.me ? T.total(this.me.eaten) - (this.me.paid || 0) : 0; }
  ask() { const m = this.me; if (!m || !this.owed()) return; if (!this.visit('bill')) this.bill(); this.tell(); }
  bill() {
    const m = this.me, own = this.owed(), { ui } = this, w = this.company().filter(q => q.due > 0), n = {}; if (!own) return; for (const id of m.eaten) n[id] = (n[id] || 0) + 1; let tip = 0; const draw = () => ui.sheet(`The bill, ${m.name0}`, [...Object.entries(n).map(([id, k]) => el('div', { className: 'line' }, el('span', { text: `${k > 1 ? k + ' × ' : ''}${RECIPES[id].name}` }), el('span', { text: 'A$' + k * T.price(id) }))), el('div', { className: 'line sum' }, el('span', { text: 'Yours' }), el('span', { text: 'A$' + own })), ...w.map(q => el('div', { className: 'line' }, el('span', { text: q.name }), el('span', { text: 'A$' + q.due }))),
      el('h3', { text: `Something for ${this.who()}?` }), el('div', { css: 'display:flex;gap:8px' }, ...[0, 2, 5].map(t => { const b = btn(t ? 'A$' + t : 'No tip', () => { tip = t; draw(); }, t === tip ? 'go' : 'alt'); b.style.flex = 1; return b; })), btn(`Pay A$${own + tip}`, () => { ui.close(); this.settle(own, true, tip); }), ...w.map(q => btn(`Pay for ${q.name} too, A$${own + q.due + tip}`, () => { const all = own + q.due + tip; if (this.g.p.money < all) { this.sfx.bad(); return ui.toast('You do not have enough money.'); } ui.close(); this.settle(own, true, tip); this.L.pay(this.g.p, -q.due, `${m.name0}, for ${q.name}`, this.g.t); this.net.emit('act', { k: 'tab', v: 'paid', to: q.peer, a: q.due }); q.due = 0; this.need({ joy: 8, social: 12 }, `Dinner for ${q.name} is on you.`); }))]); draw();
  }
  settle(sum, said, tip = 0) { const m = this.me; if (!sum) return; let due = sum + tip; if (this.g.p.money < due) due = Math.max(0, this.g.p.money); this.L.pay(this.g.p, -due, m.name0, this.g.t); m.paid = (m.paid || 0) + sum; this.sfx.coin(); this.ui.toast(said ? tip ? `${this.who()} smiles. Come back soon.` : 'Paid. Thank you.' : `You leave A$${due} on the table.`); this.g.saveMe(); this.tell(); }

  // ---------- messages ----------
  tell(lit) { const m = this.me; if (!m || !this.net.others.size) return; this.net.emit('act', { k: 'tab', v: 's', key: m.key, a: [m.x, m.y, m.z, m.ry, ...m.seat].map(v => +v.toFixed(2)), kd: m.kind, st: m.st, f: m.food, dr: m.drink, n: m.n, b: m.bite, sp: m.sip, due: this.owed(), cd: m.cd ? 1 : 0, lit, vk: m.v?.kind || '', vt: m.v ? +((this.time() - m.v.t0) / this.speed()).toFixed(2) : 0 }); }
  net_(o, k, toMe, d) {
    if (k !== 'tab') return false; if (!o) return true; const q = this.them.get(o.peer), m = this.me, same = q && m && q.key === m.key;
    if (d.v === 's') {
      if (typeof d.key !== 'string' || d.key.length > 60 || !Array.isArray(d.a) || d.a.length !== 6 || !d.a.every(num) || !T.TABLES[d.kd] || !T.okList(d.f) || !(d.dr === '' || T.okList([d.dr])) || ![d.n, d.b, d.sp, d.due].every(v => Number.isInteger(v) && v >= 0 && v < 1000) || !['look', 'wait', 'here', 'done'].includes(d.st)) return true;
      const v = ['order', 'next', 'bill'].includes(d.vk) && num(d.vt) && Math.abs(d.vt) < 400 ? { kind: d.vk, t0: this.time() - d.vt * this.speed() } : null, was = q?.v; if (v && was?.kind === v.kind && Math.abs(was.t0 - v.t0) < 1.2 * this.speed()) v.t0 = was.t0; const first = !q || q.key !== d.key; this.them.set(o.peer, { peer: o.peer, name: o.name, key: d.key, x: d.a[0], y: d.a[1], z: d.a[2], ry: d.a[3], seat: [d.a[4], d.a[5]], kind: d.kd, st: d.st, food: d.f, drink: d.dr, n: d.n, bite: d.b, sip: d.sp, due: d.due, cd: !!d.cd, v, seen: performance.now() });
      if (m && m.key === d.key) { if (first) { this.ui.toast(`${o.name} sits down with you.`); this.tell(); if (d.cd) m.cd = true; } if (d.lit) m.cd = d.lit === 'lit'; } return true;
    }
    if (d.v === 'bye') { this.them.delete(o.peer); return true; } if (d.v === 'inv' && toMe && num(d.x) && num(d.z)) { const pl = clean(d.pl, 40); this.ui.talk(o.name, 'A table for two', `I have a table at ${pl}. Come and eat with me!`, [['On my way', () => { this.ui.close(); this.g.way = { name: pl, x: d.x, z: d.z }; }], ['Not now', () => this.ui.close()]]); return true; }
    if (!same) return true; if (d.v === 'cheers') this.clink(o.name); if (d.v === 'taste' && toMe && Object.hasOwn(RECIPES, d.id)) { this.ui.toast(`${o.name} takes a bite of your ${low(RECIPES[d.id].name)}.`); this.L.boost(this.g.p.needs, { joy: 6, social: 10 }); }
    if (d.v === 'paid' && toMe && Number.isInteger(d.a) && d.a > 0 && this.owed()) { m.paid = T.total(m.eaten); if (m.v?.kind === 'bill') m.v.on = true; this.ui.toast(`${o.name} paid for you.`); this.sfx.ding(); this.L.boost(this.g.p.needs, { joy: 12, social: 10 }); this.tell(); } return true;
  }

  // ---------- what stands on the table ----------
  draw() {
    const live = new Set(), y = q => q.y + T.TABLES[q.kind].y; const put = (key, mk, x, yy, z, s = 1) => { live.add(key); let g = this.shown.get(key); if (!g) { g = mk(); this.scene.add(g); this.shown.set(key, g); } g.position.set(x, yy, z); g.scale.set(1, s, 1); return g; }; if (!this.g.rooms.here) { this.wipe(live); return; }
    for (const q of this.all()) {
      if (Math.abs(q.y - this.pos.y) > 1.5 || Math.hypot(q.x - this.pos.x, q.z - this.pos.z) > 20) continue; const who = q.peer || 'me', t = T.TABLES[q.kind], dx = q.seat[0] - q.x, dz = q.seat[1] - q.z, c = Math.cos(q.ry), n = Math.sin(q.ry), lx = dx * c - dz * n, lz = dx * n + dz * c, l = Math.hypot(lx, lz) || 1, [px, pz] = t.line ? [lx, Math.sign(lz) * t.r] : [lx / l * t.r, lz / l * t.r], W = (a, b) => [q.x + a * c + b * n, q.z - a * n + b * c], [ux, uz] = t.line ? [-Math.sign(lz), 0] : [lz / l, -lx / l];
      const food = q.st === 'here' && q.food[q.n]; if (food) { const [x, z] = W(px, pz); put(`${who}/${food}/${q.n}`, () => dishMesh(food), x, y(q), z, 1 - q.bite * .19); } else if (q.st !== 'look' && q.st !== 'wait' && q.food.length || q.st === 'wait' && q.n) { const [x, z] = W(px, pz); put(`${who}/empty`, () => new Builder().cyl('ceramic', 0, 0, 0, .07, .13, .025, 24).group(), x, y(q), z); }
      if (q.drink && (q.st === 'here' || q.st === 'done' || q.n > 0) && q.sip < 3) { const [x, z] = W(px + ux * .2 - (t.line ? 0 : lx / l * .04), pz + uz * .2 - (t.line ? Math.sign(lz) * .06 : lz / l * .04)); put(`${who}/drink/${q.drink}`, () => dishMesh(q.drink), x, y(q), z); }
      if (q.cd) { const [x, z] = W(t.line ? .2 : 0, 0), g = put(`candle/${q.key}`, () => this.candle(), x, y(q), z); const f = g.userData.flame, a = performance.now() / 90; f.scale.set(1, 1 + Math.sin(a) * .12 + Math.sin(a * 2.3) * .08, 1); if (!g.userData.lamp) { g.userData.lamp = { x, y: y(q) + .3, z, power: 3.2, color: 0xffb066, range: 3.2, inside: 1, on: () => true }; this.sp.lamps.push(g.userData.lamp); } }
    } this.wipe(live);
  }
  wipe(live) { for (const [k, g] of this.shown) if (!live.has(k)) { const l = g.userData.lamp, i = l ? this.sp.lamps.indexOf(l) : -1; if (i >= 0) this.sp.lamps.splice(i, 1); g.removeFromParent(); g.traverse(o => o.geometry?.dispose()); this.shown.delete(k); } }
  candle() { const g = new Builder().cyl('glass', 0, 0, 0, .035, .032, .07).cyl('ceramic', 0, .004, 0, .024, .024, .045).group(), f = new THREE.Mesh(new THREE.ConeGeometry(.008, .034, 8), new THREE.MeshBasicMaterial({ color: 0xffd27a })); f.position.y = .068; g.add(f); g.userData.flame = f; return g; }
}
