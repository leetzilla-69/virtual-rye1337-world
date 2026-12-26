// The sea as rules and data: the shape of the seabed, islands, boats, fish. No drawing here, so it can be tested.
import { hash, clamp } from './logic.js';

export const SEA = -.22, SWIM = 1.18, SEA_Z = 720; // water level, depth at which your feet leave the ground, southern edge of the world
const sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
/** x, z, shore radius, hill height, wobble. bay: a round bite taken out of the island, which makes a hidden cove. */
export const ISLANDS = [
  { id: 'cay', name: 'Coral Cay', x: -150, z: 330, r: 62, h: 7, p: 1.1, dock: -1.57, about: 'A small resort: huts, hammocks and a bar on the sand.' },
  { id: 'palm', name: 'Palm Island', x: 215, z: 405, r: 86, h: 21, p: 2.6, dock: -1.57, pool: [215, 366, 3.2], about: 'A green hill with a waterfall and a long empty beach.' },
  { id: 'cove', name: 'Hidden Cove', x: 565, z: 520, r: 96, h: 25, p: 4.2, dock: 3.14, bay: [565, 606, 44], about: 'From the city it looks like bare rock. Go round the back.' },
  { id: 'rock', name: 'Lantern Rock', x: -430, z: 440, r: 40, h: 9, p: .4, dock: -1.57, about: 'The old lighthouse that still answers.' }];
export const shoreR = (i, a) => i.r * (1 + .09 * Math.sin(3 * a + i.p) + .05 * Math.sin(5 * a + i.p * 2.3));
/** The landing stage of an island: from the sand to deep water. */
export const dockOf = i => { const c = Math.cos(i.dock), s = Math.sin(i.dock), R = shoreR(i, i.dock), at = (m, side = 0) => [i.x + c * (R + m) - s * side, i.z + s * (R + m) + c * side]; return { at, a: at(-4), b: at(24), r: Math.atan2(c, s) }; };
/** Metres inside an island's shoreline: positive on land. */
export const inland = (i, x, z) => { const dx = x - i.x, dz = z - i.z, m = shoreR(i, Math.atan2(dz, dx)) - Math.hypot(dx, dz); return i.bay ? Math.min(m, Math.hypot(x - i.bay[0], z - i.bay[1]) - i.bay[2]) : m; };
/** Ground height south of the promenade: beach, seabed and islands. */
export function seabed(x, z) {
  let y = z < 66 ? -(z - 46.2) * .055 : -1.09 - sm(66, 190, z) * 11 - sm(190, 430, z) * 12; if (z > 70) y += (Math.sin(x * .05 + z * .03) + Math.sin(x * .021 - z * .043)) * .55 * sm(70, 130, z);
  for (const i of ISLANDS) { if (Math.abs(x - i.x) > i.r + 215 || Math.abs(z - i.z) > i.r + 215) continue; const m = inland(i, x, z), s = m > 0 ? Math.min(m * .07, 1) + i.h * sm(.22, .95, m / i.r) * (1 + .1 * Math.sin(x * .13) * Math.cos(z * .11)) : m > -8 ? m * .06 : -.48 + (m + 8) * .13; const v = i.pool ? s + (i.pool[2] - s) * (1 - sm(7, z > i.pool[1] ? 9.5 : 15, Math.hypot(x - i.pool[0], z - i.pool[1]))) : s; if (v > y) y = v; }
  return Math.min(y, z < 46.2 ? 0 : 60);
}
export const depthAt = (x, z) => SEA - seabed(x, z);
export const wave = (x, z, t, wind = .3) => (.05 + wind * .16) * (Math.sin(x * .09 + t * 1.1) + .6 * Math.sin(z * .13 - t * 1.5 + x * .04));

