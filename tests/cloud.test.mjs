// cloud.js against a fake Supabase: two browsers' worth of clients in one process.
import test from 'node:test'; import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) }; globalThis.location = { hash: '', pathname: '/', search: '', origin: 'https://x.test' }; globalThis.history = { replaceState: () => { location.hash = ''; } }; globalThis.addEventListener = () => {};
const real = globalThis.setInterval; globalThis.setInterval = (...a) => { const t = real(...a); t.unref(); return t; };
const { cloud } = await import('../src/cloud.js'), W = {}, P = {}, chans = [];
const client = () => ({ rpc: async (n, a) => { if (n === 'aurelia_load') return { data: { ...(W[a.p_world] || {}), me: P[a.p_player] ?? null } }; if (a.p_kind === 'me') P[a.p_player] = a.p_data; else (W[a.p_world] ||= {})[a.p_kind] = a.p_data; return { data: true }; }, channel: name => { const c = { name, on: (_, __, f) => { c.f = f; return c; }, subscribe: f => setTimeout(() => f('SUBSCRIBED'), 5), send: m => { for (const o of chans) if (o !== c && o.name === name) setTimeout(() => o.f({ payload: structuredClone(m.payload) }), 1); } }; chans.push(c); return c; } });
const nap = ms => new Promise(r => setTimeout(r, ms));
test('invite link joins the same world as a different person, with live presence and shared saves', async () => {
  const a = await cloud(client()); store.clear(); location.hash = new URL(a.invite).hash; const b = await cloud(client()); assert.equal(b.invite, a.invite); assert.notEqual(b.device, a.device); assert.ok(b.joined); assert.equal(location.hash, '');
  const [ra, rb, da, dbb] = [await a.use('room'), await b.use('room'), await a.use('db'), await b.use('db')]; await nap(20); ra.presence({ p: [1, 2, 3, 0], n: 'A' }); rb.presence({ p: [4, 5, 6, 0], n: 'B' }); await nap(400); assert.deepEqual(rb.peers().find(q => !q.sameTab).presence.p, [1, 2, 3, 0]); assert.equal(ra.peers().length, 2);
  let got; dbb.doc('world/home').onSnapshot(s => got = s.data()); await da.doc('world/home').set({ tv: true }); await nap(60); assert.deepEqual(got, { tv: true });
  let said; rb.on('chat', m => said = m.data.t); await ra.emit('chat', { t: 'hi' }); await nap(20); assert.equal(said, 'hi');
  const id = await (await a.use('user')).id(); assert.ok(!a.device.includes(id)); store.clear(); location.hash = new URL(a.device).hash; const c = await cloud(client()); assert.equal(await (await c.use('user')).id(), id);
});
test('a gift from the admin reaches the right player once', async () => {
  const wait = {}, calls = [], C = () => { const c = client(), rpc = c.rpc; c.rpc = async (n, a) => { calls.push([n, a]); if (n === 'aurelia_claim') { const d = wait[a.p_player] || 0; delete wait[a.p_player]; return { data: d }; } return rpc(n, a); }; return c; };
  store.clear(); location.hash = ''; const a = await cloud(C()), key = /#me-([a-z0-9]+)-/.exec(a.device)[1]; wait[key] = 750; assert.equal(await a.claim(), 750); assert.equal(await a.claim(), 0); assert.deepEqual(calls.at(-1)[1], { p_player: key });
});
