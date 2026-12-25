// Work, property, cars, fish and bowling as plain rules, so they can be tested without a screen.
import { clamp } from './logic.js';

// ---------- careers ----------
// A shift is four cases. Each case: what you see, the options (the first is the right one), and why.
export const CAREERS = {
  it: { name: 'IT engineer', firm: 'Bay Systems', titles: ['Help desk', 'IT engineer', 'Senior engineer', 'Infrastructure lead'], pay: [60, 95, 140, 210], intro: 'The ticket queue never sleeps. Read the screen, choose the right fix.', cases: [
    ['$ df -h /var\n/dev/sda3  40G  40G  0  100%\nThe web shop cannot write its logs.', ['Find what is filling /var, then rotate the logs', 'Reinstall the server', 'Add more memory', 'Change the IP address'], 'The disk is full. Clear space, then fix the cause so it stays clear.'],
    ['$ systemctl status nginx\nActive: failed\nnginx: [emerg] unexpected "}" in shop.conf:41', ['Correct line 41, run nginx -t, then restart', 'Reboot until it works', 'Delete nginx', 'Open port 41'], 'The service tells you the file and the line. Test the config before you restart.'],
    ['$ ping 10.20.0.1    ok\n$ ping 1.1.1.1      ok\n$ ping shop.bay     Name not known', ['Check the DNS settings', 'Replace the network cable', 'Restart the router', 'Buy a new switch'], 'Addresses work and names do not. That is DNS.'],
    ['Permissions 0644 for "id_ed25519" are too open.\nThis private key will be ignored.', ['chmod 600 the key', 'chmod 777 the key', 'Email the key to yourself', 'Turn SSH off'], 'A private key must be readable only by its owner.'],
    ['A caller says: "I am the director. Read me the admin password now."', ['Refuse, and verify by the known number', 'Read it out quickly', 'Send it by chat', 'Change it to 1234'], 'Real directors survive a call back. Urgency is the trick.'],
    ['$ uptime\nload average: 31.8, 30.9, 28.4  (4 CPUs)\nThe booking page is slow.', ['Use top to find the busy process', 'Pull the power', 'Clear the browser cache', 'Rename the server'], 'Load far above the CPU count. Look at who is using it before acting.'],
    ['Last night: "Backup completed." Nobody has ever restored one.', ['Restore a copy to a test machine', 'Relax, it says completed', 'Delete the old backups', 'Back up twice as often'], 'A backup counts once a restore has worked.'],
    ['One of two disks in the RAID 1 pair shows FAILED. The system still runs.', ['Confirm which disk, then swap that one', 'Swap the healthy disk', 'Ignore it', 'Format both'], 'The mirror is carrying you. Check the serial number before you pull anything.'],
    ['The certificate for pay.bay expires tomorrow.', ['Renew it today and set up a reminder', 'Tell users to click through the warning', 'Turn off HTTPS', 'Wait and see'], 'An expired certificate stops payments. Automate the next one.'],
    ['Forty people got a mail: "Your mailbox is full, log in here". Two clicked.', ['Reset both passwords and block the link', 'Say nothing', 'Reply to the sender', 'Delete all mailboxes'], 'Contain first, then tell everybody what it looked like.'],
    ['$ ls -l deploy.sh\n-rw-r--r-- 1 ops ops 812 deploy.sh\n$ ./deploy.sh\nPermission denied', ['chmod +x deploy.sh', 'Run everything as root', 'Rename it to .exe', 'Reinstall the shell'], 'The file has no execute bit.'],
    ['A patch needs a reboot of the ticket server. It is 12:10, the busiest hour.', ['Book tonight\'s maintenance window', 'Reboot right now', 'Never patch it', 'Unplug the network'], 'Planned downtime is a favour. Surprise downtime is an incident.'],
  ] },
  nurse: { name: 'Nurse', firm: 'Bay Clinic', titles: ['Ward assistant', 'Nurse', 'Senior nurse', 'Ward manager'], pay: [60, 90, 135, 200], intro: 'Keep calm, check twice, see the sickest first.', cases: [
    ['Four people wait: a sprained ankle, a repeat prescription, chest pain with sweating, a cough.', ['Chest pain with sweating', 'The sprained ankle', 'The repeat prescription', 'Whoever came first'], 'Possible heart trouble cannot wait. The others can.'],
    ['You are about to give a medicine. The wristband says Lim A. H. The chart says Lim A. K.', ['Stop and confirm who the patient is', 'Give it, the name is close', 'Ask the next bed', 'Correct the chart yourself'], 'Two identifiers must match before any medicine.'],
    ['You move from one patient to the next.', ['Clean your hands', 'Change your shoes', 'Put the same gloves back on', 'Nothing, you were quick'], 'Hand hygiene between patients prevents more infections than anything else.'],
    ['The chart says the patient is allergic to penicillin. The order is for amoxicillin.', ['Hold it and call the doctor', 'Give half', 'Give it with food', 'Give it and watch'], 'Amoxicillin is a penicillin. Hold and ask.'],
    ['An older patient wants to walk to the bathroom alone, the first day after surgery.', ['Go with them', 'Tell them to hurry', 'Say no all day', 'Leave the floor wet'], 'Early walking helps, falls hurt. Go together.'],
    ['A visitor asks loudly what is wrong with the man in bed 4.', ['Say you cannot discuss patients', 'Whisper it', 'Point at the chart', 'Guess'], 'Privacy belongs to the patient, not to the curious.'],
    ['End of shift. The next nurse is here and you are tired.', ['Hand over each patient properly', 'Say "all fine" and go', 'Leave a sticky note', 'Text it tomorrow'], 'Most mistakes hide in the gap between two shifts.'],
    ['A child is frightened of the needle.', ['Explain simply and let the parent hold a hand', 'Say it will not hurt at all', 'Hurry before they notice', 'Send them home'], 'Honest, short, and with company.'],
    ['A small cut is bleeding steadily.', ['Press firmly with a clean pad', 'Rinse it for an hour', 'Leave it to the air', 'Tie a string above it'], 'Direct pressure stops most bleeding.'],
    ['The monitor alarm sounds. The patient smiles and waves.', ['Check the patient and the sensor', 'Mute it and leave', 'Switch the monitor off for good', 'Move to another ward'], 'Look at the person first, then the machine. Never just mute.'],
  ] },
  chef: { name: 'Chef', firm: 'Marina Kitchen', titles: ['Kitchen hand', 'Cook', 'Sous chef', 'Head chef'], pay: [55, 85, 130, 195], intro: 'Orders are up. Hot, clean and on time.', cases: [
    ['Raw chicken was just cut on the board. Next job: salad.', ['Use a clean board and wash your hands', 'Wipe the board with a cloth', 'Turn the board over', 'Cut faster'], 'Raw meat juice on salad makes people ill. Separate boards, every time.'],
    ['Table 4 says: "I cannot have peanuts." The satay sauce is made of them.', ['Offer another dish, cooked in a clean pan', 'Scrape the sauce off', 'Say it is only a little', 'Serve it and hope'], 'A trace can be dangerous. Say clearly what is in the food.'],
    ['Oil in the wok catches fire.', ['Turn off the heat and cover it with a lid', 'Throw water on it', 'Carry it outside', 'Fan it'], 'Water on burning oil explodes into flame. Take away heat and air.'],
    ['Three orders: a steak, a green salad, and rice that is already cooked. Same table.', ['Start the steak first', 'Dress the salad first', 'Plate the rice first', 'Wait for a fourth order'], 'Start with what takes longest, so all plates land together.'],
    ['Last night\'s rice stood on the counter until morning.', ['Throw it away', 'Fry it hot', 'Smell it and decide', 'Add chilli'], 'Rice left warm for hours can make you ill, and frying does not fix that.'],
    ['The curry is too salty. Service starts in ten minutes.', ['Make it bigger with more unsalted base', 'Add more salt', 'Add ice and serve', 'Hide it'], 'You cannot take salt out, but you can spread it out.'],
  ] },
  teacher: { name: 'Teacher', firm: 'Rosewood School', titles: ['Classroom assistant', 'Teacher', 'Senior teacher', 'Head teacher'], pay: [55, 85, 130, 190], intro: 'Twenty-six children, one whiteboard.', cases: [
    ['Half the class got 1/2 + 1/3 = 2/5.', ['Show it again with pieces of the same size', 'Give them the answer', 'Move on', 'Punish them'], 'They added tops and bottoms. Sixths make it visible: 3/6 + 2/6 = 5/6.'],
    ['Maya always knows the answer. Ben never raises his hand.', ['Give everyone time to think, then ask Ben gently', 'Only ask Maya', 'Tell Ben off', 'Stop asking questions'], 'Thinking time helps the quiet ones most.'],
    ['Two pupils argue over a pencil and it gets loud.', ['Separate them calmly, then hear both sides', 'Take sides at once', 'Shout louder', 'Leave the room'], 'Calm first. Fairness needs both stories.'],
    ['An essay is copied from the internet, word for word.', ['Talk with the pupil and let them rewrite it', 'Give full marks', 'Read it out to shame them', 'Ignore it'], 'Teach how to use sources. Shame teaches hiding.'],
    ['A usually cheerful pupil has been silent all week.', ['Ask quietly if they are all right', 'Announce it to the class', 'Wait until next term', 'Give extra homework'], 'A small private question can open a big door.'],
    ['What is 15% of 80?', ['12', '15', '8', '20'], 'Ten percent is 8, five percent is 4. Together 12.'],
  ] },
  mechanic: { name: 'Mechanic', firm: 'Pit Stop Motors', titles: ['Apprentice', 'Mechanic', 'Senior mechanic', 'Workshop lead'], pay: [55, 90, 135, 200], intro: 'Listen first. Cars usually tell you.', cases: [
    ['It clicks when you turn the key. The lights are dim.', ['Test the battery', 'Change the tyres', 'Drain the fuel', 'Replace the windscreen'], 'Dim lights and clicking point to a weak battery or a bad connection.'],
    ['A high squeal each time it brakes.', ['Check the brake pads', 'Turn up the radio', 'Change the oil', 'Add coolant'], 'Many pads squeal on purpose when they are nearly worn out.'],
    ['The temperature needle is in the red. The driver reaches for the radiator cap.', ['Stop them and let it cool first', 'Open it quickly', 'Pour in cold water now', 'Drive faster to cool it'], 'Hot coolant under pressure burns badly. Wait.'],
    ['The car is on the jack and you need to go underneath.', ['Put axle stands under it first', 'Be quick', 'Ask someone to hold it', 'Use two bricks'], 'Never trust a jack alone with your life.'],
    ['It pulls to the left on a straight road.', ['Check tyre pressures, then the alignment', 'Steer right always', 'Change the bulbs', 'Swap the seats'], 'Start with the cheap and simple cause.'],
    ['A wheel was changed. The customer is ready to leave.', ['Tighten the nuts in a star pattern to the right torque', 'Tighten one nut hard', 'Finger tight is fine', 'Add glue'], 'A star pattern seats the wheel evenly, a torque wrench makes it sure.'],
  ] },
};
export const SHIFT_GAP = 6 * 60000; // real time between two shifts in one career
export const levelOf = n => n >= 16 ? 3 : n >= 8 ? 2 : n >= 3 ? 1 : 0;
export function newShift(id, r = Math.random, n = 4) { const c = [...CAREERS[id].cases], o = []; while (o.length < n) { const [q, a, why] = c.splice(Math.floor(r() * c.length), 1)[0], opts = a.map((t, i) => [r(), t, i === 0]).sort((x, y) => x[0] - y[0]); o.push({ q, options: opts.map(x => x[1]), right: opts.findIndex(x => x[2]), why }); } return o; }
export function endShift(player, id, right, total, now) {
  const w = (player.work ||= {})[id] ||= { n: 0, last: 0 }, was = levelOf(w.n), pay = Math.round(CAREERS[id].pay[was] * (.4 + .6 * right / total)); if (right * 2 >= total) w.n++; w.last = now; const lv = levelOf(w.n); return { pay, up: lv > was ? CAREERS[id].titles[lv] : null, title: CAREERS[id].titles[lv] };
}
export const shiftWait = (player, id, now) => { const l = player.work?.[id]?.last || 0; return l > now ? 0 : Math.max(0, l + SHIFT_GAP - now); };

