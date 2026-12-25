// Game loop, player, camera, input, and everything a player can do.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import * as L from './logic.js';
import { makeMaterials, plantMaterials, Space, M, Builder, G, canvasTex } from './build.js';
import { buildCity, cityU } from './city.js';
import { buildLandmarks } from './landmarks.js';
import { Streets } from './drive.js';
import { Missions } from './missions.js';
import { buildVenues, venues, Voice } from './venues.js';
import * as Life from './life.js';
import { Crowd } from './site.js';
import { buildOffice } from './office.js';
import { cleanIT } from './itsim.js';
import { buildHospital } from './hospital.js';
import { cleanHos } from './hossim.js';
import { SPOTS, districtAt, DISTRICTS, nearPass, WORLD, VX, HZ, HMAX, guide } from './citydata.js';
import { buildStreet, buildApartments, terrain } from './world.js';
import { buildHome, F, FLAT, FURNITURE, cup } from './home.js';
import { buildShops } from './shops.js';
import { Environment } from './env.js';
import { Person } from './people.js';
import { Net } from './net.js';
import { UI, $, el } from './ui.js';
import * as audio from './audio.js';
const { sfx } = audio;

const Q = new URLSearchParams(location.search), touch = matchMedia('(pointer:coarse)').matches; if (touch) document.body.classList.add('touch');
const canvas = $('#view'), renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .92; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(55, 1, .1, 1700), sp = new Space();
const DRY = { rain: 0, cloud: 0 };

const g = window.game = {
  p: L.newPlayer(), home: L.newHome(), shop: { day: -1, sold: {} }, clock: { offset: 0 }, town: null, townRaw: null, basket: {}, album: [], net: new Net(), t: 480, w: { name: 'Clear', ...L.WEATHER.clear }, fps: 60, quality: 'medium',
  pos: { x: 2.35, y: F, z: -11.4, r: -Math.PI / 2 }, mode: 'title', act: 'idle', speed: 0, seat: null, way: null, playing: false,
  places: { 'Home': [-2.2, -8.2], 'Harvest Lane Market': [2.3, 8.2], 'Kopi & Tide': [22, 8.2], 'Notice board': [-10.6, 6.2], 'Park pond': [-32, 24], 'Pavilion': [-15, 24], 'Beach': [3, 48], 'Jetty': [58, 60], 'Promenade': [-20, 43], ...SPOTS },
};
const ctx = { scene, sp, home: g.home, act: {}, seats: [] };
const ui = g.ui = new UI(g), net = g.net, pos = g.pos, V = THREE.Vector3;

// ---------- seats ----------
ctx.seat = (id, spots, h, label, o = {}) => {
  const s = { id, spots, h, ...o }; s.refresh = () => { const n = spots.length; u.x = spots.reduce((a, q) => a + q[0], 0) / n; u.z = spots.reduce((a, q) => a + q[2], 0) / n; u.y = spots[0][1] + 1; };
  const u = sp.use('seat_' + id, 0, 0, 0, id === 'dining' ? 1.95 : 1.6, label, () => sit(s)); s.refresh(); ctx.seats.push(s); return s;
};
const taken = q => [...net.others.values()].some(o => Math.hypot(o.x - q[0], o.z - q[2]) < .4) || npcs.some(n => n.body.root.visible && Math.hypot(n.x - q[0], n.z - q[2]) < .4);
function sit(s) {
  const q = s.spots.filter(q => !taken(q)).sort((a, b) => Math.hypot(a[0] - pos.x, a[2] - pos.z) - Math.hypot(b[0] - pos.x, b[2] - pos.z))[0]; if (!q) return ui.toast('Every seat here is taken.');
  g.seat = { s, back: { ...pos } }; Object.assign(pos, { x: q[0], y: q[1], z: q[2], r: q[3] }); g.mode = 'seat'; g.act = 'sit'; sfx.open(); if (s.home) yaw = pos.r + Math.PI * .8;
}
function stand() { if (!g.seat) return; Object.assign(pos, g.seat.back); g.seat = null; g.mode = 'walk'; g.act = 'idle'; }

// ---------- saving ----------
g.saveMe = () => { const p = g.p; p.savedAt = Date.now(); const s = g.seat?.back || pos; p.pos = [s.x, s.y, s.z, s.r].map(v => +v.toFixed(2)); net.save('me', p); };
const saveHome = () => { g.home.savedAt = Date.now(); net.save('home', g.home); };
const useHome = h => { Object.assign(g.home, L.migrate(h, L.newHome())); ctx.placeAll?.(); };

// ---------- player actions ----------
const busy = (act, sec, done, sound) => { g.mode = 'busy'; g.act = act; g.sound = sound; clearTimeout(g.bt); g.bt = setTimeout(() => { g.sound = null; if (g.mode === 'busy') { g.mode = g.seat ? 'seat' : 'walk'; g.act = g.seat ? 'sit' : 'idle'; } done?.(); }, sec * 1000); };
const face = (x, z) => pos.r = Math.atan2(x - pos.x, z - pos.z);
const need = (gains, note) => { L.boost(g.p.needs, gains); if (note) ui.toast(note); g.saveMe(); };
const company = r => [...net.others.values()].filter(o => Math.hypot(o.x - pos.x, o.z - pos.z) < r && Math.abs(o.y - pos.y) < 1.5);
g.kick = () => { audio.start(); };
g.emote = k => { if (g.mode !== 'walk') return; g.act = k; g.emoteT = k === 'wave' || k === 'hug' ? 2.6 : 60; };
g.say = t => { t = t.slice(0, 200); ui.message(g.p.name, t, true); bubble(me, t); net.emit('chat', { t }).then(ok => { if (!ok && net.others.size) ui.toast('That message did not send.'); }); if (net.others.size) L.boost(g.p.needs, { social: 6 }); };
g.setWay = n => { if (quests?.now) return ui.toast('Finish or drop your job first.'); g.way = n?.name ? n : n ? { name: n, x: g.places[n][0], z: g.places[n][1] } : null; };
g.follow = o => { g.way = { name: o.name, peer: o.peer, x: o.x, z: o.z }; };
g.goHome = () => { stand(); Object.assign(pos, { x: -5, y: F, z: -13.2, r: 2.6 }); g.mode = 'walk'; };
g.snack = (id, bag) => { L.add(bag, id, -1); need({ food: ITEM(id).eat, joy: 3 }, `You eat: ${ITEM(id).name.toLowerCase()}.`); sfx.pick(); if (bag === g.home.fridge) saveHome(); };
const ITEM = id => L.ITEMS[id];
g.ideas = () => {
  const o = [], p = g.p, f = g.home.fridge, can = Object.keys(L.RECIPES).filter(r => !L.missing(r, f, p.bag).length); if (p.job) o.push([`Deliver ${p.job.left.length} more parcel${p.job.left.length > 1 ? 's' : ''}: ${p.job.left.map(h => L.HOUSES[h][1]).join(', ')}`, null]);
  if (quests.next) o.push([`Story: ${quests.next.name}, with ${quests.next.by}`, { name: quests.next.name, x: quests.next.at[0], z: quests.next.at[1] }]); if (L.count(p.bag) && g.home) o.push(['Take your shopping home and unpack it', 'Home']); if (g.home.dishes.length) o.push(['A meal is waiting on the dining table', 'Home']); else if (can.length) o.push([`Cook ${L.RECIPES[can[can.length - 1]].name.toLowerCase()}, you have everything`, 'Home']); else o.push(['The fridge is low. Shop for a recipe', 'Harvest Lane Market']);
  if (!p.job) o.push(['Pick up a parcel round from the notice board', 'Notice board']); const h = L.minuteOf(g.t) / 60; if (h > 16.5 && h < 19 && g.w.cloud < .6) o.push(['The sun sets soon. Watch it from the beach', 'Beach']); if (h > 6.6 && h < 20) o.push(['Get a coffee from Wei Ming', 'Kopi & Tide']); o.push(['Walk out to the end of the jetty', 'Jetty']); return o.slice(0, 5);
};

