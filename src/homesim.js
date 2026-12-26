// Home life as rules and data: household, television, songs, plants, pets, laundry, deliveries, guests, bills. No engine or page code.
import { hash, clamp, ITEMS, RECIPES, cleanName } from './logic.js';

export const MEALS = { breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner', snacks: 'Snacks', desserts: 'Desserts', drinks: 'Drinks', comfort: 'Comfort food' };
const CAT = { toast: 'breakfast', tehtarik: 'drinks', omelette: 'breakfast', friedrice: 'lunch', pasta: 'lunch', curry: 'dinner', prawnmee: 'lunch', bass: 'dinner' }, BY = { toast: 'toaster', tehtarik: 'kettle' };
export const mealOf = r => RECIPES[r].cat || CAT[r] || 'dinner', toolOf = r => RECIPES[r].by || BY[r] || 'stove';

// ---------- looks ----------
export const WALLS = { cream: ['Cream', 0xf6efe2], white: ['White', 0xffffff], teal: ['Bay teal', 0x7fb0ad], sage: ['Sage', 0xb9c9ac], rose: ['Rose', 0xe9c6bd], sand: ['Sand', 0xe3cfae], sky: ['Sky', 0xbfd8e4], clay: ['Clay', 0xcf8d70], slate: ['Slate', 0x74828a], night: ['Night blue', 0x3c4a63], lilac: ['Lilac', 0xcfc3de] };
export const FLOORS = { oak: 'Oak boards', walnut: 'Dark walnut', shopTile: 'Pale tile', fab_linen: 'Cream carpet', fab_slate: 'Grey carpet', stone: 'Stone' };
export const CURTAINS = { linen: ['Linen', 0xe9e1d2], coral: ['Coral', 0xd9654a], teal: ['Teal', 0x2f6d75], mustard: ['Mustard', 0xd6a03c], navy: ['Navy', 0x2f3d55], white: ['White', 0xffffff] };
export const TINTS = [['Warm', 0xffdfb8], ['Neutral', 0xfff6ea], ['Cool', 0xdfeaff], ['Sunset', 0xff9a5a], ['Party pink', 0xff7fb4], ['Ocean', 0x6fc4ff]];
// [walls, feature wall, floor, curtains, light tint, sofa colour, bed colour]
export const STYLES = { minimal: ['Modern minimalist', 'white', 'white', 'oak', 'white', 1, 3, 0], luxury: ['Luxury contemporary', 'cream', 'night', 'walnut', 'navy', 0, 4, 4], scandi: ['Scandinavian', 'white', 'sky', 'oak', 'linen', 1, 3, 0], industrial: ['Industrial', 'slate', 'clay', 'stone', 'navy', 0, 4, 4], cosy: ['Cosy', 'sand', 'rose', 'fab_linen', 'coral', 0, 1, 1], traditional: ['Traditional', 'cream', 'clay', 'walnut', 'mustard', 0, 2, 3], tropical: ['Tropical', 'sage', 'teal', 'oak', 'teal', 1, 0, 2], future: ['Futuristic', 'slate', 'lilac', 'shopTile', 'white', 5, 4, 4] };

// ---------- the shared part of a home ----------
export const ROOMS = { living: 'Living room', kitchen: 'Kitchen', bed: 'Bedroom', bath: 'Bathroom', hall: 'Hallway', games: 'Games room', room2: 'Second bedroom', utility: 'Laundry', balcony: 'Balcony' };
export const newLife = () => ({ house: { owner: null, name: '', mates: {}, deco: true }, style: { wall: 'cream', wall2: 'teal', floor: 'oak', curtain: 'linen', art: 0 }, extra: [], off: {}, rooms: Object.fromEntries(Object.keys(ROOMS).map(r => [r, [1, 1, 0]])), curtain: 0, ac: 0, lock: false, watch: { ch: 0, film: -1, t0: 0, vol: .6, screen: 0 }, music: { list: [], t0: 0, vol: .6 }, dirty: 0, trash: 0, basket: 1, wash: { st: 'idle', at: 0 }, plants: {}, pets: [], orders: [], locker: [], guests: [], party: null, store: {}, bills: { on: 'off', from: 0, use: 0, due: 0 }, fund: 0, note: '' });
const num = (v, a, b, d) => Number.isFinite(v) ? clamp(v, a, b) : d, obj = o => o && typeof o === 'object' && !Array.isArray(o) ? o : {}, bagOf = o => { const r = {}; for (const [k, n] of Object.entries(obj(o))) if (ITEMS[k] && n > 0) r[k] = Math.min(999, Math.floor(n)); return r; };
/** Whatever was saved, this returns something the game can use. */
export function cleanLife(o) {
  const d = newLife(), s = obj(o); for (const k in d) if (s[k] !== undefined && s[k] !== null && typeof s[k] === typeof d[k] && Array.isArray(s[k]) === Array.isArray(d[k])) d[k] = d[k] && typeof d[k] === 'object' && !Array.isArray(d[k]) ? { ...newLife()[k], ...s[k] } : s[k];
  if (typeof d.house.owner !== 'string') d.house.owner = null; { const m = {}; for (const [k, n] of Object.entries(obj(d.house.mates)).slice(0, 4)) if (/^[a-z0-9]{6,20}$/.test(k)) m[k] = cleanName(n); d.house.mates = m; } d.house.name = cleanName(d.house.name) === 'Resident' ? '' : cleanName(d.house.name); d.house.deco = d.house.deco !== false;
  if (!WALLS[d.style.wall]) d.style.wall = 'cream'; if (!WALLS[d.style.wall2]) d.style.wall2 = 'teal'; if (!FLOORS[d.style.floor]) d.style.floor = 'oak'; if (!CURTAINS[d.style.curtain]) d.style.curtain = 'linen'; d.style.art = num(d.style.art, 0, 5, 0) | 0;
  { const r = {}; for (const k in ROOMS) { const q = Array.isArray(s.rooms?.[k]) ? s.rooms[k] : [1, 1, 0]; r[k] = [q[0] ? 1 : 0, num(q[1], .15, 1, 1), num(q[2], 0, TINTS.length - 1, 0) | 0]; } d.rooms = r; }
  d.extra = d.extra.filter(e => e && CATALOG[e.k] && /^e[a-z0-9]{1,10}$/.test(e.id) && [e.x, e.z].every(Number.isFinite)).slice(0, 40); d.watch = { ch: num(d.watch.ch, 0, CHANNELS.length - 1, 0) | 0, film: num(d.watch.film, -1, FILMS.length - 1, -1) | 0, t0: num(d.watch.t0, 0, 9e15, 0), vol: num(d.watch.vol, 0, 1, .6), screen: d.watch.screen ? 1 : 0 };
  d.music = { list: (Array.isArray(d.music.list) ? d.music.list : []).filter(i => SONGS[i]).slice(0, 12), t0: num(d.music.t0, 0, 9e15, 0), vol: num(d.music.vol, 0, 1, .6) }; for (const k of ['dirty', 'trash', 'basket']) d[k] = num(d[k], 0, 9, 0) | 0; if (!WASH[d.wash.st]) d.wash = { st: 'idle', at: 0 }; d.curtain = num(d.curtain, 0, 1, 0); d.ac = num(d.ac, 0, 28, 0) | 0; d.fund = Math.floor(num(d.fund, 0, 1e7, 0)); d.store = bagOf(d.store);
  { const p = {}; for (const k in POTS) { const q = d.plants[k]; if (q && SEEDS[q.k] && Number.isFinite(q.at)) p[k] = { k: q.k, at: q.at, g: num(q.g, 0, 1, 0), w: num(q.w, 0, 9e15, 0), f: q.f ? 1 : 0 }; } d.plants = p; }
  d.pets = d.pets.map(cleanPet).filter(Boolean).slice(0, 2); d.orders = d.orders.filter(q => q && Number.isFinite(q.at) && Array.isArray(q.lines) && typeof q.id === 'string').slice(-6); d.locker = d.locker.filter(q => q && Array.isArray(q.lines)).slice(-12); d.guests = d.guests.filter(q => q && typeof q.n === 'string' && Number.isFinite(q.t)).slice(-4); if (!['off', 'light', 'full'].includes(d.bills.on)) d.bills.on = 'off'; for (const k of ['from', 'use', 'due']) d.bills[k] = num(d.bills[k], 0, 1e9, 0); d.note = String(d.note).slice(0, 400); return d;
}
export const roleOf = (house, hid) => !house.owner ? 'none' : house.owner === hid ? 'owner' : house.mates[hid] ? 'mate' : 'guest';
export const mayDecorate = (house, hid) => { const r = roleOf(house, hid); return r !== 'guest' && (r !== 'mate' || house.deco); };

// ---------- furniture shop. kind → [name, price, group] ; shapes are in homewing.js ----------
export const CATALOG = { armchair: ['Armchair', 140, 'Seats'], beanbag: ['Bean bag', 60, 'Seats'], gamechair: ['Gaming chair', 180, 'Seats'], bench2: ['Oak bench', 90, 'Seats'], cinema: ['Cinema double seat', 320, 'Seats'], sofa2: ['Second sofa', 380, 'Seats'], rug1: ['Round rug', 70, 'Decoration'], cactus: ['Cactus', 25, 'Decoration'], fern: ['Tall fern', 45, 'Decoration'], vase: ['Big vase', 55, 'Decoration'], globe: ['Globe', 80, 'Decoration'], easel: ['Painting on an easel', 110, 'Decoration'], aquarium: ['Aquarium', 260, 'Decoration'], xmas: ['Christmas tree', 95, 'Decoration'], arc: ['Arc lamp', 120, 'Lights'], lantern: ['Paper lantern', 40, 'Lights'], neon: ['Neon stand', 90, 'Lights'], speaker: ['Tall speaker', 160, 'Technology'], arcade: ['Arcade machine', 650, 'Technology'], treadmill: ['Treadmill', 420, 'Technology'], cabinet: ['Low cabinet', 170, 'Storage'], bookcase: ['Second bookcase', 190, 'Storage'], coffee2: ['Side table', 65, 'Storage'], cattree: ['Cat tree', 85, 'Pets'], petbed: ['Pet bed', 35, 'Pets'] };
export const sellPrice = k => Math.floor(CATALOG[k][1] * .6);

// ---------- television ----------
export const CHANNELS = [['Bay News', 'news'], ['Wok With Me', 'cook'], ['Wild Coast', 'nature'], ['Bay Sport', 'sport'], ['Kopi Cartoons', 'cartoon'], ['Night Sky', 'space'], ['Harbour Live', 'harbour'], ['Radio Pictures', 'waves']];
// Films: original little stories told in scenes. [seconds, picture, words]
export const FILMS = [
  { name: 'Two Lights', about: 'A lighthouse keeper answers a signal nobody else can see.', scenes: [[9, 'title', 'Two Lights'], [11, 'sea-night', 'For forty years, Idris lit the lamp at dusk.'], [11, 'sea-light', 'Then one night, far out, somebody lit one back.'], [11, 'boat-night', 'He rowed until the shore was only a sound.'], [11, 'boat-fog', '"Who are you?" he called into the fog.'], [12, 'boat-light', '"I was about to ask you," said the light.'], [12, 'sea-dawn', 'By morning there were two keepers, and one thermos.'], [8, 'end', 'The end']] },
  { name: 'The Last Kopi', about: 'A tiny coffee stall and a very tall city.', scenes: [[9, 'title', 'The Last Kopi'], [11, 'city-day', 'They built the towers around her, one by one.'], [11, 'stall', 'Auntie Rose kept the stall. Same cups, same corner.'], [11, 'stall-rain', 'On the last day it rained, so everybody stopped.'], [12, 'stall-crowd', 'They stood under one umbrella and did not hurry.'], [12, 'city-night', 'The builders looked at the plans, and moved a line.'], [8, 'end', 'The end']] },
  { name: 'Robot in the Rain', about: 'A garden robot learns what the watering can is for.', scenes: [[9, 'title', 'Robot in the Rain'], [11, 'garden', 'Unit 9 watered the garden at six each day.'], [11, 'robot-rain', 'On the seventh day the sky did it for him.'], [12, 'robot-sit', 'He did not know what to do with a free hour.'], [12, 'robot-flower', 'So he sat with the flower, and asked how it was.'], [11, 'garden-sun', 'The next day he was late. The garden did not mind.'], [8, 'end', 'The end']] },
  { name: 'Night Train', about: 'One empty seat, one suitcase, no stops.', scenes: [[9, 'title', 'Night Train'], [11, 'train', 'The 23:10 was always empty except for them.'], [12, 'train-in', 'She read. He pretended to. Eleven winters.'], [12, 'train-dark', 'One night the lights went out in the long tunnel.'], [12, 'train-in', '"I never read a word of it," he said in the dark.'], [11, 'train-dawn', '"I know," she said. "You hold it upside down."'], [8, 'end', 'The end']] },
];
export const filmLength = i => FILMS[i].scenes.reduce((a, s) => a + s[0], 0);
/** What is on the screen now. t0 is when it was switched on, so everybody sees the same moment. */
export function onAir(w, now) { const sec = Math.max(0, (now - w.t0) / 1000); if (w.film >= 0) { let s = sec; for (const [i, q] of FILMS[w.film].scenes.entries()) { if (s < q[0]) return { film: w.film, scene: i, pic: q[1], words: q[2], k: s / q[0], sec }; s -= q[0]; } return { film: w.film, over: true, pic: 'end', words: 'The end', k: 1, sec }; } return { film: -1, pic: CHANNELS[w.ch][1], words: CHANNELS[w.ch][0], k: 0, sec: now / 1000 }; }

// ---------- songs: written as numbers, played by audio.js ----------
export const SONGS = [['Harbour Lights', 78, [0, 5, 9, 7], 0, 11], ['Rain on Casuarina', 66, [9, 5, 0, 7], 1, 23], ['Kopi at Six', 104, [0, 9, 5, 7], 2, 37], ['Night Drive', 112, [9, 9, 5, 7], 3, 41], ['Monsoon Dance', 126, [0, 7, 9, 5], 3, 59], ['Sleepy Cat', 58, [5, 0, 7, 0], 1, 67], ['Market Morning', 96, [0, 5, 7, 5], 2, 71], ['Two Lights Theme', 72, [9, 7, 5, 4], 0, 83]].map(([name, bpm, chords, mood, seed]) => ({ name, bpm, chords, mood, seed }));
export const SONG_SEC = 80;
export function nowPlaying(m, now) { const L = m.list.length ? m.list : [0, 1, 2, 5, 6, 7], s = Math.max(0, (now - m.t0) / 1000), n = Math.floor(s / SONG_SEC); return { i: L[n % L.length], at: s % SONG_SEC, n: n % L.length, of: L.length }; }

// ---------- laundry ----------
export const WASH = { idle: 'Empty', wash: 'Washing', wet: 'Washed, still wet', dry: 'Drying', done: 'Dry and warm' }, WASH_MS = 75000;
export function washState(w, now) { if (w.st === 'wash' && now - w.at > WASH_MS) return 'wet'; if (w.st === 'dry' && now - w.at > WASH_MS) return 'done'; return w.st; }

// ---------- plants. They wait for you: a dry plant pauses, it never dies ----------
export const SEEDS = { herbs: ['Herbs', 2, 40, 'herbs', 3], chilli: ['Chilli', 3, 80, 'chilli', 4], tomato: ['Tomato', 3, 100, 'tomato', 4], spinach: ['Spinach', 2, 60, 'spinach', 3], cucumber: ['Cucumber', 3, 120, 'cucumber', 3], lime: ['Lime tree', 6, 200, 'lime', 5], flower: ['Flowers', 4, 90, null, 0], sunflower: ['Sunflower', 4, 140, null, 0] }; // name, price, real minutes of growing, crop, how many
export const POTS = { b0: 'Balcony pot 1', b1: 'Balcony pot 2', b2: 'Balcony pot 3', g0: 'Garden bed 1', g1: 'Garden bed 2', g2: 'Garden bed 3', g3: 'Garden bed 4', g4: 'Garden bed 5', g5: 'Garden bed 6' };
export const WET_MS = 40 * 60000; // one watering lasts one game day
/** Growth now, 0 to 1. Only time spent watered counts. */
export function grown(q, now) { const need = SEEDS[q.k][2] * 60000 * (q.f ? .65 : 1), wet = clamp(Math.min(now, q.w + WET_MS) - Math.max(q.at, q.w), 0, WET_MS); return clamp(q.g + wet / need, 0, 1); }
export const isDry = (q, now) => now > q.w + WET_MS;
export function water(q, now) { q.g = grown(q, now); q.at = q.w = now; }
export const plant = (k, now) => ({ k, at: now, g: 0, w: now, f: 0 });

// ---------- pets ----------
export const TRAITS = { cuddly: 'cuddly', bold: 'bold', sleepy: 'sleepy', clever: 'clever', greedy: 'greedy' }, COATS = { cat: [0xd98a3c, 0x3a3a3e, 0xe9e2d4, 0x8d8a86], dog: [0xc08a50, 0x4a3426, 0xefe6d6, 0x6b6f74] }, TRICKS = ['Sit', 'Give a paw', 'Spin', 'Roll over', 'Fetch'];
export const newPet = (kind, name, coat, now, r = Math.random) => ({ kind, name: cleanName(name), coat, trait: Object.keys(TRAITS)[Math.floor(r() * 5)], food: 80, water: 80, joy: 70, clean: 80, bond: 0, skill: 0, seen: now, vet: 0, born: now });
export function cleanPet(p) { if (!p || !COATS[p.kind]) return null; const d = newPet(p.kind, p.name, 0, 0, () => 0); for (const k of ['food', 'water', 'joy', 'clean']) d[k] = num(p[k], 0, 100, 70); for (const k of ['bond', 'skill']) d[k] = num(p[k], 0, 100, 0); d.coat = num(p.coat, 0, 3, 0) | 0; d.trait = TRAITS[p.trait] ? p.trait : 'cuddly'; for (const k of ['seen', 'vet', 'born']) d[k] = num(p[k], 0, 9e15, 0); return d; }
/** Needs sink slowly while time passes, never below a level where the pet is only grumpy. */
export function petNow(p, now) { const h = clamp((now - p.seen) / 3600000, 0, 48), o = { ...p }; o.food = Math.max(15, p.food - h * (p.trait === 'greedy' ? 16 : 11)); o.water = Math.max(15, p.water - h * 13); o.joy = Math.max(20, p.joy - h * 8); o.clean = Math.max(25, p.clean - h * 3); o.seen = now; return o; }
export const petMood = p => p.food < 35 ? 'hungry' : p.water < 35 ? 'thirsty' : p.joy < 40 ? 'bored' : p.clean < 40 ? 'a bit scruffy' : p.bond > 60 ? 'devoted to you' : 'content';
/** Where the pet is: a new idea every 24 seconds, the same on every device. */
export function petPlan(p, now, spots) { const S = 24000, n = Math.floor(now / S), pick = q => { const h = hash(q * 17 + (p.born % 9973) + p.name.length), night = false; let s = spots[Math.floor(h * spots.length)]; if (hash(q * 5 + 2) < (p.trait === 'sleepy' ? .5 : .25)) s = spots.find(k => k.id === 'nap') || s; return s; }; const a = pick(n - 1), b = pick(n); return { from: a, to: b, t: (now - n * S) / 1000, act: b.act }; }
export const petAct = (p, what, now) => { const q = petNow(p, now), up = { feed: { food: 60, bond: 2 }, water: { water: 70, bond: 1 }, stroke: { joy: 12, bond: q.trait === 'cuddly' ? 4 : 2 }, play: { joy: 34, food: -4, bond: 3 }, brush: { clean: 60, bond: 2 }, train: { joy: 6, skill: q.trait === 'clever' ? 9 : 6, bond: 2, food: -3 }, walk: { joy: 40, bond: 4, food: -6 }, vet: { bond: 1 } }[what]; for (const k in up) q[k] = clamp(q[k] + up[k], 0, 100); if (what === 'vet') q.vet = now; return q; };
export const tricksOf = p => TRICKS.filter((_, i) => p.skill >= 15 + i * 18);

// ---------- deliveries ----------
export const RIDE = 45000, WAIT = 150000; // the courier rides, climbs the stairs, rings, waits, then uses the locker
export const orderCost = lines => lines.reduce((a, l) => a + l.p * l.n, 0);
export function orderState(o, now) { const t = now - o.at; return t < 0 ? 'packing' : t < RIDE ? 'coming' : t < RIDE + WAIT ? 'door' : 'locker'; }
export const TAKEOUT = { satay: ['Satay set', 14, { food: 48, joy: 24 }], pizza: ['Two-topping pizza', 16, { food: 60, joy: 26 }], thali: ['Banana leaf set', 15, { food: 62, joy: 26 }], ramen: ['Ramen bowl', 17, { food: 58, joy: 26 }], cake: ['Celebration cake', 24, { food: 30, joy: 40 }] };
export const GOODS = { detergent: ['Detergent', 5], fert: ['Plant food', 6], petfood: ['Pet food, ten meals', 9], toy: ['Pet toy', 7], candle: ['Scented candle', 8], frame: ['Picture frame', 10] };

// ---------- guests ----------
export const VISIT_MS = 4 * 60000, COME = 30000;
export const PARTIES = { tea: ['Tea and a chat', 0], dinner: ['Dinner together', 0], movie: ['Film night', 0], birthday: ['Birthday party', 18], games: ['Games night', 6] };
export function guestState(q, now) { const t = now - q.t; return t < 0 ? 'later' : t < COME ? 'coming' : t < COME + VISIT_MS ? 'here' : t < COME * 2 + VISIT_MS ? 'leaving' : 'gone'; }
export const willCome = (bond, hour, home) => home ? 'They are resting now. Try later.' : hour < 7 || hour > 22 ? 'It is a bit late for visitors.' : !bond ? 'You have not met yet. Say hello in the street first.' : null;

// ---------- money ----------
export const WEEK_MS = 7 * 40 * 60000, RATES = { light: { rent: 0, net: 6, kwh: 1 }, full: { rent: 45, net: 12, kwh: 2 } };
/** use counts simple units: lights, screens, cooling, hot water. */
export function bill(b, now) { const r = RATES[b.on]; if (!r || now - b.from < WEEK_MS) return null; const power = Math.round(Math.min(60, b.use) * r.kwh * .3); return { rent: r.rent, net: r.net, power, sum: r.rent + r.net + power }; }

// ---------- day ideas. Never required ----------
export const ROUTINES = { morning: ['A slow morning', [['up', 'Get out of bed'], ['wash', 'Brush your teeth'], ['shower', 'Shower'], ['dress', 'Get dressed'], ['cook', 'Make breakfast'], ['eat', 'Eat it']]], evening: ['An evening in', [['home', 'Come home'], ['shower', 'Shower'], ['cook', 'Cook dinner'], ['eat', 'Eat'], ['tv', 'Watch something'], ['game', 'Play a game']]] };
export const MODES = { morning: ['Morning', 'Curtains open, bright light, music'], relax: ['Relax', 'Half light, slow songs'], movie: ['Film', 'Dark room, curtains closed, television on'], sleep: ['Sleep', 'Everything off, door locked'], away: ['Away', 'All off, door locked, camera on'] };
export function applyMode(home, k, now) { const L = home.life, all = (on, b, t) => { for (const r in ROOMS) L.rooms[r] = [on, b, t]; }; if (k === 'morning') { all(1, 1, 1); L.curtain = 0; home.lights = true; home.tv = false; home.music = true; L.music = { ...L.music, list: [2, 6], t0: now }; L.lock = false; } if (k === 'relax') { all(1, .45, 0); L.curtain = .5; home.lights = true; home.tv = false; home.music = true; L.music = { ...L.music, list: [1, 5, 0], t0: now }; } if (k === 'movie') { all(0, 1, 0); L.rooms.living = [1, .15, 3]; L.rooms.hall = [1, .3, 0]; L.curtain = 1; home.lights = true; home.music = false; home.tv = true; if (L.watch.film < 0) L.watch = { ...L.watch, film: 0, t0: now }; } if (k === 'sleep' || k === 'away') { all(0, 1, 0); L.curtain = 1; home.lights = false; home.tv = home.music = false; L.lock = true; } return home; }
