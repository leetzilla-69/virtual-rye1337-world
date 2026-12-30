// Online services for the public website: saving through Supabase, live presence over its broadcast channel.
// Offers the same db / user / room interface as the claude.ai page services, so net.js needs no changes.
const URL_ = 'https://dwrbatdubdywbipeppuj.supabase.co', KEY = 'sb_publishable_iT__9FNWHGqLfAC8brbDng_LmSbBhrd'; // public by design: the database only answers to a world code and player key
const LIB = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/dist/umd/supabase.js';
const get = k => { try { return localStorage.getItem('rye1337.' + k); } catch { return null; } }, put = (k, v) => { try { localStorage.setItem('rye1337.' + k, v); } catch { /* this visit only */ } };
const fresh = () => Array.from(crypto.getRandomValues(new Uint8Array(24)), b => (b % 36).toString(36)).join(''), good = k => /^[a-z0-9]{20,40}$/.test(k || '');
const hex = async s => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))), b => b.toString(16).padStart(2, '0')).join('').slice(0, 32);

/** Links: #join-<world> opens a shared world; #me-<player>-<world> continues as yourself on another device. */
const LIB_SUM = 'sha384-52qrr4g2otI6DO3GY9aVkrMvpcIQmZsUFXzMF3SqV/x7cWDxfdXmNBaNj1lio1MV'; // the browser refuses the library if a single byte differs
export function readKeys(hash = location.hash) {
  const j = /^#join-([a-z0-9]{20,40})$/.exec(hash), m = /^#me-([a-z0-9]{20,40})-([a-z0-9]{20,40})$/.exec(hash); let world = j?.[1] || m?.[2] || get('world'), player = m?.[1] || get('player');
  if (!good(world)) world = fresh(); if (!good(player)) player = fresh(); put('world', world); put('player', player); if (j || m) history.replaceState(null, '', location.pathname + location.search); return { world, player, joined: !!j };
}
const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.integrity = LIB_SUM; s.crossOrigin = 'anonymous'; s.onload = ok; s.onerror = () => no(Error('library blocked')); document.head.append(s); });

