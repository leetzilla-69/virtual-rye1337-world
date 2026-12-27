// Pure simulation rules. No DOM, no Three.js: everything here runs under `node --test`.

export const SAVE_VERSION = 1;
export const DAY_MIN = 1440;
export const REAL_MS_PER_GAME_MIN = 1667; // one game day = 40 real minutes
const EPOCH = Date.UTC(2026, 11, 25);

// ---------- time ----------
/** Absolute game minutes. Wall-clock based, so every client agrees without messages. */
export const gameTime = (nowMs, offsetMin = 0) => (nowMs - EPOCH) / REAL_MS_PER_GAME_MIN + 480 + offsetMin;
export const dayOf = t => Math.floor(t / DAY_MIN);
export const minuteOf = t => ((t % DAY_MIN) + DAY_MIN) % DAY_MIN;
export const clockText = t => {
  const m = Math.floor(minuteOf(t));
  return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
};
export const partOfDay = t => {
  const h = minuteOf(t) / 60;
  return h < 5 ? 'Night' : h < 12 ? 'Morning' : h < 17 ? 'Afternoon' : h < 20 ? 'Evening' : 'Night';
};
/** Minutes to skip so that the clock reads `wake` (07:00) next. */
export const sleepSkip = (t, wake = 420) => {
  const d = (wake - minuteOf(t) + DAY_MIN) % DAY_MIN;
  return d < 30 ? d + DAY_MIN : d;
};

// ---------- random, weather ----------
export const hash = n => { let x = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16; return (x >>> 0) / 4294967296; };
export const rng = seed => { let i = seed * 7919; return () => hash(i++); };

export const WEATHER = {
  clear:  { name: 'Clear',      cloud: .22, rain: 0,   fog: .0013, dim: 1,   wind: .3 },
  cloudy: { name: 'Cloudy',     cloud: .66, rain: 0,   fog: .0022, dim: .66, wind: .5 },
  fog:    { name: 'Fog',        cloud: .7,  rain: 0,   fog: .017,  dim: .55, wind: .1 },
  rain:   { name: 'Rain',       cloud: .88, rain: .5,  fog: .005, dim: .42, wind: .7 },
  storm:  { name: 'Thunderstorm', cloud: 1, rain: 1,   fog: .0095, dim: .26, wind: 1 },
};
const SLOT = 180; // weather changes at most every 3 game hours
export const weatherKey = slot => {
  const r = hash(slot * 31 + 5), h = (slot * 3) % 24;
  if (h < 9 && h >= 3 && r > .86) return 'fog';
  return r < .5 ? 'clear' : r < .74 ? 'cloudy' : r < .93 ? 'rain' : 'storm';
};
/** Blended weather at time t: the last 40 minutes of each slot ease into the next. */
export function weatherAt(t, force) {
  const slot = Math.floor(t / SLOT), a = WEATHER[force || weatherKey(slot)], b = WEATHER[force || weatherKey(slot + 1)];
  const k = Math.max(0, (t / SLOT - slot - 140 / SLOT) / (40 / SLOT));
  const m = p => a[p] + (b[p] - a[p]) * k;
  return { name: k > .5 ? b.name : a.name, cloud: m('cloud'), rain: m('rain'), fog: m('fog'), dim: m('dim'), wind: m('wind') };
}

// ---------- items ----------
const P = (name, price, sec, shape, color, eat) => ({ name, price, sec, shape, color, eat });
export const SECTIONS = { produce: 'Fresh produce', chilled: 'Chilled', counter: 'Meat and seafood', pantry: 'Rice, noodles and pantry', bakery: 'Bakery', drinks: 'Snacks and drinks' };
export const ITEMS = {
  tomato: P('Tomatoes', 3, 'produce', 'ball', 0xd8412f, 6), onion: P('Onions', 2, 'produce', 'ball', 0xb8763f), spinach: P('Spinach', 3, 'produce', 'ball', 0x3f7d3a),
  chilli: P('Chillies', 1, 'produce', 'ball', 0xc62020), lime: P('Limes', 2, 'produce', 'ball', 0x7fae33), mango: P('Mangoes', 4, 'produce', 'ball', 0xeea42b, 14), banana: P('Bananas', 2, 'produce', 'ball', 0xf0cf45, 12),
  milk: P('Milk', 4, 'chilled', 'carton', 0xe8f0f6), eggs: P('Eggs', 5, 'chilled', 'box', 0xd9c3a0), butter: P('Butter', 5, 'chilled', 'box', 0xf3d868), tofu: P('Tofu', 3, 'chilled', 'box', 0xf4efe2),
  chicken: P('Chicken', 9, 'counter', 'box', 0xf0b9a2), prawns: P('Prawns', 12, 'counter', 'box', 0xee8a68), fish: P('Sea bass', 11, 'counter', 'box', 0x9db4be),
  rice: P('Rice', 6, 'pantry', 'bag', 0xf2ead6), noodles: P('Noodles', 3, 'pantry', 'bag', 0xe2b63c), pasta: P('Pasta', 4, 'pantry', 'box', 0x2f64a8), coconut: P('Coconut milk', 3, 'pantry', 'can', 0xffffff),
  spices: P('Curry spices', 4, 'pantry', 'can', 0xc9571f), soy: P('Soy sauce', 3, 'pantry', 'bottle', 0x3a1f16),
  potato: P('Potatoes', 3, 'produce', 'ball', 0xc9a062), cucumber: P('Cucumber', 2, 'produce', 'ball', 0x5a8f3c, 6), herbs: P('Fresh herbs', 2, 'produce', 'ball', 0x4f8a3a),
  cheese: P('Cheese', 5, 'chilled', 'box', 0xf0c040, 10), beef: P('Beef', 11, 'counter', 'box', 0xb5403a), anchovy: P('Crispy anchovies', 3, 'counter', 'bag', 0xb08850), peanuts: P('Peanuts', 2, 'pantry', 'bag', 0xc48a50, 8),
  flour: P('Flour', 3, 'pantry', 'bag', 0xf4efe4), sugar: P('Palm sugar', 3, 'pantry', 'box', 0x9a5f2c), lentils: P('Lentils', 3, 'pantry', 'bag', 0xe0a040), coffee: P('Ground coffee', 6, 'drinks', 'bag', 0x4a2f20), icecream: P('Vanilla ice cream', 6, 'chilled', 'carton', 0xfbf1d8, 14),
  bread: P('Bread loaf', 4, 'bakery', 'bag', 0xc98a4b, 10), kaya: P('Kaya jam', 5, 'bakery', 'can', 0x7a9a4a), croissant: P('Croissant', 3, 'bakery', 'bag', 0xd99a4e, 16),
  tea: P('Black tea', 4, 'drinks', 'box', 0x8a2f24), juice: P('Orange juice', 4, 'drinks', 'carton', 0xf08a24, 6), chips: P('Prawn crackers', 3, 'drinks', 'bag', 0xe0483a, 10),
};
export const SHOP_STOCK = 8; // of each product, refilled every game morning