/** Places worth finding, with a radius. */
export const REEFS = [{ id: 'garden', name: 'Garden Reef', x: 112, z: 128, r: 26 }, { id: 'cayreef', name: 'Cay Reef', x: -150, z: 434, r: 28 }, { id: 'dropoff', name: 'Palm Drop-off', x: 346, z: 446, r: 26 }, { id: 'coveReef', name: 'Cove Gardens', x: 582, z: 662, r: 22 }];
export const KELP = [{ x: 408, z: 178, r: 30 }, { x: -330, z: 330, r: 24 }];
export const MARKS = { garden: ['Garden Reef', 112, 128, 26], cayreef: ['Cay Reef', -150, 434, 28], dropoff: ['Palm Drop-off', 346, 446, 26], coveReef: ['Cove Gardens', 582, 662, 22], kelp: ['The kelp forest', 408, 178, 26], wreck: ['Wreck of the Kasturi', 60, 300, 16], arch: ['The stone arch', -290, 250, 14], listener: ['The Listener', 455, 330, 12], cave: ['The blue cave', 690, 462, 12] };

// ---------- life under water ----------
/** name, where, metres below the surface, colours, length, how many swim together, a line about it */
export const LIFE = {
  clown: ['Clownfish', 'reef', .9, 0xf2762e, .16, 9, 'Lives among stinging arms and does not mind.'], tang: ['Blue tang', 'reef', .75, 0x2f6fd8, .24, 14, 'Bright blue by day, paler asleep.'], yellow: ['Yellow butterflyfish', 'reef', .6, 0xf5d23a, .2, 12, 'Usually in pairs, for life.'], parrot: ['Parrotfish', 'reef', .7, 0x35b8a2, .42, 5, 'Eats coral, leaves sand. Beaches owe it a lot.'], angel: ['Emperor angelfish', 'reef', .85, 0x3a4fb8, .3, 4, 'Wears a different coat when young.'],
  sergeant: ['Sergeant major', 'pier', .4, 0xd9e07a, .16, 22, 'Five stripes, very serious about them.'], sardines: ['Sardines', 'open', .35, 0xb8ccd6, .16, 48, 'They turn like one animal.'], barra: ['Barracuda', 'wreck', .6, 0x9aa8ae, .9, 7, 'Looks fierce. Mostly just curious.'], batfish: ['Batfish', 'wreck', .55, 0xc9b58a, .42, 9, 'Follows divers around like a puppy.'], garibaldi: ['Kelp perch', 'kelp', .55, 0xe8853a, .22, 12, 'Hides in plain sight.'],
  turtle: ['Green turtle', 'big', .5, 0x6f8a4a, 1.1, 2, 'Older than most boats here.'], ray: ['Eagle ray', 'big', .7, 0x4a5a72, 1.5, 3, 'Flies.'], dolphin: ['Dolphin', 'big', .12, 0x7f8f9c, 2.1, 4, 'They come to look at you, not the other way round.'], shark: ['Reef shark', 'big', .8, 0x8b9298, 1.6, 2, 'Shy, and busy with somewhere else.'], jelly: ['Moon jellyfish', 'jelly', .45, 0xcfd8f2, .5, 12, 'No heart, no brain, no worries.'],
  octopus: ['Octopus', 'hide', 1, 0xb0563f, .5, 1, 'It saw you first.'], seahorse: ['Seahorse', 'hide', 1, 0xe0b040, .14, 1, 'Holds on with its tail when the current pulls.'], starfish: ['Starfish', 'hide', 1, 0xe4573d, .3, 1, 'Five arms and all the time in the world.'] };
export const HIDES = { octopus: [[118, 120], [66, 292]], seahorse: [[402, 184], [-326, 336]], starfish: [[98, 134], [-160, 428], [586, 656], [226, 300]] };
const HOME = { reef: REEFS.map(r => [r.x, r.z, r.r * .7]), pier: [[205, 104, 16], [58, 74, 8], [-150, 243, 8]], open: [[20, 170, 40], [-60, 230, 45], [300, 280, 50]], wreck: [[60, 300, 13]], kelp: KELP.map(k => [k.x, k.z, k.r * .6]), big: [[112, 140, 45], [-150, 400, 60], [330, 400, 55]], jelly: [[-20, 210, 30], [430, 260, 35]] };
/** Where school n of a kind is at time t (seconds). The same for everybody. */
export function schoolAt(kind, n, t) { const [, w, d, , len] = LIFE[kind], H = HOME[w][n % HOME[w].length], q = hash(n * 31 + kind.length * 7 + kind.charCodeAt(1)), sp = w === 'big' ? .05 : w === 'jelly' ? .008 : .09, a = t * sp * (q < .5 ? 1 : -1) + q * 6.28, r = H[2] * (.55 + .4 * Math.sin(t * sp * .7 + q * 9)), u = Math.cos(a) * r, v = Math.sin(a * 1.3) * r; let k = 1, x, z, dep; do { x = H[0] + u * k; z = H[1] + v * k; dep = depthAt(x, z); k *= .6; } while (dep < 1.4 && k > .05); return { x, z, y: SEA - clamp(dep * d + Math.sin(t * .21 + q * 5) * .5, Math.min(.35 + len * .2, dep * .5), Math.max(.3, dep - .35 - len * .2)) }; }
export const schoolsOf = kind => HOME[LIFE[kind][1]]?.length || 0;
/** Swimming gear: how deep, how long in seconds. Nobody is ever hurt: out of air simply means floating up. */
export const GEAR = { none: ['Just swimming', 5, 40], snorkel: ['Mask, snorkel and fins', 8, 75], scuba: ['Scuba set', 40, 900] };

