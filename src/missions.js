// Story missions and repeatable jobs. A mission is a list of steps; the engine below only knows four kinds of goal.
// go: reach a point. time: seconds for this step. car: you must arrive in a car. lose: shake off the police. night: wait for dark.
import { SPOTS, SUMMIT, VX, HZ, VMIN, VMAX, HMAX, blockType, PASSLINE, canGo } from './citydata.js';

const S = SPOTS;
export const STORY = [
  { id: 's1', name: 'Letters for the ferry', by: 'Uncle Lin', at: [-20, 41], pay: 60, talk: 'You have wheels? Good. My letter must reach the Ferry Terminal before I lose my nerve. Forty years I worked that dock.', steps: [{ say: 'Drive Uncle Lin\'s letter to the Ferry Terminal', go: S['Ferry terminal'], car: 1 }, { say: 'Take the reply to City Hall', go: S['City Hall'], car: 1 }], end: 'The clerk stamps it, frowns, and says a route was never cancelled. It was hidden.' },
  { id: 's2', name: 'The wrong van', by: 'Sofia', at: [336, 5], pay: 90, talk: 'I photographed a van at the docks with no number plate. It goes to Ironworks every night. Get me there before it leaves.', steps: [{ say: 'Reach Ironworks before the van leaves', go: S.Ironworks, time: 170, car: 1 }, { say: 'Someone saw you. Lose the police', lose: 1, stars: 2 }, { say: 'Bring the photos to City Park', go: S['City Park'] }], end: 'In the last picture: crates marked with the old ferry company\'s wheel.' },
  { id: 's3', name: 'Night shift', by: 'Arjun', at: [586, -112], pay: 110, talk: 'A patient needs medicine from the airport cold store. The ambulance is stuck. You drive fast. Please.', steps: [{ say: 'Collect the medicine at the Airport', go: S.Airport, time: 200, car: 1 }, { say: 'Bring it back to City Hall clinic', go: S['City Hall'], time: 200, car: 1 }], end: 'She will be fine. She is a retired signal keeper, and she wants to talk about the light.' },
  { id: 's4', name: 'The keeper\'s road', by: 'The signal keeper', at: [586, -112], pay: 140, talk: 'There were two lights: one at sea, one on the mountain. When both burn, the ferry may sail. Go up and see if mine still stands.', steps: [{ say: 'Drive the Highland Pass to the Summit', go: SUMMIT, car: 1 }, { say: 'Wait for dark at the lookout (20:00)', night: 1, go: SUMMIT, r: 30 }, { say: 'Bring the news to the Stadium car park', go: S.Stadium, car: 1 }], end: 'From the summit you saw it plainly: a light offshore, blinking twice, waiting for an answer.' },
  { id: 's5', name: 'Two lights', by: 'Uncle Lin', at: [-20, 41], pay: 300, talk: 'All this time it was a signal. Somebody is keeping the route alive. Tonight we answer. They will try to stop us.', steps: [{ say: 'Fetch the lamp from Greenfield farms', go: S['Greenfield farms'], time: 200, car: 1 }, { say: 'Lose the police', lose: 1, stars: 3 }, { say: 'Bring the lamp to the end of the old jetty', go: [58, 66], r: 5 }], end: 'You lift the lamp. Two blinks out at sea, then a horn you have never heard before. The ferry is coming home.' },
];
export const GIGS = {
  taxi: { name: 'Taxi fare', about: 'Pick somebody up and drive them where they want to go.', at: [136, 5] }, courier: { name: 'Courier run', about: 'Three drops against the clock.', at: [236, -114] },
  race: { name: 'Street sprint', about: 'Follow the checkpoints. Beat the time for double pay.', at: [636, -414] }, hill: { name: 'Hill climb', about: 'From the foot of the pass to the summit, fast.', at: [436, -1106] }, escape: { name: 'Getaway', about: 'Three stars. Lose them.', at: [-464, -314] },
};
const node = (i, j) => [VX(i), HZ(j)], pick = (r, a) => a[Math.floor(r() * a.length)];
const corner = (r, from, a, b) => { for (let k = 0; k < 60; k++) { const i = VMIN + Math.floor(r() * (VMAX - VMIN + 1)), j = Math.floor(r() * (HMAX + 1)), p = node(i, j), d = Math.hypot(p[0] - from[0], p[1] - from[1]); if (d > a && d < b && [0, 1, 2, 3].some(q => canGo(i, j, q))) return p; } return node(3, 1); };
/** Builds a repeatable job. `r` is a random function, so tests can repeat it. */
export function makeGig(kind, from, r = Math.random) {
  const G = GIGS[kind], far = (a, b) => Math.round(Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1])), base = { id: kind, gig: 1, name: G.name, by: '', talk: G.about };
  if (kind === 'taxi') { const a = corner(r, from, 90, 260), n = pick(r, Object.keys(S).filter(k => k !== 'Summit lookout' && far(S[k], a) > 300)), b = S[n], d = far(a, b); return { ...base, pay: 20 + Math.round(d / 22), steps: [{ say: 'Pick up your passenger', go: a, car: 1 }, { say: `Drive to ${n}`, go: b, car: 1, time: 45 + d / 9 }], end: pick(r, ['"Keep the change."', '"You drive like my aunt. She was a champion."', '"Five stars. The good kind."']) }; }
  if (kind === 'courier') { let p = from; const steps = [1, 2, 3].map(k => { const q = corner(r, p, 220, 620), t = 30 + far(p, q) / 9.5; p = q; return { say: `Drop ${k} of 3`, go: q, time: t, car: 1 }; }); return { ...base, pay: 75, steps, end: 'All parcels delivered.' }; }
  if (kind === 'race') { let p = from; const steps = []; for (let k = 0; k < 7; k++) { const q = corner(r, p, 150, 420); steps.push({ say: `Checkpoint ${k + 1} of 7`, go: q, time: 18 + far(p, q) / 13, car: 1, r: 12 }); p = q; } return { ...base, pay: 120, steps, end: 'Finished. The crowd is mostly pigeons, but they saw it.' }; }
  if (kind === 'hill') { const at = f => PASSLINE[Math.floor(PASSLINE.length * f)], pts = [.1, .2, .3]; return { ...base, pay: 110, steps: [...pts.map((f, k) => ({ say: `Bend ${k + 1}`, go: at(f), time: 38, car: 1, r: 14 })), { say: 'To the summit', go: SUMMIT, time: 45, car: 1, r: 16 }], end: 'Top of the bay.' }; }
  return { ...base, pay: 130, steps: [{ say: 'Lose the police', lose: 1, stars: 3 }], end: 'Not a siren left.' };
}

