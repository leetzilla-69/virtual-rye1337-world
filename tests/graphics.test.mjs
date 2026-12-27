import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
// graphics.js imports the 3D engine, so only its pure rule is taken from the source
const src = fs.readFileSync(new URL('../src/graphics.js', import.meta.url), 'utf8'), pick = n => src.match(new RegExp(`export (?:const|function) ${n}[\\s\\S]*?\\n`))[0].replace('export ', ''), { ease, EASE } = new Function(pick('EASE') + pick('ease') + 'return { ease, EASE };')();
const run = (s, fps, sec) => { for (let t = 0; t < sec; t += .05) ease(s, typeof fps === 'function' ? fps(s) : fps, .05); return s; }, fresh = () => ({ step: 0, floor: 0, slow: 0, fast: 0 });
test('a smooth game keeps full detail', () => assert.equal(run(fresh(), 60, 60).step, 0));
test('a slow game gets lighter and stops at the last step', () => { assert.equal(run(fresh(), 30, 2.5).step, 1); assert.equal(run(fresh(), 20, 60).step, EASE.length - 1); });
test('it settles and does not jump back and forth', () => { let n = 0, p = 0; run(fresh(), s => { if (s.step !== p) { n++; p = s.step; } return s.step < 2 ? 35 : 60; }, 200); assert.ok(n <= 2, String(n)); });
test('frame times become frames per second', () => { const m = fs.readFileSync(new URL('../src/bench.js', import.meta.url), 'utf8').match(/export (function rate[\s\S]*?\n)/)[1], rate = new Function(m + 'return rate;')(); assert.deepEqual(rate(Array(100).fill(20)), { fps: 50, low: 50 }); assert.equal(rate([]).fps, 0); assert.ok(rate([...Array(90).fill(10), ...Array(10).fill(50)]).low === 20); });