// ---------- property ----------
export const PAY_DAY = 40 * 60000; // one game day in real time. Sleeping does not make money.
export const PROPERTY = {
  flat: { kind: 'home', name: 'Marina flat', price: 1800, about: 'Third floor, sea on one side.' }, house: { kind: 'home', name: 'Rosewood house', price: 3200, about: 'A garden, a gate and quiet neighbours.' }, loft: { kind: 'home', name: 'Central loft', price: 6500, about: 'High windows over City Park.' }, cabin: { kind: 'home', name: 'Greenfield farmhouse', price: 4200, about: 'Wake up to nothing but birds.' },
  wash: { kind: 'biz', name: 'Shine Car Wash', price: 700, day: 90, about: 'Simple, wet and always busy after rain.' }, truck: { kind: 'biz', name: 'Satay truck', price: 1200, day: 150, about: 'Your name on the side, smoke on the wind.' }, garage: { kind: 'biz', name: 'Ironworks Garage', price: 2600, day: 300, about: 'Oil, tools and a radio that never stops.' }, lanes: { kind: 'biz', name: 'Bay Lanes', price: 5200, day: 560, about: 'Eight lanes, forty pairs of shoes.' }, hotel: { kind: 'biz', name: 'Hotel Aurelia', price: 14000, day: 1400, about: 'Forty rooms facing the water.' },
};
export const MAX_LEVEL = 3, upCost = (id, lv) => Math.round(PROPERTY[id].price * (.5 + .25 * lv)), dayPay = (id, lv) => Math.round(PROPERTY[id].day * (1 + .6 * (lv - 1)));
export function owed(own, id, now) { const o = own?.[id], p = PROPERTY[id]; if (!o || p?.kind !== 'biz') return 0; return Math.floor(clamp((now - o.at) / PAY_DAY, 0, 3) * dayPay(id, o.lv)); }
export function buy(player, id, now) { const p = PROPERTY[id], own = player.own ||= {}; if (!p || own[id]) return 'Already yours.'; if (player.money < p.price) return `You need A$${p.price - player.money} more.`; own[id] = { lv: 1, at: now }; return null; }
export function cleanOwn(own, now) { const o = {}; for (const id in own || {}) if (PROPERTY[id] && own[id] && typeof own[id] === 'object') o[id] = { lv: clamp(Math.round(own[id].lv) || 1, 1, MAX_LEVEL), at: Number.isFinite(own[id].at) ? Math.min(own[id].at, now) : now }; return o; }