export class Missions {
  constructor(o) { Object.assign(this, o); this.now = null; }
  get next() { return STORY[this.g.p.story || 0] || null; }
  markers() { const o = []; if (this.now) return o; if (this.next) o.push({ x: this.next.at[0], z: this.next.at[1], name: this.next.name, story: 1 }); for (const k in GIGS) o.push({ x: GIGS[k].at[0], z: GIGS[k].at[1], name: GIGS[k].name, gig: k }); return o; }
  offer(m) { const q = m.story ? this.next : { ...makeGig(m.gig, GIGS[m.gig].at) }; this.ui.talk(q.by || q.name, q.by ? q.name : `Pays A$${q.pay}`, q.talk, [[`Start (A$${q.pay})`, () => { this.ui.close(); this.start(q); }], ['Not now', () => this.ui.close()]]); }
  start(m) { this.now = m; this.i = -1; this.sfx.ding(); this.advance(); }
  advance() { const m = this.now; this.i++; if (this.i >= m.steps.length) return this.finish(); const s = this.step = m.steps[this.i]; this.left = s.time || 0; if (s.stars) this.streets.wanted(s.stars - this.streets.stars); this.g.way = s.go ? { name: s.say, x: s.go[0], z: s.go[1], quest: 1 } : null; this.ui.toast(s.say, 5000); }
  finish() { const m = this.now, g = this.g; this.now = null; g.way = null; this.sfx.ding(); g.L.pay(g.p, m.pay, m.name, g.t); if (!m.gig) g.p.story = (g.p.story || 0) + 1; g.p.stats.jobs = (g.p.stats.jobs || 0) + 1; g.L.boost(g.p.needs, { joy: 20 }); g.saveMe(); this.ui.big(m.name, `Complete. A$${m.pay}`); this.ui.toast(m.end, 9000); }
  fail(why) { if (!this.now) return; const m = this.now; this.now = null; this.g.way = null; this.sfx.bad(); this.ui.big('Job failed', why); this.retry = m; }
  status() { if (!this.now) return null; const s = this.step; return { say: s.say, left: s.time ? Math.max(0, this.left) : null }; }
  update(dt, dark) {
    if (!this.now) return; const s = this.step, g = this.g, p = g.pos; if (s.time) { this.left -= dt; if (this.left <= 0) return this.fail('Out of time.'); } if (s.lose) { if (!this.streets.stars) this.advance(); return; } const ok = !s.go || Math.hypot(p.x - s.go[0], p.z - s.go[1]) < (s.r || 9); if (!ok || (s.car && g.mode !== 'drive' && g.mode !== 'ride') || (s.night && !dark)) return; this.advance();
  }
}
