// Feet (Ryan: dancers step instead of gliding, and carry their weight on their feet). A foot on the floor doesn't slide; feet land on the beat, one after the
// other; nobody's legs are pulled further than legs go; and standing dancers stand. Run: node tests/feet.js
const fs = require('fs'), path = require('path');
const Contra = require('./cases').Contra || (() => { const vm = require('vm'), b = {}; vm.createContext(b); vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8').match(/<script id="engine">([\s\S]*?)<\/script>/)[1] + '\nthis.Contra = Contra;', b); return b.Contra; })();
let failures = 0; const check = (ok, msg) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${msg}`); if (!ok) failures++; };
const dance = (text, o) => Contra.compile(Contra.parseDance(text), { lines: 1, sets: 3, passes: 2, loop: false, ...o });
// Every dance in dances/, everyone in it, sampled eight times a beat.
const dir = path.join(__dirname, '..', 'dances'), worst = { slide: 0, reach: 0, air: 0, n: 0, off: 0, steps: 0, same: 0, pairs: 0, on: 0, load: 0, sway: 0, jump: 0, drift: 0, held: 0 }, where = {};
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.txt'))) {
  const c = dance(fs.readFileSync(path.join(dir, f), 'utf8')); if (!c.calls.length) continue;
  for (const d of c.dancers.filter(d => d.id.startsWith('0.')).slice(0, 8)) {
    let was = null, gone = null, sum = { x: 0, y: 0, n: 0 };
    for (let t = 0; t <= c.total; t += 0.125) {
      const F = Contra.feetAt(c, d.id, t), p = Contra.poseAt(c, d.id, t); worst.n++;
      if (F.L.up > 0.02 && F.R.up > 0.02) worst.air++;
      // The weight: all of it is on the two feet together, and none on a foot in the air.
      worst.load = Math.max(worst.load, Math.abs(F.L.load + F.R.load - 1)); for (const k of ['L', 'R']) if (F[k].up > 0.5) worst.held = Math.max(worst.held, F[k].load);
      if (!F.L.up && !F.R.up && Math.hypot(F.L.x - F.R.x, F.L.y - F.R.y) < 0.09) worst.on++;
      const w = Contra.swayAt(c, d.id, t), far = Math.hypot(w.x, w.y); if (!(far <= worst.sway)) worst.sway = far; sum.x += w.x; sum.y += w.y; sum.n++;
      if (gone) worst.jump = Math.max(worst.jump, Math.hypot(w.x - gone.x, w.y - gone.y)); gone = w;
      for (const k of ['L', 'R']) {
        const r = Math.hypot(F[k].x - p.x, F[k].y - p.y); if (!(r <= worst.reach)) { worst.reach = r; where.reach = `${f} ${d.id} beat ${t} (${c.calls[Contra.callIndexAt(c, t)].text})`; }
        if (r > 0.65) worst.far = (worst.far || 0) + 1; if (r > 0.42) worst.loose = (worst.loose || 0) + 1;
        if (was && was[k].up === 0 && F[k].up === 0 && was[k].land === F[k].land) { const s = Math.hypot(F[k].x - was[k].x, F[k].y - was[k].y); if (s > worst.slide) { worst.slide = s; where.slide = `${f} ${d.id} beat ${t}`; } }
      }
      was = F;
    }
    worst.drift = Math.max(worst.drift, Math.hypot(sum.x, sum.y) / sum.n);
    const st = Contra.stepsOf(c, d.id), all = [...st.L.map(q => ({ ...q, k: 'L' })), ...st.R.map(q => ({ ...q, k: 'R' }))].sort((a, b) => a.t1 - b.t1);
    all.forEach((q, i) => { worst.steps++; if (Math.abs(q.t1 * 2 - Math.round(q.t1 * 2)) > 1e-6) worst.off++;
      if (i && q.t1 - all[i - 1].t1 < 1.01 && !all[i - 1].touch) { worst.pairs++; if (all[i - 1].k === q.k) worst.same++; } });
  }
}
// Watched from the start, a little at a time, the steps are the same as when they're all worked out at once.
{ const text = fs.readFileSync(path.join(dir, fs.readdirSync(dir).filter(f => f.endsWith('.txt'))[0]), 'utf8'), a = dance(text), b = dance(text); let off = 0, when = '';
  for (const d of a.dancers.slice(0, 4)) { Contra.stepsOf(b, d.id); for (let t = 0; t <= a.total; t += 0.125) { const p = Contra.feetAt(a, d.id, t), q = Contra.feetAt(b, d.id, t); for (const k of ['L', 'R']) { const e = Math.hypot(p[k].x - q[k].x, p[k].y - q[k].y); if (e > off) { off = e; when = `${d.id} beat ${t}`; } } } }
  check(off < 1e-6, `the steps are the same watched from the start as worked out at once (${off.toFixed(3)} m apart ${when})`); }
const pc = (a, b) => `${(100 * a / b).toFixed(2)}%`;
check(worst.slide === 0, `a foot on the floor never slides (${worst.slide.toFixed(3)} m ${where.slide || ''})`);
check(worst.reach < 1.05 && worst.far / worst.n / 2 < 0.02, `legs stay under their dancers: at most ${worst.reach.toFixed(2)} m from the middle (${where.reach}), over 0.65 m ${pc(worst.far, worst.n * 2)} of the time`);
check(worst.loose / worst.n / 2 < 0.015, `and nobody lunges: a foot is over 0.42 m from the body's middle ${pc(worst.loose, worst.n * 2)} of the time`);
check(worst.off / worst.steps < 0.02, `${worst.steps} steps, on the beat or half way between (${pc(worst.off, worst.steps)} aren't)`);
check(worst.same / worst.pairs < 0.03, `right, left, right, left (${pc(worst.same, worst.pairs)} are the same foot twice)`);
check(worst.air / worst.n < 0.02, `one foot is on the floor (both are up ${pc(worst.air, worst.n)} of the time)`);
check(worst.on / worst.n < 0.01, `nobody stands on their own foot (${pc(worst.on, worst.n)} of the time)`);
check(worst.load < 1e-6 && worst.held < 0.05, `the weight is on the feet that are down (off by ${worst.load.toFixed(4)}; at most ${pc(worst.held, 1)} on one in the air)`);
check(worst.sway > 0.01 && worst.sway <= 0.0401 && worst.jump < 0.04 && worst.drift < 0.01, `bodies sway over their feet: at most ${(worst.sway * 100).toFixed(1)} cm, ${(worst.jump * 100).toFixed(1)} cm in an eighth of a beat, and never drift off (${(worst.drift * 100).toFixed(1)} cm)`);
// Going round in a circle, feet pass each other instead of crossing (judged from the way the feet point).
{ let n = 0, x = 0; const w = a => Math.atan2(Math.sin(a), Math.cos(a));
  for (const text of ['Formation: improper\nA1\n(6) Circle left 3/4\n(10) Partners swing\nA2\n(8) Circle left\n(8) Circle right', 'Formation: becket\nA1\n(8) Circle left\n(8) Neighbors swing\nA2\n(6) Circle left 3/4\n(10) Neighbors swing']) { const c = dance(text);
    for (const k of c.calls.filter(k => k.fig === 'circle')) for (const d of c.dancers.filter(d => d.id.startsWith('0.')).slice(0, 8)) for (let t = k.t0 + 0.125; t < k.t1; t += 0.25) { const F = Contra.feetAt(c, d.id, t), m = F.R.a + w(F.L.a - F.R.a) / 2; n++; if (-Math.sin(m) * (F.L.x - F.R.x) + Math.cos(m) * (F.L.y - F.R.y) < -0.02) x++; } }
  check(x / n < 0.12, `in a circle the feet pass each other and seldom cross (${pc(x, n)} of the time)`); }
// The steps of particular moves.
const stepsIn = (c, id, a, b) => { const st = Contra.stepsOf(c, id); return [...st.L.map(q => [q.t1, 'L', q.touch]), ...st.R.map(q => [q.t1, 'R', q.touch])].filter(q => q[0] >= a - 1e-6 && q[0] < b - 1e-6).sort((x, y) => x[0] - y[0]); };
const say = l => l.map(q => `${q[1]}${q[2] ? ' touch' : ''} on ${q[0] % 8 + 1}`).join(', ');
{ const c = dance('Formation: improper\nA1\n(8) Neighbors do-si-do\n(4) Balance the ring\n(4) Balance the ring\nA2\n(16) Partners swing', { passes: 1 });
  const b = stepsIn(c, '0.1L', 8, 12); check(b.map(q => q[1] + (q[2] ? 't' : '')).join(' ') === 'R Lt L Rt', `a balance: step right, touch left, step left, touch right (${say(b)})`);
  const w = stepsIn(c, '0.1R', 0, 8); check(w.length >= 6 && w.every((q, i) => !i || q[1] !== w[i - 1][1]), `a do-si-do is walked, a step to a beat (${say(w)})`);
  const s = stepsIn(c, '0.1L', 20, 28); check(s.length === 16 && s.every(q => (q[1] === 'R') === (q[0] % 1 === 0)), `a swing is buzz-stepped: right on the beat, left between (${s.length} steps in 8 beats)`);
  // The right foot stays near the middle of the pair; the left goes round.
  let r = 0, l = 9; for (let t = 21; t < 27; t += 0.25) { const F = Contra.feetAt(c, '0.1L', t), a = Contra.poseAt(c, '0.1L', t), z = Contra.poseAt(c, '0.1R', t), m = { x: (a.x + z.x) / 2, y: (a.y + z.y) / 2 }; if (F.R.up === 0) r = Math.max(r, Math.hypot(F.R.x - m.x, F.R.y - m.y)); if (F.L.up === 0) l = Math.min(l, Math.hypot(F.L.x - m.x, F.L.y - m.y)); }
  check(r < 0.25 && l > r, `in a swing the right foot is the middle (within ${r.toFixed(2)} m), the left goes round it (${l.toFixed(2)} m)`); }
{ const c = dance('Formation: improper\nA1\n(8) Robins chain\n(4) Set to partner\n(4) Turn alone\nA2\n(8) Robins allemande right 1 & 1/2', { passes: 1 });
  const s = stepsIn(c, '0.1L', 8, 12); check(s.map(q => q[1]).join('') === 'RLRLRL', `setting: right left right, left right left (${say(s)})`);
  const q = stepsIn(c, '0.1L', 12, 16); check(q.length >= 2 && q.length <= 3, `turning alone is a step or two and a pivot, not a shuffle (${say(q)})`);
  check(stepsIn(c, '0.1L', 18, 24).length === 0, 'someone standing out stands still'); }
console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed'); process.exit(failures ? 1 : 0);
