// One global graphics variable: LEVEL, 0 to 9. LEVEL 0 is the original picture and runs none of the new code.
// Built so far: 0 and 1. Keys 2 to 9 are accepted and remembered, and draw the highest level that exists.
import * as THREE from 'three';
import { Detail } from './detail.js';

export const BUILT = 1, KEY = 'rye1337.level';
export const cleanLevel = v => { const n = Math.round(+v); return v !== null && v !== '' && Number.isFinite(n) ? Math.max(0, Math.min(9, n)) : null; };

export function graphics({ g, ctx, scene, sp, places, start }) {
  const head = new THREE.Vector3(), saved = (() => { try { return localStorage.getItem(KEY); } catch { return null; } })(); let level = 0;
  const detail = g.detail = new Detail({ scene, sp, city: g.city, skip: ctx.treeTrunks, spots: places });
  g.setLevel = (n, keep = false) => { n = cleanLevel(n); if (n === null) return level; level = n; const real = Math.min(n, BUILT); detail.show(real >= 1); if (keep) try { localStorage.setItem(KEY, String(n)); } catch { /* not saved */ } return n; };
  Object.defineProperty(window, 'LEVEL', { configurable: true, get: () => level, set: n => { g.setLevel(n); } });
  g.setLevel(cleanLevel(start) ?? cleanLevel(saved) ?? BUILT);
  /** Before each drawn frame. */
  return { frame(cam, night, me) { if (!level) return; detail.setQuality(g.quality); const hide = g.ship?.on || g.sea?.wasUnder; detail.root.visible = !hide; if (!hide) detail.update(cam, night, me && head.set(me.x, me.y + 1.35, me.z), g.streets?.traffic); } };
}