// Recipe steps drive both the animation and the hands-on interaction at the counter.
export const RECIPES = {
  toast:   { name: 'Kaya toast',            use: ['bread', 'kaya', 'butter'],             steps: ['cook'],                 food: 26, joy: 10, color: 0xb9783a, min: 8 },
  tehtarik:{ name: 'Teh tarik',             use: ['tea', 'milk'],                         steps: ['cook'],                 food: 8,  joy: 14, color: 0xb87a4c, min: 6 },
  omelette:{ name: 'Spinach omelette',      use: ['eggs', 'spinach', 'onion'],            steps: ['chop', 'cook'],         food: 38, joy: 10, color: 0xe9c04a, min: 14 },
  friedrice:{ name: 'Egg fried rice',       use: ['rice', 'eggs', 'onion', 'soy'],        steps: ['chop', 'cook'],         food: 55, joy: 14, color: 0xd9a860, min: 22 },
  pasta:   { name: 'Tomato pasta',          use: ['pasta', 'tomato', 'onion'],            steps: ['chop', 'cook'],         food: 52, joy: 14, color: 0xd4502c, min: 24 },
  curry:   { name: 'Coconut chicken curry', use: ['chicken', 'coconut', 'spices', 'rice'],steps: ['chop', 'cook', 'season'], food: 74, joy: 24, color: 0xc9782a, min: 40 },
  prawnmee:{ name: 'Prawn noodles',         use: ['noodles', 'prawns', 'chilli', 'soy'],  steps: ['chop', 'cook', 'season'], food: 68, joy: 24, color: 0xdb6a34, min: 30 },
  nasilemak:{ name: 'Nasi lemak',          use: ['rice', 'coconut', 'eggs', 'anchovy', 'peanuts', 'chilli'], steps: ['boil', 'chop', 'cook'], food: 72, joy: 30, color: 0xf3ecd8, min: 40, cat: 'breakfast', by: 'rice' },
  roti:    { name: 'Roti canai with dhal',  use: ['flour', 'butter', 'lentils', 'spices'], steps: ['knead', 'cook'],       food: 58, joy: 26, color: 0xe2b86a, min: 35, cat: 'breakfast' },
  pancakes:{ name: 'Banana pancakes',       use: ['flour', 'eggs', 'milk', 'banana'],     steps: ['mix', 'cook'],          food: 46, joy: 22, color: 0xe0ae5c, min: 18, cat: 'breakfast' },
  smoothie:{ name: 'Mango smoothie',        use: ['mango', 'milk'],                       steps: ['blend'],                food: 20, joy: 18, color: 0xf2b84a, min: 5, cat: 'drinks', by: 'blender', drink: 1 },
  coffee:  { name: 'White coffee',          use: ['coffee', 'milk'],                      steps: ['press'],                food: 6,  joy: 14, energy: 16, color: 0xb98a62, min: 4, cat: 'drinks', by: 'coffee', drink: 1 },
  teao:    { name: 'Hot tea',               use: ['tea'],                                 steps: ['boil'],                 food: 3,  joy: 10, energy: 8, color: 0xa5502c, min: 4, cat: 'drinks', by: 'kettle', drink: 1 },
  sandwich:{ name: 'Cheese and cucumber sandwich', use: ['bread', 'cheese', 'cucumber'],  steps: ['chop'],                 food: 34, joy: 10, color: 0xe6c890, min: 6, cat: 'snacks', by: 'board' },
  popcorn: { name: 'Hot cheese toast',      use: ['bread', 'cheese'],                     steps: ['heat'],                 food: 28, joy: 14, color: 0xf0b040, min: 3, cat: 'snacks', by: 'micro' },
  fries:   { name: 'Oven potatoes',         use: ['potato', 'herbs'],                     steps: ['chop', 'bake'],         food: 38, joy: 18, color: 0xe5b04e, min: 30, cat: 'snacks', by: 'oven' },
  burger:  { name: 'Home burger',           use: ['beef', 'bread', 'cheese', 'tomato'],   steps: ['chop', 'cook'],         food: 66, joy: 28, color: 0x9a5a34, min: 24, cat: 'comfort' },
  soup:    { name: 'Chicken soup',          use: ['chicken', 'potato', 'onion', 'herbs'], steps: ['chop', 'boil', 'season'], food: 58, joy: 22, color: 0xe6c070, min: 45, cat: 'comfort' },
  ayam:    { name: 'Ayam masak merah',      use: ['chicken', 'tomato', 'chilli', 'spices', 'rice'], steps: ['chop', 'cook', 'season'], food: 76, joy: 28, color: 0xc03a24, min: 45, cat: 'dinner' },
  dhal:    { name: 'Dhal curry with rice',  use: ['lentils', 'spices', 'tomato', 'rice'], steps: ['chop', 'boil', 'season'], food: 62, joy: 20, color: 0xe0a030, min: 35, cat: 'dinner' },
  pie:     { name: 'Banana cake',           use: ['banana', 'flour', 'eggs', 'butter', 'sugar'], steps: ['mix', 'bake'],   food: 34, joy: 34, color: 0xc08a4a, min: 50, cat: 'desserts', by: 'oven' },
  cendol:  { name: 'Cendol',                use: ['coconut', 'sugar', 'icecream'],        steps: ['mix'],                  food: 22, joy: 32, color: 0xcfe0b0, min: 8, cat: 'desserts', by: 'board' },
  bass:    { name: 'Lime sea bass',         use: ['fish', 'lime', 'chilli', 'rice'],      steps: ['chop', 'cook', 'season'], food: 70, joy: 26, color: 0xe3dcc0, min: 34 },
};
export const CAFE = { kopi: { name: 'Iced kopi', price: 4, food: 4, energy: 14, joy: 6 }, latte: { name: 'Flat white', price: 6, food: 5, energy: 16, joy: 8 }, tart: { name: 'Coconut tart', price: 5, food: 18, energy: 2, joy: 12 } };