// ---------- cars ----------
export const DEALER = [{ kind: 1, name: 'Tido hatchback', price: 0 }, { kind: 0, name: 'Meridian sedan', price: 900 }, { kind: 2, name: 'Falco sports', price: 4800 }];
export const PAINTS = { Coral: 0xe4573d, Sea: 0x1f7f8c, Ink: 0x1c2830, Pearl: 0xf1efe8, Sun: 0xf2b632, Leaf: 0x3f7a4a, Plum: 0x6a3a78, Sky: 0x6fa8d0 };
export const cleanCar = c => ({ kind: [0, 1, 2].includes(c?.kind) ? c.kind : 1, color: Object.values(PAINTS).includes(c?.color) ? c.color : PAINTS.Coral, got: [...new Set([1, ...(Array.isArray(c?.got) ? c.got : [])].filter(k => [0, 1, 2].includes(k)))] });

// ---------- fishing ----------
export const FISH = { sardine: ['Sardine', 4, 14, 22], mackerel: ['Mackerel', 9, 24, 40], squid: ['Squid', 14, 18, 35, 'night'], snapper: ['Red snapper', 22, 30, 62], bass: ['Sea bass', 30, 40, 85], ray: ['Stingray', 38, 50, 110, 'night'], tuna: ['Yellowfin tuna', 75, 80, 160], boot: ['Old boot', 0, 28, 28] };
export function catchFish(score, night, r = Math.random) { if (score < .3) return null; if (r() < .06) return { id: 'boot', cm: 28, price: 0 }; const ids = Object.keys(FISH).filter(k => k !== 'boot' && (!FISH[k][4] || night)), k = clamp(r() * .75 + score * .3, 0, .999), id = ids[Math.floor(k * k * ids.length)], [, v, a, b] = FISH[id], f = clamp(r() * .6 + score * .4, 0, 1); return { id, cm: Math.round(a + (b - a) * f), price: Math.round(v * (.7 + f * .7)) }; }

