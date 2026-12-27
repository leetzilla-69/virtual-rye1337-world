// One global graphics variable: LEVEL, 0 to 9. LEVEL 0 is the original picture and runs none of the new code.
// Built so far: 0 and 1. Keys 2 to 9 are accepted and remembered, and draw the highest level that exists.
import * as THREE from 'three';
import { Detail } from './detail.js';

export const BUILT = 1, KEY = 'rye1337.level';
/** Steps that LEVEL 1 takes by itself while the game runs too slowly: [detail distance, sharpness]. */
export const EASE = [[1, 1], [.8, .85], [.62, .72], [.48, .6]];
/** Pure rule: too slow for 2 s goes one step down; smooth for 12 s goes one up, but never back to a step that was too slow. */
export function ease(s, fps, dt) { if (fps < 42) { s.slow += dt; s.fast = 0; } else { s.slow = 0; s.fast = fps > 56 ? s.fast + dt : 0; } if (s.slow > 2 && s.step < EASE.length - 1) { s.floor = Math.max(s.floor, s.step + 1); s.step++; s.slow = -1; return true; } if (s.fast > 12 && s.step > s.floor) { s.step--; s.fast = 0; return true; } return false; }
export const cleanLevel = v => { const n = Math.round(+v); return v !== null && v !== '' && Number.isFinite(n) ? Math.max(0, Math.min(9, n)) : null; };

export function graphics({ g, ctx, scene, sp, places, start }) {
  const head = new THREE.Vector3(), saved = (() => { try { return localStorage.getItem(KEY); } catch { return null; } })(); let level = 0, last = 0; const E = g.ease = { step: 0, floor: 0, slow: 0, fast: 0 }, apply = () => { const [k, sharp] = level ? EASE[E.step] : [1, 1]; E.k = k; detail.setScale(k); if ((g.sharp ?? 1) !== sharp) { g.sharp = sharp; g.resize?.(); } };
  /** The sun moves slowly, so its shadow map is not drawn again in every frame. LEVEL 0 keeps the original way. */
  const eye = new THREE.Vector3(1e9, 0, 0); let age = 0; const shadows = cam => { const s = g.env?.()?.sun?.shadow; if (!s) return; if (!level) { s.autoUpdate = true; return; } s.autoUpdate = false; if (++age >= (g.quality === 'high' ? 2 : 3) || eye.distanceToSquared(cam.position) > 4 || !s.map) { s.needsUpdate = true; age = 0; eye.copy(cam.position); } };
  const detail = g.detail = new Detail({ scene, sp, city: g.city, skip: ctx.treeTrunks, spots: places });
  g.setLevel = (n, keep = false) => { n = cleanLevel(n); if (n === null) return level; level = n; const real = Math.min(n, BUILT); detail.show(real >= 1); Object.assign(E, { step: 0, floor: 0, slow: 0, fast: 0 }); apply(); if (keep) try { localStorage.setItem(KEY, String(n)); } catch { /* not saved */ } return n; };
  Object.defineProperty(window, 'LEVEL', { configurable: true, get: () => level, set: n => { g.setLevel(n); } });
  g.setLevel(cleanLevel(start) ?? cleanLevel(saved) ?? BUILT);
  /** Before each drawn frame. */
  return { frame(cam, night, me) { shadows(cam); if (!level) return; if (g.quality !== E.q) { Object.assign(E, { q: g.quality, step: 0, floor: 0, slow: -2, fast: 0 }); apply(); } const now = performance.now(), dt = Math.min(.25, (now - last) / 1000); last = now; if (g.playing && ease(E, g.fps, dt)) apply(); detail.setQuality(g.quality); detail.setScale((E.k ?? 1) * (g.isIndoors(cam.position) || g.sites.some(s => s.inside(cam.position)) ? .6 : 1)); const hide = g.ship?.on || g.sea?.wasUnder; detail.root.visible = !hide; if (!hide) detail.update(cam, night, me && head.set(me.x, me.y + 1.35, me.z), g.streets?.traffic); } };
}
