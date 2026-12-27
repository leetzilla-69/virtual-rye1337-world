// Movie nights as rules: what kind of source an address is, where a film should be at a moment, subtitles, and the session itself.
// The same session rules run on the server (supabase/migrations/0006_movies.sql). Here they serve offline play and the tests.

/** Films that may be shown freely, on the Internet Archive with the licence stated there. [name, year, minutes, about, item, file, subtitles] */
export const CATALOGUE = [
  ['His Girl Friday', 1940, 92, 'Romantic comedy. A newspaper editor tries to stop his ex-wife marrying somebody else.', 'his_girl_friday', 'his_girl_friday.mp4', 'his_girl_friday.asr.srt'],
  ['The General', 1926, 107, 'Silent comedy. Buster Keaton, a train, and the girl he wants to impress.', 'General.1926', 'Genera%C5%82.(1926).mp4'],
  ['Steamboat Bill, Jr.', 1928, 71, 'Silent comedy. The one where the house falls around him.', 'steamboat-bill-jr.-1928_202505', 'Steamboat%20Bill%2C%20Jr.%20%281928%29.mp4'],
  ['House on Haunted Hill', 1959, 75, 'Horror. Vincent Price offers a fortune for one night in his house.', 'The_House_On_Haunted_Hill', 'The_House_On_Haunted_Hill.mp4', 'The_House_On_Haunted_Hill.asr.srt'],
  ['Night of the Living Dead', 1968, 95, 'Horror. A farmhouse, a long night, and the dead outside.', 'Night.Of.The.Living.Dead_1080p', 'NightOfTheLivingDead_720p.mp4', 'NightOfTheLivingDead_DVD5.asr.srt'],
  ['Nosferatu', 1922, 94, 'Silent horror. The first great vampire.', 'Nosferatu1922', 'Nosferatu-smaller2.mp4'],
  ['Sintel', 2010, 15, 'Animated fantasy. A girl looks for the dragon she raised.', 'Sintel', 'sintel-2048-stereo.mp4'],
  ['Tears of Steel', 2012, 12, 'Science fiction. Robots, Amsterdam, and an old love.', 'Tears-of-Steel', 'tears_of_steel_720p.mp4'],
  ['Big Buck Bunny', 2008, 10, 'Animated comedy. A gentle rabbit has had enough.', 'BigBuckBunny_328', 'BigBuckBunny_512kb.mp4'],
  ['Elephants Dream', 2006, 11, 'Animated. Two men inside a strange machine.', 'ElephantsDream', 'ed_1024_512kb.mp4'],
].map(([n, year, min, about, item, file, sub]) => ({
  n, year, min, about,
  src: {
    t: 'video',
    u: `https://archive.org/download/${item}/${file}`,
    n,
    ...(sub ? { s: `https://archive.org/download/${item}/${sub}` } : {})
  }
}));

/** Services that never play inside another page. They are opened next to the game, each person with their own account. */
export const SERVICES = [
  ['Netflix', 'https://www.netflix.com/'],
  ['Disney+', 'https://www.disneyplus.com/'],
  ['Prime Video', 'https://www.primevideo.com/'],
  ['Apple TV', 'https://tv.apple.com/'],
  ['Viu', 'https://www.viu.com/'],
  ['MUBI', 'https://mubi.com/']
];

// Block NetMirror and the associated domains.
const UNLICENSED = /netmirror|net-?mirror|(^|\.)net(11|22|27)\.cc$/;

const nameOf = u => {
  try {
    return decodeURIComponent(u.pathname.split('/').filter(Boolean).pop() || u.hostname)
      .replace(/\.[a-z0-9]{2,4}$/i, '')
      .replace(/[._+]+/g, ' ')
      .trim()
      .slice(0, 80) || u.hostname;
  } catch {
    return u.hostname;
  }
};