// ---------- bowling ----------
/** Total for the balls thrown so far, by the real rules, for a game of `frames` frames. */
export function bowlScore(balls, frames = 5) { let s = 0, i = 0; for (let f = 0; f < frames; f++) { const a = balls[i] || 0, b = balls[i + 1] || 0, c = balls[i + 2] || 0; if (a === 10) { s += 10 + b + c; i++; } else if (a + b === 10) { s += 10 + c; i += 2; } else { s += a + b; i += 2; } } return s; }
/** Which frame is next, and how many pins stand. done when the game, with its bonus balls, is over. */
export function bowlState(balls, frames = 5) { let i = 0; for (let f = 0; f < frames; f++) { const last = f === frames - 1, a = balls[i], b = balls[i + 1]; if (a === undefined) return { f, ball: 0, up: 10 }; if (a === 10) { if (last) { if (b === undefined) return { f, ball: 1, up: 10 }; if (balls[i + 2] === undefined) return { f, ball: 2, up: b === 10 ? 10 : 10 - b }; return { done: true }; } i++; continue; } if (b === undefined) return { f, ball: 1, up: 10 - a }; if (last) { if (a + b === 10 && balls[i + 2] === undefined) return { f, ball: 2, up: 10 }; return { done: true }; } i += 2; } return { done: true }; }
export const PINS = [[0, 0], [-.153, .264], [.153, .264], [-.305, .528], [0, .528], [.305, .528], [-.458, .792], [-.153, .792], [.153, .792], [.458, .792]];
/** One throw. x0: where you stand (-.45..45 m), aim: angle, hook: spin. `up` lists standing pins. Calls frame(ball, pins) if given. Returns the pins knocked over. */
export function roll(x0, aim, hook, up, frame) {
  const R = .108, P = .058, H = 1 / 480, ball = { x: x0, z: -18.3, vx: Math.sin(aim) * 7.6, vz: Math.cos(aim) * 7.6, m: 6.4, r: R }, pins = PINS.map(([x, z], i) => ({ i, x, z, X: x, Z: z, vx: 0, vz: 0, m: 1.55, r: P, up: up.includes(i) })), trail = [];
  for (let t = 0, n = 0; t < 6; t += H, n++) {
    if (ball.z > -7) ball.vx += hook * 1.5 * H; if (Math.abs(ball.x) > .53 && ball.z < -.2) { ball.x = Math.sign(ball.x) * .62; ball.vx = 0; ball.gut = true; } const list = [ball, ...pins.filter(p => p.up)]; for (const o of list) { o.x += o.vx * H; o.z += o.vz * H; if (o !== ball) { const s = Math.hypot(o.vx, o.vz), f = Math.max(0, 1 - 2.6 * H / Math.max(s, .01)); o.vx *= f; o.vz *= f; if (Math.abs(o.x) > .75) { o.vx *= -.5; o.x = Math.sign(o.x) * .75; } } }
    if (!ball.gut) for (let a = 0; a < list.length; a++) for (let b = a + 1; b < list.length; b++) { const p = list[a], q = list[b], dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz), w = p.r + q.r; if (d >= w || !d) continue; const nx = dx / d, nz = dz / d, rel = (p.vx - q.vx) * nx + (p.vz - q.vz) * nz; if (rel > 0) { const j = 1.68 * rel / (1 / p.m + 1 / q.m); p.vx -= j / p.m * nx; p.vz -= j / p.m * nz; q.vx += j / q.m * nx; q.vz += j / q.m * nz; } const k = (w - d) / 2; p.x -= nx * k; p.z -= nz * k; q.x += nx * k; q.z += nz * k; }
    if (frame && n % 8 === 0) trail.push([ball.x, ball.z, ...pins.flatMap(p => [p.x, p.z])]); if (ball.z > 1.5 && pins.every(p => !p.up || Math.hypot(p.vx, p.vz) < .02)) break;
  }
  const down = pins.filter(p => p.up && Math.hypot(p.x - p.X, p.z - p.Z) > .035).map(p => p.i); return frame ? { down, trail } : { down };
}

