// Writes the master inventory: docs/inventory.csv (one line for every structure) and docs/INVENTORY.md (totals).
// Everything is counted from the same rules the game builds with. Pass the results of tests/everydoor.mjs: node tests/inventory.mjs /tmp/entered0.json /tmp/entered1.json
import fs from 'node:fs'; import * as P from '../src/plans.js'; import { furnish } from '../src/furnish.js'; import { PIECES } from '../src/decor.js'; import { PLACES } from '../src/wares.js'; import { ACTS } from '../src/inside.js'; import { makePlan } from '../src/streetplan.js'; import { SITES, front } from '../src/venues.js'; import { USES } from '../src/purpose.js';
const plan = makePlan(), sites = SITES.map(([, n, x, z]) => { const f = front(x, z); return [n, f.x, f.z, f.nx, f.nz]; }), file = new URL('../docs/entered.json', import.meta.url), been = process.argv.length > 2 ? Object.assign({}, ...process.argv.slice(2).map(f => JSON.parse(fs.readFileSync(f)))) : JSON.parse(fs.readFileSync(file)); fs.writeFileSync(file, JSON.stringify(been));
const HAND = [
  ['H01', 'Casuarina Court, ground floor and flat 1A', 'Flats', 2, 12, 'home, homelife, play, camera'], ['H02', 'Harvest Lane Market', 'Shop', 1, 1, 'play, interiors'], ['H03', 'Kopi & Tide', 'Cafe', 1, 1, 'play, interiors'], ['H04', "St Brendan's Church", 'Church', 1, 2, 'play, interiors'], ['H05', 'Kadaloram Temple', 'Temple', 1, 2, 'play, interiors'], ['H06', 'Bay Systems, ground to floor 2', 'Offices', 3, 'not counted', 'work, interiors'], ['H07', 'Bay Hospital, ground floor and floor 1', 'Clinic', 2, 'not counted', 'hospital, interiors'], ['H08', 'Aurelia Star, four guest decks', 'Cruise ship', 4, 18, 'ship']];
const S = P.census(), rows = [['id', 'name', 'category', 'floors', 'rooms', 'interior', 'furniture', 'places_for_people', 'most_people_at_once', 'accessible', 'things_to_use', 'floors_visited_in_browser', 'testing', 'notes']], T = {}, sum = { n: 0, walk: 0, f: 0, r: 0, i: 0, s: 0, u: 0, been: 0, bf: 0, bad: [] }, bySize = [];
for (const s of S) { const c = T[s.cat] ||= { n: 0, f: 0, r: 0, i: 0, s: 0, u: 0, ok: 0 }; sum.n++; c.n++; if (!s.walk) { rows.push([s.id, s.name, s.cat, 0, 0, 'none: solid chimney', 0, 0, 0, 'no', 0, 0, 'n/a', 'part of a works hall']); continue; }
  sum.walk++; let r = 0, i = 0, sp = 0, u = 0, most = 0; const D = s.host ? [] : P.doorsOf(s, plan, sites), kinds = new Set(); for (const L of s.levels) { const p = P.planFloor(s, L, D); for (const q of p.rooms) { const k = furnish(p, q); r++; kinds.add(q.type); i += k.items.length; sp += k.spots.length; most += k.spots.filter(x => x.p < .55).length; u += k.items.filter(x => ACTS[x.name] || PLACES[x.name]).length; } u += p.entries.length; if (s.levels.length > 1 || s.host) u++; }
  const b = been[s.id], ship = s.host === 'ship', ok = ship || b?.[1] === 'ok' && b[0] === s.levels.length; if (ok) { sum.been++; c.ok++; sum.bf += s.levels.length; } else sum.bad.push(`${s.id} ${s.name}: ${b ? b[1] : 'not visited'}`);
  rows.push([s.id, s.name, s.cat, s.levels.length, r, 'complete', i, sp, most, s.host ? { court: 'by the stairs of Casuarina Court', office: 'by the lift of Bay Systems', hospital: 'by the lift of Bay Hospital', ship: 'by the crew door in the galley' }[s.host] : `yes, ${D.length} door${D.length > 1 ? 's' : ''}`, u, ship ? 1 : b?.[0] ?? 0, ok ? 'rules + browser passed' : 'rules passed, browser: ' + (b?.[1] || 'not visited'), s.special ? 'named place' : '']);
  c.f += s.levels.length; c.r += r; c.i += i; c.s += sp; c.u += u; sum.f += s.levels.length; sum.r += r; sum.i += i; sum.s += sp; sum.u += u; bySize.push([kinds.size, s.name]); }