ctx.act.shelf = sec => {
  const day = L.dayOf(g.t), draw = () => { const total = L.basketTotal(g.basket, g.town); ui.sheet(L.SECTIONS[sec], [...Object.keys(L.ITEMS).filter(i => ITEM(i).sec === sec).map(id => { const n = g.basket[id] || 0, left = L.stockLeft(g.shop, day, id) - n; return ui.itemRow(id, `A$${L.priceOf(id, g.town)}${g.town.special.item === id ? ' today only' : ''}, ${left ? left + ' left' : 'sold out today'}`, ui.stepper(n, () => { L.add(g.basket, id, -1); sfx.tap(); draw(); }, () => { L.add(g.basket, id); sfx.pick(); g.emote('reach'); g.emoteT = .7; draw(); }, left > 0)); }), el('div', { className: 'line sum' }, el('span', { text: 'Basket' }), el('span', { text: 'A$' + total })), el('p', { text: 'Pay at the checkout by the door.' })]); }; draw();
};
ctx.act.checkout = () => {
  const r = L.checkout(g.p, g.basket, g.shop, L.dayOf(g.t), g.t, g.town); if (!r.ok) { sfx.bad(); return ui.toast(r.why); } sfx.coin(); net.save('shop', g.shop); g.saveMe(); face(9.9, 11.3); g.emote('reach'); g.emoteT = 1;
  ui.sheet('Receipt', [el('p', { text: `Harvest Lane Market, ${L.clockText(g.t)}` }), ...r.lines.map(([n, q, c]) => el('div', { className: 'line' }, el('span', { text: `${n} × ${q}` }), el('span', { text: 'A$' + c }))), el('div', { className: 'line sum' }, el('span', { text: 'Paid' }), el('span', { text: 'A$' + r.total })), el('button', { className: 'go', text: 'Take the bag', on: () => { ui.close(); g.setWay('Home'); } })]);
};
ctx.act.bell = () => { g.emote('reach'); g.emoteT = 1; sfx.bell(); need({ joy: 3 }); };
ctx.act.quiet = (t, act) => { g.emote(act); g.emoteT = 1.6; need({ joy: 6, energy: 3 }, t); };
ctx.act.notice = (title, lines, days) => ui.sheet(title, [...lines.map(t => el('p', { text: t })), days.length ? el('h3', { text: 'Through the year' }) : '', ...days.map(([n, w, t]) => el('div', {}, el('div', { className: 'line' }, el('b', { text: n }), el('span', { text: w })), el('p', { text: t })))]);
g.offRoad = (x, z) => { const d = districtAt(x, z); if (d === 'hills') return !nearPass(x, z, 9); if (!['homes', 'green', 'park', 'old'].includes(d)) return false; const i = Math.round((x - 36) / 100), j = z > -55 ? 0 : Math.round((-z - 10) / 100); return Math.abs(x - VX(i)) > 9 && Math.abs(z - HZ(Math.min(HMAX, j))) > 9; };
g.busted = fine => { ui.big('Busted', fine ? `You pay a fine of A$${fine}` : 'You had no money, so they made you sweep the yard'); quests.fail('The police caught you.'); Object.assign(pos, { x: 486, z: -311.5, y: .12, r: 0 }); yaw = Math.PI; g.saveMe(); }; g.setYaw = y => { yaw = y; };
ctx.act.cafe = () => {
  if (npcs.find(n => n.id === 'wei').st.act !== 'work') return ui.toast('The café is closed. Wei Ming opens around seven.');
  ui.sheet('Kopi & Tide', Object.entries(L.CAFE).map(([k, c]) => ui.row({ kopi: '#5b3a22', latte: '#c79a6c', tart: '#e8b23a' }[k], c.name, k === 'tart' ? 'Baked this morning' : 'To drink here or outside', el('b', { text: 'A$' + c.price }), () => { if (!L.pay(g.p, -c.price, 'Kopi & Tide', g.t)) { sfx.bad(); return ui.toast('You do not have enough money.'); } sfx.coin(); ui.close(); g.cup = { k, left: 3 }; ui.toast(`${c.name}. Take a seat, or drink it on the way.`); g.saveMe(); })));
};
const sip = () => { const c = L.CAFE[g.cup.k], seated = !!g.seat; busy(seated ? 'sitdrink' : 'drink', 3, () => { g.cup.left--; const f = 1 / 3; L.boost(g.p.needs, { food: c.food * f, energy: c.energy * f, joy: c.joy * f * (seated ? 1.5 : 1), social: company(4).length ? 6 : 0 }); if (!g.cup.left) { g.cup = null; ui.toast('Finished.'); g.saveMe(); } }); };

function fridge() {
  const f = g.home.fridge, p = g.p, draw = () => ui.sheet('Fridge and pantry', [L.count(p.bag) ? el('button', { className: 'go', text: `Unpack ${L.count(p.bag)} item${L.count(p.bag) > 1 ? 's' : ''} from your bag`, on: () => { L.moveAll(p.bag, f); sfx.open(); saveHome(); g.saveMe(); draw(); } }) : null, ...(L.count(f) ? Object.keys(f).map(id => ui.itemRow(id, ITEM(id).eat ? 'Can be eaten as it is' : 'Ingredient', el('span', { className: 'q' }, el('b', { text: '×' + f[id] }), ITEM(id).eat && el('button', { css: 'width:auto;font-size:15px;padding:0 12px', text: 'Eat', on: () => { g.snack(id, f); draw(); } })))) : [el('p', { text: 'Nothing here yet. The market is across the street.' })])]); sfx.open(); draw();
}
function cookMenu() {
  if (g.home.dishes.length >= 4) return ui.toast('The table is full. Eat something first.');
  ui.sheet('What will you cook?', Object.entries(L.RECIPES).map(([id, r]) => { const miss = L.missing(id, g.home.fridge, g.p.bag); return ui.row('#' + r.color.toString(16).padStart(6, '0'), r.name, miss.length ? 'Needs ' + miss.map(i => ITEM(i).name.toLowerCase()).join(', ') : 'You have everything', el('span'), () => cook(id), miss.length); }).sort((a, b) => a.disabled - b.disabled));
}
async function cook(id) {
  if (!L.takeIngredients(id, g.home.fridge, g.p.bag)) return; ui.close(); saveHome(); g.saveMe(); const r = L.RECIPES[id], scores = []; g.mode = 'busy'; clearTimeout(g.bt); yaw = .55; pitch = .3;
  for (const s of r.steps) { Object.assign(pos, { x: s === 'chop' ? -2.25 : -1.1, y: F, z: -17.95, r: Math.PI }); g.act = s === 'chop' ? 'chop' : 'stir'; g.sound = s === 'cook' ? 'sizzle' : null; pan.visible = s !== 'chop'; scores.push(await ui.mini(s, { chop: 'Prepare the ingredients', cook: r.name, season: 'Season to taste' }[s])); }
  pan.visible = false; g.sound = null; const mates = company(4); let q = L.quality(scores); if (mates.length) q = Math.min(1, q + .12); g.home.dishes.push({ r: id, q: +q.toFixed(2) }); ctx.dishes(); saveHome(); g.p.stats.cooked++; g.p.stats.best[id] = Math.max(q, g.p.stats.best[id] || 0); g.mode = 'walk'; g.act = 'idle'; sfx.ding(); need({ joy: 6, social: mates.length ? 14 : 0 }, `${L.qualityWord(q)} ${r.name.toLowerCase()}. It is on the table.${mates.length ? ' Cooking together helped.' : ''}`);
}
function eat() {
  const d = g.home.dishes.shift(); if (!d) return; const r = L.RECIPES[d.r], k = .5 + d.q / 2; ctx.dishes(); saveHome(); busy(d.r === 'tehtarik' ? 'sitdrink' : 'eat', 6, () => { const c = company(3); need({ food: r.food * k, joy: r.joy * k + (c.length ? 8 : 0), social: c.length ? 22 : 0 }, `${L.qualityWord(d.q)} ${r.name.toLowerCase()}.${c.length ? ' Better in company.' : ''}`); });
}
function sleep() {
  g.seat = { s: { id: 'bed', h: .55 }, back: { x: ctx.items.bed.x - 1.45, y: F, z: ctx.items.bed.z, r: -Math.PI / 2 } }; const b = ctx.items.bed, a = b.r * Math.PI / 2; if (!sp.near(b.x, b.z).length) return;
  const side = company(2.5).some(o => o.act === 'lie') ? -.4 : .4; g.seat.back = { ...pos }; Object.assign(pos, { x: b.x + Math.cos(a) * side, z: b.z - Math.sin(a) * side, y: F, r: a }); g.mode = 'bed'; g.act = 'lie'; g.bedT = performance.now(); const awake = [...net.others.values()].filter(o => o.act !== 'lie'); if (awake.length) ui.toast(`Resting. The night passes once ${awake.map(o => o.name).join(' and ')} ${awake.length > 1 ? 'are' : 'is'} in bed too.`, 7000);
}
function tryNight() {
  if (g.mode !== 'bed' || g.nighting || performance.now() - g.bedT < 1800) return; if ([...net.others.values()].some(o => o.act !== 'lie')) { L.tickNeeds(g.p.needs, 0); g.p.needs.energy = L.clamp(g.p.needs.energy + .05); return; }
  g.nighting = true; const leader = ![...net.others.keys()].some(k => k < (net.me() || '')), t0 = g.t, f = $('#fade'); f.textContent = 'Sleeping'; f.style.opacity = 1; setTimeout(() => { if (leader) { g.clock.offset += L.sleepSkip(g.t); net.save('clock', g.clock, 50); } }, 1000);
  setTimeout(() => { g.p.needs.energy = 100; g.p.needs.food = Math.max(20, g.p.needs.food - 14); stand(); g.mode = 'walk'; g.act = 'idle'; g.nighting = false; f.style.opacity = 0; g.saveMe(); ui.toast(`Good morning. ${L.weatherAt(g.t).name} at ${L.clockText(g.t)}.`); }, 2600);
}
function job() { if (g.p.job) return ui.toast('Finish your round first: ' + g.p.job.left.map(h => L.HOUSES[h][1]).join(', ')); g.p.job = L.newJob(g.t); g.saveMe(); sfx.pick(); ui.toast('Parcels for ' + g.p.job.left.map(h => L.HOUSES[h][1]).join(', ') + '. Ring each front door.', 7000); nextStop(); }
function nextStop() { if (!g.p.job) return; const h = g.p.job.left.map(i => [i, Math.abs(ctx.houseDoors[i][0] - pos.x)]).sort((a, b) => a[1] - b[1])[0][0]; g.way = { name: L.HOUSES[h][1], x: ctx.houseDoors[h][0], z: -9.4 }; }
function ring(i) { const r = L.deliver(g.p, i, g.t); if (!r) return; sfx.ding(); g.emote('reach'); g.emoteT = 1; need({ joy: 3, social: 4 }, r.done ? `Round finished. You earned A$${r.pay}.` : `Delivered. A$${r.pay} earned.`); g.way = null; nextStop(); }
g.decorateMenu = () => { if (!atHome()) return ui.toast('Go home first, then open Decorate.'); ui.sheet('Move furniture', [el('p', { text: 'Pick a piece, walk it into place, then set it down.' }), ...Object.entries(FURNITURE).map(([id, d]) => el('button', { className: 'alt', text: d.name, on: () => { ui.close(); carry(id); } })), el('button', { text: 'Put everything back', on: () => { g.home.furniture = {}; ctx.placeAll(); saveHome(); ui.close(); } })]); };
function carry(id) { const it = ctx.items[id]; stand(); g.deco = { id, was: { x: it.x, z: it.z, r: it.r, c: it.color }, r: it.r, c: it.color, ok: false }; if (it.solid) it.solid.off = true; g.mode = 'deco'; g.act = 'idle'; }
function dropIt(keep) { const d = g.deco, it = ctx.items[d.id]; if (keep && !d.ok) { sfx.bad(); return ui.toast('It does not fit there.'); } if (keep) { g.home.furniture[d.id] = { x: +it.x.toFixed(2), z: +it.z.toFixed(2), r: it.r, c: it.color }; saveHome(); sfx.chop(); } else ctx.place(d.id, d.was.x, d.was.z, d.was.r, d.was.c); if (it.solid) it.solid.off = false; g.deco = null; ghost.visible = false; g.mode = 'walk'; }
const atHome = () => pos.y > 2.5 && pos.x > FLAT.x0 && pos.x < FLAT.x1 && pos.z < -9 && pos.z > FLAT.z0;
const inMarket = () => pos.x > -8 && pos.x < 14 && pos.z > 9 && pos.z < 25;
g.isIndoors = p => (p.x > -10 && p.x < 5 && p.z > -19 && p.z < -9) || (p.x > -8 && p.x < 14 && p.z > 9 && p.z < 25) || (p.x > 17.5 && p.x < 27 && p.z > 9.4 && p.z < 16.6) || (g.sites || []).some(q => q.inside(p) && p.y < q.floors * 4 + .1) || (p.x > 157 && p.x < 169 && p.z > -42 && p.z < -16);