// ---------- inventory ----------
export const count = bag => Object.values(bag).reduce((a, b) => a + b, 0);
export const add = (bag, id, n = 1) => { const v = (bag[id] || 0) + n; if (v < 0) return false; if (v) bag[id] = v; else delete bag[id]; return true; };
export const moveAll = (from, to) => { let n = 0; for (const id of Object.keys(from)) { add(to, id, from[id]); n += from[id]; delete from[id]; } return n; };
export const missing = (recipe, ...bags) => RECIPES[recipe].use.filter(id => !bags.some(b => b[id] > 0));
/** Takes one of each ingredient, from the first bag that has it. All or nothing. */
export function takeIngredients(recipe, ...bags) {
  if (missing(recipe, ...bags).length) return false;
  for (const id of RECIPES[recipe].use) add(bags.find(b => b[id] > 0), id, -1);
  return true;
}
export const quality = scores => scores.reduce((a, b) => a + b, 0) / scores.length;
export const qualityWord = q => q > .85 ? 'Excellent' : q > .6 ? 'Tasty' : q > .35 ? 'Decent' : 'A bit burnt';

// ---------- shop ----------
/** Shelf price today, including the town's daily special. */
export const priceOf = (id, town) => town?.special?.item === id ? Math.max(1, Math.round(ITEMS[id].price * (1 - town.special.off / 100))) : ITEMS[id].price;
export const basketTotal = (b, town) => Object.entries(b).reduce((s, [id, n]) => s + priceOf(id, town) * n, 0);
/** Stock resets when the game day changes. `shop` = {day, sold:{id:n}} */
export const stockLeft = (shop, day, id) => SHOP_STOCK - (shop.day === day ? shop.sold[id] || 0 : 0);
export function checkout(player, basket, shop, day, t, town) {
  const total = basketTotal(basket, town);
  if (!count(basket)) return { ok: false, why: 'Your basket is empty.' };
  if (player.money < total) return { ok: false, why: `That comes to A$${total}, and you have A$${player.money}.` };
  if (shop.day !== day) { shop.day = day; shop.sold = {}; }
  for (const id in basket) if (stockLeft(shop, day, id) < basket[id]) return { ok: false, why: `Someone just bought the last ${ITEMS[id].name.toLowerCase()}.` };
  const lines = Object.entries(basket).map(([id, n]) => [ITEMS[id].name, n, priceOf(id, town) * n]);
  for (const id in basket) shop.sold[id] = (shop.sold[id] || 0) + basket[id];
  pay(player, -total, 'Harvest Lane Market', t);
  moveAll(basket, player.bag);
  return { ok: true, total, lines };
}
export function pay(player, amount, what, t) {
  if (player.money + amount < 0) return false;
  player.money += amount;
  player.ledger.unshift({ a: amount, w: what, t: Math.floor(t) });
  player.ledger.length = Math.min(player.ledger.length, 30);
  return true;
}

