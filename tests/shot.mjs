// Repeatable screenshots: same seed, same clock, same frozen frame, any LEVEL.
//   node tests/shot.mjs --level 0,1 --place midtown,oldtown --hour 10 --frame 30 --out shots
// Options: --level 0-9 (list) --place (list or all) --hour 0-24 --frame N (steps of 1/30 s before the freeze)
//          --quality low|medium|high --seed N --w --h --weather clear|rain|... --info (print draw calls and triangles)
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto'; import { open } from './browser.mjs';

const A = Object.fromEntries(process.argv.slice(2).join(' ').split('--').filter(Boolean).map(s => { const [k, ...v] = s.trim().split(/\s+/); return [k, v.join(' ') || true]; }));
/** Where to stand: x, z, view yaw, pitch, zoom, and an hour if the place looks best at one. */
export const PLACES = {
  oldtown: [-14, 5.4, 2.0, .1, 1.3], court: [10, 2, .55, .02, 1.6], midtown: [238, -217, 2.35, .02, 1.3], shops: [262, -204.6, 1.35, .02, 1.2], centre: [430, -217, 2.4, -.12, 1.5], junction: [327, -201, .8, .03, 1.7], homes: [-170, -217, 2.3, .06, 1.4], industry: [-560, -217, 2.3, .06, 1.5], marina: [268, 41.5, -.5, -.1, 1.7], farms: [-164, -930, 2.3, .1, 1.5], park: [560, -330, 2.4, .1, 1.5], skyline: [436, -1105, 0, .02, 1.8],
};
/** Runs before the game's own code: fixed random numbers and a clock that only moves when we say so. */
export const freeze = (seed, clock = 1798250400000) => `{ let s = ${seed} >>> 0, now = 0; const R = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; Math.random = R; const D = Date, base = ${clock}; Date.now = () => base + now; window.Date = new Proxy(D, { construct: (T, a) => a.length ? new T(...a) : new T(base + now), apply: () => new D(base + now).toString() }); performance.now = () => now; window.__time = ms => now += ms; window.__seed = n => s = n >>> 0; }`;

/** Puts the player at a place, runs exactly N fixed steps, then draws one frame and returns it. */
export const stand = ([x, z, yaw, pitch, zoom], hour, frame, seed, weather) => {
  const g = game; __seed(seed); g.debugW = weather; g.calm = true; g.p.name ||= 'Mani'; if (!g.playing) g.enter(false); document.querySelector('#title').hidden = true;
  g.debugT = (g.debugT || 0) + ((hour * 60 - g.L.minuteOf(g.t)) + 1440) % 1440; Object.assign(g.pos, { x, z, y: .2, r: yaw + Math.PI }); g.way = null; g.mode = 'walk'; g.act = 'idle'; g.setView(yaw, pitch, zoom);
  for (const b of [g.me, ...g.npcs().map(n => n.body)]) { b.t = 0; b.phase = 0; } // people start breathing at a random moment
  for (let i = 0; i < frame; i++) { __time(1000 / 30); g.tick(1 / 30, false); }
};
export const draw = () => { const g = game, r = g.renderer; r.info.autoReset = false; r.info.reset(); __time(0); g.tick(0, true); const i = { calls: r.info.render.calls, tris: r.info.render.triangles, geometries: r.info.memory.geometries, textures: r.info.memory.textures }; r.info.autoReset = true; return { png: r.domElement.toDataURL('image/png'), info: i, detail: g.detail?.stats?.() ?? null }; };

if (import.meta.url === 'file://' + process.argv[1]) {
  const levels = String(A.level ?? 0).split(',').map(Number), places = !A.place || A.place === 'all' ? Object.keys(PLACES) : String(A.place).split(','), out = path.resolve(String(A.out || 'shots')), hour = +(A.hour ?? 10), frame = +(A.frame ?? 40), seed = +(A.seed ?? 1337), q = A.quality || 'high'; fs.mkdirSync(out, { recursive: true });
  const init = freeze(seed) + fs.readFileSync(new URL('./mock-claude.js', import.meta.url), 'utf8'), all = []; let port = +(A.port || 8171);
  for (const name of places) for (const l of levels) { // a fresh page for every picture, so no picture depends on the one before
    const { p, errors, close } = await open({ init, port: port++, query: 'still&user=wk&level=' + l, w: +(A.w || 1280), h: +(A.h || 720), mobile: !!A.mobile }); await p.evaluate(q => { game.p.settings.quality = q; game.applySettings(); }, q); await p.evaluate(`(${stand})(${JSON.stringify(PLACES[name])},${hour},${frame},${seed},${JSON.stringify(A.weather || 'clear')})`);
    const r = await p.evaluate(draw), b = Buffer.from(r.png.split(',')[1], 'base64'), f = path.join(out, `${name}-h${hour}-L${l}.png`); fs.writeFileSync(f, b); console.log(path.basename(f), createHash('sha1').update(b).digest('hex').slice(0, 12), JSON.stringify(r.info), A.info && r.detail ? JSON.stringify(r.detail) : ''); all.push(...errors); await close();
  }
  if (all.length) { console.log('CONSOLE ERRORS', all); process.exitCode = 1; }
}