// ---------- people ----------
let npcs = [], me = null; const remote = new Map(), tags = new Map();
function tag(o, name) { let t = tags.get(o); if (!t) { t = el('div', { className: 'tag3' }, el('span'), el('div')); document.body.insertBefore(t, $('#hud')); tags.set(o, t); } t.lastChild.textContent = name; return t; }
function bubble(o, t) { const e = tags.get(o) || tag(o, ''); e.firstChild.textContent = t; clearTimeout(e.bt); e.bt = setTimeout(() => e.firstChild.textContent = '', 6500); }
const _v = new V(); function drawTag(o, x, y, z, show) { const e = tags.get(o); if (!e) return; _v.set(x, y, z); const d = _v.distanceTo(cam.position); _v.project(cam); if (!show || _v.z > 1 || d > 26 || Math.abs(_v.x) > 1.1) { e.style.display = 'none'; return; } e.style.display = ''; e.style.transform = `translate(${(_v.x + 1) / 2 * innerWidth}px,${(1 - _v.y) / 2 * innerHeight}px) translate(-50%,-100%)`; }
// ---------- the AI town ----------
let aiOff = false; const chats = {};
const atPlace = () => indoor ? (inMarket() ? 'market' : pos.x > 17 ? 'cafe' : 'Casuarina Court') : pos.z > 46 ? 'beach' : pos.z > 40 ? 'promenade' : pos.z > 8 && pos.x < -10 ? 'park' : 'street';
async function converse(n, m, text) {
  const past = chats[n.id] ||= [], r = await net.web.ask({ do: 'talk', npc: n.id, text, past, name: g.p.name, bond: L.bond(m), clock: L.clockText(g.t), weather: g.w.name, at: atPlace(), day: g.town.day }); if (r.off || !r.reply) { aiOff = r.off !== 'error'; $('#talk p').textContent = r.off === 'limit' ? 'Sorry, my head is full today. Ask me again tomorrow.' : L.npcLine(n, m, g.t, g.w, g.town); if (aiOff) setTimeout(() => aiOff = false, 6e5); return null; }
  past.push({ me: 1, t: text }, { t: String(r.reply) }); past.splice(0, past.length - 6); m.n++; L.boost(g.p.needs, { social: 9, joy: 3 }); const spot = L.TOWN_PLACES[r.place]?.[1] || { home: 'Home', jetty: 'Jetty' }[r.place];
  if (r.action === 'follow') { n.follow = performance.now() + 180000; } else if (r.action === 'stop') n.follow = 0; else if (r.action === 'guide' && spot) g.setWay(spot); else if (r.action === 'wave' || r.action === 'dance') { n.gesture = r.action; setTimeout(() => n.gesture = null, r.action === 'wave' ? 2600 : 6000); } return String(r.reply).slice(0, 420);
}
const errand = n => { const e = g.town.errand; if (e.npc !== n.id || g.p.errandDay === g.town.day) return []; const has = g.p.bag[e.item] > 0, nm = ITEM(e.item).name.toLowerCase(); return [[has ? `Give ${nm} (A$${L.errandPay(e)})` : 'Need anything?', () => { if (!has) return ui.talk(n.name, n.role, e.ask || `I could use some ${nm}. Bring them and I will pay you A$${L.errandPay(e)}.`, [['All right', () => { ui.close(); g.setWay('Harvest Lane Market'); }], ['Not today', () => ui.close()]]); L.add(g.p.bag, e.item, -1); g.p.errandDay = g.town.day; L.pay(g.p, L.errandPay(e), 'Errand for ' + n.name, g.t); sfx.coin(); need({ social: 10, joy: 6 }); ui.talk(n.name, n.role, 'You remembered! Thank you.', [['Any time', () => ui.close()]]); }]]; };
function setTown(raw) { g.townRaw = raw; g.town = L.cleanTown(raw, L.dayOf(g.t)); ctx.headline = g.town.headline; }
let asked = -1, told = null; async function townTick() {
  const day = L.dayOf(g.t); if (g.town?.day !== day) setTown(g.townRaw); const e = g.town.event, h = L.minuteOf(g.t) / 60, pl = g.places[L.TOWN_PLACES[e.place][1]];
  if (h >= e.hour && h < e.hour + 1.5) { if (told !== day) { told = day; if (g.playing) ui.toast(`${e.title} is starting at ${L.TOWN_PLACES[e.place][1]}.`, 8000); } if (Math.hypot(pos.x - pl[0], pos.z - pl[1]) < 9) { L.boost(g.p.needs, { joy: 1.2, social: 1 }); if (g.p.eventDay !== day) { g.p.eventDay = day; ui.toast(`You joined: ${e.title}.`); g.saveMe(); } } }
  if (!g.playing || !net.web || net.web.isFull() || g.town.ai || asked === day || [...net.others.keys()].some(k => k < (net.me() || ''))) return; asked = day; const r = await net.web.ask({ do: 'plan', day, minute: Math.floor(L.minuteOf(g.t)), weather: g.w.name }); if (r.town) { setTown(r.town); if (g.town.ai) ui.toast(`Bay News: ${g.town.headline}`, 9000); }
}
function talk(n) {
  const m = g.p.npc[n.id] ||= { n: 0 }; n.hold = true; face(n.x, n.z); g.act = 'talk'; const say = line => { ui.talk(n.name, `${n.role}. ${L.bond(m)}`, line || L.npcLine(n, m, g.t, g.w, g.town), [...errand(n), ['Keep talking', () => { say(); }], ['Ask the way', () => ui.talk(n.name, n.role, 'Where do you want to go?', Object.keys(g.places).slice(0, 7).map(k => [k, () => { g.setWay(k); ui.close(); }]))], ['Goodbye', () => ui.close()]]); m.n++; if (m.n <= 12) L.boost(g.p.needs, { social: 7, joy: 2 }); if (net.web && !aiOff) ui.chatBox(t => converse(n, m, t), 'An AI answers. Do not share private details.'); }; say(); ui.onClose = () => { n.hold = false; g.act = 'idle'; g.saveMe(); };
}
net.on('joined', o => { ui.toast(`${o.name} is in Aurelia Bay.`); sfx.msg(); });
net.on('left', o => { const b = remote.get(o.peer); if (b) { scene.remove(b.root); b.mesh.geometry.dispose(); remote.delete(o.peer); } tags.get(o)?.remove(); tags.delete(o); if (g.playing) ui.toast(`${o.name} left.`); });
net.on('chat', (o, t) => { sfx.msg(); ui.message(o?.name || 'Someone', t, false); if (o) { bubble(o, t); if (Math.hypot(o.x - pos.x, o.z - pos.z) > 14) ui.toast(`${o.name}: ${t}`); L.boost(g.p.needs, { social: 6 }); } });
net.on('act', (o, k, toMe, d) => { if (k === 'tkt' || k === 'slide') return g.office.net(o, d); if (k === 'care') return g.hospital.net(o, d); if (k.startsWith('chess')) { if (toMe) g.venues.chessNet(o, d); return; } if (k[0] === 'v') { if (toMe || !d.to) g.voice.got(o, d); return; } if (toMe && o && k === 'hug' && g.mode === 'walk') { face(o.x, o.z); g.emote('hug'); L.boost(g.p.needs, { social: 18, joy: 8 }); ui.toast(`${o.name} hugs you.`); } });
net.on('denied', () => ui.toast('Your last change could not be saved online. The game keeps a copy on this device.', 9000));