// ---------- boats ----------
/** seats: [x, y, z, pose]. The first one steers. rent and price in A$. */
export const BOATS = {
  kayak: { name: 'Kayak', top: 3.6, acc: 2.2, turn: 1.25, w: .8, l: 4.2, draft: .25, rent: 0, price: 90, seats: [[0, .1, -.75, 'paddle'], [0, .1, .75, 'paddle']], sway: 1.3 },
  board: { name: 'Paddleboard', top: 2.6, acc: 1.6, turn: 1.3, w: .8, l: 3.2, draft: .2, rent: 0, price: 70, seats: [[0, .13, 0, 'standpaddle']], sway: 1.5 },
  dinghy: { name: 'Motorboat', top: 9, acc: 3.6, turn: .85, w: 1.7, l: 4.4, draft: .4, rent: 0, price: 420, motor: 1, seats: [[.35, .32, -1.45, 'helm'], [-.35, .3, -.35, 'sit'], [.35, .3, -.35, 'sit'], [0, .3, .7, 'sit']], sway: 1 },
  jetski: { name: 'Jet ski', top: 21, acc: 9, turn: 1.25, w: 1.1, l: 3, draft: .35, rent: 6, price: 900, motor: 1.5, seats: [[0, .52, -.1, 'ride2'], [0, .56, -.75, 'ride2']], sway: 1.2 },
  speed: { name: 'Speedboat', top: 26, acc: 7, turn: .75, w: 2.2, l: 6.6, draft: .55, rent: 12, price: 2600, motor: 1.3, seats: [[.48, .5, -.2, 'helm'], [-.48, .5, -.2, 'sit'], [-.5, .5, -1.7, 'sit'], [.5, .5, -1.7, 'sit']], sway: .9 },
  fisher: { name: 'Fishing boat', top: 11, acc: 2.6, turn: .55, w: 2.8, l: 8, draft: .8, rent: 8, price: 1900, motor: .8, seats: [[0, .75, .55, 'helmstand'], [-.8, .75, -1.9, 'sit'], [.8, .75, -1.9, 'sit'], [0, .75, -3, 'sit']], sway: .7 },
  sail: { name: 'Sailing boat', top: 8, acc: 1.5, turn: .6, w: 2.3, l: 7, draft: .8, rent: 8, price: 1500, sail: 1, seats: [[.5, .55, -2.2, 'helm'], [-.6, .55, -1.5, 'sit'], [.6, .55, -1, 'sit'], [-.6, .55, -.5, 'sit']], sway: 1.1 },
  yacht: { name: 'Yacht', top: 15, acc: 2.4, turn: .38, w: 4.4, l: 15, draft: 1.3, rent: 30, price: 9500, motor: .6, seats: [[.6, 2.72, 1.1, 'helmstand'], [-.7, 2.72, .2, 'sit'], [-1.1, 1.25, -5.1, 'sit'], [1.1, 1.25, -5.1, 'sit'], [-.6, 1.28, 4.6, 'lounge'], [.6, 1.28, 4.6, 'lounge']], sway: .45 } };