/** Turns what somebody pasted into a source, or says why not. */
export function parse(text, here = '') {
  let u;
  const raw = String(text || '').trim();

  if (!raw) return { why: 'Paste a link first.' };
  if (raw.length > 1500) return { why: 'That link is too long.' };

  try {
    u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : 'https://' + raw);
  } catch {
    return { why: 'That is not a link.' };
  }

  if (u.protocol !== 'https:' && !(here && u.origin === here))
    return { why: 'Only links that start with https:// work here.' };

  if (u.username || u.password)
    return { why: 'This link carries a login. Do not share that.' };

  const h = u.hostname.toLowerCase().replace(/^(www|m|music)\./, '');

  if (UNLICENSED.test(h))
    return { why: 'That site shows films without a licence, so the game does not open it.' };

  if (!(here && u.origin === here) &&
    (/^(localhost|.*\.local|.*\.internal|\[.*\]|\d+(\.\d+){3})$/.test(h) || !h.includes('.')))
    return { why: 'Your friend could not open that address.' };

  if (['youtube.com', 'youtu.be', 'youtube-nocookie.com'].includes(h)) {
    const id = h === 'youtu.be'
      ? u.pathname.slice(1)
      : u.searchParams.get('v') || (/^\/(embed|shorts|live|v)\/([^/]+)/.exec(u.pathname) || [])[2];

    return /^[\w-]{11}$/.test(id || '')
      ? { src: { t: 'youtube', u: id, n: 'YouTube video' } }
      : { why: 'That YouTube link has no video in it.' };
  }

  if (h === 'vimeo.com' || h === 'player.vimeo.com') {
    const m = /\/(?:video\/|channels\/[^/]+\/)?(\d{5,12})(?:\/([0-9a-f]{6,20}))?/.exec(u.pathname);
    const k = m?.[2] || u.searchParams.get('h');

    return m
      ? { src: { t: 'vimeo', u: m[1] + (/^[0-9a-f]{6,20}$/.test(k || '') ? '/' + k : ''), n: 'Vimeo video' } }
      : { why: 'That Vimeo link has no video in it.' };
  }

  if (h === 'archive.org') {
    const m = /^\/(details|embed)\/([\w.-]+)/.exec(u.pathname);
    if (m) return { item: m[2] };
  }

  if (/\.m3u8$/i.test(u.pathname))
    return { src: { t: 'hls', u: u.href, n: nameOf(u) } };

  if (/\.(mp4|m4v|webm|ogv|mov)$/i.test(u.pathname))
    return { src: { t: 'video', u: u.href, n: nameOf(u) } };

  return {
    src: {
      t: 'link',
      u: u.href,
      n: (SERVICES.find(([, s]) => new URL(s).hostname.replace(/^www\./, '') === h)?.[0] || h).slice(0, 80)
    }
  };
}

/** The Internet Archive only lets other pages read its text files through this address. */
export const subsAt = u =>
  u.replace(/^https:\/\/archive\.org\/download\//, 'https://archive.org/cors/');

/** The old 512kb copies take half a minute to start, and very large files stutter on a phone. */
const rank = f => /512kb/i.test(f.name) ? 1 : +f.size > 1.5e9 ? 2 : 0;

/** Picks the file to play from the answer of archive.org/metadata. */
export function fromArchive(item, d) {
  const F = Array.isArray(d?.files) ? d.files : [];
  const v = F.filter(f => /\.(mp4|webm)$/i.test(f.name || ''))
    .sort((a, b) => rank(a) - rank(b) || (+a.size || 9e12) - (+b.size || 9e12))[0];
  const s = F.find(f => /\.(srt|vtt)$/i.test(f.name || ''));
  const at = n => `https://archive.org/download/${item}/${n.split('/').map(encodeURIComponent).join('/')}`;

  return v
    ? { t: 'video', u: at(v.name), n: String(d.metadata?.title || item).slice(0, 100), ...(s ? { s: at(s.name) } : {}) }
    : null;
}

/** A source from outside is only used when it still parses to the same thing. */
export function okSource(s, here = '') {
  if (!s || typeof s !== 'object' || typeof s.u !== 'string' || typeof s.n !== 'string') return false;
  if (s.t === 'file') return /^\d{1,14}$/.test(s.u);
  if (s.t === 'youtube') return /^[\w-]{11}$/.test(s.u);
  if (s.t === 'vimeo') return /^\d{5,12}(\/[0-9a-f]{6,20})?$/.test(s.u);
  if (!['video', 'hls', 'link'].includes(s.t)) return false;

  const p = parse(s.u, here);

  return (p.src?.t === s.t) &&
    (s.s === undefined || typeof s.s === 'string' && (() => {
      try {
        const q = new URL(s.s);
        return q.protocol === 'https:' || q.origin === here;
      } catch {
        return false;
      }
    })());
}

/** Where the film should be now, in seconds. at and now are server times in milliseconds. */
export const place = (s, at, now) =>
  !s ? 0 : s.pos + (s.playing ? Math.max(0, now - at) / 1000 : 0);

/** What to do about a difference. */
export function correct(diff, soft) {
  const a = Math.abs(diff);
  if (soft) return a < .12 ? { rate: 1 } : a < 1.5
    ? { rate: 1 - Math.sign(diff) * Math.min(.08, a * .12) }
    : { seek: 1, rate: 1 };
  return a < 1 ? {} : { seek: 1 };
}

/** The difference between our clock and the server's. */
export class Clock {
  constructor() {
    this.L = [];
    this.off = 0;
  }

  add(sent, got, server) {
    if (!Number.isFinite(server)) return;
    this.L.push([got - sent, server - (sent + got) / 2]);
    if (this.L.length > 12) this.L.shift();
    this.off = this.L.slice().sort((a, b) => a[0] - b[0])[0][1];
  }

  now(t = Date.now()) {
    return t + this.off;
  }
}

/** Subtitles, srt or vtt → [[from, to, text]] */
export function cues(text) {
  const T = t => {
    const m = /(?:(\d+):)?(\d+):(\d+)[.,](\d+)/.exec(t);
    return m ? (+((m[1] || 0)) * 3600) + +m[2] * 60 + +m[3] + +('0.' + m[4]) : NaN;
  };

  const out = [];

  for (const b of String(text).slice(0, 2e6).replace(/\r/g, '').split(/\n\s*\n/)) {
    const L = b.split('\n');
    const i = L.findIndex(l => l.includes('-->'));
    if (i < 0) continue;

    const [a, z] = L[i].split('-->').map(T);
    const t = L.slice(i + 1).join('\n').replace(/<[^>]*>|\{[^}]*\}/g, '').trim();

    if (Number.isFinite(a) && z > a && t) out.push([a, z, t]);
  }

  return out.sort((p, q) => p[0] - q[0]);
}

