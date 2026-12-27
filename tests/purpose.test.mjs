import test from 'node:test'; import assert from 'node:assert/strict';
import { register, share, USES, now, boardNear, ROOMS, roomRows } from '../src/purpose.js';
import { makePlan } from '../src/streetplan.js'; import * as C from '../src/citydata.js';
test('every building of the city has a use, a name and rooms', () => {
  const R = register(), B = C.makeBuildings().buildings; assert.equal(R.length, B.length); assert.equal(new Set(R.map(e => e.name)).size, R.length);
  const n = {}; for (const e of R) { assert.ok(USES[e.use] && e.floors >= 1 && e.rooms >= 1); n[e.id] = (n[e.id] || 0) + 1; } for (const u of USES) if (u.id !== 'street') assert.ok(n[u.id] > 5, u.id + ' ' + n[u.id]);
  console.log(R.length, 'buildings', JSON.stringify(n), R.reduce((a, e) => a + e.floors, 0), 'floors', R.reduce((a, e) => a + e.rooms, 0), 'rooms with a window');
});
test('the city keeps hours: offices by day, homes in the evening, clinics always', () => {
  const at = (id, h) => share(USES.findIndex(u => u.id === id), h); assert.ok(at('offices', 10)[0] > .85 && at('offices', 2)[0] < .1); assert.ok(at('homes', 20)[1] > .8 && at('homes', 3)[1] < .15 && at('homes', 2)[2] > .6); assert.ok(at('clinic', 3)[0] > .2);
  for (let h = 0; h < 24; h += .25) for (let u = 0; u < USES.length; u++) { for (const v of share(u, h)) assert.ok(v >= 0 && v <= 1); const a = share(u, h), b = share(u, h + .05); a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < .06)); }
  for (const e of register().slice(0, 300)) for (const h of [2, 9, 14, 20]) { const v = now(e, h); assert.ok(v.line.length > 8 && v.people >= 0); }
});
test('rooms exist and boards can be read', () => { for (const r of roomRows()) for (const k of r) assert.ok(k >= 0 && k < ROOMS.length); const e = register().find(e => e.ground && e.id === 'homes'); assert.equal(boardNear({ x: e.o.x, z: e.o.z + e.o.d / 2 + 1 })?.n, e.n); assert.equal(boardNear({ x: 0, z: 200 }), null); });
