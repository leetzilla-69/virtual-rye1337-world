// Teleport for admins: to any place, any building, any point of the map or any player, and the people who are with you come along.
// Nobody is moved without a yes. Somebody can say yes once and for all to a friend; that is kept on their own device.
import { el } from './ui.js';
import * as P from './plans.js';
import { WORLD } from './citydata.js';

const KEY = 'rye1337.along', num = Number.isFinite, SEA_Z = 740, clean = (t, n = 60) => String(t || '').slice(0, n);
export class Travel {
  constructor(o) { Object.assign(this, o); this.with = new Set(); this.seen = new Set(); try { this.always = JSON.parse(localStorage.getItem(KEY) || '[]').filter(n => typeof n === 'string').slice(0, 20); } catch { this.always = []; } }
  get admin() { return !!this.g.net.web?.account?.admin; }
  keep() { try { localStorage.setItem(KEY, JSON.stringify(this.always)); } catch { /* private window */ } }

  // ---------- leaving where you are ----------
  /** Ends what the player is doing. Returns why not, or nothing. */
  free() { const { g } = this; if (['boat', 'fish'].includes(g.mode)) return 'Get off the boat first.'; if (['busy', 'deco', 'bed', 'maker', 'title'].includes(g.mode)) return 'Finish what you are doing first.'; if (g.quests?.now) return 'Finish or drop your job first.'; if (g.movie?.on) g.movie.leave(); if (g.club?.me) g.club.stop(true); if (g.play?.me) g.play.quit(true); if (g.mode === 'drive' || g.mode === 'ride') { if (g.streets.car) g.streets.car.v = 0; g.streets.leave(); } if (g.seat) g.stand(); if (g.ship.on) g.ship.out(); if (g.sea.swim) g.sea.swim = null; g.life.hands = null; g.way = null; if (g.mode !== 'walk') return 'Finish what you are doing first.'; }
  /** t: { x, z, y?, r?, n (name), door? (a structure and its door: go straight in) }. Done once the picture is dark. */
  go(t, after) {
    const { g, pos, ui } = this, why = this.free(); if (why) { this.sfx.bad(); ui.toast(why); return false; } ui.close(); this.sfx.lift?.(.5);
    g.rooms.fade(() => { g.rooms.clear(); g.fall = 0; g.speed = 0; if (t.door) { const I = g.rooms, [s, d] = t.door; I.build(s, 0); const e = I.here.P.entries.find(q => q.d === d) || I.here.P.entries[0]; I.stand(...P.inside(I.here.P, e)); } else { const x = Math.max(WORLD.x0, Math.min(WORLD.x1, t.x)), z = Math.max(WORLD.z0, Math.min(SEA_Z, t.z)); Object.assign(pos, { x, z, y: num(t.y) ? t.y : this.floorY(x, z, 2.4), r: t.r ?? pos.r }); if (!(num(t.y) && g.rooms.resume())) this.push(pos); } g.tick?.(.001, false); g.saveMe(); ui.toast(t.n ? `Here you are: ${t.n}.` : 'Here you are.'); after?.(); }); return true;
  }

