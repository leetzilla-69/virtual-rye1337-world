// Chess rules and a small opponent. No engine or page code. Board: 64 characters, a8 first, h1 last. Capitals are white.
export const START = { b: 'rnbqkbnrpppppppp................................PPPPPPPPRNBQKBNR', w: true, c: 'KQkq', e: -1, n: 0 };
const isW = p => p >= 'A' && p <= 'Z', own = (p, w) => p !== '.' && isW(p) === w, foe = (p, w) => p !== '.' && isW(p) !== w;
const KN = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]], DG = [[1, 1], [1, -1], [-1, 1], [-1, -1]], ST = [[1, 0], [-1, 0], [0, 1], [0, -1]], ALL = [...DG, ...ST];
export function attacked(b, sq, byWhite) {
  const x = sq & 7, y = sq >> 3, at = (a, c) => a < 0 || c < 0 || a > 7 || c > 7 ? '' : b[c * 8 + a], P = byWhite ? s => s.toUpperCase() : s => s;
  const d = byWhite ? 1 : -1; if (at(x - 1, y + d) === P('p') || at(x + 1, y + d) === P('p')) return true; for (const [i, j] of KN) if (at(x + i, y + j) === P('n')) return true; for (const [i, j] of ALL) if (at(x + i, y + j) === P('k')) return true;
  for (const [set, a] of [[DG, 'b'], [ST, 'r']]) for (const [i, j] of set) for (let k = 1; k < 8; k++) { const q = at(x + i * k, y + j * k); if (!q) break; if (q !== '.') { if (q === P(a) || q === P('q')) return true; break; } } return false;
}
/** Every move that obeys piece movement; king safety is checked in legal(). A move is [from, to, promotion]. */
function pseudo(s) {
  const o = [], { b, w } = s; for (let q = 0; q < 64; q++) {
    const p = b[q]; if (!own(p, w)) continue; const x = q & 7, y = q >> 3, k = p.toLowerCase(), on = (a, c) => a >= 0 && c >= 0 && a < 8 && c < 8;
    if (k === 'p') { const d = w ? -1 : 1, last = w ? 0 : 7, put = t => { if (t >> 3 === last) for (const z of 'qrbn') o.push([q, t, z]); else o.push([q, t, '']); }; const f = q + d * 8; if (b[f] === '.') { put(f); if (y === (w ? 6 : 1) && b[f + d * 8] === '.') o.push([q, f + d * 8, '']); } for (const i of [-1, 1]) if (on(x + i, y + d)) { const t = f + i; if (foe(b[t], w) || t === s.e) put(t); } }
    else if (k === 'n' || k === 'k') { for (const [i, j] of k === 'n' ? KN : ALL) if (on(x + i, y + j) && !own(b[(y + j) * 8 + x + i], w)) o.push([q, (y + j) * 8 + x + i, '']); if (k === 'k' && !attacked(b, q, !w)) { const r = w ? 56 : 0; if (s.c.includes(w ? 'K' : 'k') && b[r + 5] === '.' && b[r + 6] === '.' && !attacked(b, r + 5, !w)) o.push([q, r + 6, '']); if (s.c.includes(w ? 'Q' : 'q') && b[r + 1] === '.' && b[r + 2] === '.' && b[r + 3] === '.' && !attacked(b, r + 3, !w)) o.push([q, r + 2, '']); } }
    else for (const [i, j] of k === 'b' ? DG : k === 'r' ? ST : ALL) for (let n = 1; n < 8; n++) { if (!on(x + i * n, y + j * n)) break; const t = (y + j * n) * 8 + x + i * n; if (own(b[t], w)) break; o.push([q, t, '']); if (b[t] !== '.') break; }
  } return o;
}
export function play(s, [f, t, z]) {
  const b = s.b.split(''), p = b[f], k = p.toLowerCase(); let c = s.c, e = -1; const cap = b[t] !== '.' || k === 'p'; if (k === 'p' && t === s.e) b[t + (s.w ? 8 : -8)] = '.'; b[t] = z ? (s.w ? z.toUpperCase() : z) : p; b[f] = '.'; if (k === 'p' && Math.abs(t - f) === 16) e = (t + f) / 2;
  if (k === 'k') { if (Math.abs(t - f) === 2) { const [a, d] = t > f ? [t + 1, t - 1] : [t - 2, t + 1]; b[d] = b[a]; b[a] = '.'; } c = c.replace(s.w ? /[KQ]/g : /[kq]/g, ''); } for (const [q, l] of [[56, 'Q'], [63, 'K'], [0, 'q'], [7, 'k']]) if (f === q || t === q) c = c.replace(l, ''); return { b: b.join(''), w: !s.w, c, e, n: cap ? 0 : s.n + 1 };
}
export const inCheck = (s, w = s.w) => attacked(s.b, s.b.indexOf(w ? 'K' : 'k'), !w);
export const legal = s => pseudo(s).filter(m => !inCheck(play(s, m), s.w));
/** '' while the game goes on, else 'mate', 'stalemate' or 'draw'. */
export function result(s) { if (!legal(s).length) return inCheck(s) ? 'mate' : 'stalemate'; if (s.n >= 100 || /^[.kKbBnN]*$/.test(s.b) && s.b.replace(/\./g, '').length <= 3) return 'draw'; return ''; }
export const perft = (s, d) => d ? legal(s).reduce((a, m) => a + perft(play(s, m), d - 1), 0) : 1;