// ---------- needs ----------
export const NEEDS = { food: 'Hunger', energy: 'Energy', clean: 'Hygiene', joy: 'Fun', social: 'Social' };
const DECAY = { food: 4.2, energy: 3.6, clean: 2.6, joy: 2.8, social: 2 }; // points per game hour
export const PACE = { off: 0, relaxed: .5, full: 1 };
export const clamp = (v, a = 0, b = 100) => Math.min(b, Math.max(a, v));
export function tickNeeds(needs, gameMin, pace = 'relaxed') {
  // Needs never drop under 8 and never hurt anybody: low ones only slow running.
  const k = PACE[pace] * gameMin / 60;
  for (const n in DECAY) if (needs[n] > 8) needs[n] = Math.max(8, needs[n] - DECAY[n] * k);
}
export const boost = (needs, gains) => { for (const n in gains) if (n in needs) needs[n] = clamp(needs[n] + gains[n]); };

// ---------- players ----------
export const LOOKS = {
  body: ['male', 'female'], beard: ['none', 'stubble', 'moustache', 'beard'],
  skin: ['#f3d0b5', '#e2b08a', '#c98d63', '#a56a43', '#7b4a2e', '#55321f'],
  hair: ['short', 'side', 'curly', 'bob', 'long', 'bun', 'scarf'],
  hairColor: ['#17120f', '#3a241a', '#6b4128', '#a8703a', '#d4b483', '#8a8a8c', '#7c2f2a'],
  eye: ['#2c1a12', '#5b3a22', '#3f6a4a', '#3e6485'],
  top: ['tee', 'shirt', 'hoodie', 'blouse'], bottom: ['trousers', 'shorts', 'skirt'],
  topColor: ['#f4f1ea', '#e4573d', '#1f5c66', '#e8b23a', '#7d8f69', '#27313f', '#c98aa0', '#5d79b8'],
  bottomColor: ['#2b3440', '#4b617a', '#8a7a62', '#efe7d8', '#5a3b3b', '#1a1a1e'],
  shoeColor: ['#f4f1ea', '#2a2a2e', '#a3512f', '#4b617a'],
};
export const defaultLook = () => ({ body: 0, beard: 0, skin: 2, hair: 1, hairColor: 0, eye: 0, top: 0, topColor: 2, bottom: 0, bottomColor: 0, shoeColor: 0, height: 1, build: 1 });
/** Everything that arrives from disk or another player goes through here. */
export function cleanLook(l) {
  const d = defaultLook(), o = {};
  const list = { body: 'body', beard: 'beard', skin: 'skin', hair: 'hair', hairColor: 'hairColor', eye: 'eye', top: 'top', topColor: 'topColor', bottom: 'bottom', bottomColor: 'bottomColor', shoeColor: 'shoeColor' };
  for (const k in list) o[k] = Number.isInteger(l?.[k]) && l[k] >= 0 && l[k] < LOOKS[list[k]].length ? l[k] : d[k];
  for (const k of ['height', 'build']) o[k] = Number.isFinite(l?.[k]) ? clamp(l[k], .88, 1.12) : 1;
  return o;
}
export const cleanName = s => (typeof s === 'string' ? s.replace(/[\p{C}]/gu, '').trim().slice(0, 18) : '') || 'Resident';
export const newPlayer = () => ({
  v: SAVE_VERSION, name: '', look: defaultLook(), money: 120, bag: {}, ledger: [], needs: { food: 62, energy: 92, clean: 70, joy: 60, social: 50 },
  npc: {}, stats: { cooked: 0, delivered: 0, best: {} }, seen: {}, job: null, story: 0, settings: { pace: 'relaxed', quality: 'auto', sound: true, sens: 1 }, pos: null, savedAt: 0,
});
export const newHome = () => ({ v: SAVE_VERSION, fridge: { eggs: 1, bread: 1, tea: 1 }, dishes: [], furniture: {}, life: {}, lights: true, tv: false, music: false, savedAt: 0 });
/** Fills gaps left by older versions, and drops values that cannot be right. */
export function migrate(save, fresh) {
  if (!save || typeof save !== 'object') return fresh;
  const out = { ...fresh, ...save };
  for (const k in fresh) if (fresh[k] && typeof fresh[k] === 'object' && !Array.isArray(fresh[k])) out[k] = { ...(k === 'fridge' || k === 'bag' ? {} : fresh[k]), ...(save[k] ?? fresh[k]) };
  if ('money' in fresh && !(Number.isFinite(out.money) && out.money >= 0)) out.money = fresh.money;
  for (const b of ['bag', 'fridge']) if (out[b]) for (const id in out[b]) if (!ITEMS[id] || !(out[b][id] > 0)) delete out[b][id];
  if (out.look) out.look = cleanLook(out.look);
  if (Array.isArray(out.dishes)) out.dishes = out.dishes.filter(d => d && RECIPES[d.r]).slice(0, 4);
  out.v = SAVE_VERSION;
  return out;
}