export async function cloud(client) {
  const recovery = /[#&]type=recovery/.test(location.hash), failed = /[#&]error_description=([^&]+)/.exec(location.hash)?.[1]; let { world, player, joined } = readKeys(); if (!client) { await script(LIB); client = window.supabase.createClient(URL_, KEY, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'rye1337.auth' } }); }
  // ---- optional email account: signing in brings back that account's player and world ----
  let account = null, needCode = false; const session = client.auth && (await client.auth.getSession()).data.session, mfa = client.auth?.mfa;
  if (session && mfa) try { const { data } = await mfa.getAuthenticatorAssuranceLevel(); needCode = data?.nextLevel === 'aal2' && data.currentLevel !== 'aal2'; } catch { /* the database asks for the code anyway */ }
  if (session && !needCode) for (let i = 0; i < 2 && !account; i++) { const { data: a, error } = await client.rpc('aurelia_account', { p_world: world, p_player: player, p_join: joined }); if (error) break; if (a.taken) { player = fresh(); continue; } ({ world, player } = a); put('world', world); put('player', player); account = { email: a.email, admin: a.admin === true }; }
  const back = location.origin + location.pathname, act = async f => { try { const { error } = await f(); return error ? error.message || 'That did not work.' : null; } catch { return 'No connection. Try again.'; } };
  const auth = client.auth && {
    signIn: (email, password) => act(() => client.auth.signInWithPassword({ email, password })), // An address that already has an account comes back with no identities, and no email is sent.
    signUp: (email, password) => act(async () => { const r = await client.auth.signUp({ email, password, options: { emailRedirectTo: back, data: { player, world } } }); return !r.error && r.data?.user?.identities?.length === 0 ? { error: { message: 'already registered' } } : r; }),
    forgot: email => act(() => client.auth.resetPasswordForEmail(email, { redirectTo: back })), setPassword: password => act(() => client.auth.updateUser({ password })),
    signOut: async () => { await act(() => client.auth.signOut({ scope: 'local' })); try { for (const k of Object.keys(localStorage)) if (k.startsWith('rye1337.')) localStorage.removeItem(k); } catch { /* nothing stored */ } location.reload(); },
    // ---- two-step sign-in: a six-digit code from an authenticator app on the phone ----
    twoStep: async () => { const { data, error } = await mfa.listFactors(); return error ? null : data.totp.some(f => f.status === 'verified'); },
    enrol: async () => { const { data: l } = await mfa.listFactors(); for (const f of l?.all || []) if (f.status !== 'verified') await mfa.unenroll({ factorId: f.id }); const { data, error } = await mfa.enroll({ factorType: 'totp', issuer: '1337 World', friendlyName: 'Phone code' }); return error ? null : { id: data.id, qr: data.totp.qr_code, secret: data.totp.secret, uri: data.totp.uri }; },
    code: (code, id) => act(async () => { if (!id) { const { data, error } = await mfa.listFactors(); if (error) return { error }; id = data.totp.find(f => f.status === 'verified')?.id; } return mfa.challengeAndVerify({ factorId: id, code }); }),
    twoStepOff: () => act(async () => { const { data, error } = await mfa.listFactors(); if (error) return { error }; for (const f of data.totp) { const r = await mfa.unenroll({ factorId: f.id }); if (r.error) return r; } return client.auth.refreshSession(); }),
    players: async () => { const { data, error } = await client.rpc('aurelia_players'); return error ? null : data; }, block: async (id, on) => { const { data, error } = await client.rpc('aurelia_block', { p_id: id, p_on: on }); if (!error && data) send({ k: 'rec', r: 'home' }); return !error && data === true; },
    /** Money for one player. A game in this town is told at once, the others look every 20 seconds. */
    gift: async (id, n) => { const { data, error } = await client.rpc('aurelia_gift', { p_id: id, p_amount: n }); if (!error && data) send({ k: 'rec', r: 'gift' }); return !error && data === true; },
    admin: async (what, text = null, on = null) => { const { data, error } = await client.rpc('aurelia_admin', { p_do: what, p_text: text, p_on: on }); return error ? null : data; } };
  const id = await hex(player + ':id'), peer = id.slice(0, 10) + fresh().slice(0, 8), kind = p => p.startsWith('data/') ? 'me' : p.split('/')[1], subs = {}; let cache = null, at = 0, full = false, gone = false; let stop = () => {}; const self = {}, out = () => { if (gone) return; gone = true; stop(); self.api?.onRemoved?.(); };
  const load = async max => { if (cache && Date.now() - at < max) return cache; at = Date.now(); return cache = client.rpc('aurelia_load', { p_world: world, p_player: player }).then(({ data, error }) => { if (error) { cache = null; throw error; } if (data.removed) { out(); throw Error('removed'); } full = !!data.full; return data; }); };
  const snap = (d, k) => ({ exists: d[k] != null, data: () => d[k], metadata: { fromCache: false } });
  const db = { doc: p => { const k = kind(p); return {
    get: async () => { const d = await load(4000); if (d.full) throw Error('world full'); return snap(d, k); },
    set: async v => { const { data, error } = await client.rpc('aurelia_save', { p_world: world, p_player: player, p_kind: k, p_data: v }); if (error) { if (error.message === 'removed') out(); throw error; } if (!data) throw Error('world full'); if (k !== 'me') send({ k: 'rec', r: k }); },
    onSnapshot: f => { (subs[k] ||= []).push(f); return () => {}; } }; } };
  const pull = async only => { try { const d = await load(0); if (d.full) return; for (const k in subs) if (d[k] != null && (!only || k === only)) subs[k].forEach(f => f(snap(d, k))); } catch { /* the next change or reconnect tries again */ } };

  // ---- presence: sent when it changes, at most six times a second, with a slow heartbeat ----
  const me = { peer, by: id, isMe: true, sameTab: true, kind: 'viewer', guest: false, presence: {} }, all = new Map([[peer, me]]), seen = new Map(), topics = {}; let watchers = [], up = false, wasUp = false, dirty = false, last = 0;
  const tell = (left = []) => { const c = { peers: [...all.values()], left, joined: [], updated: [] }; watchers.forEach(f => f(c)); };
  const ch = client.channel('aurelia-' + await hex(world + ':room'), { config: { broadcast: { self: false, ack: false } } });
  const send = p => { if (up) ch.send({ type: 'broadcast', event: 'm', payload: { ...p, peer, by: id } }); }, beat = () => { dirty = false; last = Date.now(); send({ k: 'pres', v: me.presence }); };
  const drop = q => { const o = all.get(q); if (o && q !== peer) { all.delete(q); seen.delete(q); tell([o]); } };
  ch.on('broadcast', { event: 'm' }, ({ payload: m }) => {
    if (!m || typeof m.peer !== 'string' || m.peer === peer || m.peer.length > 40) return; const from = m.peer;
    if (m.k === 'pres' && m.v && typeof m.v === 'object') { if (all.size > 12 && !all.has(from)) return; const isNew = !all.has(from); seen.set(from, Date.now()); all.set(from, { peer: from, by: String(m.by).slice(0, 40), isMe: m.by === id, sameTab: false, kind: 'viewer', guest: false, presence: m.v }); tell(); if (isNew) beat(); }
    else if (m.k === 'bye') drop(from); else if (m.k === 'rec') { if (m.r === 'gift') self.api?.onGift?.(); else pull(m.r); } else if (m.k === 'ev' && typeof m.t === 'string') { seen.has(from) && seen.set(from, Date.now()); topics[m.t]?.forEach(f => f({ peer: from, sameTab: false, topic: m.t, data: m.d })); }
  });
  const stop0 = () => { send({ k: 'bye' }); up = false; setTimeout(() => ch.unsubscribe(), 300); }; if (gone) up = false; stop = stop0;
  if (!gone) ch.subscribe(s => { up = s === 'SUBSCRIBED'; if (up) { beat(); if (wasUp) pull(); wasUp = true; } });
  setInterval(() => { const n = Date.now(); if (me.presence.p && (dirty && n - last > 160 || n - last > 8000)) beat(); for (const [q, t] of seen) if (n - t > 22000) drop(q); }, 40);
  addEventListener('pagehide', () => send({ k: 'bye' })); addEventListener('pageshow', e => { if (e.persisted) beat(); });
  const room = { peers: () => [...all.values()], connected: () => up, onPeers: f => { watchers.push(f); setTimeout(tell, 0); }, on: (t, f) => (topics[t] ||= []).push(f), emit: async (t, d) => { if (!up) throw Error('offline'); send({ k: 'ev', t, d }); }, presence: async v => { me.presence = { ...me.presence, ...v }; dirty = true; } };
  const ask = async body => { try { const { data, error } = await client.functions.invoke('town', { body: { ...body, world, player } }); if (error || !data) return { off: 'error' }; if (data.town) { send({ k: 'rec', r: 'town' }); } return data; } catch { return { off: 'error' }; } };
  /** Movie night: every question goes through one function in the database, which keeps the time. */
  const movie = async (what, d = {}) => { const { data, error } = await client.rpc('aurelia_movie', { p_world: world, p_player: player, p_do: what, p_data: d }); if (error) { if (error.message === 'removed') out(); throw error; } return data; };
  const base = location.origin + location.pathname, s = { db, user: { id: async () => id }, room };
  return self.api = { use: async n => s[n] || null, isRemoved: () => gone, onRemoved: null, onGift: null, claim: async () => { const { data, error } = await client.rpc('aurelia_claim', { p_player: player }); return error || !Number.isSafeInteger(data) || data < 0 ? 0 : data; }, invite: base + '#join-' + world, device: base + `#me-${player}-${world}`, joined, ask, account, movie,
    code: async () => { try { const a = { p_world: world, p_player: player }; let { data } = await client.rpc('aurelia_code', a); if (!data) { await client.rpc('aurelia_save', { ...a, p_kind: 'clock', p_data: (await load(0)).clock || { offset: 0 } }); ({ data } = await client.rpc('aurelia_code', a)); } return data || null; } catch { return null; } },
    /** Resolves to a problem in words, or reloads the page inside the friend's town. */
    sites: async (what = 'get', site = null) => { const { data, error } = await client.rpc('aurelia_sites', { p_do: what, p_site: site }); return error || !Array.isArray(data) ? null : data; },
    join: async c => { const { data, error } = await client.rpc('aurelia_join', { p_code: c }); if (error) return 'Too many tries or no connection. Wait a little and try again.'; if (!data) return 'No town has that code. Check it with your friend.'; if (data === world) return 'You are already in this town.'; location.hash = '#join-' + data; location.reload(); return null; }, auth, needCode, recovery: recovery && !!session, failed: failed && decodeURIComponent(failed.replace(/\+/g, ' ')), notice: async () => { try { return String((await load(60000)).notice || ''); } catch { return ''; } }, isFull: () => full };
}
