// What every building in the city is for, who is in it at which hour, and what its windows show. Plain data, no engine code.
import * as C from './citydata.js';
import { hash } from './logic.js';

/** Rooms that a window can show. The order is the order of the pictures in windows.js. */
export const ROOMS = ['living', 'lounge', 'bedroom', 'kitchen', 'dining', 'study', 'desks', 'meeting', 'pantry', 'corridor', 'restaurant', 'cafe', 'clothes', 'grocery', 'clinic', 'workshop'];
const R = Object.fromEntries(ROOMS.map((r, i) => [r, i]));
/** hours: [hour, share of rooms with people, share with light, share with closed curtains]; values in between are blended. */
export const USES = [
  { id: 'homes', label: 'Flats', rooms: ['living', 'bedroom', 'kitchen', 'dining'], who: 'residents', hours: [[0, .16, .1, .72], [5, .16, .08, .7], [6.5, .6, .5, .4], [8, .5, .34, .2], [10, .3, .14, .14], [16, .34, .16, .14], [18, .66, .66, .2], [20, .82, .86, .28], [22, .6, .6, .5], [23.5, .22, .16, .7]] },
  { id: 'offices', label: 'Offices', rooms: ['desks', 'desks', 'meeting', 'pantry'], who: 'office staff', hours: [[0, .04, .12, .3], [6, .05, .14, .3], [8, .55, .75, .12], [9, .92, .95, .1], [12, .8, .95, .1], [13, .7, .95, .1], [14, .94, .95, .12], [17.5, .85, .95, .12], [19, .4, .6, .2], [21, .12, .3, .25], [23, .05, .14, .3]] },
  { id: 'hotel', label: 'Hotel', rooms: ['bedroom', 'lounge', 'corridor', 'bedroom'], who: 'guests and housekeepers', hours: [[0, .3, .16, .7], [6, .34, .22, .6], [8, .6, .5, .3], [11, .35, .25, .2], [17, .5, .5, .24], [20, .7, .8, .3], [23, .4, .4, .6]] },
  { id: 'clinic', label: 'Clinic', rooms: ['clinic', 'clinic', 'corridor', 'lounge'], who: 'doctors, nurses and patients', hours: [[0, .28, .5, .2], [7, .5, .7, .15], [9, .9, .95, .1], [17, .85, .95, .1], [20, .5, .75, .15], [23, .3, .5, .2]] },
  { id: 'college', label: 'College', rooms: ['meeting', 'study', 'desks', 'corridor'], who: 'students and teachers', hours: [[0, .02, .06, .3], [7, .3, .5, .1], [8.5, .92, .92, .08], [15, .9, .9, .08], [18, .45, .7, .1], [21, .2, .4, .15], [22.5, .02, .1, .3]] },
  { id: 'house', label: 'Family house', rooms: ['living', 'kitchen', 'bedroom', 'dining'], who: 'a family', hours: [[0, .12, .08, .76], [6, .6, .5, .4], [8, .5, .3, .18], [10, .32, .12, .12], [17, .55, .4, .15], [19, .88, .9, .2], [21.5, .7, .7, .42], [23, .16, .12, .74]] },
  { id: 'works', label: 'Works', rooms: ['workshop', 'workshop', 'workshop', 'desks'], who: 'machinists and loaders', hours: [[0, .3, .5, 0], [6, .5, .8, 0], [8, .95, 1, 0], [17, .95, 1, 0], [19, .5, .8, 0], [23, .3, .5, 0]] },
  { id: 'street', label: 'Shops', rooms: ['cafe', 'clothes', 'grocery', 'restaurant'], who: 'shopkeepers and customers', hours: [[0, .05, .24, 0], [6, .2, .4, 0], [8, .8, .9, 0], [12, 1, 1, 0], [15, .9, 1, 0], [19, 1, 1, 0], [21.5, .8, .9, 0], [23, .3, .4, 0]] },
];
export const USE = Object.fromEntries(USES.map((u, i) => [u.id, i]));
export const roomRows = () => USES.map(u => u.rooms.map(r => R[r]));
/** [people, light, curtains] for a use at an hour, blended between the entries. */
export function share(u, h) { const H = USES[u].hours; h = ((h % 24) + 24) % 24; let i = H.length - 1; while (i && H[i][0] > h) i--; const a = H[i], b = H[(i + 1) % H.length], w = (b[0] - a[0] + 24) % 24 || 24, k = (h - a[0]) / w; return [1, 2, 3].map(q => a[q] + (b[q] - a[q]) * k); }

