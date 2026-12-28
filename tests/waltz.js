// Checks Waltz Break! without a browser: every waltz there is, danced perfectly, sloppily, late and at random, and what everybody's feet do. Run: node tests/waltz.js
// "node tests/waltz.js show" prints how each kind of player does in every tune, for setting how hard it is.
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'), part = id => html.match(new RegExp(`<script id="${id}">([\\s\\S]*?)</script>`))[1];
const { Score, Waltz, PIECES, BANDS, arrange, tuneLayout, tuneSong } = new Function(`${part('score')}\n${part('songbook')}\n${part('waltzing')}\nreturn { Score, Waltz, PIECES, BANDS, arrange, tuneLayout, tuneSong };`)();
let failures = 0; const check = (ok, msg) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${msg}`); if (!ok) failures++; }, show = process.argv[2] === 'show', pct = x => `${Math.round(x * 100)}%`;
const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e, TAU = 2 * Math.PI;

// ----- The tunes -----
const tunes = PIECES.filter(t => t.bar === 3).map(t => { const song = arrange(t, t.players ? t : BANDS[t.band] || BANDS.small), start = tuneLayout(t).lead; return { id: t.id, name: t.name, song, bpm: song.bpm, read: Waltz.read(song, start) }; });
check(tunes.length >= 7, `${tunes.length} tunes in bars of three to waltz to: ${tunes.map(t => t.name).join(', ')}`);
{ const bad = tunes.filter(t => t.read.bars < 16 || !Number.isInteger(t.read.bars) || t.read.end > Score.beatsOf(t.song) + 1e-6 || t.read.kind.length !== t.read.bars); check(!bad.length, `each has whole bars from its first one to its last (${bad.map(t => t.name).join() || 'all do'})`); }
{ const bad = []; for (const t of tunes) for (const id in BANDS) { const s = arrange(PIECES.find(p => p.id === t.id), { ...BANDS[id], players: BANDS[id].players.map(p => [p[0], p[1], { ...p[2], on: null }]) }), drums = s.tracks.find(q => q.inst === 'drums'); if (!drums) continue; const beats = drums.notes.map(n => n.t / Score.BEAT - t.read.start), ones = new Set(beats.filter(x => near(x % 3, 0, 0.03)).map(x => Math.round(x / 3))); if (ones.size < t.read.bars * 0.8) bad.push(`${t.id} by ${id}: ${ones.size} of ${t.read.bars}`); } check(!bad.length, `every band with drums has a beat on the one (${bad.slice(0, 12).join('; ') || 'all do'})`); }

// ----- What there is to dance -----
{
  const bad = [], figs = new Set(); let n = 0, plain = 0;
  for (const t of tunes) for (const level in Waltz.LEVELS) for (const role of ['lark', 'robin']) for (let seed = 1; seed <= 6; seed++) {
    const p = Waltz.plan(t.read, level, seed), c = Waltz.chart(t.read, p, { role }), any = Waltz.LEVELS[level].feet === 'any', say = w => bad.push(`${t.name}, ${level}, ${role}: ${w}`); n++;
    let at = t.read.start; for (const u of c.units) { if (!near(u.t, at)) say(`a gap at ${at}`); at = u.t + u.bars * 3; if (u.fig) figs.add(u.fig); if (u.bars % 2 && !(u.t + u.bars * 3 >= t.read.start + (p.last) * 3 - 1e-6)) say('an odd number of bars'); } if (!near(at, t.read.end)) say(`it ends at ${at}, and the tune at ${t.read.end}`);
    const steps = c.notes.filter(x => x.lane !== 'H'), first = role === 'lark' ? 'L' : 'R'; if (any) { if (steps.some(x => !x.one || x.lane !== 'A')) say('a step off the one'); continue; }
    for (const u of c.units) { const mine = steps.filter(x => x.t >= u.t - 1e-6 && x.t < u.t + u.bars * 3 - 1e-6); if (mine[0].lane !== first) say(`${u.fig || 'waltzing'} begins on the other foot`); if (!u.fig) plain++; }
    for (let i = 1; i < steps.length; i++) { if (steps[i].lane === steps[i - 1].lane) say(`the same foot twice at ${steps[i].t}`); if (steps[i].t - steps[i - 1].t < 0.49) say('two steps too close'); if (steps[i - 1].len && steps[i - 1].t + steps[i - 1].len > steps[i].t) say('a step is held into the next'); }
    const leads = c.notes.filter(x => x.lane === 'H'); for (let i = 1; i < leads.length; i++) if (leads[i - 1].t + leads[i - 1].len >= leads[i].t) say(`the hands are wanted twice at ${leads[i].t}`);
  }
  check(!bad.length, `${n} dances fit their tunes: whole phrases, the right foot first (left for the lark), and never the same foot twice (${bad.slice(0, 3).join('; ') || 'all do'})`);
  check(Object.keys(Waltz.FIGURES).every(f => figs.has(f) || Waltz.TIERS.some(t => t.id === f)), `every figure comes up in one or another (${[...figs].join(', ')})`);
}

// ----- Players -----
// off: how far out they are, in seconds (about two times out of three); late: always this much; skip: what they forget; wrong: the other foot; extra: presses for nothing.
const KINDS = { machine: { off: 0 }, good: { off: 0.024, skip: 0.004 }, fair: { off: 0.045, skip: 0.02, wrong: 0.01 }, sloppy: { off: 0.075, skip: 0.07, wrong: 0.04, extra: 0.02 }, late: { off: 0.024, late: 0.09 }, beginner: { off: 0.1, skip: 0.15, wrong: 0.1, extra: 0.05 }, masher: { mash: 0.12 }, thrum: { mash: 0.17, both: true }, asleep: { skip: 1 } };
function dance(t, level, kind, o = {}) {
  const K = KINDS[kind], quick = Waltz.LEVELS[level].speed || 1, r = Waltz.dice(o.seed || 3), gauss = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(TAU * r()), bps = t.bpm * quick / 60, p = Waltz.plan(t.read, level, o.seed || 2), g = Waltz.play(t.read, p, { bpm: t.bpm * quick, role: o.role || 'lark' }), todo = [], flow = [];
  if (K.mash) { let i = 0; for (let s = 0; s < (t.read.end - t.read.start) / bps; s += K.mash * (0.85 + 0.3 * r())) { const beat = t.read.start + s * bps, keys = K.both ? ['L', 'R', 'H'] : [['L', 'R', 'H'][i++ % 3]]; for (const l of keys) { todo.push([beat, 'press', l]); todo.push([beat + 0.05 * bps, 'release', l]); } } }
  else for (const n of g.notes) { if (r() < (K.skip || 0)) continue; const lane = n.lane === 'A' ? (r() < 0.5 ? 'L' : 'R') : n.lane, other = { L: 'R', R: 'L', H: 'H' }[lane], b = n.t + ((K.late || 0) + K.off * gauss()) * bps, l = r() < (K.wrong || 0) ? other : lane; todo.push([b, 'press', l]); todo.push([b + (n.len ? n.len * (1 - K.off) : 0.12 * bps), 'release', l]); if (r() < (K.extra || 0)) { todo.push([b + 0.45, 'press', l]); todo.push([b + 0.5, 'release', l]); } }
  todo.sort((a, b) => a[0] - b[0]); let i = 0; for (let b = t.read.start - 2; b < t.read.end + 1; b += bps / 30) { while (i < todo.length && todo[i][0] <= b) { const [at, what, lane] = todo[i++]; g[what](lane, at); } g.tick(b); flow.push(g.flow); }
  const res = g.result(), top = t.read.start; return { ...res, g, flow: flow.reduce((a, x) => a + x, 0) / flow.length, topAt: flow.findIndex(f => f >= 0.82) / 30, end: g.flow };
}
if (show) for (const level in Waltz.LEVELS) { console.log(`\n${level}`); for (const kind in KINDS) console.log(kind.padEnd(9), tunes.map(t => { const d = dance(t, level, kind); return `${d.stars}* ${String(d.score).padStart(6)} ${pct(d.flow).padStart(4)} ${String(d.best).padStart(3)}${d.topAt > 0 ? ` ${Math.round(d.topAt)}s` : '   -'}`; }).join(' | ')); }

{
  const all = {}; for (const level in Waltz.LEVELS) for (const kind in KINDS) all[`${level} ${kind}`] = tunes.map(t => dance(t, level, kind)); const get = (l, k) => all[`${l} ${k}`], least = (l, k, f = d => d.stars) => Math.min(...get(l, k).map(f)), most = (l, k, f = d => d.stars) => Math.max(...get(l, k).map(f)), L = Object.keys(Waltz.LEVELS);
  check(L.every(l => least(l, 'machine') === 5 && least(l, 'machine', d => d.got.miss + d.got.other + d.stray) === 0), 'danced exactly in time, every waltz gets five stars, and nothing is missed');
  check(L.every(l => least(l, 'machine', d => d.topAt) > 10 && most(l, 'machine', d => d.topAt) < 60), `danced exactly in time, the whole band is in after ${Math.round(Math.min(...L.map(l => least(l, 'machine', d => d.topAt))))} to ${Math.round(Math.max(...L.map(l => most(l, 'machine', d => d.topAt))))} seconds: not at once, and not too late to enjoy`);
  check(['easy', 'medium', 'hard'].every(l => least(l, 'good') === 5) && least('easy', 'fair') >= 4 && least('medium', 'fair') >= 4, 'somebody with good timing gets five stars up to Hard, and somebody with fair timing four or more on the first two levels');
  check(least('easy', 'beginner') >= 2 && least('easy', 'beginner', d => d.flow) > 0.15 && least('easy', 'sloppy') >= 3, 'somebody quite new to it gets round the hall on Easy');
  check(most('hard', 'sloppy') <= 2 && most('hard', 'beginner') === 1 && most('hard', 'fair') <= 4, 'Hard is hard: sloppy timing gets two stars at most');
  check(L.join() === 'easy,medium,hard,expert' && ['good', 'fair', 'sloppy', 'beginner'].every(k => tunes.every((t, i) => L.every((l, n) => !n || get(l, k)[i].share <= get(L[n - 1], k)[i].share + 0.02))), 'Easy, Medium, Hard and Expert are each harder than the one before, however well you dance');
  check(most('expert', 'fair') <= 3 && least('expert', 'good') >= 4, 'on Expert, good timing gets four stars, and five are for the very best');
  check(L.every(l => most(l, 'masher') === 1 && most(l, 'thrum') === 1 && most(l, 'masher', d => d.best) < 8 && tunes.every((t, i) => Math.max(get(l, 'masher')[i].score, get(l, 'thrum')[i].score) < 0.2 * get(l, 'good')[i].score)), 'pressing everything as fast as you can gets one star, no run of steps, and few points');
  check(L.every(l => ['asleep', 'masher', 'beginner', 'sloppy', 'fair', 'good', 'machine'].filter(k => k !== 'masher').every((k, i, a) => !i || tunes.every((t, n) => get(l, k)[n].score >= get(l, a[i - 1])[n].score))), 'better dancing always gets more points');
  // Sound that comes late: the middle of all the steps shows it, even when it's so late that none of them count.
  const bad = []; for (const by of [-0.12, 0.09, 0.15, 0.2]) for (const t of tunes) { KINDS.x = { off: 0.02, late: by }; const d = dance(t, 'medium', 'x').g.drift(14); if (!d || Math.abs(d.by - by) > 0.045 || d.spread > 0.075) bad.push(`${t.id} at ${by}: ${d ? d.by.toFixed(3) : 'nothing'}`); } delete KINDS.x; check(!bad.length, `sound that's early or late shows in the steps, from 0.12 seconds early to 0.2 late (${bad.slice(0, 12).join('; ') || 'all found'})`);
  const loose = tunes.map(t => dance(t, 'medium', 'beginner').g.drift(14)).filter(d => d && d.spread < 0.075 && Math.abs(d.by) > 0.065); check(!loose.length, 'loose timing isn’t taken for late sound');
}
{ // Another figure can be had until it's nearly there, and never one that doesn't fit.
  const bad = []; for (const t of tunes) for (const level in Waltz.LEVELS) { const g = Waltz.play(t.read, Waltz.plan(t.read, level, 5), { bpm: t.bpm }), r = Waltz.dice(9); let n = 0; for (let b = t.read.start - 3; b < t.read.end; b += 0.7) { for (const x of g.notes) if (!x.got && x.t <= b && r() < 0.9) { g.press(x.lane === 'A' ? 'L' : x.lane, x.t); g.release(x.lane === 'A' ? 'L' : x.lane, x.t + x.len); } if (r() < 0.3) { const near1 = JSON.stringify(g.notes.filter(x => x.t < b + 3).map(x => [x.t, x.lane, x.got])); if (g.other(b)) n++; if (near1 !== JSON.stringify(g.notes.filter(x => x.t < b + 3).map(x => [x.t, x.lane, x.got]))) bad.push(`${t.id}: steps changed under their feet at ${b}`); } g.tick(b); } let at = t.read.start; for (const u of g.units) { if (!near(u.t, at)) bad.push(`${t.id}: a gap at ${at}`); at = u.t + u.bars * 3; } if (!n) bad.push(`${t.id}, ${level}: nothing could be changed`); } check(!bad.length, `asking for another figure changes it in time, and never the next bar (${bad.slice(0, 3).join('; ') || 'all well'})`);
}
{ // Steps somebody has written are the ones that are danced.
  const t = tunes.find(x => x.id === 'waves'), B = Score.BEAT, song = { ...t.song, tracks: [...t.song.tracks, Score.track('drums', { name: 'Steps', notes: Array.from({ length: t.read.bars * 2 }, (_, i) => ({ t: (t.read.start + (i >> 1) * 3 + (i % 2) * 2) * B, d: 120, m: i % 2 ? 38 : 36, v: 90 })) })] }, read = Waltz.read(song, t.read.start), g = Waltz.play(read, Waltz.plan(read, 'medium', 3), {}), s = g.notes.filter(n => n.lane !== 'H'); check(read.steps.length === read.bars * 2 && s.slice(0, 40).every((n, i) => n.lane === 'LR'[i % 2] && near((n.t - read.start) % 3, i % 2 ? 2 : 0)), 'a track called Steps is what your feet do: kick drum left, snare right');
}
{ const t = tunes.find(x => x.id === 'southwind'), g = Waltz.walk({ ...t.read, bars: 48, end: t.read.start + 144 }, { bpm: 90 }); check(g.notes.length > 80 && g.notes.filter(n => n.t < t.read.start + 24).every(n => n.lane === 'A' && n.one) && g.notes.some(n => n.lane === 'H') && g.walk.every((w, i, a) => !i || w.t >= a[i - 1].t + 20), 'the walk-through begins with the one alone, then all three steps, then the lead'); }

