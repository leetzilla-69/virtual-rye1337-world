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
/** Inside: x, z, view yaw, pitch, zoom, floor height. */
Object.assign(PLACES, Object.fromEntries([['off_lobby', 0, 17.5, 4.5, 2.6, 0], ['off_lounge', 0, 6, 9, -.9, 0], ['off_cafe', 0, 43, 7.6, 1.2, 0], ['off_workshop', 0, 27, 21, 3.3, 0], ['off_store', 0, 13, 18.4, 3.3, 0], ['off_desks', 1, 9, 12.5, .75, 0], ['off_noc', 1, 42, 11.5, .75, 0], ['off_meet', 1, 10, 21, -2.6, 0], ['off_pantry', 1, 27.4, 19, -2.6, 0], ['off_soc', 1, 35.6, 17.6, -2.6, 0], ['off_manager', 2, 6, 7.8, .65, 0], ['off_project', 2, 3.6, 17.6, -.9, 0], ['off_server', 2, 25.4, 9, -1.5, 0], ['off_lounge2', 2, 28.4, 18.4, -2.5, 0], ['off_train', 2, 13.5, 22.3, 3.3, 0], ['hos_lobby', 0, 14.6, 3.4, 3.7, 1], ['hos_shop', 0, 6.5, 9, 2.2, 1], ['hos_pharm', 0, 13.6, 19.6, 2.8, 1], ['hos_staff', 0, 24.6, 20.4, 2.5, 1], ['hos_ed', 0, 31.6, 17, -2.5, 1], ['hos_con', 0, 30.3, 20.8, 1.9, 1], ['hos_treat', 0, 36.8, 9.6, .3, 1], ['hos_xray', 0, 45.8, 22.8, -2.2, 1], ['hos_ward', 1, 6, 10.8, .5, 1], ['hos_room', 1, 27.2, 11, -.3, 1], ['hos_station', 1, 10.4, 17, -2.3, 1], ['hos_corr', 1, 3, 14, -1.57, 1], ['hos_vis', 1, 46, 18.4, 3.14, 1], ['hos_doc', 1, 10, 26.6, -2.6, 1]].map(([n, f, u, v, yaw, h]) => [n, [(h ? 650 : 564) + u, (h ? -124 : -123) - v, yaw + Math.PI, .12, 1.25, .12 + f * 4]])));
// windows seen from the pavement and from across the road
Object.assign(PLACES, { win_mid: [262, -214, 0, -.12, 1.5], win_shop: [286, -217.6, 0, .02, .8], win_tower: [470, -314, 0, -.2, 1.5], win_homes: [-118, -219, .4, .02, 1], win_works: [-560, -219, .3, 0, 1.4], win_sea: [290, 40, 0, -.15, 1.5] });
Object.assign(PLACES, { mk_door: [2.3, 11, 3.14, .1, 1.2, .15], mk_aisle: [9, 21.8, .2, .1, 1.2, .15], mk_side: [-4.6, 21.8, .3, .1, 1.2, .15], cafe_in: [22, 11.4, 1.2, .1, 1.2, .15], church: [163, -18.6, 0, .12, 1.3, .14], temple: [218, -53, 1.35, .1, 1.4, .14], temple2: [204, -47, 2.2, .1, 1.4, .14], lobby: [2.6, -10.6, 1.2, .1, 1.3, .15], resid: [2.9, -15.4, 1.3, .1, 1.3, .15], gym: [.8, -21.4, 1.1, .1, 1.3, .15], h_living: [-1, -16.8, 2.5, .12, 1.3, 3.35], h_kitchen: [-2.4, -13, .2, .12, 1.3, 3.35], h_bed: [1.2, -13, 2.6, .12, 1.3, 3.35], h_bath: [1, -15.6, 1.5, .12, 1.3, 3.35], h_games: [-4.6, -21.6, .3, .12, 1.3, 3.35], h_bed2: [-.6, -21.6, .1, .12, 1.3, 3.35], h_util: [3, -21.6, .1, .12, 1.3, 3.35], beach: [-20, 46, 3.1, .12, 1.6], prom: [10, 42, 1.5, .08, 1.5], parkold: [-34, 12, 2.6, .12, 1.6], street2: [320, -217, 1.4, .06, 1.4] });
export const freeze = (seed, clock = 1798250400000) => `{ let s = ${seed} >>> 0, now = 0; const R = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; Math.random = R; const D = Date, base = ${clock}; Date.now = () => base + now; window.Date = new Proxy(D, { construct: (T, a) => a.length ? new T(...a) : new T(base + now), apply: () => new D(base + now).toString() }); performance.now = () => now; window.__time = ms => now += ms; window.__seed = n => s = n >>> 0; }`;

/** Puts the player at a place, runs exactly N fixed steps, then draws one frame and returns it. */
export const stand = ([x, z, yaw, pitch, zoom, y = .2], hour, frame, seed, weather) => {
  const g = game; __seed(seed); g.debugW = weather; g.calm = true; g.p.name ||= 'Mani'; if (!g.playing) g.enter(false); document.querySelector('#title').hidden = true;
  g.debugT = (g.debugT || 0) + ((hour * 60 - g.L.minuteOf(g.t)) + 1440) % 1440; Object.assign(g.pos, { x, z, y, r: yaw + Math.PI }); g.way = null; g.mode = 'walk'; g.act = 'idle'; g.setView(yaw, pitch, zoom);
  for (const b of [g.me, ...g.npcs().map(n => n.body)]) { b.t = 0; b.phase = 0; } // people start breathing at a random moment
  if (g.p.it) g.p.it.card = true; if (g.p.hos) g.p.hos.badge = true; if (y > .3 || x > 560 && x < 702 && z < -121 && z > -160) for (let i = 0; i < 70; i++) { __time(1000 / 30); g.tick(1 / 30, false); }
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
