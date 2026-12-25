// All sound is synthesised here, so there are no audio files to license or download.
let ac, master, amb = {}, on = true, birds = 0, tune = null, noiseBuf;
const N = (type, f, q = 1) => { const n = ac.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; return n; };
export function start() {
  if (ac) { ac.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); master = ac.createGain(); master.gain.value = on ? .7 : 0; master.connect(ac.destination);
  noiseBuf = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const loop = (type, f, q) => { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = noiseBuf; s.loop = true; g.gain.value = 0; const l = N(type, f, q); s.connect(l).connect(g).connect(master); s.start(0, Math.random() * 2); return { g, l }; };
  amb = { wind: loop('lowpass', 320, .6), sea: loop('lowpass', 620, .4), rain: loop('highpass', 1500, .3), city: loop('lowpass', 130, .8), room: loop('lowpass', 90, 1), sizzle: loop('highpass', 3600, .5), water: loop('bandpass', 2300, .6) };
}
export const mute = m => { on = !m; if (ac) master.gain.setTargetAtTime(on ? .7 : 0, ac.currentTime, .05); };
function tone(f, len, vol = .1, type = 'sine', at = 0, slide = 0) { if (!ac || !on) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(f * slide, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(master); o.start(t); o.stop(t + len + .02); }
function puff(f, len, vol, type = 'bandpass', at = 0) { if (!ac || !on) return; const s = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime + at; s.buffer = noiseBuf; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(N(type, f, 1)).connect(g).connect(master); s.start(t, Math.random() * 2.5, len); }
export const sfx = {
  step: (hard, wet) => puff(hard ? 900 + Math.random() * 300 : 420, .07, hard ? .055 : .045, 'bandpass') || (wet && puff(2600, .09, .03)), tap: () => tone(620, .06, .05, 'triangle'), open: () => { puff(500, .16, .1); tone(180, .12, .05); }, pick: () => tone(520, .09, .07, 'triangle', 0, 1.5), coin: () => { tone(988, .1, .08, 'triangle'); tone(1319, .28, .08, 'triangle', .08); }, bad: () => tone(196, .22, .08, 'triangle', 0, .8),
  chop: () => { puff(1500, .05, .22); tone(150, .05, .12); }, ding: () => [784, 988, 1175].forEach((f, i) => tone(f, .5, .07, 'sine', i * .09)), msg: () => { tone(880, .12, .07); tone(1174, .2, .07, 'sine', .1); }, thunder: () => { for (let i = 0; i < 5; i++) puff(90 + i * 20, 1.4 + i * .3, .35, 'lowpass', .5 + i * .22); }, meow: () => { tone(620, .35, .05, 'sawtooth', 0, .72); }, shutter: () => { puff(3000, .04, .2); puff(2000, .05, .16, 'bandpass', .09); }, switch: () => puff(2400, .03, .16), page: () => puff(3200, .1, .05),
};
/** Levels follow the scene. s: {wind, rain, sea 0..1, indoors, night, sizzle, water, music, city} */
export function ambience(dt, s) {
  if (!ac) return; const T = ac.currentTime, set = (n, v) => amb[n].g.gain.setTargetAtTime(v, T, .35), q = s.indoors ? .22 : 1, swell = .7 + .3 * Math.sin(T * .55) + .12 * Math.sin(T * 1.3);
  set('wind', (.012 + s.wind * .05) * q); set('sea', s.sea * .2 * swell * q); set('rain', s.rain * .11 * (s.indoors ? .4 : 1)); amb.rain.l.frequency.setTargetAtTime(s.indoors ? 500 : 1500, T, .4); set('city', .09 * q * s.city); set('room', s.indoors ? .05 : 0); set('sizzle', s.sizzle ? .06 : 0); set('water', s.water ? .06 : 0);
  birds -= dt; if (birds < 0 && !s.indoors && s.rain < .1) { birds = 1.5 + Math.random() * 5; if (!s.night) { const f = 2300 + Math.random() * 1700, n = 2 + Math.random() * 4 | 0; for (let i = 0; i < n; i++) tone(f * (1 + Math.random() * .12), .09, .014, 'sine', i * .13, 1.25); } else for (let i = 0; i < 6; i++) tone(4300, .03, .006, 'sine', i * .055); }
  if (s.music && !tune) { let i = 0; const ch = [[262, 330, 392, 494], [220, 262, 330, 392], [175, 220, 262, 330], [196, 247, 294, 349]]; const play = () => { const c = ch[(i >> 3) % 4]; if (i % 8 === 0) { tone(c[0] / 2, 2.2, .06 * tuneVol, 'triangle'); c.forEach((f, k) => tone(f, 2.0, .02 * tuneVol, 'sine', k * .03)); } if (Math.random() < .55) tone(c[Math.random() * 4 | 0] * 2, .7, .03 * tuneVol, 'triangle'); if (i % 4 === 2) puff(5200, .05, .018 * tuneVol, 'highpass'); i++; }; tune = setInterval(play, 310); } if (!s.music && tune) { clearInterval(tune); tune = null; } tuneVol = s.musicVol ?? 1;
}
let tuneVol = 1;
