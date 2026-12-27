// Furniture of the houses, put down in small open places by hand: huts, kiosks, shelters.
import * as THREE from 'three';
import { Builder } from './build.js';
import { PIECES, Fit, Local, decorMaterials } from './decor.js';
import './wares.js';
/** list: [piece, x, y, z, turned, options] */
export function dress(parent, sp, list) {
  decorMaterials(); const f = { b: new Builder(), bits: { cube: [], tube: [], ball3: [] }, small: 0 }, g = new THREE.Group();
  list.forEach(([n, x, y, z, ry, o0], i) => { const p = PIECES[n], o = p[4] || {}, t = Math.abs(Math.sin(ry)) > .5; p[3](new Local(f, x, y + (o.wall ? o.y : 0), z, ry), { ...o0 }, i); if (!o.wall && !o.flat && !o.ceil) sp.solid(x, y, z, t ? p[1] : p[0], p[2], t ? p[0] : p[1], p[2] < 1.35 ? { low: 1 } : {}); });
  g.add(f.b.group({ cast: false })); Fit.prototype.done.call(f, g); parent.add(g); return g;
}