const FIRST = ['Casuarina', 'Harbour', 'Tamarind', 'Lantern', 'Coral', 'Banyan', 'Pelita', 'Orchid', 'Senja', 'Kelapa', 'Mercu', 'Jasmine', 'Anchor', 'Pandan', 'Marina', 'Straits', 'Cempaka', 'Meridian', 'Tanjung', 'Rosewood', 'Seri', 'Bayu', 'Kenari', 'Melur'];
const LAST = { homes: ['Residences', 'Heights', 'Mansions', 'Apartments', 'Court', 'Terrace'], offices: ['Tower', 'Exchange', 'House', 'Centre', 'Plaza'], hotel: ['Hotel', 'Suites', 'Grand Hotel', 'Inn'], clinic: ['Medical Centre', 'Specialist Clinic', 'Dental Centre'], college: ['College', 'Language School', 'Institute', 'Academy'], house: ['House'], works: ['Engineering', 'Cold Store', 'Boatworks', 'Printing', 'Timber', 'Food Factory', 'Logistics'] };
/** Use number for building n of the list. */
export function useOf(o, n) {
  const h = hash(n * 13 + 5), i = Math.floor((o.x - 36) / 100), j = o.z > 6 ? -1 : o.z > -10 ? 0 : Math.floor((-o.z - 10) / 100), t = j < 0 ? 'coast' : C.blockType(i, j);
  if (o.style === 2) return USE.works; if (o.style === 3) return USE.house;
  if (o.style === 1) return t === 'coast' ? USE.hotel : h < .74 ? USE.offices : h < .92 ? USE.hotel : USE.homes;
  if (t === 'coast') return h < .4 ? USE.hotel : USE.homes; if (t === 'centre') return h < .4 ? USE.offices : h < .7 ? USE.homes : h < .86 ? USE.hotel : h < .94 ? USE.clinic : USE.college;
  return h < .62 ? USE.homes : h < .78 ? USE.offices : h < .87 ? USE.clinic : h < .95 ? USE.college : USE.hotel;
}
/** The whole register: one line per building that stands on the ground, with a name, a use, floors and room count. */
let reg = null;
export function register(B = C.makeBuildings().buildings) {
  if (reg) return reg; const seen = new Set(); reg = B.map((o, n) => { const use = useOf(o, n), id = USES[use].id, floors = Math.max(1, Math.floor(o.h / o.floor + .02)), across = Math.max(1, Math.floor(o.w / Math.max(5, o.bay * 2))), deep = Math.max(1, Math.floor(o.d / Math.max(5, o.bay * 2))), rooms = o.style === 2 ? 3 : floors * 2 * (across + deep); let name = ''; if (id !== 'house') { let k = 0; do { name = `${FIRST[Math.floor(hash(n * 31 + k * 7) * FIRST.length)]} ${LAST[id][Math.floor(hash(n * 17 + k * 3 + 2) * LAST[id].length)]}`; if (k > 6) name += ` ${n}`; k++; } while (seen.has(name)); seen.add(name); } else name = `House ${n}`; return { n, use, id, name, floors, rooms, ground: o.y < 1, shops: o.y < 1 && o.style < 2 && o.floor < 6, o }; });
  // places that already have a name in the world keep it: [name, x, z, use, what is special inside]
  for (const [name, x, z, id, special] of NAMED) { let b = null, m = 1e9; for (const e of reg) if (e.ground && e.o.w > 8) { const o = e.o, d = Math.hypot(Math.max(0, Math.abs(x - o.x) - o.w / 2), Math.max(0, Math.abs(z - o.z) - o.d / 2)); if (d < m && !e.special) { m = d; b = e; } } if (id) { b.use = USE[id]; b.id = id; } b.name = name; b.special = special; }
  return reg;
}
export const NAMED = [['City Hall', 586, -90, 'offices', 'council'], ['Central Police Station', 490, -320, 'offices', 'police'], ['Marina Kitchen', 460, 14, null, 'restaurant'], ['Rosewood School', -330, -525, null, 'classroom'], ['Pit Stop Motors', -640, -325, 'works', 'mech'], ['Harbour Motors', 350, -123, null, 'showroom'], ['Bay Lanes', 760, -723, null, 'bowling'], ['Park Chess Club', 610, -423, null, 'chessroom'], ['Marina flats', 262, 14, 'homes', 'lobby'], ['Rosewood house', -254, -425, null, 'living'], ['Central lofts', 660, -323, 'homes', 'lobby'], ['Greenfield farmhouse', -5, -872, null, 'living'], ['Shine Car Wash', 860, -223, null, 'carwash'], ['Satay truck kitchen', 455, -223, null, 'restaurant'], ['Ironworks Garage', -510, -225, 'works', 'mech'], ['Hotel Aurelia', 390, 14, 'hotel', 'lobby'], ['Star Cinema', 658, -719, null, 'cinema'], ['Echo Karaoke', 713, -702, null, 'karaoke'], ['Corner Pocket', 680, -719, null, 'poolhall'], ['Pixel Pier Arcade', 702, -719, null, 'arcadehall'], ['Neon Tide', 780, -719, null, 'club']];
/** One sentence about what goes on inside at an hour. */
export function now(e, h) {
  const [p] = share(e.use, h), u = USES[e.use], n = h < 5 || h >= 23 ? 'night' : h < 11 ? 'morning' : h < 17 ? 'day' : 'evening';
  const T = { homes: { night: 'Most people are asleep. A few lamps are still on.', morning: 'Breakfast, showers, and people leaving for work.', day: 'Quiet. Some people work from home.', evening: 'Dinner is on, televisions are on.' }, offices: { night: 'Dark, apart from the cleaners and the server room.', morning: 'Staff are arriving and logging in.', day: 'Everybody is at a desk or in a meeting.', evening: 'People are packing up. A few stay late.' }, hotel: { night: 'Guests are asleep. The desk is open.', morning: 'Check-out, and housekeepers on every floor.', day: 'Rooms are being made up.', evening: 'Guests are back from the beach.' }, clinic: { night: 'One doctor and two nurses on duty.', morning: 'The waiting room is filling up.', day: 'Consultations on every floor.', evening: 'Last patients of the day.' }, college: { night: 'Locked for the night.', morning: 'The first classes have started.', day: 'Classes are full.', evening: 'Evening courses are running.' }, house: { night: 'Everybody is asleep.', morning: 'The family is getting ready.', day: 'Somebody is home with the laundry.', evening: 'The family is home for dinner.' }, works: { night: 'The small night shift is on.', morning: 'The day shift is starting its machines.', day: 'All lines are running.', evening: 'Trucks are being loaded for tomorrow.' } };
  return { line: T[u.id][n], people: Math.round(e.rooms * p * (u.id === 'offices' || u.id === 'college' ? 3 : 1.5)) };
}

/** The building whose board can be read from x, z: the nearest one with its wall within 2.2 m. */
let cells = null;
export function boardNear(p) { if (!cells) { cells = new Map(); for (const e of register()) if (e.ground) for (let x = Math.floor((e.o.x - e.o.w / 2 - 3) / 40); x <= Math.floor((e.o.x + e.o.w / 2 + 3) / 40); x++) for (let z = Math.floor((e.o.z - e.o.d / 2 - 3) / 40); z <= Math.floor((e.o.z + e.o.d / 2 + 3) / 40); z++) { const k = x + ',' + z; cells.has(k) ? cells.get(k).push(e) : cells.set(k, [e]); } } let b = null; for (const e of cells.get(Math.floor(p.x / 40) + ',' + Math.floor(p.z / 40)) || []) { const u = p.x - e.o.x, v = p.z - e.o.z, dx = Math.abs(u) - e.o.w / 2, dz = Math.abs(v) - e.o.d / 2, d = Math.hypot(Math.max(0, dx), Math.max(0, dz)); if (d < 2.2 && (dz > 0 ? Math.abs(u) < 3 : Math.abs(v) < 3) && (!b || d < b.d)) b = { ...e, d }; } return b; }