const VAL = { p: 100, n: 320, b: 335, r: 500, q: 900, k: 0 };
function score(s) { let v = 0; for (let q = 0; q < 64; q++) { const p = s.b[q]; if (p === '.') continue; const w = isW(p), k = p.toLowerCase(), x = q & 7, y = w ? 7 - (q >> 3) : q >> 3, mid = 3.5 - Math.max(Math.abs(x - 3.5), Math.abs(y - 3.5)); v += (w ? 1 : -1) * (VAL[k] + (k === 'p' ? y * y * 1.6 + (x > 2 && x < 5 ? 10 : 0) : k === 'k' ? -mid * 12 : k === 'q' ? mid * 2 : mid * 9)); } return s.w ? v : -v; }
const order = (s, ms) => ms.map(m => [s.b[m[1]] === '.' ? (m[2] ? 800 : 0) : 10 * VAL[s.b[m[1]].toLowerCase()] - VAL[s.b[m[0]].toLowerCase()] + 1000, m]).sort((a, b) => b[0] - a[0]).map(a => a[1]);
function search(s, d, a, z, end) {
  if (performance.now() > end) return score(s); if (d <= 0) { const v = score(s); if (v >= z || d < -3) return v; a = Math.max(a, v); for (const m of order(s, pseudo(s).filter(m => s.b[m[1]] !== '.'))) { const n = play(s, m); if (inCheck(n, s.w)) continue; const q = -search(n, d - 1, -z, -a, end); if (q >= z) return q; if (q > a) a = q; } return a; }
  let any = false; for (const m of order(s, pseudo(s))) { const n = play(s, m); if (inCheck(n, s.w)) continue; any = true; const q = -search(n, d - 1, -z, -a, end); if (q >= z) return q; if (q > a) a = q; } return any ? a : inCheck(s) ? -9e4 - d : 0;
}
/** level 0 easy, 1 steady, 2 strong. Never thinks longer than about a second. */
export function best(s, level = 1, r = Math.random) { const end = performance.now() + [250, 600, 1100][level], ms = order(s, legal(s)); let pick = ms[0], top = -1e9; for (let d = 1; d <= [1, 2, 3][level]; d++) { let a = -1e9, p = null; for (const m of ms) { const q = -search(play(s, m), d - 1, -1e9, 1e9, end) + r() * [90, 14, 4][level]; if (q > a) { a = q; p = m; } } if (performance.now() > end && d > 1) break; pick = p; top = a; } return pick; }
export const GLYPH = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