// ---------- parcel job ----------
export const HOUSES = [[-68, 'No. 2'], [-56, 'No. 4'], [-44, 'No. 6'], [-32, 'No. 8'], [-20, 'No. 10'], [14, 'No. 16'], [24, 'No. 18']];
export function newJob(t) {
  const r = rng(Math.floor(t)), left = [];
  while (left.length < 3) { const h = Math.floor(r() * HOUSES.length); if (!left.includes(h)) left.push(h); }
  return { left, pay: 14, start: Math.floor(t) };
}
export function deliver(player, house, t) {
  const j = player.job; if (!j || !j.left.includes(house)) return null;
  j.left = j.left.filter(h => h !== house);
  pay(player, j.pay, 'Parcel to ' + HOUSES[house][1], t);
  player.stats.delivered++;
  if (j.left.length) return { done: false, pay: j.pay };
  pay(player, 12, 'Round finished', t); player.job = null;
  return { done: true, pay: j.pay + 12 };
}

// ---------- people of Aurelia Bay ----------
// Street graph. NPC positions are a pure function of time, so all clients see the same city.
export const NODES = {
  w0: [-72, -5.5], w1: [-56, -5.5], w2: [-44, -5.5], w3: [-32, -5.5], w4: [-20, -5.5], w5: [-2, -5.5], w6: [14, -5.5], w7: [24, -5.5], w8: [30.5, -5.5],
  s0: [-72, 5.5], s1: [-42, 5.5], s2: [-22, 5.5], s3: [-9.6, 5.5], s4: [2.3, 5.5], s5: [16, 5.5], s6: [22, 5.5], s7: [30.5, 5.5],
  p0: [-42, 11], p1: [-57, 25], p2: [-42, 37.5], p3: [-30, 25], p4: [-22, 11], p5: [-20, 37.5],
  b0: [-60, 43], b1: [-20, 43], b2: [10, 43], b3: [30.5, 43], c1: [30.5, 24],
  lob: [-2.2, -8], mk0: [2.3, 11.6], mkA: [-2, 14.1], mkB: [2, 14.1], mkC: [2, 20.4], mkQ: [8.2, 13.6], mkV: [10.4, 13.4], mkT: [9.9, 11.3], pv: [-15, 24], bg: [2.4, 43], bs: [2.6, 48.5], cf0: [22, 10.8], cfT: [20.5, 12.6], cfV: [20.7, 14.9], cfB: [24, 14.7],
};
const EDGES = 'w0-w1 w1-w2 w2-w3 w3-w4 w4-w5 w5-w6 w6-w7 w7-w8 s0-s1 s1-s2 s2-s3 s3-s4 s4-s5 s5-s6 s6-s7 w5-lob w4-s2 w5-s4 w8-s7 s1-p0 s2-p4 p0-p1 p1-p2 p2-p3 p3-p0 p3-p4 p3-p5 p2-b0 p2-b1 p5-b1 b0-b1 b1-b2 b2-b3 b3-c1 c1-s7 s4-mk0 mk0-mkA mk0-mkB mkB-mkC mk0-mkQ mkQ-mkV mkV-mkT s6-cf0 cf0-cfT cfT-cfV cfV-cfB p3-pv b1-bg bg-b2 bg-bs'.split(' ').map(e => e.split('-'));
export function route(a, b) {
  const D = { [a]: 0 }, prev = {}, open = new Set([a]);
  while (open.size) {
    let n = null; for (const o of open) if (n === null || D[o] < D[n]) n = o;
    if (n === b) break; open.delete(n);
    for (const [x, y] of EDGES) {
      const m = x === n ? y : y === n ? x : null; if (!m) continue;
      const d = D[n] + Math.hypot(NODES[n][0] - NODES[m][0], NODES[n][1] - NODES[m][1]);
      if (!(m in D) || d < D[m]) { D[m] = d; prev[m] = n; open.add(m); }
    }
  }
  const out = [b]; while (out[0] !== a) { if (!prev[out[0]]) return null; out.unshift(prev[out[0]]); }
  return out;
}
const WALK = 2.2; // metres per game minute (1.32 m/s in real time)
// plan: [start hour, node, activity, facing, dx, dz]. "home" hides the person indoors.
const L = o => ({ ...defaultLook(), ...o });
export const NPCS = [
  { id: 'devi', name: 'Devi', role: 'Shopkeeper', look: L({ body: 1, skin: 3, hair: 4, hairColor: 0, top: 1, topColor: 4, bottom: 0, bottomColor: 0 }),
    plan: [[6.2, 'mkT', 'work', -1.57], [21.6, 'w2', 'home']], says: ['The spinach came in at dawn. It is still cold from the farm.', 'If you are cooking curry, toast the spices first. My mother swore by it.', 'Mornings are quiet. After six, everyone remembers dinner at once.'] },
  { id: 'wei', name: 'Faris', role: 'Barista', look: L({ skin: 3, hair: 2, hairColor: 0, beard: 2, top: 1, topColor: 2, bottom: 0, bottomColor: 5 }),
    plan: [[6.6, 'cfB', 'work', 3.14], [20.6, 'w7', 'home']], says: ['Kopi with condensed milk, or are you one of the flat white people?', 'On clear evenings the whole promenade turns orange. Go and look.', 'I roast on Tuesdays. You can smell it from the park.'] },
  { id: 'rosmah', name: 'Auntie Rosmah', role: 'Neighbour at No. 10', look: L({ body: 1, skin: 2, hair: 6, hairColor: 6, top: 3, topColor: 6, bottom: 2, bottomColor: 4, height: .94, build: 1.08 }),
    plan: [[7, 'p4', 'idle', 1.6], [9, 'mkA', 'browse', 3.14], [10.5, 'w4', 'home'], [16.5, 'p3', 'sit', -1.57, -.58, .42], [19, 'w4', 'home']], says: ['You are the new one in Casuarina Court! Have you eaten?', 'That cat in your lobby belongs to nobody and everybody.', 'Rain by evening, my knees say. My knees are better than the news.'] },
  { id: 'arjun', name: 'Arjun', role: 'Nurse', look: L({ beard: 3, skin: 4, hair: 0, hairColor: 0, top: 0, topColor: 7, bottom: 0, bottomColor: 1 }),
    plan: [[6, 's5', 'phone', 3.14], [6.8, 'w0', 'home'], [16, 'cfT', 'drink', 1.2], [17.5, 'b2', 'idle', 0], [19.5, 'w6', 'home']], says: ['Night shift again. The sea helps me reset.', 'If you ever see me asleep on that bench, please wake me before eight.', 'Drink water. That is the medical advice.'] },
  { id: 'hana', name: 'Hana', role: 'Runner', look: L({ body: 1, skin: 0, hair: 5, hairColor: 1, top: 0, topColor: 1, bottom: 1, bottomColor: 5, build: .95 }), speed: 1.9,
    plan: [[6.5, 'b0', 'stretch', 0], [7.2, 'b3', 'stretch', 0], [8, 'w1', 'home'], [17, 'b3', 'stretch', 0], [17.8, 'b0', 'stretch', 0], [18.5, 'p2', 'stretch', 3.14], [19.3, 'w1', 'home']], says: ['Promenade end to end is about ninety metres. I have counted a lot.', 'Do not run straight after the coconut tart. I learned.', 'The wind is always against you on the way home. Always.'] },
  { id: 'mateus', name: 'Mateus', role: 'Student', look: L({ skin: 3, hair: 2, hairColor: 1, top: 2, topColor: 3, bottom: 0, bottomColor: 1 }),
    plan: [[7.5, 's5', 'phone', 3.14], [9, 'w8', 'home'], [14, 'p0', 'phone', 0], [16, 'mkC', 'browse', 1.57], [17.2, 'p5', 'sit', 0, .42, .98], [21, 'w8', 'home']], says: ['I am studying. This is what studying looks like.', 'They say there are lights out on the water some nights.', 'Prawn crackers count as seafood. I will not be taking questions.'] },
  { id: 'lin', name: 'Uncle Lin', role: 'Retired ferry captain', look: L({ beard: 2, skin: 1, hair: 0, hairColor: 5, top: 1, topColor: 0, bottom: 1, bottomColor: 2, height: .97 }),
    plan: [[6.3, 'p2', 'exercise', 0], [8, 'cfT', 'drink', 0], [10, 'b1', 'idle', 0], [12.5, 'w3', 'home'], [15.5, 'p1', 'sit', 1.57, .68, .42], [18.6, 'b1', 'idle', 0], [20.5, 'w3', 'home']], says: ['Forty years on the harbour ferry. I still wake at the first horn.', 'See the hills? When they look close, rain is coming.', 'One day the ferry will stop at this side again. I have written letters.'] },
  { id: 'sofia', name: 'Sofia', role: 'Photographer', look: L({ body: 1, skin: 2, hair: 3, hairColor: 2, top: 1, topColor: 2, bottom: 2, bottomColor: 3 }),
    plan: [[8.5, 'p3', 'photo', -1.57], [11, 'cfT', 'phone', 0], [13, 'w2', 'home'], [17.3, 'b2', 'photo', 0, 2.2], [20, 's6', 'phone', 3.14], [21.2, 'w2', 'home']], says: ['Ten minutes after sunset is better than sunset. Wait for it.', 'I am making a book of every door on this street.', 'Your balcony has the best light on the block. I am only slightly jealous.'] },
];
function pave(plan) { // adds the walking path between one stop and the next
  return plan.map((s0, i) => {
    const s = [...s0], q = plan[(i + plan.length - 1) % plan.length], pts = route(q[1], s[1]).map(k => [...NODES[k]]); if (pts.length < 2) pts.unshift([...pts[0]]);
    const e = pts[pts.length - 1]; e[0] += s[4] || 0; e[1] += s[5] || 0; pts[0][0] += q[4] || 0; pts[0][1] += q[5] || 0; let len = 0; const cum = [0]; for (let k = 1; k < pts.length; k++) cum.push(len += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1])); s.path = { pts, cum, len }; return s;
  });
}
for (const n of NPCS) n.plan = pave(n.plan);