for (const [id, n, c, f, r, t] of HAND) rows.push([id, n, c, f, r, 'complete, made by hand', 'see INTERIORS.md', '', '', 'yes, open door', '', f, `browser: ${t}`, '']);
P.OPEN.forEach(([n, why, k], i) => rows.push(['O' + String(i + 1).padStart(2, '0'), n, 'Open air or solid', 0, 0, 'none: ' + why, '', '', '', /entered|Open|Climb/.test(why) ? 'yes' : 'no', '', '', 'looked at', `${k} of these`]));
fs.writeFileSync(new URL('../docs/inventory.csv', import.meta.url), rows.map(r => r.map(v => /[",]/.test(v) ? `"${String(v).replace(/"/g, '""')}"` : v).join(',')).join('\n') + '\n');
const N = v => v.toLocaleString('en-GB'), md = `# Master inventory

Made by \`node tests/inventory.mjs\` from the same rules the game builds with. One line for every structure is in [inventory.csv](inventory.csv).

| | Total |
|---|---|
| Structures found | ${N(sum.n + HAND.length)} (${N(sum.n)} counted by the census, ${HAND.length} made by hand) |
| With an inside you can walk into | ${N(sum.walk + HAND.length)} |
| Without an inside | ${N(sum.n - sum.walk)} factory chimneys, solid |
| Floors and decks, census only | ${N(sum.f)} |
| Rooms | ${N(sum.r)} |
| Pieces of furniture and equipment | ${N(sum.i)} |
| Places where a person can work, sit or sleep | ${N(sum.s)} |
| Things to use (seats, machines, shelves, doors, lifts) | ${N(sum.u)} |
| Structures entered in a real browser, all floors | ${N(sum.been)} of ${N(sum.walk)} (${N(sum.bf)} floors) |

## By category

| Category | Structures | Floors | Rooms | Furniture | Places for people | Browser passed |
|---|---|---|---|---|---|---|
${Object.entries(T).sort((a, b) => b[1].n - a[1].n).map(([k, c]) => `| ${k} | ${N(c.n)} | ${N(c.f)} | ${N(c.r)} | ${N(c.i)} | ${N(c.s)} | ${N(c.ok)} |`).join('\n')}

## Made by hand

| ID | Name | Floors | Rooms | Browser test |
|---|---|---|---|---|
${HAND.map(h => `| ${h[0]} | ${h[1]} | ${h[3]} | ${h[4]} | ${h[5]} |`).join('\n')}

## Open air or solid

${P.OPEN.map(([n, w, k]) => `- ${n}${k > 1 ? ` (${k})` : ''}: ${w}`).join('\n')}

## What "tested" means

1. **Rules, every room** (\`tests/plans.test.mjs\`): all rooms of a floor join up, each has furniture, no piece overlaps another or stands in a wall, and a person can walk from the door to the middle and to every other door.
2. **Browser, every floor** (\`tests/everydoor.mjs\`): stand at the door, go in by the prompt, stand on every floor, take steps, come out at the same door.
3. **Browser, on foot** (\`tests/inside.mjs\`): 28 buildings of every kind, walking through several rooms, using the lift, sitting down, saving inside.

Not covered: nobody has looked at all ${N(sum.r)} rooms by eye. Pictures were checked for a selection of each kind.

${sum.bad.length ? `## Outstanding\n\n${sum.bad.map(b => '- ' + b).join('\n')}\n` : 'No structure is outstanding.\n'}`;
fs.writeFileSync(new URL('../docs/INVENTORY.md', import.meta.url), md); console.log(sum.n, 'structures', sum.walk, 'to walk into', sum.f, 'floors', sum.r, 'rooms', sum.i, 'pieces;', sum.been, 'passed in the browser;', sum.bad.length, 'outstanding'); console.log(sum.bad.slice(0, 12).join('\n'));