  // ---------- the page in the phone ----------
  near(o) { return Math.hypot(o.x - this.pos.x, o.z - this.pos.z) < 25 && Math.abs(o.y - this.pos.y) < 4; }
  places() { const { g } = this; return [['My home, inside', { x: -4.4, y: 3.35, z: -13.4, r: .35, n: 'home' }], ...Object.entries(g.places).map(([n, [x, z]]) => [n, { x, z, n }])]; }
  /** Every building of the city by name, straight through its door. */
  buildings(q) { const w = q.toLowerCase(), out = []; for (const s of P.census()) { if (!s.name.toLowerCase().includes(w) || s.host || !s.levels?.length || s.kind === 'ship') continue; const d = this.g.rooms.doors(s), e = d.find(e => e.site === s.name) || d[0]; if (e) out.push([`Inside ${s.name}`, { x: e.x + e.nx * 1.1, z: e.z + e.nz * 1.1, n: s.name, door: [s, e] }]); if (out.length > 11) break; } return out; }
  page(b) {
    const { g, ui } = this, others = [...g.net.others.entries()], find = el('input', { className: 'fld', placeholder: 'Search any place or building', 'aria-label': 'Search any place or building', autocomplete: 'off' }), list = el('div', { css: 'display:grid;gap:8px' }); for (const k of this.with) if (!g.net.others.has(k)) { this.with.delete(k); this.seen.delete(k); } for (const [k, o] of others) if (!this.seen.has(k) && this.near(o)) { this.seen.add(k); this.with.add(k); }
    const go = (n, t) => el('button', { className: 'alt', css: 'text-align:left', text: n, on: () => this.start(t) }), fill = () => { const q = find.value.trim(), w = q.toLowerCase(); list.replaceChildren(...this.places().filter(([n]) => n.toLowerCase().includes(w)).map(a => go(...a)), ...(q.length > 1 ? this.buildings(q).map(a => go(...a)) : [])); if (!list.children.length) list.append(el('p', { text: 'Nothing with that name.' })); }; find.oninput = fill;
    b.append(el('h3', { text: 'Who comes with you' }), ...(others.length ? others.map(([k, o]) => { const c = el('button', { className: 'alt', css: 'text-align:left', 'aria-pressed': String(this.with.has(k)) }), t = () => { c.textContent = `${this.with.has(k) ? '✓' : '○'}  ${o.name}${this.near(o) ? ', next to you' : ''}`; c.setAttribute('aria-pressed', String(this.with.has(k))); }; c.onclick = () => { this.seen.add(k); if (!this.with.delete(k)) this.with.add(k); t(); }; t(); return c; }) : [el('p', { text: 'Nobody else is in your world right now.' })]));
    if (others.length) b.append(el('button', { className: 'go', text: 'Bring them here', on: () => { ui.close(); if (!this.with.size) return ui.toast('Tick somebody first.'); this.call('here'); } }), el('h3', { text: 'Go to a player' }), ...others.map(([, o]) => go(o.name, { x: o.x + .8, y: o.y, z: o.z + .3, n: o.name, who: o })));
    b.append(el('h3', { text: 'Go to a place' }), el('button', { className: 'go', text: 'Pick a point on the map', on: () => { g.pick = (x, z, n) => this.start({ x, z, n }); ui.phone('map'); } }), find, list); fill();
  }
  start(t) { if (t.who?.deck || t.who?.act === 'drive' || t.who?.boat) return this.ui.toast(`${t.who.name} is on the move. Try again when they stand still.`); const from = this.with.size; return this.go(t, () => { if (from) this.call(t.n); }); }
  /** Asks everybody who is ticked to come to where the admin stands now. */
  call(n) { const p = this.pos; let i = 0; if (this.g.ship.on) return this.ui.toast('Not from the ship.'); for (const k of this.with) { const o = this.g.net.others.get(k); if (!o) continue; const a = p.r + Math.PI / 2 + i++ * .9, x = p.x + Math.sin(a) * .85, z = p.z + Math.cos(a) * .85; this.g.net.emit('act', { k: 'tele', v: 'come', to: k, x: +x.toFixed(2), y: +p.y.toFixed(2), z: +z.toFixed(2), r: +p.r.toFixed(2), n: clean(n === 'here' ? this.g.rooms.status() || this.g.zoneName || 'my place' : n || 'a spot on the map') }); } if (i) this.ui.toast(i > 1 ? 'Asked them to come along.' : 'Asked to come along.'); }

  // ---------- the other side ----------
  net_(o, k, toMe, d) {
    if (k !== 'tele') return false; if (!o || !toMe) return true; if (d.v === 'no') { this.ui.toast(`${o.name} stays where they are.`); return true; } if (d.v === 'yes') { this.ui.toast(`${o.name} is on the way.`); return true; }
    if (d.v !== 'come' || ![d.x, d.y, d.z, d.r].every(num) || Math.abs(d.y) > 200) return true; const n = clean(d.n) || 'another place', me = this.g.net.me(), say = v => this.g.net.emit('act', { k: 'tele', v, to: o.peer }), come = () => { this.ui.close(); if (this.go({ x: d.x, y: d.y, z: d.z, r: d.r, n })) say('yes'); else say('no'); }; void me;
    if (this.always.includes(o.name) && !this.ui.open && this.g.mode === 'walk') { come(); return true; }
    this.ui.talk(o.name, 'Teleport', `Come with me to ${n}?`, [['Take me along', come], [`Always go along with ${o.name}`, () => { if (!this.always.includes(o.name)) this.always.push(o.name); this.keep(); come(); }], ['I stay here', () => { this.ui.close(); say('no'); }]]); return true;
  }
}