// ---------- the town's daily plan: written by the AI when it is on, by localTown() when it is not ----------
export const TOWN_PLACES = { pavilion: ['pv', 'Pavilion'], promenade: ['b1', 'Promenade'], beach: ['bs', 'Beach'], park: ['p3', 'Park pond'], 'notice board': ['s3', 'Notice board'], cafe: ['s6', 'Kopi & Tide'], market: ['s4', 'Harvest Lane Market'] };
const ACTS = ['idle', 'dance', 'photo', 'stretch', 'phone', 'talk'], FREE = NPCS.filter(n => !n.plan.some(s => s[2] === 'work')).map(n => n.id), isNpc = id => NPCS.some(n => n.id === id);
const words = (v, n) => typeof v === 'string' ? v.replace(/[\p{C}]/gu, ' ').trim().slice(0, n) : '', whole = (v, a, b, d) => Number.isFinite(v) ? clamp(Math.round(v), a, b) : d;
/** Nothing from outside is trusted: every field is checked, trimmed or replaced. */
export function cleanTown(t, day) {
  const d = localTown(day); if (!t || typeof t !== 'object' || t.day !== day) return d;
  const at = whole(t.at, 0, 1439, 0), arr = v => Array.isArray(v) ? v : [], ev = t.event || {}, sp = t.special || {}, er = t.errand || {}, o = { day, at, ai: t.ai === true, headline: words(t.headline, 90) || d.headline, news: arr(t.news).map(v => words(v, 160)).filter(Boolean).slice(0, 4), lines: {}, moves: [] };
  o.special = ITEMS[sp.item] ? { item: sp.item, off: whole(sp.off, 10, 40, 20), why: words(sp.why, 90) } : d.special;
  const who = [...new Set(arr(ev.who).filter(i => FREE.includes(i)))].slice(0, 4); o.event = TOWN_PLACES[ev.place] && words(ev.title, 60) && who.length ? { title: words(ev.title, 60), place: ev.place, hour: whole(ev.hour, 9, 20, 17), act: ACTS.includes(ev.act) ? ev.act : 'idle', who } : d.event;
  o.moves = arr(t.moves).filter(m => m && FREE.includes(m.npc) && TOWN_PLACES[m.place]).slice(0, 6).map(m => ({ npc: m.npc, hour: whole(m.hour, 8, 20, 12), place: m.place, act: ACTS.includes(m.act) ? m.act : 'idle' }));
  o.errand = isNpc(er.npc) && ITEMS[er.item] ? { npc: er.npc, item: er.item, ask: words(er.ask, 140) } : d.errand;
  for (const l of arr(t.lines)) if (l && isNpc(l.npc)) o.lines[l.npc] = [words(l.a, 170), words(l.b, 170)].filter(Boolean); return o;
}
const DAYS = [['Morning stretch', 'park', 9, 'stretch', 'Uncle Lin says his knees win'], ['Sunset photo walk', 'beach', 18, 'photo', 'Sofia promises the light will be worth it'], ['Tea at the pavilion', 'pavilion', 16, 'talk', 'Auntie Rosmah has baked too much again'], ['Promenade dance', 'promenade', 19, 'dance', 'Mateus claims he has been practising'], ['Letters to the ferry', 'notice board', 11, 'talk', 'Uncle Lin is collecting signatures'], ['Coffee tasting', 'cafe', 10, 'talk', 'Faris wants honest opinions']];
export function localTown(day) {
  const r = rng(day * 13 + 7), pick = a => a[Math.floor(r() * a.length)], ids = Object.keys(ITEMS), e = pick(DAYS), item = pick(ids), who = [...FREE].sort(() => r() - .5).slice(0, 3), er = pick(FREE), want = pick(['mango', 'bread', 'eggs', 'tea', 'spinach', 'coconut', 'kaya', 'milk']);
  return { day, at: 0, ai: false, headline: `${e[0]} today`, news: [`${e[4]}.`, `${ITEMS[item].name} are the special at Harvest Lane Market.`], special: { item, off: 25, why: '' }, event: { title: e[0], place: e[1], hour: e[2], act: e[3], who }, moves: [], errand: { npc: er, item: want, ask: '' }, lines: {} };
}
export const errandPay = e => ITEMS[e.item].price * 2 + 8;
/** One neighbour's schedule for today, with the town's plan worked in. Cached per plan. */
const plans = new WeakMap();
function planFor(n, t, town) {
  if (!town || town.day !== dayOf(t)) return n.plan; let m = plans.get(town); if (!m) plans.set(town, m = {}); if (m[n.id]) return m[n.id];
  const add = []; if (town.event.who.includes(n.id)) { const i = town.event.who.indexOf(n.id), a = i * 1.7; add.push([town.event.hour - .9, TOWN_PLACES[town.event.place][0], town.event.act, a + Math.PI, Math.sin(a) * .8, Math.cos(a) * .8]); }
  for (const v of town.moves) if (v.npc === n.id && Math.abs(v.hour - town.event.hour) > 2.4) add.push([v.hour + .1, TOWN_PLACES[v.place][0], v.act, 0, .7, 0]);
  const ok = add.filter(s => s[0] * 60 > town.at + 5), last = n.plan[n.plan.length - 1][0]; if (!ok.length) return m[n.id] = n.plan;
  const base = n.plan.filter((s, i) => i === n.plan.length - 1 || !ok.some(o => s[0] > o[0] - .4 && s[0] < o[0] + 2.2)).map(s => s.slice(0, 6)), late = Math.max(...ok.map(o => o[0])) + 2.3; if (late > last) base[base.length - 1][0] = late;
  const p = pave([...base, ...ok].sort((a, b) => a[0] - b[0])), pace = WALK * (n.speed || 1) * 60;
  for (let i = 1; i < p.length; i++) p[i][0] = Math.max(p[i][0], p[i - 1][0] + p[i - 1].path.len / pace + .05); // finish one walk before starting the next
  return m[n.id] = p;
}
export function npcAt(n, t, town) {
  const plan = planFor(n, t, town), h = minuteOf(t); let i = plan.length - 1;
  for (let k = 0; k < plan.length; k++) if (plan[k][0] * 60 <= h) i = k;
  const s = plan[i], since = (h - s[0] * 60 + DAY_MIN) % DAY_MIN, sp = WALK * (n.speed || 1), d = since * sp, { pts, cum, len } = s.path;
  if (d < len) {
    let k = 1; while (cum[k] < d) k++;
    const f = (d - cum[k - 1]) / (cum[k] - cum[k - 1]), a = pts[k - 1], b = pts[k];
    return { x: a[0] + (b[0] - a[0]) * f, z: a[1] + (b[1] - a[1]) * f, r: Math.atan2(b[0] - a[0], b[1] - a[1]), act: 'walk', speed: sp * 60000 / REAL_MS_PER_GAME_MIN / 60 };
  }
  const e = pts[pts.length - 1];
  return { x: e[0], z: e[1], r: s[3] || 0, act: s[2], speed: 0 };
}
export const bond = m => !m ? 'Stranger' : m.n >= 8 ? 'Friend' : m.n >= 3 ? 'Familiar face' : 'Acquaintance';
export function npcLine(n, mem, t, w, town) {
  const h = minuteOf(t) / 60, hi = h < 12 ? 'Morning' : h < 18 ? 'Hello' : 'Evening';
  if (!mem?.n) return `${hi}! I am ${n.name}. ${n.says[0]}`;
  const today = town?.lines[n.id] || []; if (today.length && mem.n % 2) return today[(mem.n >> 1) % today.length];
  const k = mem.n % (n.says.length + 1);
  if (k === n.says.length) return w.rain > .3 ? 'Get under a roof, you are soaked!' : w.cloud < .4 ? 'What a sky today.' : 'Grey today. I do not mind it.';
  return (mem.n >= 3 && k === 0 ? `${hi}, my friend. ` : '') + n.says[k];
}