// ---------- world ----------
let env, pan, ghost, beacon, cat, streets, quests, rings = [], composer, bloom;
async function build() {
  const bar = $('#load i'), step = async n => { bar.style.width = n + '%'; await new Promise(r => setTimeout(r, 20)); };
  await step(12); await Promise.race([document.fonts?.load('600 40px Outfit') ?? 0, new Promise(r => setTimeout(r, 2500))]).catch(() => {}); makeMaterials(); plantMaterials(); await step(34); buildStreet(ctx); await step(58); buildApartments(ctx); buildHome(ctx); await step(74); buildShops(ctx); await step(80); buildLandmarks(ctx); g.venues = venues({ g, ui, sfx, L, pos, busy, need, dressUp, ground: (x, z) => Math.max(0, terrain(x, z)), setYaw: y => { yaw = y; }, net }); g.voice = new Voice(net, ui); buildVenues(ctx, g, g.venues); await step(83); g.crowd = new Crowd(scene); { const api = { g, ui, sfx, L, pos, busy, need, net, setYaw: y => { yaw = y; } }; g.office = buildOffice(ctx, api); g.places['Bay Systems'] = [586, -119.6]; await step(85); g.hospital = buildHospital(ctx, api); g.places['Bay Hospital'] = [662, -119.6]; g.sites = [g.office, g.hospital]; for (const s of g.sites) g.crowd.add(s, s.src); } g.city = buildCity(ctx); await step(88);
  env = new Environment(scene, renderer); env.onThunder = () => sfx.thunder(); homeUses();
  npcs = L.NPCS.map(n => { const body = new Person(n.look); scene.add(body.root); return { ...n, body, x: 0, z: 0, y: 0, r: 0, st: L.npcAt(n, g.t) }; });
  { const b = new Builder(); b.cyl('dark', -1.1, F + .935, -18.45, .15, .17, .06, 24).cyl('coral', -1.1, F + .96, -18.45, .145, .145, .03, 20).box('dark', -1.1, F + .97, -18.12, .03, .02, .3); pan = b.group(); pan.visible = false; scene.add(pan); }
  ghost = new THREE.Mesh(G.box(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0x4cc38a, transparent: true, opacity: .28, depthWrite: false })); ghost.visible = false; scene.add(ghost);
  beacon = new THREE.Mesh(new THREE.ConeGeometry(.22, .5, 4), new THREE.MeshStandardMaterial({ color: 0xe4573d, emissive: 0xe4573d, emissiveIntensity: .7 })); beacon.rotation.x = Math.PI; beacon.visible = false; scene.add(beacon);
  cat = makeCat(); cat.position.set(-4.7, .15, -12.9); cat.rotation.y = .5; scene.add(cat);
  streets = g.streets = new Streets({ g, scene, sp, ui, sfx, ground: floorY }); quests = g.quests = new Missions({ g, ui, sfx, streets }); g.city.update(pos.x, pos.z);
  { const geo = new THREE.CylinderGeometry(2.2, 2.2, 5, 28, 1, true); geo.translate(0, 2.5, 0); const tex = canvasTex(4, 64, (c, w, h) => { const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(1, 'rgba(255,255,255,.75)'); c.fillStyle = q; c.fillRect(0, 0, w, h); }); for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false })); m.visible = false; m.renderOrder = 3; scene.add(m); rings.push(m); } }
  await step(94);
}
function makeCat() { const b = new Builder(), m = new THREE.MeshStandardMaterial({ color: 0xd08a45, roughness: 1 }), w = new THREE.MeshStandardMaterial({ color: 0xf6ead8, roughness: 1 }); m.userData.size = w.userData.size = 0; const B = (mat, x, y, z, a, c, d) => { const q = G.ball(1, 14, 10); q.scale(a, c, d); b.geo(mat, q, x, y, z); }; B(m, 0, .13, -.03, .1, .13, .14); B(m, 0, .22, .06, .075, .11, .08); B(w, 0, .2, .115, .045, .08, .035); B(m, 0, .345, .1, .072, .064, .068); B(w, 0, .325, .155, .03, .022, .022); for (const s of [-1, 1]) { b.geo(m, new THREE.ConeGeometry(.026, .055, 4), s * .042, .415, .09); B(w, s * .035, .02, .13, .025, .02, .045); b.ball('black', s * .028, .355, .158, .009); } B('fab_rose', 0, .335, .177, .007, .005, .005); const c = b.group(), t = new Builder(); { const q = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0, 0], [.1, .0, -.06], [.2, .02, .02], [.19, .03, .12]].map(p => new V(...p))), 12, .02, 8); t.geo(m, q); } const tl = t.group(); tl.position.set(0, .03, -.13); c.add(tl); c.tail = tl; return c; }
function homeUses() {
  const U = (id, x, z, r, label, act, y = F) => sp.use(id, x, y + 1, z, r, label, act), H = g.home;
  U('fridge', -4.58, -18.0, 1.25, () => L.count(g.p.bag) ? 'Unpack groceries' : 'Open the fridge', fridge); U('cook', -1.6, -18.0, 1.4, 'Cook', cookMenu); U('sink', -3.3, -18.0, .75, 'Drink water', () => { face(-3.3, -18.6); busy('drink', 2.2, () => need({ food: 2 }), 'water'); });
  U('shower', 4.2, -17.4, 1.3, 'Take a shower', () => { const b = { ...pos }; Object.assign(pos, { x: 4.3, z: -18.15, r: 0 }); busy('shower', 6, () => { Object.assign(pos, b); need({ clean: 100, joy: 4 }, 'Clean and awake.'); }, 'water'); }); U('basin', 1.9, -18.1, 1, 'Wash your face', () => { face(1.9, -18.8); busy('eat2', 2.5, () => need({ clean: 14 }), 'water'); });
  U('lights', -6.7, -16.8, 1.0, () => H.lights ? 'Turn the lights off' : 'Turn the lights on', () => { H.lights = !H.lights; sfx.switch(); saveHome(); });
  const link = (id, r, label, act) => { const u = sp.use(id, 0, F + 1, 0, r, label, act); ctx.items[id].use = u; }; link('tv', 1.3, () => H.tv ? 'Turn the TV off' : 'Turn the TV on', () => { H.tv = !H.tv; sfx.switch(); saveHome(); }); link('bed', 1.6, 'Go to bed', sleep); link('shelf', 1.1, () => H.music ? 'Stop the music' : 'Play a record', () => { H.music = !H.music; sfx.switch(); saveHome(); }); link('desk', 1.1, 'Check the news', () => { ui.phone('today'); }); link('wardrobe', 1.2, 'Change clothes', () => dressUp(true)); ctx.placeAll();
  U('cat', -4.7, -12.7, 1.4, 'Pet the cat', () => { face(-4.7, -12.9); sfx.meow(); busy('pet', 3, () => { g.p.stats.cat = (g.p.stats.cat || 0) + 1; need({ joy: 9 }, g.p.stats.cat === 1 ? 'The cat allows it.' : null); }); }, .15);
  U('board', -10.6, 6.7, 1.5, () => g.p.job ? 'Read the notice board' : 'Take a parcel round', job, .12); ctx.houseDoors.forEach(([x, z], i) => U('door' + i, x, z + .9, 1.7, () => g.p.job?.left.includes(i) ? 'Deliver the parcel' : null, () => ring(i), .2));
  U('fish', 58, 68, 2, 'Fish', () => g.venues.fish(), 0); U('coolbox', 58, 65, 1.6, 'Open the cool box', () => g.venues.box(), 0);
  U('jetty', 58, 69.6, 2, 'Look out to sea', () => { pos.r = 0; yaw = Math.PI; pitch = .1; busy('idle', 5, () => need({ joy: 10, energy: 4 }, L.minuteOf(g.t) > 1140 || L.minuteOf(g.t) < 300 ? 'Far out, a light blinks twice and stops.' : 'The hills look close today.')); }, 0);
  U('swim', 3, 51.5, 3, 'Paddle in the sea', () => { pos.r = 0; busy('dance', 4, () => need({ joy: 12, clean: 6 }, 'Cold, then perfect.')); }, -.3);
}
function dressUp(outfit) {
  const look = { ...g.p.look }; g.mode = 'maker'; if (!outfit) Object.assign(pos, { x: -1.6, y: F, z: -13.5, r: 0 }); makeYaw = pos.r; ui.maker(look, g.p.name, outfit, l => me.dress(L.cleanLook(l)), (l, n) => { g.p.look = L.cleanLook(l); if (!outfit) g.p.name = n; me.dress(g.p.look); g.mode = 'walk'; g.saveMe(); if (!outfit) enter(true); });
}
let makeYaw = 0;