// ----- Everybody on the floor -----
{
  const rooms = { 'a long hall': { x0: -9.75, x1: 9.75, y0: -28, y1: 3.4 }, 'a middling hall': { x0: -9.5, x1: 9.5, y0: -12, y1: 4 }, 'a narrow hall': { x0: -5.75, x1: 5.25, y0: -12, y1: 3 }, 'a tiny room': { x0: -3, x1: 3, y0: -4, y1: 4 } }, slide = [], bump = [], out = [], jump = [], reach = [], turned = []; let seen = 0;
  for (const [where, room] of Object.entries(rooms)) for (const others of [7, 11]) {
    const p = Waltz.party(room, { others, start: 0, seed: 11 }), figs = ['box', 'travel', 'twirl', 'turn', 'promenade', 'sail', 'goes', 'cross', 'turn', 'away', 'sail', 'sweetheart', 'spins', 'pivots', 'turn', 'hold', 'dip'], last = {}, plan = () => { const f = figs[n++ % figs.length], t = p.until; p.plan(f === 'hold' ? { fig: 'turn', big: 1.1, steps: [[t, 0], [t + 1, 0], [t + 2, 0], [t + 3, 2.4]] } : { fig: f, big: 1.1 }); }; let n = 0, was = null; plan(); plan();
    for (let t = 0; t < 230; t += 0.1) {
      while (p.until < t + 3.1) plan(); const now = p.couples.map(c => p.pose(c, t)); seen++;
      now.forEach((k, i) => {
        const c = p.couples[i], mid = [(k.lark.x + k.robin.x) / 2, (k.lark.y + k.robin.y) / 2]; for (const who of ['lark', 'robin']) {
          const q = k[who]; if (q.x < room.x0 - 0.05 || q.x > room.x1 + 0.05 || q.y < room.y0 - 0.05 || q.y > room.y1 + 0.05) out.push(`${where}: couple ${i} at ${q.x.toFixed(1)}, ${q.y.toFixed(1)}`);
          if (was) { const b = was[i][who], v = Math.hypot(q.x - b.x, q.y - b.y) / 0.1, spin = Math.abs(Waltz.turn(q.a - b.a)) / 0.1; if (v > 2.6) jump.push(`${where}: ${p.unit(c, t).fig} ${v.toFixed(1)} m a beat`); if (spin > 4.8) turned.push(`${where}: ${p.unit(c, t).fig} ${spin.toFixed(1)} a beat at ${t.toFixed(1)}`); }
          const f = p.feet(c, t, who, q); for (const h of ['L', 'R']) { const id = `${i}${who}${h}`, w = last[id]; if (w && w.load > 0.5 && f[h].load > 0.5) { const d = Math.hypot(f[h].x - w.x, f[h].y - w.y); if (d > 0.004) slide.push(`${where}: ${p.unit(c, t).fig} ${d.toFixed(3)}`); } if (f[h].load > 0.6 && Math.hypot(f[h].x - q.x, f[h].y - q.y) > 0.6) reach.push(`${where}: couple ${i} ${who} ${p.unit(c, t).fig}+${(t - p.unit(c, t).t).toFixed(1)} far ${p.unit(c, t).far.toFixed(1)} ${Math.hypot(f[h].x - q.x, f[h].y - q.y).toFixed(2)}`); last[id] = f[h]; }
        }
        for (let j = 0; j < i; j++) { const o = now[j], d = Math.hypot(mid[0] - (o.lark.x + o.robin.x) / 2, mid[1] - (o.lark.y + o.robin.y) / 2); if (d < 0.95) bump.push(`${where}, ${others}: couples ${j} and ${i}, ${d.toFixed(2)} m at ${t.toFixed(1)}`); }
      }); was = now;
    }
  }
  const few = a => a.length ? `${a.length}: ${[...new Set(a)].slice(0, 12).join('; ')}` : 'none'; check(!out.length, `nobody waltzes into a wall (${few(out)})`); check(!bump.length, `couples keep out of each other's way, in halls big and small (${few(bump)})`); check(!jump.length && !turned.length, `nobody jumps or whips round (${few(jump)}; ${few(turned)})`); check(!slide.length, `a foot with weight on it stays where it is (${few(slide)})`); check(!reach.length, `and it's under its dancer (${few(reach)})`);
  const w = Waltz.lane(rooms['a long hall'], 1), a = w.at(1), b = w.at(2), turn = (a[0] - w.cx) * (b[1] - w.cy) - (a[1] - w.cy) * (b[0] - w.cx); check(turn > 0, 'the line of dance goes counterclockwise');
}
module.exports = { tunes, dance, KINDS, Waltz };
console.log(failures ? `${failures} failed` : 'All checks passed'); process.exitCode = failures ? 1 : 0;