// ---------- movement and collision ----------
/** Solids are boxes {x0,x1,y0,y1,z0,z1}. Pushes a standing circle out of them. */
export function pushOut(p, solids, radius = .28, height = 1.6) {
  for (let pass = 0; pass < 2; pass++) for (const s of solids) {
    if (s.off || p.y + .35 > s.y1 || p.y + height < s.y0) continue;
    const cx = clamp(p.x, s.x0, s.x1), cz = clamp(p.z, s.z0, s.z1), dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
    if (d2 >= radius * radius) continue;
    if (d2 > 1e-8) { const d = Math.sqrt(d2), k = (radius - d) / d; p.x += dx * k; p.z += dz * k; }
    else {
      const l = p.x - s.x0, r = s.x1 - p.x, n = p.z - s.z0, f = s.z1 - p.z, m = Math.min(l, r, n, f);
      if (m === l) p.x = s.x0 - radius; else if (m === r) p.x = s.x1 + radius; else if (m === n) p.z = s.z0 - radius; else p.z = s.z1 + radius;
    }
  }
  return p;
}
/** Highest floor the feet can reach from p.y. Floors are {x0,x1,z0,z1,y} or ramps with {y,yEnd} along +z. */
export function floorAt(floors, x, z, y, base = 0) {
  let best = base;
  for (const f of floors) {
    if (x < f.x0 || x > f.x1 || z < f.z0 || z > f.z1) continue;
    const h = f.yEnd === undefined ? f.y : f.y + (f.yEnd - f.y) * (z - f.z0) / (f.z1 - f.z0);
    if (h <= y + .5 && h > best) best = h;
  }
  return best;
}
/** Distance along a ray to the first solid, or max. Used to keep the camera out of walls. */
export function rayBoxes(o, d, max, solids, pad = .16) {
  let best = max;
  for (const s of solids) {
    if (s.off || s.low) continue;
    let a = 0, b = best, ok = true;
    for (const [k, lo, hi] of [['x', s.x0, s.x1], ['y', s.y0, s.y1], ['z', s.z0, s.z1]]) {
      const inv = 1 / (d[k] || 1e-9); let t0 = (lo - pad - o[k]) * inv, t1 = (hi + pad - o[k]) * inv;
      if (t0 > t1) [t0, t1] = [t1, t0]; a = Math.max(a, t0); b = Math.min(b, t1); if (a > b) { ok = false; break; }
    }
    if (ok && a > 0) best = Math.min(best, a);
  }
  return best;
}