// ---------- quality ----------
function size() { const w = innerWidth, h = innerHeight, q = g.quality; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, { low: 1, medium: 1.5, high: 2 }[q])); renderer.setSize(w, h, false); composer?.setPixelRatio(renderer.getPixelRatio()); composer?.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); }
g.setQuality = q => { g.quality = q; if (g.crowd) g.crowd.max = { low: 8, medium: 13, high: 20 }[q]; const s = { low: 0, medium: 1024, high: 2048 }[q], sun = env.sun; sun.castShadow = !!s; if (s) { sun.shadow.mapSize.set(s, s); sun.shadow.map?.dispose(); sun.shadow.map = null; } ctx.grass.visible = q !== 'low'; ctx.grass.count = Math.min(ctx.grass.count, q === 'high' ? 9000 : 5000);
  if (q === 'high' && !composer) { composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 })); composer.addPass(new RenderPass(scene, cam)); bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .22, .5, .95); composer.addPass(bloom); composer.addPass(new OutputPass()); } size(); };
g.gps = () => { const w = g.way; if (!w) return null; if (g.gpsK === w && g.gpsP && Math.hypot(g.gpsP[0] - pos.x, g.gpsP[1] - pos.z) < 40) return g.gpsL; g.gpsK = w; g.gpsP = [pos.x, pos.z]; return g.gpsL = guide(pos.x, pos.z, w.x, w.z); };
g.applySettings = () => { streets.level({ low: 0, medium: 1, high: 2 }[g.quality] ?? 1); const s = g.p.settings; audio.mute(!s.sound); g.setQuality(s.quality === 'auto' ? (g.autoQ ||= touch ? 'medium' : 'high') : s.quality); };
addEventListener('resize', size);

// ---------- input ----------
let yaw = 2.4, pitch = .22, zoom = 1, run = false; const keys = new Set(), stick = { id: null, x: 0, y: 0 }, look = { id: null, x: 0, y: 0 };
const typing = () => /INPUT|TEXTAREA/.test(document.activeElement?.tagName);
addEventListener('keydown', e => { if (typing()) { if (e.key === 'Escape') { $('#chat').hidden = true; canvas.focus(); } return; } if (!g.playing) return; if (e.code === 'Escape') { if (g.photoOn) g.photo(false); else ui.close(); return; } if (!$('#mini').hidden) return; if (e.code === 'KeyP' && !e.repeat) { ui.open ? ui.close() : ui.phone(); return; } if (ui.open) return; if (e.code === 'KeyT' || (e.code === 'Enter' && document.activeElement === canvas)) { e.preventDefault(); openChat(); return; } g.kick(); keys.add(e.code); const i = ['KeyE', 'KeyF', 'KeyG', 'KeyX'].indexOf(e.code); if (i >= 0 && !e.repeat) ui.plist?.[i]?.act(); if (e.code === 'Digit1') g.emote('wave'); if (e.code === 'Digit2') g.emote('dance'); if (/Arrow|Space/.test(e.code)) e.preventDefault(); });
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
canvas.addEventListener('pointerdown', e => { g.kick(); canvas.focus({ preventScroll: true }); $('#chat').hidden = true; if (!g.playing) return; if (e.pointerType === 'touch' && e.clientX < innerWidth * .46 && e.clientY > innerHeight * .4 && stick.id === null && g.mode !== 'maker') { stick.id = e.pointerId; stickAt(e); } else if (look.id === null) { look.id = e.pointerId; look.x = e.clientX; look.y = e.clientY; } canvas.setPointerCapture(e.pointerId); });
const stickAt = e => { const r = $('#stick').getBoundingClientRect(); let x = (e.clientX - r.left - 60) / 50, y = (e.clientY - r.top - 60) / 50; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } stick.x = x; stick.y = y; $('#stick i').style.transform = `translate(${x * 38}px,${y * 38}px)`; };
canvas.addEventListener('pointermove', e => { if (e.pointerId === stick.id) stickAt(e); else if (e.pointerId === look.id) { const s = .0052 * g.p.settings.sens; if (g.mode === 'maker') makeYaw += (e.clientX - look.x) * .012; else { yaw -= (e.clientX - look.x) * s; pitch = L.clamp(pitch + (e.clientY - look.y) * s, -.5, 1.25); } look.x = e.clientX; look.y = e.clientY; } });
const up = e => { if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; $('#stick i').style.transform = ''; } if (e.pointerId === look.id) look.id = null; }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('wheel', e => { zoom = L.clamp(zoom + e.deltaY * .001, .45, 1.8); e.preventDefault(); }, { passive: false }); canvas.addEventListener('contextmenu', e => e.preventDefault());
$('#bPhone').onclick = () => { g.kick(); ui.phone(); }; $('#bRun').onclick = e => { run = !run; e.currentTarget.classList.toggle('on', run); e.currentTarget.setAttribute('aria-pressed', run); }; const openChat = () => { $('#chat').hidden = false; $('#say').focus(); }; $('#bChat').onclick = () => $('#chat').hidden ? openChat() : $('#chat').hidden = true; $('#chat').onsubmit = e => { e.preventDefault(); const v = $('#say').value.trim(); if (v) g.say(v); $('#say').value = ''; $('#chat').hidden = true; canvas.focus(); };
g.photo = on => { g.photoOn = on; g.selfie = false; $('#photo').hidden = !on; $('#hud').hidden = on; }; $('#pClose').onclick = () => g.photo(false); $('#pSelfie').onclick = () => { g.selfie = !g.selfie; }; $('#pShot').onclick = () => g.shoot = true;

// ---------- frame ----------
const P0 = new V(), D0 = new V(); let camD = 4, indoor = 0, stepAcc = 0, saveAcc = 0, slowT = 0, frames = 0;
const floorY = (x, z, y) => L.floorAt(sp.floors, x, z, y, terrain(x, z));
const nearMark = r => quests.markers().find(m => Math.hypot(m.x - pos.x, m.z - pos.z) < r);
function marks(now) { const list = quests.now && quests.step?.go ? [{ x: quests.step.go[0], z: quests.step.go[1], hot: 1 }] : quests.markers(); rings.forEach((m, i) => { const q = list[i]; m.visible = !!q && !g.photoOn; if (!q) return; m.position.set(q.x, terrain(q.x, q.z) + .1, q.z); m.material.color.setHex(q.hot ? 0xe4573d : q.story ? 0xf2b632 : 0x3fb0c0); m.scale.setScalar((q.hot ? 1.5 : 1) + Math.sin(now / 350 + i) * .06); }); }
function usable() {
  const out = [], fx = Math.sin(pos.r), fz = Math.cos(pos.r); if (g.mode !== 'walk') return out; let c = [];
  for (const u of sp.uses) { const dx = u.x - pos.x, dz = u.z - pos.z, d = Math.hypot(dx, dz); if (d > u.r || Math.abs(u.y - pos.y - 1) > 1.3) continue; const l = u.label(); if (l) c.push([d - .5 * (dx * fx + dz * fz) / (d || 1), l, u.act]); }
  for (const n of npcs) if (n.st.act !== 'home') { const dx = n.x - pos.x, dz = n.z - pos.z, d = Math.hypot(dx, dz); if (d < 2.1 && Math.abs(n.y - pos.y) < 1) c.push([d - .5 * (dx * fx + dz * fz) / (d || 1) - .1, 'Talk to ' + (g.p.npc[n.id] ? n.name : n.role.toLowerCase().includes('at no') ? 'your neighbour' : 'the ' + n.role.toLowerCase()), () => talk(n)]); }
  { const w = g.crowd.near(pos); if (w && w.p.talk) c.push([w.d - .45, `Talk to ${w.p.name}`, () => { face(w.x, w.z); w.p.talk(w); }]); }
  c.push(...streets.options(pos)); { const q = nearMark(3.2); if (q) c.push([-.5, q.name, () => quests.offer(q)]); }
  for (const o of company(1.9)) c.push([.1, 'Hug ' + o.name, () => { face(o.x, o.z); g.emote('hug'); net.emit('act', { k: 'hug', to: o.peer }); need({ social: 18, joy: 8 }); }], [.2, 'Wave', () => { face(o.x, o.z); g.emote('wave'); }]);
  c.sort((a, b) => a[0] - b[0]); for (const [, label, act] of c.slice(0, 2)) if (!out.some(o => o.label === label)) out.push({ label, act }); if (g.cup) out.push({ label: g.cup.k === 'tart' ? 'Take a bite' : 'Take a sip', act: sip }); return out;
}
function prompts() {
  if (ui.open) return []; if (g.mode === 'drive' || g.mode === 'ride') { const o = [], q = nearMark(9); if (q && Math.abs(streets.car?.v || 0) < 8) o.push({ label: q.name, act: () => quests.offer(q) }); o.push({ label: 'Get out', act: () => streets.leave() }); if (g.mode === 'drive') o.push({ label: 'Horn', act: () => sfx.horn() }); o.push({ label: g.p.settings.radio === false ? 'Radio on' : 'Radio off', act: () => { g.p.settings.radio = g.p.settings.radio === false; } }); return o; } if (g.mode === 'deco') return [{ label: 'Set down', act: () => dropIt(true) }, { label: 'Turn', act: () => { g.deco.r = (g.deco.r + 1) % 4; sfx.tap(); } }, ...(FURNITURE[g.deco.id].colors ? [{ label: 'Colour', act: () => { g.deco.c = (g.deco.c + 1) % FURNITURE[g.deco.id].colors.length; sfx.tap(); } }] : []), { label: 'Cancel', act: () => dropIt(false) }];
  if (g.mode === 'bed') return g.nighting ? [] : [{ label: 'Get up', act: stand }]; if (g.mode === 'seat') { const o = [], s = g.seat.s; if (s.id === 'dining' && g.home.dishes.length) o.push({ label: 'Eat ' + L.RECIPES[g.home.dishes[0].r].name.toLowerCase(), act: eat }); if (g.cup) o.push({ label: g.cup.k === 'tart' ? 'Take a bite' : 'Take a sip', act: sip }); if (s.id === 'sofa') o.push({ label: g.home.tv ? 'TV off' : 'TV on', act: () => { g.home.tv = !g.home.tv; sfx.switch(); saveHome(); } }); o.push({ label: 'Stand up', act: stand }); return o; } return usable();
}
const turnTo = (a, b, k) => { let d = (b - a + Math.PI) % (Math.PI * 2); if (d < 0) d += Math.PI * 2; return a + (d - Math.PI) * k; };