// ---------- lanterns and goals ----------
/** Thirty small lanterns hidden around the bay. Same places for everybody. [x, z] */
export const LANTERNS = [[58, 62], [-60, 44], [80, 40], [163, -47], [186, -36], [586, -262], [560, -280], [610, -240], [900, 40], [1150, 9], [-900, -590], [-840, -604], [-1000, -604], [90, -1822], [-240, -1872], [300, -1548], [-520, -1652], [-690, -1446], [986, -462], [940, -505], [-164, -960], [-420, -1000], [240, -1010], [720, -1010], [-614, -260], [-1060, -160], [-300, -560], [-720, -760], [1360, -960], [336, 44]];
export const GOALS = [
  ['First pay', 'Finish a shift anywhere', p => Object.values(p.work || {}).some(w => w.n > 0)], ['Promoted', 'Reach level 2 in a career', p => Object.values(p.work || {}).some(w => levelOf(w.n) > 0)], ['Keys in hand', 'Buy a home', p => Object.keys(p.own || {}).some(k => PROPERTY[k]?.kind === 'home')], ['Open for business', 'Buy a business', p => Object.keys(p.own || {}).some(k => PROPERTY[k]?.kind === 'biz')],
  ['Home cook', 'Cook five meals', p => (p.stats?.cooked || 0) >= 5], ['Gone fishing', 'Catch ten fish', p => (p.fish?.n || 0) >= 10], ['Good roll', 'Score 60 at Bay Lanes', p => (p.stats?.bowl || 0) >= 60], ['Two lights', 'Finish Uncle Lin\'s story', p => (p.story || 0) >= 5], ['Not today', 'Escape the police', p => (p.stats?.escapes || 0) > 0], ['Fast lane', 'Own the Falco', p => !!p.car?.got?.includes(2)], ['Lantern seeker', 'Find ten lanterns', p => (p.lan?.length || 0) >= 10], ['Keeper of the bay', 'Find all thirty lanterns', p => (p.lan?.length || 0) >= 30],
];
export const cleanLan = a => [...new Set((Array.isArray(a) ? a : []).filter(i => Number.isInteger(i) && i >= 0 && i < LANTERNS.length))];