export const KINDS = Object.keys(BOATS);
/** How well a sailing boat catches the wind, by the angle between its course and where the wind blows to. */
export const catchWind = a => { a = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); return a > 2.45 ? .12 : a > 1.9 ? .7 : a > .8 ? 1 : .85; };
/** One step of a boat. gas -1..1, steer -1 left..1 right. Returns true when it touches the bottom. */
export function boatStep(b, gas, steer, dt, wind = { a: 0, s: .4 }) {
  const k = BOATS[b.k], drive = k.sail ? Math.max(0, gas) * catchWind(b.r - wind.a) * (.55 + wind.s * .6) : gas, top = k.sail ? k.top * catchWind(b.r - wind.a) * (.55 + wind.s * .6) : k.top; if (gas > 0) b.v += k.acc * drive * (1 - b.v / Math.max(.5, top)) * dt; else if (gas < 0) b.v = Math.max(-k.top * .22, b.v - k.acc * 1.1 * dt); if (!gas || b.v > top) b.v -= Math.sign(b.v) * Math.min(Math.abs(b.v), (.35 + Math.abs(b.v) * .28) * dt);
  b.s = (b.s || 0) + (steer - (b.s || 0)) * Math.min(1, dt * 3.5); const way = clamp(Math.abs(b.v) / (k.top * .28), k.motor ? .12 : .4, 1); b.r -= b.s * k.turn * way * (b.v < -.2 ? -1 : 1) * dt; const x = b.x + Math.sin(b.r) * b.v * dt, z = b.z + Math.cos(b.r) * b.v * dt;
  const nose = k.l * .42 * Math.sign(b.v || 1), deep = (x, z) => depthAt(x, z) > k.draft && z < SEA_Z && x > -1390 && x < 1450; if (deep(x, z) && deep(x + Math.sin(b.r) * nose, z + Math.cos(b.r) * nose)) { b.x = x; b.z = z; return false; } b.v *= Math.max(0, 1 - dt * 9); return true;
}
/** Places where hire boats lie: [kind, x, z, heading]. */
export const MOORINGS = [
  ['dinghy', 197.5, 72, -1.57], ['dinghy', 212.5, 72, 1.57], ['speed', 196.5, 84, -1.57], ['speed', 213.5, 84, 1.57], ['sail', 196.3, 96, -1.57], ['fisher', 214, 96, 1.57], ['sail', 213.7, 108, 1.57], ['yacht', 205, 133, 1.57], ['jetski', 199.6, 63, -1.57], ['jetski', 210.4, 63, 1.57],
  ['kayak', 176, 58.5, 0], ['kayak', 178, 58.5, 0], ['board', 180.4, 58.5, 0], ['board', 182, 58.5, 0], ['dinghy', 61.6, 66, 0], ['kayak', 14, 58.5, 0], ['board', 16.4, 58.5, 0],
  ...ISLANDS.flatMap(i => { const d = dockOf(i); return [['dinghy', ...d.at(21, 2.6), d.r], ['kayak', ...d.at(17, -2), d.r], ...(i.id === 'rock' ? [] : [[i.id === 'palm' ? 'speed' : 'jetski', ...d.at(21.5, -3.4), d.r]])]; })];

// ---------- fishing ----------
/** name, price per fish, size range in cm, where, [bait it likes], night only, odds */
export const FISH = {
  sardine: ['Sardine', 4, 14, 22, 'shore pier bay', 'bread worm', 0, 9], mullet: ['Mullet', 6, 22, 45, 'shore pier', 'bread', 0, 8], mackerel: ['Mackerel', 9, 24, 40, 'pier bay', 'shrimp lure', 0, 7], squid: ['Squid', 14, 18, 35, 'pier bay', 'shrimp lure', 1, 6], garfish: ['Garfish', 8, 30, 60, 'shore pier bay', 'bread worm', 0, 5], snapper: ['Red snapper', 22, 30, 62, 'pier bay deep', 'shrimp worm', 0, 4], pomfret: ['Silver pomfret', 20, 20, 40, 'bay', 'shrimp worm', 0, 4], bass: ['Sea bass', 30, 40, 85, 'shore bay', 'shrimp lure', 0, 3], ray: ['Stingray', 38, 50, 110, 'bay deep', 'shrimp', 1, 2], grouper: ['Grouper', 42, 45, 120, 'bay deep', 'shrimp', 0, 2.4], trevally: ['Giant trevally', 48, 50, 130, 'bay deep', 'lure', 0, 2], mahi: ['Mahi-mahi', 55, 60, 140, 'deep', 'lure shrimp', 0, 3], tuna: ['Yellowfin tuna', 75, 80, 160, 'deep', 'lure', 0, 2], sailfish: ['Sailfish', 120, 150, 280, 'deep', 'lure', 0, .7], boot: ['Old boot', 0, 28, 28, 'shore pier', 'worm bread', 0, .7], bottle: ['Bottle with a letter', 0, 30, 30, 'shore bay deep', 'worm bread shrimp lure', 0, .25] };