export function cueAt(L, t) {
  let lo = 0, hi = L.length - 1, k = -1;

  while (lo <= hi) {
    const m = (lo + hi) >> 1;
    if (L[m][0] <= t) {
      k = m;
      lo = m + 1;
    } else {
      hi = m - 1;
    }
  }

  return k >= 0 && L[k][1] > t ? L[k][2] : '';
}

export const clock = s => {
  s = Math.max(0, Math.floor(s || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor(s / 60) % 60;
  const q = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${q}` : `${m}:${q}`;
};

/** The session rules. r: { rev, s, at, history }; who: the player's id. */
export function step(r, todo, d, who, now) {
  r = structuredClone(r || { rev: 0, s: null, at: now, history: [] });

  const s = r.s;
  const may = s && (s.control === 'both' || s.host === who);
  const num = v => Number.isFinite(v) && v >= 0 && v <= 86400;
  let done = false;

  if (todo === 'open') {
    if (!['video', 'hls', 'youtube', 'vimeo', 'file', 'link'].includes(d.src?.t) ||
      !d.src.u || d.src.u.length > 1500 || (d.src.n || '').length > 120)
      throw Error('bad source');

    r.s = {
      src: d.src,
      playing: false,
      pos: 0,
      host: who,
      control: 'both',
      sid: r.rev + 1,
      agreed: []
    };
    r.at = now;
    done = true;
  } else if (todo === 'forget') {
    if (Number.isInteger(d.i)) {
      r.history.splice(d.i, 1);
      done = true;
    }
  } else if (s && ['play', 'pause', 'seek'].includes(todo) && may) {
    if (!num(d.pos)) throw Error('bad place');
    s.pos = d.pos;
    if (todo !== 'seek') s.playing = todo === 'play';
    r.at = now;
    done = true;
  } else if (s && todo === 'control' && s.host === who && ['both', 'host'].includes(d.v)) {
    s.control = d.v;
    done = true;
  } else if (s && todo === 'close' && may) {
    r.s = null;
    done = true;
  } else if (s && todo === 'agree' && !s.agreed.includes(who)) {
    s.agreed.push(who);
    if (s.agreed.length === 2)
      r.history = [{ n: s.src.n || '', d: now }, ...r.history].slice(0, 200);
    done = true;
  }

  if (done) r.rev++;
  return { ...r, now, me: who, done };
}