// ---------- calendar ----------
// Real dates. Movable feasts are listed by year; Deepavali 2027 is still marked as to be confirmed in Malaysia.
export const FESTIVALS = [['2026-12-25', 'Christmas', 'church', 'The church is lit, and everybody is offered cake.'], ['2027-01-15', 'Pongal', 'temple', 'Sweet rice boils over in thanks for the harvest.'], ['2027-01-22', 'Thaipusam', 'temple', 'A long procession, with free water and food along the way.'], ['2027-03-28', 'Easter', 'church', 'A sunrise service, then breakfast together.'], ['2027-10-28', 'Deepavali', 'temple', 'Oil lamps everywhere, open houses and sweets.'], ['2027-12-25', 'Christmas', 'church', 'Carols by candlelight.']];
const dayNo = s => Math.round(Date.parse(s + 'T00:00:00Z') / 864e5);
/** Today by the player's own clock, as a day number. */
export const today = (d = new Date()) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
export const upcoming = (n = today()) => FESTIVALS.filter(f => dayNo(f[0]) + 2 >= n).map(f => ({ date: f[0], name: f[1], at: f[2], text: f[3], days: dayNo(f[0]) - n }));
/** The celebration at a place now: from the day itself until two days after. */
export const festivalNow = (at, n = today()) => upcoming(n).find(f => f.at === at && f.days <= 0) || null;
export const GATHER = { church: [9, 11, 'Morning service'], temple: [18, 20, 'Evening prayers'] };