export const BAIT = { bread: ['Bread', 0], worm: ['Worms', 0], shrimp: ['Shrimp', 1], lure: ['Lure', 2] };
export const RODS = { basic: ['Bamboo rod', 0, 1], coast: ['Coast rod', 60, 1.25], deep: ['Deep-sea rod', 180, 1.6] };
export const waterKind = (x, z, boat) => { const d = depthAt(x, z); return d > 14 ? 'deep' : boat || d > 5 ? 'bay' : d > 1.6 ? 'pier' : 'shore'; };
/** What bites. cast 0..1 is how good the throw was. Returns an id. */
export function bite(where, bait, night, cast, r = Math.random) { const L = Object.entries(FISH).filter(([, f]) => f[4].split(' ').includes(where) && (!f[6] || night)).map(([id, f]) => [id, f[7] * (f[5].includes(bait) ? 2.2 : .5) * (f[1] > 25 ? .5 + cast : 1)]); let k = r() * L.reduce((s, q) => s + q[1], 0); for (const [id, w] of L) if ((k -= w) <= 0) return id; return L[0][0]; }
export function weigh(id, score, rod, r = Math.random) { const f = FISH[id], big = f[1] > 40 ? 1.25 / RODS[rod][2] : 1; if (f[1] && score < .28 * big) return null; const q = clamp(r() * .55 + score * .45, 0, 1); return { id, cm: Math.round(f[2] + (f[3] - f[2]) * q), price: Math.round(f[1] * (.7 + q * .7)) }; }
export const LETTERS = ['"If you find this, the sea is kinder than the post." No name.', '"To whoever rows out at night: keep the lamp low. They see it from the rock."', '"I left the ring where the bay turns its back on the city."', '"Tuesday. Caught nothing. Perfect."', '"The third light is not a light. Come and see."'];
export const cleanSea = s => { const o = s && typeof s === 'object' ? s : {}, set = (v, L) => Object.fromEntries(Object.entries(v && typeof v === 'object' ? v : {}).filter(([k, d]) => L[k] && Number.isFinite(d))); return { seen: set(o.seen, LIFE), marks: set(o.marks, MARKS), own: (Array.isArray(o.own) ? o.own : []).filter(k => BOATS[k]), rod: RODS[o.rod] ? o.rod : 'basic', rods: ['basic', ...(Array.isArray(o.rods) ? o.rods : []).filter(k => RODS[k] && k !== 'basic')], bait: BAIT[o.bait] ? o.bait : 'worm', gear: GEAR[o.gear] ? o.gear : 'none', cert: !!o.cert, letters: Number.isFinite(o.letters) ? o.letters : 0, isles: set(o.isles, Object.fromEntries(ISLANDS.map(i => [i.id, 1]))), boat: o.boat && BOATS[o.boat.k] && ['x', 'z', 'r'].every(q => Number.isFinite(o.boat[q])) ? { k: o.boat.k, x: o.boat.x, z: o.boat.z, r: o.boat.r, v: 0 } : null }; };
/** Is this boat beside a jetty or the shore? */
export const nearDock = b => { if (Math.abs(b.x - 205) < 20 && b.z < 140 || Math.abs(b.x - 58) < 9 && b.z < 78) return true; return ISLANDS.some(i => { const d = dockOf(i); return Math.hypot(b.x - d.b[0], b.z - d.b[1]) < 14 || Math.hypot(b.x - (d.a[0] + d.b[0]) / 2, b.z - (d.a[1] + d.b[1]) / 2) < 12; }); };
