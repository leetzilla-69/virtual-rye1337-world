// The rules of the nightclub: what the band plays now, where the beat is, how well a move was timed, and what the bar pours. No drawing here.
import { SONGS, SONG_SEC, nowPlaying } from './homesim.js';

export const BAND = 'The Tide Lines';
/** The set of the band, over and over, the same for everybody by the clock. The last one is slow, for two. */
export const SET = [3, 4, 2, 4, 3, 7];
export const PLAY = 74;
/** The song now: i (in SONGS), at (seconds), live (false in the pause between two songs), slow, beat (a number that runs on), left. */
export function set(now = Date.now()) { const q = nowPlaying({ list: SET, t0: 0 }, now), S = SONGS[q.i], live = q.at < PLAY; return { i: q.i, n: q.n, at: q.at, name: S.name, bpm: S.bpm, live, slow: S.bpm < 80, beat: q.at * S.bpm / 60, left: SONG_SEC - q.at, next: SONGS[SET[(q.n + 1) % SET.length]].name }; }
/** How full the place is at an hour of the game day. It never closes: by day it is a quiet rehearsal. */
export function crowd(h) { h = ((h % 24) + 24) % 24; return h >= 21 || h < 3 ? 1 : h >= 18 || h < 5 ? .7 : .35; }
export const MOVES = { step: 'Step', spin: 'Spin', hands: 'Hands up' };
/** A move at a beat position: 2 on the beat, 1 close, 0 beside it. b is the whole beat it belongs to. */
export function judge(beat, bpm) { const b = Math.round(beat), off = Math.abs(beat - b) * 60 / bpm; return { b, q: off < .1 ? 2 : off < .19 ? 1 : 0 }; }
/** One dancer. seq: moves without a miss; pts; last: the last move and its beat. Tapping twice in one beat counts once, as a miss. */
export const fresh = () => ({ pts: 0, seq: 0, best: 0, n: 0, last: null, both: 0 });
export function move(d, m, beat, bpm, song = 0) { const j = judge(beat, bpm); if (d.last && d.last.b === j.b && d.last.s === song) j.q = 0; const seq = j.q ? d.seq + 1 : 0, same = d.last?.m === m ? .5 : 1; return { ...d, q: j.q, n: d.n + 1, seq, best: Math.max(d.best, seq), pts: d.pts + (j.q ? Math.round(j.q * 5 * same * (1 + Math.min(seq, 20) / 10)) : 0), last: { m, b: j.b, s: song, q: j.q } }; }
/** Two people who make the same move on the same beat, or the next one. */
export const together = (a, b) => !!(a && b && a.q && b.q && a.m === b.m && a.s === b.s && Math.abs(a.b - b.b) <= 1);
export const word = p => p < 60 ? 'You found the floor.' : p < 200 ? 'People make a little room for you.' : p < 500 ? 'The singer points at you.' : 'The whole floor dances with you.';

/** What the bar pours. No alcohol: everybody still has to get home. */
export const BAR = {
  neontide: { name: 'Neon Tide', food: 2, joy: 22, energy: 8, drink: 1, color: 0x35c6e8 }, sunsetfizz: { name: 'Sunset fizz', food: 2, joy: 20, energy: 8, drink: 1, color: 0xff8a4c }, pinkcoral: { name: 'Pink coral', food: 3, joy: 22, energy: 6, drink: 1, color: 0xff6fa8 }, limerush: { name: 'Lime rush', food: 1, joy: 16, energy: 16, drink: 1, color: 0x9be04a },
  satayplate: { name: 'Satay plate', food: 34, joy: 16, color: 0xb8743a }, chips: { name: 'Sweet potato chips', food: 22, joy: 12, color: 0xe88a3a }, dates: { name: 'Chocolate dates', food: 14, joy: 18, color: 0x5a3322 },
};
export const CARD = { name: 'Night menu', starters: ['chips'], mains: ['satayplate'], sweets: ['dates'], drinks: ['neontide', 'sunsetfizz', 'pinkcoral', 'limerush'] };