function tick(dt, render = true) {
  const now = Date.now(); g.t = L.gameTime(now, g.clock.offset) + (g.debugT || 0); g.w = L.weatherAt(g.t, g.debugW || (L.WEATHER[g.clock.weather] ? g.clock.weather : undefined)); const p = g.p;
  // --- player ---
  let ix = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) + stick.x, iz = (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) + stick.y; if (g.auto) [ix, iz] = g.auto(); const il = Math.min(1, Math.hypot(ix, iz)), can = (g.mode === 'walk' || g.mode === 'deco') && !ui.open; let want = 0;
  if (il > .15 && (g.mode === 'seat' || g.mode === 'bed') && !ui.open && !g.nighting) stand();
  if (can && il > .1) { const a = Math.atan2(ix, iz) + yaw, r = (run || keys.has('ShiftLeft') || keys.has('ShiftRight')) && g.mode !== 'deco'; want = il * (r ? (p.needs.energy < 15 && p.settings.pace !== 'off' ? 3.2 : 4.6) : 1.75); pos.r = turnTo(pos.r, a, 1 - Math.exp(-dt * 11)); g.vx = Math.sin(a); g.vz = Math.cos(a); if (!['idle'].includes(g.act)) { g.act = 'idle'; } }
  g.speed += (want - g.speed) * (1 - Math.exp(-dt * 9)); if (g.speed < .02) g.speed = 0; if (g.mode !== 'walk' && g.mode !== 'deco') g.speed = 0; if (pos.fell) pos.fell = 0; const bx = pos.x, bz = pos.z;
  if (g.speed) { let left = g.speed * dt; while (left > 0) { const s = Math.min(left, .12); left -= s; pos.x += (g.vx || 0) * s; pos.z += (g.vz || 0) * s; L.pushOut(pos, sp.near(pos.x, pos.z)); } pos.x = L.clamp(pos.x, WORLD.x0, WORLD.x1); pos.z = L.clamp(pos.z, WORLD.z0, pos.x > 56.7 && pos.x < 59.3 && pos.y > -.2 ? 70.2 : 56.5); }
  if (g.mode === 'walk' || g.mode === 'deco') { const fy = floorY(pos.x, pos.z, pos.y); g.fall = pos.y - fy > .5 ? (g.fall || 0) + 14 * dt : 0; pos.y = g.fall ? Math.max(fy, pos.y - g.fall * dt) : pos.y + (fy - pos.y) * (1 - Math.exp(-dt * 16)); }
  const moved = Math.hypot(pos.x - bx, pos.z - bz) / Math.max(dt, .001); if (g.emoteT && (g.emoteT -= dt) <= 0) { g.emoteT = 0; if (g.mode === 'walk') g.act = 'idle'; } const onFoot = g.mode === 'walk' || g.mode === 'deco', driving = g.mode === 'drive' || g.mode === 'ride'; if (moved > .3 && onFoot) { stepAcc += moved * dt; if (stepAcc > (moved > 3 ? 1.15 : .68)) { stepAcc = 0; sfx.step(indoor || pos.z < 46, env.wet > .4 && !indoor); } }
  const load = g.basket && L.count(g.basket) ? 'basket' : g.cup ? 'cup' : L.count(p.bag) ? 'bag' : p.job ? 'parcel' : null; setHeld(me, g.mode === 'busy' && !g.cup || g.mode === 'bed' ? null : load);
  let act = g.act; if (act === 'idle' && load === 'parcel' && g.mode === 'walk') act = 'carry'; me.root.position.set(pos.x, pos.y, pos.z); me.root.rotation.y = pos.r; me.update(dt, act, g.mode === 'walk' || g.mode === 'deco' ? moved : 0, g.seat?.s.h ?? .45); me.root.visible = !(g.photoOn && !g.selfie) && g.playing && !driving || g.mode === 'maker';
  if (g.deco) { const d = g.deco, it = ctx.items[d.id], far = Math.max(1.15, Math.max(it.d.w, it.d.d) / 2 + .5), sn = v => Math.round(v * 10) / 10; ctx.place(d.id, sn(pos.x + Math.sin(pos.r) * far), sn(pos.z + Math.cos(pos.r) * far), d.r, d.c); d.ok = ctx.fits(d.id, it.x, it.z, it.r) && atHome(); ghost.visible = true; ghost.position.set(it.x, F + it.d.h / 2 + .01, it.z); ghost.scale.set(it.w + .04, it.d.h + .04, it.dp + .04); ghost.material.color.setHex(d.ok ? 0x4cc38a : 0xe4573d); }
  if (L.count(g.basket) && !inMarket() && g.mode === 'walk') { g.basket = {}; ui.toast('You leave the unpaid basket by the door.'); }
  if ((g.townT = (g.townT || 0) + dt) > 1 || !g.town) { g.townT = 0; townTick(); }
  // --- needs and passive joys ---
  if (g.playing) { const gm = dt * 1000 / L.REAL_MS_PER_GAME_MIN; L.tickNeeds(p.needs, gm, p.settings.pace); const k = gm / 60; if (g.home.tv && atHome() && g.seat?.s.id === 'sofa') L.boost(p.needs, { joy: 34 * k, energy: 6 * k, social: company(3).length ? 30 * k : 0 }); if (g.home.music && atHome()) L.boost(p.needs, { joy: 8 * k }); if (g.seat && !g.seat.s.home) L.boost(p.needs, { joy: 14 * k, energy: 8 * k }); if (g.act === 'dance') L.boost(p.needs, { joy: 30 * k }); tryNight(); saveAcc += dt; if (saveAcc > 20) { saveAcc = 0; g.saveMe(); } }
  // --- neighbours ---
  for (const n of npcs) {
    n.st = L.npcAt(n, g.t, g.town); const s = n.st, hide = s.act === 'home', d2 = (s.x - pos.x) ** 2 + (s.z - pos.z) ** 2; n.body.root.visible = !hide && d2 < 8100; if (hide) { n.x = s.x; n.z = s.z; continue; } let sx = s.x, sz = s.z, v = s.speed; if (n.follow > performance.now() && !n.hold) { const fx = pos.x - n.x, fz = pos.z - n.z, d = Math.hypot(fx, fz) || 1; v = d > 1.9 ? Math.min(4.8, 1.5 + (d - 1.9) * 1.2) : 0; sx = n.x + fx / d * v * dt * (1 / (1 - Math.exp(-dt * 8))); sz = n.z + fz / d * v * dt * (1 / (1 - Math.exp(-dt * 8))); if (v) s.r = Math.atan2(fx, fz); } if (n.hold) { sx = n.x; sz = n.z; v = 0; } const gap = Math.hypot(sx - n.x, sz - n.z); if (gap > 6) { n.x = sx; n.z = sz; } else { const k = 1 - Math.exp(-dt * 8); n.x += (sx - n.x) * k; n.z += (sz - n.z) * k; if (!v && gap > .25) v = 1.4; }
    if (!n.body.root.visible) continue; const look = Math.sqrt(d2) < 2.6 && s.act !== 'walk' && s.act !== 'sit', r = n.hold || (look && g.playing) ? Math.atan2(pos.x - n.x, pos.z - n.z) : s.r; n.r = turnTo(n.r, r, 1 - Math.exp(-dt * 6)); n.y = floorY(n.x, n.z, n.follow > performance.now() ? n.y : n.y > 1 ? 0 : n.y + .3); n.body.root.position.set(n.x, n.y, n.z); n.body.root.rotation.y = n.r; if (d2 < 2500 || frames % 3 === 0) n.body.update(d2 < 2500 ? dt : dt * 3, n.gesture || (n.hold ? 'talk' : s.act === 'walk' || n.follow > performance.now() ? 'idle' : s.act), v, .45);
    if (s.act === 'drink' && !n.body.held) n.body.hold(place(cup(0x5b3a22))); if (s.act !== 'drink' && n.body.held) n.body.hold(null);
  }
  // --- other players ---
  for (const o of net.others.values()) { let b = remote.get(o.peer); if (!b) { b = new Person(o.look); scene.add(b.root); remote.set(o.peer, b); o.newLook = false; tag(o, o.name); } if (o.newLook) { o.newLook = false; b.dress(o.look); } const k = 1 - Math.exp(-dt * 9), far = Math.hypot(o.tx - o.x, o.tz - o.z) > (o.act === 'drive' || o.act === 'ride' ? 30 : 5); o.x = far ? o.tx : o.x + (o.tx - o.x) * k; o.y = far ? o.ty : o.y + (o.ty - o.y) * k; o.z = far ? o.tz : o.z + (o.tz - o.z) * k; o.r = turnTo(o.r, o.tr, k); b.root.visible = o.act !== 'drive' && o.act !== 'ride'; b.root.position.set(o.x, o.y, o.z); b.root.rotation.y = o.r; setHeld(b, o.held); b.update(dt, o.act, o.speed, o.seat); tags.get(o).lastChild.textContent = o.name; drawTag(o, o.x, o.y + (o.act === 'lie' ? 1 : /sit|eat/.test(o.act) ? 1.5 : 1.95), o.z, !g.photoOn); if (o.act === 'chop' && Math.random() < dt * 4 && Math.hypot(o.x - pos.x, o.z - pos.z) < 6) sfx.chop(); }
  if (g.playing && (g.netT = (g.netT || 0) + dt) > .066) { g.netT = 0; const r = v => +v.toFixed(2); net.presence({ n: p.name, l: p.look, p: [r(pos.x), r(pos.y), r(pos.z), r(pos.r)], v: r(moved > .1 ? g.speed : 0), a: act, h: g.seat?.s.h ?? .45, o: load, j: p.it?.on ? 'it' : p.hos?.on ? 'hos' : null, c: g.mode === 'drive' ? [streets.car.kind, streets.car.color] : null }); }
  // --- people in the walk-in buildings ---
  if (g.playing) { g.crowd.update(dt, g.t, pos); for (const s of g.sites) s.tick(dt); }
  // --- doors open for anybody nearby ---
  const crowdWalk = [...g.crowd.walkers()];
  for (const d of sp.doors) { if (d.site && !d.site.inside(pos, 25)) continue; const near = (x, y, z) => Math.abs(y - d.y) < 1 && (d.axis === 'x' ? Math.abs(x - d.mid) < d.w * .9 + .35 && Math.abs(z - d.at) < 1.35 : Math.abs(z - d.mid) < d.w * .9 + .35 && Math.abs(x - d.at) < 1.35); const mine = g.playing && near(pos.x, pos.y, pos.z), shut = mine && !!d.lock && d.lock(), w = (mine && !shut) || crowdWalk.some(q => near(q.x, q.y, q.z)) || npcs.some(n => n.body.root.visible && near(n.x, n.y, n.z)) || [...net.others.values()].some(o => near(o.x, o.y, o.z)); if (w && !d.want && Math.hypot(pos.x - (d.axis === 'x' ? d.mid : d.at), pos.z - (d.axis === 'x' ? d.at : d.mid)) < 9) sfx.open(); d.want = w ? 1 : 0; if (Math.abs(d.open - d.want) > .002) d.set(d.open + (d.want - d.open) * (1 - Math.exp(-dt * 7))); if (d.lock) { d.shut = shut; d.solid.off = d.open > .35 && !shut; } }
  // --- streets, police, jobs ---
  if (g.mode !== 'title' && g.mode !== 'maker') { const typing2 = ui.open && !g.auto; streets.update(dt, { gas: typing2 ? 0 : -iz, steer: typing2 ? 0 : ix, brake: !typing2 && keys.has('Space') }); g.city.update(pos.x, pos.z); ctx.temple.update(L.minuteOf(g.t) / 60, dt); quests.update(dt, L.minuteOf(g.t) >= 1200 || L.minuteOf(g.t) < 300); }
  cat.tail.rotation.y = Math.sin(now / 700) * .35; ctx.boats.forEach((b, i) => { b.position.y = -.28 + Math.sin(now / 900 + i * 2) * .07; b.rotation.z = Math.sin(now / 1100 + i) * .04; });
  // --- camera ---
  indoor = g.isIndoors(pos) && (g.playing || g.mode === 'maker'); const port = cam.aspect < .8;
  if (g.mode === 'title') { const a = now / 26000; P0.set(-30 + Math.sin(a) * 16, 5.2, 9 + Math.cos(a) * 1.5); cam.position.copy(P0); cam.lookAt(-8 + Math.sin(a) * 6, 3.6, -8); cam.fov = port ? 62 : 46; }
  else if (g.mode === 'maker') { const o = port ? .2 : .62, d = port ? 3.7 : 3.3; me.root.rotation.y = makeYaw; cam.position.set(pos.x + (port ? 0 : o), pos.y + (port ? .75 : 1.35), pos.z + d); cam.lookAt(pos.x + (port ? 0 : o), pos.y + (port ? .42 : .92), pos.z); cam.fov = port ? 46 : 38; pos.z > -13 || g.p.name && cam.position.set(pos.x + .62, pos.y + 1.4, pos.z + 2.4); }
  else {
    const cv = driving ? Math.abs(streets.car?.v ?? 9) : 0; if (driving && look.id === null && cv > 1.2) yaw = turnTo(yaw, pos.r + Math.PI, 1 - Math.exp(-dt * 2.8)); const low = driving ? 1.7 : g.act === 'lie' ? .9 : g.seat ? 1.1 : 1.48, tgt = P0.set(pos.x, pos.y + low * (.9 + p.look.height * .1), pos.z), cp = Math.cos(pitch); let y = yaw; if (g.selfie) y = pos.r; D0.set(Math.sin(y) * cp, Math.sin(pitch), Math.cos(y) * cp);
    const wantD = g.photoOn ? (g.selfie ? 1.35 : .12) : (driving ? (port ? 8.6 : 6.6) + cv * .05 : indoor ? 2.75 : port ? 4.6 : 4.1) * zoom, near = sp.around(pos.x, pos.z), hit = L.rayBoxes(tgt, D0, wantD, near); camD += (Math.min(wantD, hit) - camD) * (hit < camD ? 1 : 1 - Math.exp(-dt * 5)); cam.position.copy(tgt).addScaledVector(D0, camD); const fl = floorY(cam.position.x, cam.position.z, pos.y) + .15; if (cam.position.y < fl) cam.position.y = fl; cam.lookAt(tgt.x, tgt.y + .05, tgt.z); const s = L.clamp(camD - .9, 0, 1) * (g.photoOn || driving ? 0 : .28); cam.translateX(s); if (g.shake > 0) { g.shake -= dt; cam.position.y += Math.sin(now / 14) * g.shake * .3; } if (camD < .7 && !g.photoOn) me.root.visible = false; cam.fov = (port ? 68 : 55) + (indoor ? 6 : 0) + cv * .32;
  }
  cam.updateProjectionMatrix(); const L2 = env.update(dt, g.t, g.w, cam.position, g.isIndoors(cam.position) && g.mode !== 'title', sp.lamps); if (g.sites.some(s => s.inside(cam.position))) { env.hemi.intensity = Math.max(1.1, env.hemi.intensity * 1.5); scene.environmentIntensity = .5; } ctx.haloMat.opacity = L2.night * .85; cityU.night.value = L2.night; M.marketSign.emissiveIntensity = M.cafeSign.emissiveIntensity = L2.night * .55; ctx.bulbMat.emissiveIntensity = g.home.lights ? 2.2 : 0; M.ceilLamp.emissiveIntensity = g.home.lights ? 1.4 : .1; ctx.drawTV(dt); renderer.toneMappingExposure += ((indoor ? 1.12 : 1.04 + L2.night * .3) - renderer.toneMappingExposure) * Math.min(1, dt * 3);
  // --- interface ---
  if (g.playing) { ui.hud(g.t, g.w, p, L.basketTotal(g.basket, g.town)); if (!g.photoOn) ui.prompts(prompts()); if (g.way?.peer) { const o = net.others.get(g.way.peer); if (o) { g.way.x = o.x; g.way.z = o.z; } else g.way = null; } { const wk = !g.way && !quests.now ? g.sites.map(s => s.way()).find(Boolean) : null; if (wk) { const dx = wk.x - pos.x, dz = wk.z - pos.z; ui.way({ name: wk.name }, -(Math.atan2(dx, dz) - yaw - Math.PI), Math.hypot(dx, dz)); } g.wk = wk; }
    if (g.way) { const dx = g.way.x - pos.x, dz = g.way.z - pos.z, d = Math.hypot(dx, dz); if (d < (driving ? 9 : 2.4) && !g.way.quest) { ui.way(null); g.way = null; } else ui.way({ name: g.way.quest ? 'Job' : g.way.name }, -(Math.atan2(dx, dz) - yaw - Math.PI), d); } else if (!g.wk) ui.way(null); beacon.visible = !!(g.way || g.wk) && !g.photoOn; if (g.wk) { beacon.position.set(g.wk.x, (g.wk.y || 0) + 2.35 + Math.sin(now / 300) * .1, g.wk.z); beacon.rotation.y = now / 600; } marks(now); if ((g.radT = (g.radT || 0) + dt) > .1) { g.radT = 0; g.venues.lit(now); ui.radar(yaw); g.voice.update(pos, !g.p.settings.sound); } document.body.classList.toggle('driving', driving); ui.drive(driving ? Math.abs(streets.car?.v ?? 0) * 3.6 : null, streets.stars, quests.status() || (g.sites.map(s => s.status()).filter(Boolean).map(say => ({ say, left: null }))[0] ?? null)); const zn = districtAt(pos.x, pos.z); if (zn !== g.zone) { if (g.zone) ui.big(DISTRICTS[zn], '', 1); g.zone = zn; } if (g.way) { beacon.position.set(g.way.x, 2.5 + Math.sin(now / 300) * .15 + terrain(g.way.x, g.way.z), g.way.z); beacon.rotation.y = now / 600; } if (tags.has(me)) { tag(me, ''); drawTag(me, pos.x, pos.y + 1.95, pos.z, !g.photoOn); } audio.ambience(dt, { wind: g.w.wind, rain: g.w.rain, sea: L.clamp((pos.z + 8) / 55, .04, 1), indoors: indoor, night: L2.night > .6, sizzle: g.sound === 'sizzle', water: g.sound === 'water', city: 1, engine: g.mode === 'drive' ? Math.abs(streets.car.v) : null, siren: streets.stars ? streets.siren : null, music: (driving && g.p.settings.radio !== false) || (g.home.music && Math.hypot(pos.x + 2, pos.z + 13) < 16), musicVol: driving ? .7 : atHome() ? 1 : .22 }); }
  if (render) { if (g.quality === 'high' && composer) composer.render(dt); else renderer.render(scene, cam); if (g.shoot) { g.shoot = false; const c = document.createElement('canvas'), W = 480, H = Math.round(W * canvas.height / canvas.width); c.width = W; c.height = H; c.getContext('2d').drawImage(canvas, 0, 0, W, H); g.album.unshift(c.toDataURL('image/jpeg', .8)); g.album.length = Math.min(8, g.album.length); try { localStorage.setItem('rye1337.album', JSON.stringify(g.album)); } catch { /* full: photos stay for this visit */ } sfx.shutter(); need({ joy: 3 }); g.photo(false); ui.toast('Saved to your album.'); } } frames++;
}
g.tick = tick;
const place = o => { o.position.set(0, -.08, .02); return o; }; const heldCache = {};
function setHeld(b, k) { if (b.heldKey === k) return; b.heldKey = k; if (!k) return b.hold(null); const make = { cup: () => place(cup(0x7a4a2a)), basket: () => { const q = new Builder(), c = new THREE.CylinderGeometry(.24, .19, .18, 4, 1, true); c.rotateY(Math.PI / 4); c.scale(1.15, 1, .8); q.geo('red', c, 0, -.38, .0).box('red', 0, -.47, 0, .34, .02, .24); q.geo('dark', new THREE.TorusGeometry(.16, .01, 6, 16, Math.PI), 0, -.29, 0); return q.group(); }, bag: () => { const q = new Builder(); q.box('oak', 0, -.52, 0, .28, .34, .15).box('leafDark', .06, -.2, 0, .06, .1, .05).box('fab_mustard', -.07, -.2, .01, .05, .12, .05); const o = q.group(); return o; }, parcel: () => { const q = new Builder(); q.box('oak', .2, -.04, .1, .36, .22, .28).box('trim', .2, -.038, .1, .05, .222, .284); return q.group(); } }[k]; b.hold(make ? make() : null); }

