// Saving and shared presence. Everything degrades to a local, single-player world when the
// platform services are missing. The rest of the game only talks to this module.
import { cleanLook, cleanName } from './logic.js';
import { KINDS } from './seasim.js';
import { cloud } from './cloud.js';

// Raise EPOCH to give everybody a fresh start: each browser drops its old save the next time it opens the game.
const EPOCH = '2'; try { if (localStorage.getItem('rye1337.epoch') !== EPOCH) { for (const k of Object.keys(localStorage)) if (k.startsWith('rye1337.')) localStorage.removeItem(k); localStorage.setItem('rye1337.epoch', EPOCH); } } catch { /* storage blocked: nothing kept anyway */ }
const KEY = 'rye1337.', local = { get(k) { try { return JSON.parse(localStorage.getItem(KEY + k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch { /* private mode: the cloud copy still saves */ } } };
const wait = (p, ms) => Promise.race([p, new Promise(r => setTimeout(r, ms, undefined))]);
const num = (v, a, b, d = 0) => Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d;

export class Net {
  constructor() { this.db = this.room = null; this.uid = null; this.cloud = false; this.handlers = {}; this.pending = new Map(); this.busy = new Set(); this.shared = {}; this.others = new Map(); this.denied = false; }
  on(k, f) { this.handlers[k] = f; }
  fire(k, ...a) { this.handlers[k]?.(...a); }

  async connect() {
    // claude.ai page, our own website, or a local copy with no services at all
    const here = !location.search.includes('cloud') && /^(localhost|127\.|\[::1\])/.test(location.hostname); let sv = window.claude?.use ? window.claude : null; if (!sv && !here) sv = this.web = await wait(cloud().catch(e => { console.warn('playing offline:', e?.message); return null; }), 10000) || null;
    const use = n => sv ? sv.use(n).catch(() => null) : Promise.resolve(null);
    const roomP = use('room').then(r => r && this.joinRoom(r));
    const [db, user] = await wait(Promise.all([use('db'), use('user')]), 9000) || [];
    if (db && user) { this.uid = await wait(user.id().catch(() => null), 4000); if (this.uid) { this.db = db; this.paths = { me: `data/users/${this.uid}/game`, home: 'world/home', shop: 'world/shop', clock: 'world/clock', town: 'world/town' }; } }
    return roomP;
  }
  /** Two accounts on one browser must not share a cached character. */
  key(k) { return k === 'me' && this.uid ? 'me.' + this.uid : k; }
  /** Loads one record. A failed cloud read keeps us from ever writing over it in this session. */
  async load(k) {
    const mine = local.get(this.key(k)); if (!this.db) return mine;
    try { const s = await wait(this.db.doc(this.paths[k]).get(), 8000); if (!s || s.metadata?.fromCache && !s.exists) throw 0; this.cloud = true; const c = s.exists ? structuredClone(s.data()) : null; if (k !== 'me') return c; return c && (!mine || (c.savedAt || 0) >= (mine.savedAt || 0)) ? c : mine; } catch { this.db = null; this.cloud = false; return mine; }
  }
  watch(k, f) { if (this.db) this.db.doc(this.paths[k]).onSnapshot(s => { if (s.exists && !this.pending.has(k) && !this.busy.has(k) && !s.metadata?.hasPendingWrites) { const d = structuredClone(s.data()); if (JSON.stringify(d) !== this.shared[k]) f(d); } }, () => {}); }
  /** Debounced, one write in flight per record, always the newest value. */
  save(k, value, ms = 700) { local.set(this.key(k), value); if (!this.db) return; const has = this.pending.has(k); this.pending.set(k, value); if (!has) setTimeout(() => this.flush(k), ms); }
  async flush(k) {
    if (!this.pending.has(k)) return; if (this.busy.has(k)) { setTimeout(() => this.flush(k), 300); return; }
    const v = structuredClone(this.pending.get(k)); this.pending.delete(k); this.busy.add(k); this.shared[k] = JSON.stringify(v);
    try { await this.db.doc(this.paths[k]).set(v); } catch (e) { if (!this.denied) { this.denied = true; console.warn('cloud save refused', e?.code || e); this.fire('denied', k); } } finally { this.busy.delete(k); }
  }

  // ---------- people who are here now ----------
  joinRoom(r) {
    this.room = r; r.onPeers(c => {
      for (const p of c.left) { const o = this.others.get(p.peer); if (o) { this.others.delete(p.peer); this.fire('left', o); } }
      for (const p of c.peers) {
        if (p.sameTab || p.kind !== 'viewer') continue; const s = p.presence; if (!Array.isArray(s.p)) continue; let o = this.others.get(p.peer); const look = JSON.stringify(s.l), isNew = !o; if (!o) this.others.set(p.peer, o = { peer: p.peer, x: num(s.p[0], -1500, 1500), y: num(s.p[1], -45, 200), z: num(s.p[2], -2200, 760), r: 0 });
        o.name = cleanName(s.n); if (look !== o.lookKey) { o.lookKey = look; o.look = cleanLook(s.l); o.newLook = true; }
        Object.assign(o, { tx: num(s.p[0], -1500, 1500), ty: num(s.p[1], -45, 200), tz: num(s.p[2], -2200, 760), tr: Math.atan2(Math.sin(num(s.p[3], -1e4, 1e4)), Math.cos(num(s.p[3], -1e4, 1e4))), car: Array.isArray(s.c) && [0, 1, 2].includes(s.c[0]) && Number.isInteger(s.c[1]) && s.c[1] >= 0 && s.c[1] <= 0xffffff ? [s.c[0], s.c[1]] : null, speed: num(s.v, 0, 7), act: typeof s.a === 'string' ? s.a.slice(0, 12) : 'idle', seat: num(s.h, .2, 1.2, .45), held: typeof s.o === 'string' ? s.o.slice(0, 12) : null, boat: Array.isArray(s.b) && KINDS[s.b[0]] && s.b.length === 6 && s.b.every(Number.isFinite) ? { k: KINDS[s.b[0]], x: num(s.b[1], -1500, 1500), z: num(s.b[2], 40, 760), r: Math.atan2(Math.sin(s.b[3]), Math.cos(s.b[3])), v: num(s.b[4], -10, 40), slot: s.b[5] | 0 } : null, ride: Array.isArray(s.s) && typeof s.s[0] === 'string' && Number.isInteger(s.s[1]) && s.s[1] >= 0 && s.s[1] < 8 ? [s.s[0].slice(0, 80), s.s[1]] : null, deck: Array.isArray(s.h2) && s.h2.length === 4 && s.h2.every(Number.isFinite) ? [num(s.h2[0], -10, 10), num(s.h2[1], 0, 20), num(s.h2[2], -60, 60), num(s.h2[3], -4, 4)] : null, gear: s.e === 'snorkel' || s.e === 'scuba' ? s.e : 'none', job: s.j === 'it' || s.j === 'hos' ? s.j : null }); if (isNew) this.fire('joined', o);
      }
    }, () => { this.room = null; for (const o of this.others.values()) this.fire('left', o); this.others.clear(); });
    r.on('chat', m => { if (m.sameTab) return; const t = typeof m.data?.t === 'string' ? m.data.t.slice(0, 200) : ''; if (t) this.fire('chat', this.others.get(m.peer), t); }, () => {});
    r.on('act', m => { if (!m.sameTab && m.data && typeof m.data.k === 'string') this.fire('act', this.others.get(m.peer), m.data.k, m.data.to === this.me(), m.data); }, () => {});
  }
  me() { return this.room?.peers().find(p => p.sameTab)?.peer; }
  live() { try { return !!this.room?.connected(); } catch { return false; } }
  presence(o) { const k = JSON.stringify(o); if (!this.room || k === this.sent) return; this.sent = k; this.room.presence(o).catch(() => {}); }
  async emit(topic, data) { if (!this.live()) return false; try { await this.room.emit(topic, data); return true; } catch { return false; } }
}
