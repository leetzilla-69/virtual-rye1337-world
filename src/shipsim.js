// The cruise ship's voyage. Where she is follows from the clock alone, so everybody sees her in the same place.
export const SHIP = { name: 'Aurelia Star', w: 18, l: 118, draft: 3 };
/** side: which side of the ship the pier is on, -1 port, 1 starboard. pier: where you stand to board. */
export const BERTHS = [{ name: 'Ferry terminal', x: 940, z: 166, side: -1, pier: [940, 153.5] }, { name: 'Palm Island', x: 215, z: 250, side: 1, pier: [215, 262.5] }];
export const ROUTE = [[940, 166], [860, 166], [760, 174], [600, 200], [440, 236], [310, 250], [215, 250], [130, 250], [0, 220], [-150, 186], [-330, 192], [-490, 262], [-575, 400], [-545, 535], [-420, 600], [-200, 592], [0, 566], [200, 580], [380, 640], [565, 684], [750, 655], [930, 570], [1070, 455], [1140, 330], [1130, 230], [1070, 180], [1000, 166]];
const N = 24, PTS = [], CUM = [0]; { const n = ROUTE.length, q = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); for (let i = 0; i <= n; i++) for (let k = 0; k < (i < n ? N : 1); k++) { const P = [-1, 0, 1, 2].map(o => ROUTE[(i + o + n) % n]); PTS.push([0, 1].map(j => q(P[0][j], P[1][j], P[2][j], P[3][j], k / N))); } for (let i = 1; i < PTS.length; i++) CUM.push(CUM[i - 1] + Math.hypot(PTS[i][0] - PTS[i - 1][0], PTS[i][1] - PTS[i - 1][1])); }
export const LENGTH = CUM[CUM.length - 1], STOP1 = CUM[6 * N], V = 11, ACC = .28;
const sail = d => { const ta = V / ACC; return { d, T: d / V + ta, at: t => { const T = d / V + ta; t = Math.min(T, Math.max(0, t)); return t < ta ? [ACC * t * t / 2, ACC * t] : t < T - ta ? [V * ta / 2 + V * (t - ta), V] : [d - ACC * (T - t) ** 2 / 2, ACC * (T - t)]; } }; };
const LEGS = [sail(STOP1), sail(LENGTH - STOP1)]; export const WAIT = [120, 90], CYCLE = WAIT[0] + LEGS[0].T + WAIT[1] + LEGS[1].T;
const along = s => { let a = 0, b = CUM.length - 1; while (b - a > 1) { const m = (a + b) >> 1; CUM[m] <= s ? a = m : b = m; } const k = (s - CUM[a]) / (CUM[b] - CUM[a] || 1), p = PTS[a], q = PTS[b]; return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; };
/** ms → { x, z, r, v, at: berth she lies at or -1, next: next berth, eta: seconds until she arrives there, or leaves }. */
export function voyage(ms) {
  let t = (ms / 1000) % CYCLE, s, v = 0, at = -1, next, eta; if (t < WAIT[0]) { s = 0; at = 0; next = 1; eta = WAIT[0] - t; } else if ((t -= WAIT[0]) < LEGS[0].T) { [s, v] = LEGS[0].at(t); next = 1; eta = LEGS[0].T - t; } else if ((t -= LEGS[0].T) < WAIT[1]) { s = STOP1; at = 1; next = 0; eta = WAIT[1] - t; } else { t -= WAIT[1]; [s, v] = LEGS[1].at(t); s += STOP1; next = 0; eta = LEGS[1].T - t; }
  const p = along(s), f = along(Math.min(LENGTH, s + 14)), b = along(Math.max(0, s - 14)), r = at >= 0 ? -Math.PI / 2 : Math.atan2(f[0] - b[0], f[1] - b[1]); return { x: p[0], z: p[1], r, v, at, next, eta };
}
export const toWorld = (S, x, z) => [S.x + x * Math.cos(S.r) + z * Math.sin(S.r), S.z - x * Math.sin(S.r) + z * Math.cos(S.r)];
export const toShip = (S, x, z) => { const dx = x - S.x, dz = z - S.z, c = Math.cos(S.r), s = Math.sin(S.r); return [dx * c - dz * s, dx * s + dz * c]; };
export const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
/** What the dining room serves: recipe ids, all included in the ticket. */
export const MENU = { starters: ['soup', 'popcorn'], mains: ['nasilemak', 'burger', 'friedrice', 'ayam', 'dhal'], sweets: ['pancakes', 'pie', 'cendol'] };
export const SOUVENIRS = { model: ['Little Aurelia Star', 24], cap: ["Captain's cap", 18], shell: ['Shell from Coral Cay', 6], globe: ['Snow globe with no snow', 12], postcard: ['Postcard of the lighthouse', 2], bear: ['Sailor bear', 20] };
export const cleanShip = o => { const s = o && typeof o === 'object' ? o : {}; return { cabin: Number.isInteger(s.cabin) && s.cabin > 0 && s.cabin < 9 ? s.cabin : 0, trips: Number.isFinite(s.trips) ? s.trips : 0, souv: Object.fromEntries(Object.entries(s.souv && typeof s.souv === 'object' ? s.souv : {}).filter(([k, n]) => SOUVENIRS[k] && n > 0)), hoops: Number.isFinite(s.hoops) ? s.hoops : 0 }; };