function loop() { let last = performance.now(); const f = now => { requestAnimationFrame(f); const raw = (now - last) / 1000; last = now; if (document.hidden) return; g.fps += (1 / Math.max(raw, .001) - g.fps) * .04; tick(Math.min(raw, .06)); if (g.playing && g.p.settings.quality === 'auto') { slowT = g.fps < 27 ? slowT + raw : 0; if (slowT > 5 && g.quality !== 'low') { slowT = -4; g.autoQ = g.quality === 'high' ? 'medium' : 'low'; g.setQuality(g.autoQ); } } }; requestAnimationFrame(f); }
addEventListener('pagehide', () => { if (g.playing) g.saveMe(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && g.playing) g.saveMe(); });

function enter(first) {
  g.p.own = Life.cleanOwn(g.p.own, Date.now()); g.p.car = Life.cleanCar(g.p.car); g.p.lan = Life.cleanLan(g.p.lan); { const old = g.p.work?.it?.n || 0, fresh = !g.p.it; g.p.it = cleanIT(g.p.it); if (fresh) g.p.it.pts = old; const nu = g.p.work?.nurse?.n || 0, f2 = !g.p.hos; g.p.hos = cleanHos(g.p.hos); if (f2) g.p.hos.pts = nu * 2; if (Date.now() - (g.p.savedAt || 0) > 1800000) g.p.hos.on = false; if (Date.now() - (g.p.savedAt || 0) > 1800000) g.p.it.on = false; } g.watchBuild ||= setInterval(async () => { if (!g.newBuild && await window.checkBuild?.()) { g.newBuild = true; ui.toast('A new version is ready. Refresh the page when you like.', 15000); } }, 300000); streets.setMine(g.p.car.kind, g.p.car.color);
  $('#title').style.opacity = 0; setTimeout(() => $('#title').hidden = true, 600); $('#hud').hidden = false; g.playing = true; g.mode = 'walk'; const q = g.p.pos; if (first || !q) Object.assign(pos, { x: -4.4, y: F, z: -13.4, r: .35 }); else Object.assign(pos, { x: L.clamp(+q[0] || 0, WORLD.x0, WORLD.x1), y: L.clamp(+q[1] || 0, -1, 120), z: L.clamp(+q[2] || 0, WORLD.z0, 70), r: +q[3] || 0 }); L.pushOut(pos, sp.near(pos.x, pos.z)); yaw = pos.r + Math.PI - (first ? .6 : 0); camD = 2.5; canvas.focus({ preventScroll: true }); if (first) { ui.toast('Welcome home to flat 1A.', 6000); setTimeout(() => ui.toast('The fridge is nearly empty. The market is downstairs and across the street.', 9000), 2500); g.setWay('Harvest Lane Market'); } g.saveMe();
}
async function boot() {
  if (Q.has('w')) g.debugW = Q.get('w'); const linked = net.connect().catch(() => {}); await build(); try { g.album = JSON.parse(localStorage.getItem('rye1337.album')) || []; } catch { /* no storage */ } if (!Array.isArray(g.album)) g.album = [];
  // Wait for saving to be ready, but never for the live room.
  await Promise.race([new Promise(r => { const i = setInterval(() => { if (net.db) { clearInterval(i); r(); } }, 60); }), linked, new Promise(r => setTimeout(r, 12000))]);
  const removed = () => { g.playing = false; ui.close(); $('#hud').hidden = $('#title').hidden = true; const f = $('#fade'); f.textContent = 'The admin of Aurelia Bay has removed you from the game.'; f.style.cssText = 'opacity:1;pointer-events:auto;z-index:20'; }; if (net.web) net.web.onRemoved = removed;
  const [m, h, s, c, tw] = await Promise.all(['me', 'home', 'shop', 'clock', 'town'].map(k => net.load(k).catch(() => null))); g.p = L.migrate(m, L.newPlayer()); useHome(h); if (s && Number.isFinite(s.day) && s.sold) g.shop = s; if (c && Number.isFinite(c.offset)) g.clock = c; g.t = L.gameTime(Date.now(), g.clock.offset); setTown(tw);
  net.watch('home', useHome); net.watch('town', setTown); net.watch('shop', d => g.shop = d); net.watch('clock', d => { if (Number.isFinite(d.offset)) g.clock = d; }); me = new Person(g.p.look); scene.add(me.root); g.me = me; g.applySettings(); if (net.web?.isFull()) setTimeout(() => ui.toast('That world already has four people, so you are playing alone here.', 9000), 1500); else if (net.web?.joined) $('#tag').textContent = 'You are invited to a shared home in Aurelia Bay.'; tick(.016); renderer.compile(scene, cam); $('#load').hidden = true; $('#play').hidden = false; const back = !!g.p.name; if (back) { $('#play').textContent = 'Continue as ' + g.p.name; $('#edit').hidden = false; $('#tag').textContent = 'Aurelia Bay kept your place.'; } if (net.web?.joined) $('#tag').textContent = 'You are invited to a shared home in Aurelia Bay.'; const web = net.web; if (web?.join) { $('#joinT').hidden = false; $('#joinT').onclick = () => ui.joinTown(); } if (web?.auth) { const s = $('#sign'); s.hidden = false; s.textContent = web.account ? 'Signed in' : 'Sign in'; s.onclick = () => ui.account(); if (web.recovery) ui.newPassword(); else if (web.failed) ui.sheet('Sign in', [el('p', { text: web.failed })]); web.notice().then(n => { if (n) { const e = $('#notice'); e.textContent = n; e.hidden = false; setTimeout(() => e.hidden = true, 20000); } }); } const make = () => { audio.start(); $('#title').style.opacity = 0; $('#title').style.pointerEvents = 'none'; dressUp(false); }; $('#play').onclick = () => { audio.start(); back ? enter(false) : make(); }; $('#edit').onclick = make; g.ready = true; if (net.web?.isRemoved()) removed(); if (!Q.has('still')) loop();
}
g.admin = { weather: k => { g.clock.weather = k; net.save('clock', g.clock, 50); }, hours: h => { g.clock.offset += h * 60; net.save('clock', g.clock, 50); }, money: n => { L.pay(g.p, n, 'Town hall', g.t); g.saveMe(); }, needs: () => { for (const k in g.p.needs) g.p.needs[k] = 100; } }; g.ctx = ctx; g.sp = sp; g.L = L; g.cam = cam; g.renderer = renderer; g.scene = scene; g.enter = enter; g.setView = (y, p, z = 1) => { yaw = y; pitch = p; zoom = z; }; g.keys = keys; g.env = () => env; g.npcs = () => npcs; g.remote = remote;
boot().catch(e => { console.error(e); $('#tag').textContent = 'The city could not load on this device. It needs WebGL 2. Try the latest Chrome or Edge.'; });
