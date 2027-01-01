// Headless checks for the engine in index.html. Run: node tests/run.js
// Runs itself in four parts side by side: each section below in { braces } stands alone, so they are dealt out between the
// parts (what isn't in braces runs in all four, and its results are shown once). One part alone: node tests/run.js 2
const fs = require('fs'), path = require('path'), vm = require('vm');
if (!process.env.RUN_PART) {
  const PARTS = 4, only = +process.argv[2] || 0, src = fs.readFileSync(__filename, 'utf8');
  let n = -1, inside = false;
  const cut = part => { n = -1; inside = false; return src.split('\n').map(line => {
    if (!inside && line === '{') { inside = true; n++; }
    const keep = !inside || n % PARTS === part - 1;
    if (inside && line === '}') inside = false;
    return keep ? line : '';
  }).join('\n'); };
  const run = part => new Promise(done => {
    const child = require('child_process').spawn(process.execPath, ['-e', `const m = new (require('module'))(${JSON.stringify(__filename)}); m.filename = ${JSON.stringify(__filename)}; m.paths = module.paths; let s = ''; process.stdin.on('data', d => s += d).on('end', () => m._compile(s, m.filename));`], { env: { ...process.env, RUN_PART: String(part) } });
    let out = ''; child.stdout.on('data', d => out += d); child.stderr.on('data', d => out += d);
    child.on('close', code => done({ out, code })); child.stdin.end(cut(part));
  });
  Promise.all((only ? [only] : [1, 2, 3, 4]).map(run)).then(all => {
    const seen = new Set();
    for (const { out } of all) for (const line of out.split('\n')) if (line.trim() && !/^All checks passed$|check\(s\) failed$/.test(line) && !(/^(PASS|FAIL) /.test(line) && seen.has(line))) { seen.add(line); console.log(line); }
    const bad = all.filter(q => q.code).length;
    console.log(bad ? `\n${[...seen].filter(l => l.startsWith('FAIL')).length} check(s) failed` : `\nAll checks passed`);
    process.exit(bad ? 1 : 0);
  });
  return;
}
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const src = html.match(/<script id="engine">([\s\S]*?)<\/script>/)[1];
const sandbox = {}; vm.createContext(sandbox);
vm.runInContext(src + '\nthis.Contra = Contra;', sandbox);
const { Contra } = sandbox;
// Most checks here are of the dance as planned: where each move takes everyone, each move on its own, so they can
// look at the very beat one move hands over to the next. What's drawn flows from move to move (flowOf in the engine);
// "Flow between moves", at the end, checks that, with the real `livePoseAt`.
const livePoseAt = Contra.poseAt;
Contra.poseAt = Contra.planAt;

let failures = 0;
const check = (ok, msg) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${msg}`); if (!ok) failures++; };
const wrap = a => ((a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;

const text = fs.readFileSync(path.join(__dirname, '..', 'dances', '111.txt'), 'utf8');
const dance = Contra.parseDance(text);
check(dance.title === '111' && dance.author === 'Chris Page', `title and author read (${dance.title} by ${dance.author})`);
check(dance.parts.map(p => p.name).join() === 'A1,A2,B1,B2', 'four parts A1 A2 B1 B2');
check(dance.parts.flatMap(p => p.calls).every(k => k.fig), 'every figure recognised');
const allem = dance.parts[0].calls[1];
check(allem.fig === 'allemande' && allem.who === 'robins' && allem.hand === 'L' && allem.turns === 1.5, 'Women allemande left 1 & 1/2 -> robins, left, 1.5 turns');
const circ = dance.parts[3].calls[0];
check(circ.fig === 'circle' && circ.dir === 'L' && circ.turns === 0.75, 'Circle left 3/4 read as 0.75 turns');

for (const [lines, sets] of [[1, 1], [2, 3], [4, 6]]) {
  const c = Contra.compile(dance, { lines, sets });
  const label = `${lines} line(s) x ${sets} hands-four(s)`;
  check(c.total === 64, `${label}: 64 beats`);
  const problems = c.warnings.filter(w => w.level !== 'info'), infos = c.warnings.filter(w => w.level === 'info');
  check(problems.length === 0, `${label}: no warnings ${problems.map(w => w.text).join(' | ')}`);
  check(infos.length === 4 && infos.every(w => /pull by/.test(w.text)),
    `${label}: timing notes for the four 2-beat pull-bys only (a circle ¾ in 6 has the time it needs)`);
  check(c.progression.good === c.progression.total, `${label}: progression ${c.progression.good}/${c.progression.total}`);

  // Continuity: nobody jumps between figures, and nothing is NaN.
  let maxJump = 0, maxTurn = 0, nan = false;
  for (const d of c.dancers) for (const k of c.calls) {
    const before = Contra.poseAt(c, d.id, k.t0 - 1e-6), after = Contra.poseAt(c, d.id, k.t0 + 1e-6);
    maxJump = Math.max(maxJump, Math.hypot(after.x - before.x, after.y - before.y));
    maxTurn = Math.max(maxTurn, Math.abs(wrap(after.a - before.a)));
    if ([after.x, after.y, after.a].some(Number.isNaN)) nan = true;
  }
  check(!nan, `${label}: no NaN positions`);
  check(maxJump < 0.01, `${label}: no position jumps between figures (max ${maxJump.toFixed(4)} m)`);
  check(maxTurn < 0.05, `${label}: no facing jumps between figures (max ${maxTurn.toFixed(3)} rad)`);
}

// Spot checks on 111 with one hands-four: where everyone is after key figures.
const c = Contra.compile(dance, { lines: 1, sets: 1 });
const at = (id, t) => Contra.poseAt(c, id, t);
const near = (p, x, y) => Math.hypot(p.x - x, p.y - y) < 0.05;
check(near(at('0.1R', 16), 0.6, -0.5) && near(at('0.2R', 16), -0.6, 0.5), 'after the robins allemande 1½ the robins have swapped corners');
check(near(at('0.1L', 64), 0.6, -0.5) && near(at('0.1R', 64), -0.6, -0.5), 'ones end at the bottom, on the same side they started');

// Box the gnat (A2, beats 28-32): pull in close, push back out, then circle around each other while turning.
const gap = t => { const a = at('0.1L', t), b = at('0.2R', t); return Math.hypot(a.x - b.x, a.y - b.y); };
check(gap(28) > 0.6 && gap(28) < 0.75 && gap(29) < 0.55 && gap(30) > 0.85, `box the gnat: pull in close on beat 1 (out of the balance's stretch, coming in already), push out on beat 2 (${gap(28).toFixed(2)} -> ${gap(29).toFixed(2)} -> ${gap(30).toFixed(2)} m)`);
const L0 = at('0.1L', 28), R0 = at('0.2R', 28), L30 = at('0.1L', 30), L1 = at('0.1L', 32), R1 = at('0.2R', 32);
const d2 = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
check(d2(L30, L0) < d2(L30, R0), 'box the gnat: no trading of places before beat 3');
check(d2(L1, R0) < d2(L1, L0) && d2(R1, L0) < d2(R1, R0) && Math.abs(gap(32) - 0.9) < 0.05, `box the gnat: places traded by the end of beat 4, at arm's length (${gap(32).toFixed(2)} m)`);
const turned = id => Math.abs(Math.abs(at(id, 32).a - at(id, 30).a) - Math.PI) < 0.05;
check(turned('0.1L') && turned('0.2R') && at('0.1L', 32).a < at('0.1L', 30).a && at('0.2R', 32).a > at('0.2R', 30).a,
  'box the gnat: lark turns 180 degrees to the right, robin 180 degrees to the left');
const L34 = at('0.1L', 34);
check(Math.abs(L34.x - (-0.6)) < 0.05 && Math.abs(L34.y - 0.5) < 0.05, 'the neighbor pull by after box the gnat carries the lark on to a full place');

// Robins stand still during the men's pull by, so they finish the partner pull by facing into the set.
const facesIn = (id, t) => { const p = at(id, t); return Math.cos(p.a) * Math.sign(-p.x) > 0.95; };
check(facesIn('0.1R', 22) && facesIn('0.2R', 22), 'robins finish the partner pull by right facing into the set (A2)');
check(facesIn('0.1R', 34) && facesIn('0.2R', 34), 'robins finish the neighbor pull by right facing into the set (B1)');

// Each figure ends with dancers already facing the way the next figure needs.
const facing = (id, t, otherId) => { const p = at(id, t), q = at(otherId, t); return Math.cos(p.a - Math.atan2(q.y - p.y, q.x - p.x)) > 0.98; };
check(facing('0.1R', 16, '0.1L') && facing('0.1L', 16, '0.1R'), 'after the robins allemande, partners already face each other for the partner balance');
check(facing('0.1L', 24, '0.2R') && facing('0.2R', 24, '0.1L'), "after the men's pull by, neighbors already face each other for the neighbor balance");
check(facing('0.1L', 20, '0.1R') && facing('0.1R', 20, '0.1L'), 'after the partner balance, partners face each other to pull by');

check(facing('0.1R', 8, '0.2R') && facing('0.2R', 8, '0.1R'), 'robins face each other as the allemande starts');
let closestR = 9; for (let t = 9; t < 15; t += 0.05) { const a = at('0.1R', t), b = at('0.2R', t); closestR = Math.min(closestR, Math.hypot(a.x - b.x, a.y - b.y)); }
check(Math.abs(closestR - 0.6) < 0.03, `robins allemande close together (${closestR.toFixed(2)} m apart)`);
let circleFacesIn = true;
for (let t = 48; t <= 52.5; t += 0.25) {
  const ps = ['0.1L', '0.1R', '0.2L', '0.2R'].map(id => at(id, t)), cx = ps.reduce((s, p) => s + p.x, 0) / 4, cy = ps.reduce((s, p) => s + p.y, 0) / 4;
  for (const p of ps) if (Math.cos(p.a - Math.atan2(cy - p.y, cx - p.x)) < 0.98) circleFacesIn = false;
}
check(circleFacesIn, 'everyone faces the center during the circle');
const ringGap = Math.hypot(at('0.1L', 51).x - at('0.2R', 51).x, at('0.1L', 51).y - at('0.2R', 51).y);
check(Math.abs(ringGap - 0.9) < 0.03 || Math.abs(Math.hypot(at('0.1L', 51).x - at('0.1R', 51).x, at('0.1L', 51).y - at('0.1R', 51).y) - 0.9) < 0.03,
  `the circle is drawn in so hands can reach (neighbors in the ring ${ringGap.toFixed(2)} m apart)`);

// Writing a dance back out gives the same dance when read again, and new lines read back as written.
const again = Contra.parseDance(Contra.serialize(dance));
check(JSON.stringify(again.parts) === JSON.stringify(dance.parts) && again.title === dance.title && again.author === dance.author, 'writing the dance out and reading it back gives the same dance');
const made = [
  { fig: 'allemande', who: 'neighbors', hand: 'R', turns: 1.5 }, { fig: 'balance', who: 'partners', hand: 'R' }, { fig: 'pullBy', who: 'larks', hand: 'L' },
  { fig: 'boxTheGnat', who: 'neighbors' }, { fig: 'swing', who: 'neighbors' }, { fig: 'circle', dir: 'R', turns: 0.75 }, { fig: 'longLines' },
];
check(made.every(k => { const r = Contra.parseDance('A1\n(8) ' + Contra.callText(k)).parts[0].calls[0];
  return r.fig === k.fig && (k.who === undefined || r.who === k.who || k.fig === 'longLines') && (k.hand === undefined || r.hand === k.hand) && (k.turns === undefined || r.turns === k.turns) && (k.dir === undefined || r.dir === k.dir); }),
  `figure lines written by the editor read back the same (${made.map(Contra.callText).join(' | ')})`);

// ---------- Phase 2: many times through ----------
{
  const m = Contra.compile(dance, { lines: 1, sets: 3, passes: 8 });
  check(m.total === 8 * 64 && m.passes.length === 8, 'eight times through = 512 beats');
  check(m.progression.firstBad === -1, `progression works every time through (${m.passes.map(p => p.check.good + '/' + p.check.total).join(', ')})`);
  check(m.passes[0].outs.length === 0 && m.passes[1].outs.map(o => o.couple + ' ' + o.end).join() === '0.2 top,0.5 bottom',
    `time 2: couple 2 out at the top, couple 5 out at the bottom (${m.passes[1].outs.map(o => o.couple + ' ' + o.end).join()})`);
  check(m.passes[2].outs.length === 0 && m.passes[2].groups.length === 3, 'time 3: everyone back in, three hands-fours');
  check(m.passes.every((p, i) => p.groups.length === (i % 2 ? 2 : 3)), `hands-fours keep forming every time through (${m.passes.map(p => p.groups.length).join(', ')})`);
  const mt = (id, t) => Contra.poseAt(m, id, t);
  // Waiting at an end (Ryan): long lines with their line, then out of the way just beyond the set, side by side facing
  // into it, each on the side they come back in on; no swing while waiting; they step in over the last 4 beats.
  const top = Math.max(...m.dancers.map(d => m.start[d.id].y)), ids2 = ['0.2L', '0.2R'];
  check(mt('0.2L', 64 + 8).x < -0.5 && mt('0.2R', 64 + 8).x > 0.5, 'couple 2, waiting at the top, does the long lines with its line, on its side');
  const parked = ids2.every(id => { const p = mt(id, 64 + 16); return p.y > top + 0.4 && Math.abs(Math.sin(p.a) + 1) < 0.05 && Math.sign(p.x) === Math.sign(mt(id, 128).x); })
    && Math.abs(mt('0.2L', 80).y - mt('0.2R', 80).y) < 0.05 && Math.abs(mt('0.2L', 80).x - mt('0.2R', 80).x) < 0.8;
  check(parked, `then gets out of the way: just beyond the top of the set, side by side facing down into it, each on the side they come back in on (lark ${mt('0.2L', 80).x.toFixed(2)},${mt('0.2L', 80).y.toFixed(2)})`);
  const still = ids2.every(id => [80, 90, 100, 106, 110, 120, 124].every(t => Math.hypot(mt(id, t).x - mt(id, 80).x, mt(id, t).y - mt(id, 80).y) < 0.01));
  check(still, 'the waiting couple just waits (no swing) until 4 beats before the next time through');
  let close = Infinity;
  for (let t = 80; t <= 124; t += 0.5) for (const id of ids2) for (const d of m.dancers) if (!ids2.includes(d.id)) close = Math.min(close, Math.hypot(mt(id, t).x - mt(d.id, t).x, mt(id, t).y - mt(d.id, t).y));
  check(close > 0.8, `waiting, they keep clear of the dancers in the top hands-four (${close.toFixed(2)} m at the closest)`);
  const facesInAt = (id, t) => { const p = mt(id, t); return Math.cos(p.a) * Math.sign(-p.x) > 0.95; };
  check(ids2.every(id => Math.hypot(mt(id, 126).x - mt(id, 124).x, mt(id, 126).y - mt(id, 124).y) > 0.2 && facesInAt(id, 128)) && Math.abs(mt('0.2L', 128).x - 0.6) < 0.05 && Math.abs(mt('0.2L', 128).y - mt('0.4L', 64).y - 2) < 0.05,
    'they step into their place over the last 4 beats, arriving facing in as the next time through starts');
  const met = Contra.meetings(m, '0.1').map(x => x.with || 'out ' + x.out).join(', ');
  check(met === '2, 4, 6, 5, 3, out bottom, 2, 4', `couple 1 meets 2, 4, 6, 5, 3 going down, waits at the bottom, then comes back up as a two (${met})`);
  let jump = 0, nan = false;
  for (const d of m.dancers) for (const k of m.calls) {
    const a = mt(d.id, k.t0 - 1e-6), b = mt(d.id, k.t0 + 1e-6);
    jump = Math.max(jump, Math.hypot(a.x - b.x, a.y - b.y), Math.abs(wrap(a.a - b.a)) / 10);
    if ([b.x, b.y, b.a].some(Number.isNaN)) nan = true;
  }
  check(!nan && jump < 0.01, `no jumps or turns-in-place between figures over eight times through (max ${jump.toFixed(4)})`);
  const big = Contra.compile(dance, { lines: 4, sets: 6, passes: 12 });
  check(big.progression.firstBad === -1, '4 lines x 6 hands-fours, 12 times through: progression works throughout');
}

// A sequence with a chain and a hey: worked out by hand, every dancer's place after each figure.
{
  const seq = Contra.parseDance(`A1\n(4) Neighbor balance\n(12) Neighbor swing\nA2\n(8) Robins chain\n(8) Half hey, robins pass right to start\nB1\n(4) Partner balance\n(12) Partner swing\nB2\n(8) Circle left 3/4\n(8) Neighbor swing`);
  const k = Contra.compile(seq, { lines: 1, sets: 1, passes: 1 }), q = (id, t) => Contra.poseAt(k, id, t);
  const at4 = (t, want) => Object.entries(want).every(([id, [x, y]]) => Math.hypot(q(id, t).x - x, q(id, t).y - y) < 0.06);
  check(at4(16, { '0.1L': [0.6, -0.5], '0.2R': [0.6, 0.5], '0.2L': [-0.6, 0.5], '0.1R': [-0.6, -0.5] }), 'after the neighbor swing, everyone is on the side with robins on the right');
  check(at4(24, { '0.1R': [0.6, 0.5], '0.1L': [0.6, -0.5], '0.2R': [-0.6, -0.5], '0.2L': [-0.6, 0.5] }), 'robins chain: robins cross and courtesy turn, ending on the right of the lark there');
  check(at4(32, { '0.1L': [-0.6, 0.5], '0.1R': [-0.6, -0.5], '0.2L': [0.6, -0.5], '0.2R': [0.6, 0.5] }), 'half hey: everyone ends diagonally across from where they started');
  const robinsMeet = Math.hypot(q('0.1R', 26).x - q('0.2R', 26).x, q('0.1R', 26).y - q('0.2R', 26).y);
  check(robinsMeet < 1.0, `half hey: the robins pass close in the middle first (${robinsMeet.toFixed(2)} m apart at beat 3 of the hey)`);
}

// ---------- Formations ----------
{
  const side = (c, id) => Math.sign(c.start[id].x);
  const lay = name => Contra.compile(Contra.parseDance(`FormationBase: ${name}\nA1\n(8) In long lines, go forward and back`), { lines: 1, sets: 2, passes: 1 });
  const expect = {
    'Duple Minor - Improper': [1, -1, -1, 1], 'Duple Minor - Proper': [-1, 1, -1, 1], 'Duple Minor - Indecent': [-1, 1, 1, -1],
    'Duple Minor - All Improper': [1, -1, 1, -1], 'Duple Minor - Progressed Improper': [1, -1, -1, 1], 'Duple Minor - Reverse Progression Improper': [-1, 1, 1, -1],
  };
  for (const [name, [l1, r1, l2, r2]] of Object.entries(expect)) {
    const c = lay(name);
    const ok = side(c, '0.1L') === l1 && side(c, '0.1R') === r1 && side(c, '0.2L') === l2 && side(c, '0.2R') === r2 && c.passes[0].groups.length === 2 && !c.warnings.some(w => /isn't supported/.test(w.text));
    check(ok, `${name}: couples start on the right sides and form two hands-fours`);
  }
  const pi = lay('Duple Minor - Progressed Improper');
  check(pi.start['0.1L'].y < pi.start['0.2L'].y, 'progressed improper: the ones start below the twos');
  for (const [name, onesSide] of [['Duple Minor - Becket CW', 1], ['Duple Minor - Becket CCW', -1]]) {
    const c = lay(name), same = id => side(c, id + 'L') === side(c, id + 'R');
    check(same('0.1') && same('0.2') && side(c, '0.1L') === onesSide && side(c, '0.2L') === -onesSide && c.passes[0].groups.length === 2,
      `${name}: partners side by side, ones on the ${onesSide > 0 ? '+x' : '-x'} side, two hands-fours`);
  }
  // A Becket dance that progresses by slicing: every time through, couples face a new couple across;
  // couples out at the ends cross the set together and come back in.
  const b = Contra.compile(Contra.parseDance('FormationBase: Duple Minor - Becket CW\nA1\n(8) Slice left'), { lines: 1, sets: 3, passes: 8 });
  check(b.progression.firstBad === -1, `Becket slice left progresses every time through (${b.passes.map(p => p.check.good + '/' + p.check.total).join(', ')})`);
  check(b.passes[1].outs.length === 2, 'Becket: the second time through, a couple waits out at each end');
  check(b.passes.every((p, i) => p.groups.length === (i % 2 ? 2 : 3)), `Becket: couples come back in, so hands-fours keep forming (${b.passes.map(p => p.groups.length).join(', ')})`);
  const pr = Contra.compile(Contra.parseDance('FormationBase: Duple Minor - Proper\nA1\n(8) In long lines, go forward and back'), { lines: 1, sets: 2, passes: 1 });
  check(pr.warnings.every(w => !/isn't supported/.test(w.text)), 'proper is a supported formation');
  const odd = Contra.parseDance('FormationBase: Zia\nA1\n(8) In long lines, go forward and back');
  check(odd.warnings.some(w => /isn't supported yet/.test(w.text)), 'a zia is flagged as not supported yet');
}

// Triple minor, four facing four and Sicilian circle: groups keep forming and everyone progresses.
{
  const run = (f, body, sets, passes) => Contra.compile(Contra.parseDance(`FormationBase: ${f}\nA1\n${body}`), { lines: 1, sets, passes });
  for (const f of ['Triple Minor - Proper', 'Triple Minor - Ones Improper']) {
    const c = run(f, '(8) In long lines, go forward and back\n(4) Ones cast off', 3, 12);
    check(c.progression.firstBad === -1 && c.passes.every((p, i) => p.groups.length === [3, 3, 2][i % 3]), `${f}: progresses 12 times through, groups ${c.passes.map(p => p.groups.length).join(',')}`);
    check(c.passes[1].outs.some(o => o.couple === '0.2' && o.end === 'top') && c.passes[2].outs.some(o => o.couple === '0.2'), `${f}: a couple reaching the top waits out twice`);
    check(c.passes[2].outs.some(o => o.couple === '0.7' && o.end === 'bottom') && !c.passes[3].outs.some(o => o.couple === '0.7'), `${f}: ones reaching the bottom wait once`);
  }
  const f4 = run('Four Facing Four', '(8) Neighbor pass through', 2, 9);
  check(f4.progression.firstBad === -1 && f4.passes.every((p, i) => p.groups.length === (i % 2 ? 2 : 4)), `four facing four: lines pass through to new lines, ends turn around (${f4.passes.map(p => p.groups.length).join(',')})`);
  const si = run('Sicilian Circle', '(8) Neighbor pass through', 4, 9);
  check(si.progression.firstBad === -1 && si.passes.every(p => p.groups.length === 6 && p.outs.length === 0), 'Sicilian circle: couples progress around the circle with no ends');
  // One circle of at least 12 couples (Ryan, on Nicole's advice), whatever Lines and the hands-fours say.
  const si2 = Contra.compile(Contra.parseDance('FormationBase: Sicilian Circle\nA1\n(8) Neighbor pass through'), { lines: 2, sets: 3, passes: 3 });
  const si3 = Contra.compile(Contra.parseDance('FormationBase: Sicilian Circle\nA1\n(8) Neighbor pass through'), { lines: 1, sets: 8, passes: 3 });
  check(si2.couples.length === 12 && new Set(si2.couples.map(q => q.line)).size === 1 && si3.couples.length === 16,
    `Sicilian circle: one circle of at least 12 couples (${si2.couples.length} from 2 lines of 3 hands-fours; ${si3.couples.length} from 8)`);
  for (const f of ['Duple Minor - Progressed Improper', 'Duple Minor - Reverse Progression Improper']) {
    const c = run(f, '(4) Ones cast off', 3, 10);
    check(c.passes.every((p, i) => p.groups.length === (i % 2 ? 2 : 3)), `${f}: couples at the ends wait one time and come back in (${c.passes.map(p => p.groups.length).join(',')})`);
  }
}

// Squares and grid squares.
{
  check(['Square', 'Grid Square', 'Double Square', 'Hexagon'].map(f => Contra.parseDance(`FormationBase: ${f}\nA1\n(8) Circle left`).formation).join() === 'square,gridSquare,improper,improper',
    'square and grid square read; double squares and hexagons flagged as not supported yet');
  const sq = Contra.parseDance(fs.readFileSync(path.join(__dirname, '..', 'dances', 'square-test.txt'), 'utf8'));
  check(sq.parts.flatMap(p => p.calls).every(k => k.fig), 'square test dance: every figure recognised');
  const c = Contra.compile(sq, { lines: 1, sets: 1, passes: 3 });
  const home = c.dancers.every(d => Math.hypot(c.final[d.id].x - c.start[d.id].x, c.final[d.id].y - c.start[d.id].y) < 0.05);
  check(c.warnings.length === 0 && c.progression.firstBad === -1 && home, 'square: forward and back, chains, right and left throughs, grand right and left and promenade home bring everyone home');
  check(c.passes.every(p => p.groups.length === 1 && p.groups[0].members.length === 4 && p.outs.length === 0), 'square: one square of four couples, nobody out');
  const swap = Contra.compile(Contra.parseDance('FormationBase: Square\nA1\n(8) Corner swing\n(8) Promenade 1/2'), { lines: 1, sets: 1, passes: 1 });
  const near = (a, b) => Math.hypot(swap.final[a].x - swap.final[b].x, swap.final[a].y - swap.final[b].y) < 1.1;
  check(near('0.1L', '0.4R') && near('0.3L', '0.2R') && swap.progression.firstBad === -1, 'square: after a corner swing, each lark promenades with his corner');
  const grid = Contra.compile(Contra.parseDance(fs.readFileSync(path.join(__dirname, '..', 'dances', 'grid-square-test.txt'), 'utf8')), { lines: 2, sets: 2, passes: 6 });
  const visits = Contra.meetings(grid, '0.1').map(m => m.square);
  check(grid.warnings.length === 0 && grid.progression.firstBad === -1 && grid.passes.every(p => p.groups.length === 4), `grid square: couples pass to the next square and every square keeps dancing (couple 0.1 in squares ${visits.join(',')})`);
  check(new Set(visits).size > 1, 'grid square: a couple travels to other squares');
}

// Other formations: fixed sets, circle mixers, tempest, grid contras.
{
  const read = f => Contra.parseDance(`FormationBase: ${f}\nA1\n(8) Circle left`).formation;
  check(['Triplet - Proper', 'Triplet - Improper', 'Two couple longways set', 'Quadruplet', '5 couple longways set', 'Circle Mixer', 'Tempest', 'Grid Contra - Improper', 'Hexagon'].map(read).join()
    === 'set3Proper,set3Improper,set2Improper,set4Proper,set5Proper,circleMixer,tempest,gridContra,improper', 'formations read: sets of 2-6 couples, circle mixer, tempest, grid contra; hexagon flagged');
  const file = f => Contra.parseDance(fs.readFileSync(path.join(__dirname, '..', 'dances', f), 'utf8'));
  const tri = Contra.compile(file('triplet-test.txt'), { lines: 1, sets: 1, passes: 6 });
  const tops = tri.passes.map(p => p.groups[0].members[0]);
  check(tri.warnings.length === 0 && tri.progression.firstBad === -1 && tops.join() === '0.1,0.2,0.3,0.1,0.2,0.3',
    `triplet: everyone ends in a place every time, and each couple takes a turn at the top (${tops.join(', ')})`);
  const mix = Contra.compile(file('circle-mixer-test.txt'), { lines: 1, sets: 3, passes: 4 });
  const robinNear = c => c.dancers.filter(d => d.role === 'robin').sort((a, b) => Math.hypot(c.final[a.id].x - c.final['0.1L'].x, c.final[a.id].y - c.final['0.1L'].y) - Math.hypot(c.final[b.id].x - c.final['0.1L'].x, c.final[b.id].y - c.final['0.1L'].y))[0].id;
  check(mix.warnings.length === 0 && mix.progression.firstBad === -1 && mix.couples.length === 10 && robinNear(mix) !== '0.1R',
    `circle mixer: 10 couples, everyone ends in a place, and lark 1 has a new partner (${robinNear(mix)})`);
  const tp = Contra.compile(file('tempest-test.txt'), { lines: 1, sets: 2, passes: 1 });
  check(tp.passes[0].groups.length === 4 && tp.passes[0].outs.length === 0 && tp.dancers.length === 16, 'tempest: two minor sets of four couples, each ones couple with its side couple');
  const g111 = Contra.compile(Contra.parseDance(text.replace('Duple Minor - Improper', 'Grid Contra - Improper')), { lines: 3, sets: 3, passes: 4 });
  check(g111.progression.firstBad === -1 && Math.abs(g111.bounds.maxX - g111.bounds.minX - 6) < 0.01, 'grid contra: "111" progresses in three lines packed side by side');
  const ecd = Contra.parseDance('A1\n(8) Partner side right\n(8) Sharp siding\n(8) Up a double and back\n(4) 1st corners hole in the wall cross\n(8) Partner Bentley allemande right\n(8) Hey for three\n(8) Rights and lefts\n(8) 2s and 3s first corners do-si-do');
  check(ecd.parts[0].calls.map(k => k.fig).join() === 'siding,sharpSiding,upDouble,holeInWall,bentleyAllemande,heyThree,squareThrough,dosido'
    && ecd.parts[0].calls[7].turns === 1 && ecd.parts[0].calls[7].who === 'firstCorners', 'English figures read (and couple numbers are not read as amounts)');
}

// Hands.
{
  const c = Contra.compile(dance, { lines: 1, sets: 2, passes: 1 });
  const H = Contra.handsAt(c, 12), r1 = H['0.1R'].L, r2 = H['0.2R'].L;
  check(r1.held && r2.held && Math.hypot(r1.x - r2.x, r1.y - r2.y) < 0.05 && !H['0.1L'].L.held, 'hands: robins join left hands in their allemande; larks\' hands are free');
  const ring = Contra.handsAt(c, 52);
  check(c.dancers.every(d => ring[d.id].L.held && ring[d.id].R.held), 'hands: everyone holds both hands in the circle');
  check(!c.warnings.some(w => w.hands), '"111" has no hand problems');
  const far = Contra.compile(Contra.parseDance('FormationBase: Triplet - Proper\nA1\n(4) 1s and 3s first corners balance (RH)'), { lines: 1, sets: 1, passes: 1 });
  check(far.warnings.some(w => w.hands && /stretch/.test(w.text)), 'hands: a hand balance between couples two places apart is flagged as out of reach');
  // A balance by the right into a pull by right: the same hands stay joined across the change of figure.
  const kept = [19.9, 20, 20.1, 20.4].every(t => Contra.handsAt(c, t)['0.1L'].R.held);
  check(kept, 'hands: partners keep right hands joined from the balance into the pull by');
  const sw = Contra.handsAt(c, 40)['0.1L'];
  check(sw.L.held && sw.R.held && sw.R.touch, 'hands: in a swing the lark holds her right hand with his left, his right hand at her back');
  const quick = Contra.compile(Contra.parseDance('A1\n(4) Neighbor balance (RH)\n(4) Partner pull by right'), { lines: 1, sets: 1, passes: 1 });
  check(quick.warnings.some(w => w.hands && /almost at once/.test(w.text)), 'hands: letting go of a neighbor\'s hand and taking a partner\'s at once is noted');
  const holdsOf = text => Contra.compile(Contra.parseDance(`A1\n(8) Neighbor swing\n(8) ${text}`), { lines: 1, sets: 1, passes: 1 }).calls[1].holds.length;
  // Give and take is 8 beats, or 4 where the lines have just gone forward in a move of their own.
  {
    const quick = s => Contra.compile(Contra.parseDance(s), { lines: 1, sets: 3, passes: 1 }).warnings.filter(w => /give and take.*feel quick/i.test(w.text)).length;
    check(Contra.beatsFor({ fig: 'giveAndTake' }) === 8 && Contra.beatsFor({ fig: 'balanceRing' }) === 4 && Contra.beatsFor({ fig: 'balanceWave' }) === 4
      && quick('A1\n(4) Robins give and take\n(12) Partner swing') === 1 && quick('A1\n(4) Long lines forward\n(4) Robins give and take\n(8) Partner swing') === 0
      && quick('A1\n(4) Balance the ring\n(4) Robins give and take\n(8) Partner swing') === 0 && Contra.beatsFor({ fig: 'zigzag' }) === 8,
      'a zig zag takes 8 beats; give and take takes 8, or 4 after long lines forward or balancing the ring; balancing a ring or a wave takes 4');
    const card = Contra.fromCard('A1 Long lines forward, robins give and take, partner swing');
    check(/\(4\).*forward\n\(4\).*give and take\n\(8\)/i.test(typeof card === 'string' ? card : card.text || ''), `a card's "long lines forward, give and take, swing" is 4, 4 and 8 (${JSON.stringify(card).slice(0, 160)})`);
  }
  check(['Square through 2', 'Flutterwheel', 'Robins give and take'].every(f => holdsOf(f) > 0), 'hands: square through, flutterwheel and give and take take hands');
}

// More formations from the glossary: six facing six, singlet, whole-set longways dances; the new contra moves.
{
  const read = f => Contra.parseDance(`FormationBase: ${f}\nA1\n(8) Circle left`).formation;
  check(['Six Facing Six', 'Singlet', 'Longways set', 'Three facing three', 'Zia'].map(read).join() === 'sixFacingSix,singlet,set6Proper,improper,improper', 'six facing six, singlet and whole-set longways read; three facing three and zia flagged');
  const six = Contra.compile(Contra.parseDance('FormationBase: Six Facing Six\nA1\n(8) Neighbor pass through'), { lines: 1, sets: 2, passes: 4 });
  check(six.progression.firstBad === -1 && six.passes[0].groups.length === 6, 'six facing six: lines of three couples pass through to new lines');
  const sg = Contra.compile(Contra.parseDance('FormationBase: Singlet\nA1\n(8) Partner do-si-do'), { lines: 1, sets: 1, passes: 2 });
  check(sg.couples.length === 1 && sg.progression.firstBad === -1, 'singlet: one couple dancing on its own');
  const figs = Contra.parseDance('A1\n(2) Turn alone\n(8) Partner promenade across the set\n(4) Dixie twirl\n(16) Ones turn contra corners\n(8) Weathervane').parts[0].calls;
  check(figs.map(k => k.fig).join() === 'turnAlone,promenadeAcross,dixieTwirl,contraCorners,starPromenade' && figs[4].turns === 1, 'turn alone, promenade across, Dixie twirl and contra corners read; a weathervane goes once around');
  const pa = Contra.compile(Contra.parseDance('A1\n(8) Partner swing\n(8) Partner promenade across the set'), { lines: 1, sets: 1, passes: 1 });
  const across = ['0.1L', '0.1R', '0.2L', '0.2R'].every(id => Math.sign(pa.final[id].x) !== Math.sign(Contra.poseAt(pa, id, 8).x));
  check(across, 'promenade across: each couple ends on the other side of the set');
}

// Waves: a wave of four across the set and long waves on the sides, alternate dancers facing opposite ways, hands joined.
{
  const w = Contra.compile(Contra.parseDance('A1\n(4) Form a wave of four (NR, WL)\n(4) Balance the wave\n(6) Trade the wave'), { lines: 1, sets: 1, passes: 1 });
  const at = t => ['0.1L', '0.1R', '0.2L', '0.2R'].map(id => ({ id, ...Contra.poseAt(w, id, t) })).sort((a, b) => a.x - b.x);
  const line = at(4), level = line.every(d => Math.abs(d.y - line[0].y) < 0.05), alt = line.every((d, i) => i === 0 || Math.cos(d.a - line[i - 1].a) < -0.9);
  check(level && alt && line[1].id.endsWith('R') && line[2].id.endsWith('R'), `wave of four (NR, WL): a line across the set, facing alternately, robins in the center (${line.map(d => d.id).join(' ')})`);
  const H = Contra.handsAt(w, 6);
  check(line.every(d => H[d.id].L.held || H[d.id].R.held), 'balance the wave: everyone holds hands with the dancers beside them');
  const after = at(14);
  check(after[1].id.endsWith('L') && after[2].id.endsWith('L'), `trade the wave: ends become centers (${after.map(d => d.id).join(' ')})`);
  const altWave = Contra.compile(Contra.parseDance('A1\n(8) Circle left 3/4; form wave of four (NR, PL)\n(4) Balance the wave'), { lines: 1, sets: 1, passes: 1 });
  const row = ['0.1L', '0.1R', '0.2L', '0.2R'].map(id => ({ id, ...Contra.poseAt(altWave, id, 8) })).sort((a, b) => a.x - b.x);
  const alternates = row.every((d, i) => i === 0 || d.id.slice(-1) !== row[i - 1].id.slice(-1)), partnersMid = row[1].id.slice(0, 3) === row[2].id.slice(0, 3);
  check(alternates && partnersMid && row.every((d, i) => i === 0 || Math.cos(d.a - row[i - 1].a) < -0.9), `alternating wave of four (NR, PL): lark, robin, lark, robin, partners in the center (${row.map(d => d.id).join(' ')})`);
  const lw = Contra.compile(Contra.parseDance('A1\n(8) Neighbor do-si-do; form long waves (NR, women face in)\n(4) Circulate'), { lines: 1, sets: 1, passes: 1 });
  const facesIn = id => { const p = Contra.poseAt(lw, id, 8); return Math.cos(p.a) * -p.x > 0; };
  check(facesIn('0.1R') && facesIn('0.2R') && !facesIn('0.1L') && !facesIn('0.2L'), 'form long waves (women face in): robins face in, larks out');
  const crossed = id => Math.sign(lw.final[id].x) !== Math.sign(Contra.poseAt(lw, id, 8).x);
  check(crossed('0.1R') && crossed('0.2R') && !crossed('0.1L') && !crossed('0.2L'), 'circulate: those facing in cross the set, those facing out loop on their own side');
  const po = Contra.compile(Contra.parseDance('A1\n(8) Neighbor swing\n(4) Pass the ocean'), { lines: 1, sets: 1, passes: 1 });
  const ys = ['0.1L', '0.1R', '0.2L', '0.2R'].map(id => po.final[id].y);
  check(Math.max(...ys) - Math.min(...ys) < 0.1, 'pass the ocean: from couples on the sides into a wave of four across the set');
}

// English: in a proper set the chevron progresses the couples, and a neighbour is the dancer beside you.
{
  const ch = Contra.compile(Contra.parseDance('FormationBase: Duple Minor - Proper\nA1\n(8) First corners chevron'), { lines: 1, sets: 3, passes: 6 });
  check(ch.progression.firstBad === -1, `chevron in a proper set: everyone progresses one place, proper, every time through (${ch.progression.good}/${ch.progression.total})`);
  const nb = Contra.compile(Contra.parseDance('FormationBase: Duple Minor - Proper\nA1\n(8) Neighbour back to back'), { lines: 1, sets: 1, passes: 1 });
  const moved = t => nb.dancers.filter(d => Math.abs(Contra.poseAt(nb, d.id, t).y - nb.start[d.id].y) > 0.2).map(d => d.id).sort().join();
  check(moved(4) === '0.1L,0.1R,0.2L,0.2R' && nb.dancers.every(d => Math.abs(Contra.poseAt(nb, d.id, 4).x - nb.start[d.id].x) < 0.35),
    'proper set: neighbours (beside you, same side) back to back along their own side');
  // A contra danced proper (it swings) is still a contra: a neighbor is the opposite role in the other couple.
  const sw = Contra.compile(Contra.parseDance('FormationBase: Duple Minor - Proper\nA1\n(8) Neighbors balance\n(8) Neighbors swing'), { lines: 1, sets: 1, passes: 1 });
  const ends = sw.dancers.map(d => Contra.poseAt(sw, d.id, 15.9)), closest = Math.min(...ends.flatMap((p, i) => ends.slice(i + 1).map(q => Math.hypot(p.x - q.x, p.y - q.y))));
  const pairOf = id => sw.dancers.map(d => d.id).filter(o => o !== id).sort((a, b) => { const p = Contra.poseAt(sw, id, 12), q = Contra.poseAt(sw, a, 12), r = Contra.poseAt(sw, b, 12); return Math.hypot(p.x - q.x, p.y - q.y) - Math.hypot(p.x - r.x, p.y - r.y); })[0];
  check(pairOf('0.1L') === '0.2R' && closest > 0.3,
    `proper contra: "neighbors swing" is each lark with the other couple's robin, and they end apart (0.1L with ${pairOf('0.1L')}, closest ${closest.toFixed(2)} m)`);
  // Both couples of a hands-four swinging at once end on opposite sides of the set, never both on one side (from a
  // line down the middle, as after a gyre for all four, each swing alone would pick the same side).
  // (Not the last figure: a partner swing that ends a proper dance finishes across the set, as the dance began.)
  const lc = Contra.compile(Contra.parseDance('FormationBase: Duple Minor - Proper\nA1\n(8) Long lines forward and back\n(8) All four gyre 1 1/4\nA2\n(16) Partners swing\nB1\n(16) Long lines forward and back'), { lines: 1, sets: 1, passes: 1 });
  const le = lc.dancers.map(d => Contra.poseAt(lc, d.id, 31.9)), sideOf = id => Math.sign(Contra.poseAt(lc, id, 31.9).x);
  const apart = Math.min(...le.flatMap((p, i) => le.slice(i + 1).map(q => Math.hypot(p.x - q.x, p.y - q.y))));
  check(sideOf('0.1L') === sideOf('0.1R') && sideOf('0.2L') === sideOf('0.2R') && sideOf('0.1L') !== sideOf('0.2L') && apart > 0.8,
    `two couples swinging from a line down the middle end on opposite sides of the set (closest ${apart.toFixed(2)} m)`);
  // Up the hall straight after a partner swing (partners one above the other on the sides): they form the line across
  // first, as down the hall does, so the bend into a ring ends with everyone in their own place.
  const uh = Contra.compile(Contra.parseDance('Formation: Becket\nA1\n(16) Partners balance and swing\nA2\n(8) Up the hall and bend into a ring\n(8) Circle left 3/4'), { lines: 1, sets: 1, passes: 1 });
  const ue = uh.dancers.map(d => Contra.poseAt(uh, d.id, 23.9)), uApart = Math.min(...ue.flatMap((p, i) => ue.slice(i + 1).map(q => Math.hypot(p.x - q.x, p.y - q.y))));
  check(uApart > 0.8, `up the hall from partners on the sides forms the line first; after the bend everyone has their own place (closest ${uApart.toFixed(2)} m)`);
}

// English gate: neighbours on each side turn a full circle, mirror images, the ones stepping into the middle first.
{
  const c = Contra.compile(Contra.parseDance('FormationBase: Duple Minor - Proper\nA1\n(8) 2s gate the 1s'), { lines: 1, sets: 1, passes: 1 });
  const at = (id, t) => Contra.poseAt(c, id, t), inward = id => Math.abs(at(id, 1).x) < Math.abs(c.start[id].x) - 0.05;
  const home = c.dancers.every(d => Math.hypot(c.final[d.id].x - c.start[d.id].x, c.final[d.id].y - c.start[d.id].y) < 0.05);
  const half = c.dancers.every(d => Math.abs(at(d.id, 4).y + c.start[d.id].y) < 0.15);
  check(home && half && inward('0.1L') && inward('0.1R') && !inward('0.2L') && !inward('0.2R'),
    'English gate: a full circle on each side (traded halfway, home at the end), the ones walking into the middle first');
}

// Corners in a three-couple set count from the middle couple.
{
  const c = Contra.compile(Contra.parseDance('FormationBase: Triplet - Proper\nA1\n(8) First corners do-si-do\n(8) Second corners do-si-do'), { lines: 1, sets: 1, passes: 1 });
  const mover = t => c.dancers.filter(d => { const a = Contra.poseAt(c, d.id, t), b = c.start[d.id]; return Math.hypot(a.x - b.x, a.y - b.y) > 0.3; }).map(d => d.id).sort().join();
  check(mover(4) === '0.1L,0.2L,0.2R,0.3R' && mover(12) === '0.1R,0.2L,0.2R,0.3L', `three-couple set: first corners are 1L-2R and 2L-3R, second corners 1R-2L and 2R-3L (${mover(4)} / ${mover(12)})`);
}

// Speeds per figure, at 120 beats per minute (2 beats per second). Not a pass/fail check yet.
console.log('\nPeak speed per figure at 120 bpm:');
for (const k of c.calls) {
  let peak = 0;
  for (const d of c.dancers) for (let t = k.t0; t < k.t1; t += 0.02) {
    const p = at(d.id, t), q = at(d.id, t + 0.02);
    peak = Math.max(peak, Math.hypot(q.x - p.x, q.y - p.y) / (0.02 / 2));
  }
  console.log(`  ${k.part} (${String(k.beats).padStart(2)}) ${k.text.padEnd(34)} ${peak.toFixed(2)} m/s`);
}
// Reading real dances (from testing against ContraDB): several figures on one line, other spellings, who.
{
  const read = l => Contra.parseDance('A1\n' + l).parts[0].calls.map(k => `${k.beats} ${k.fig} ${k.who || ''}`.trim()).join(' | ');
  const bs = Contra.parseDance('A1\n(16) Neighbors balance & swing'), bsc = Contra.compile(bs, { lines: 1, sets: 2, passes: 1 });
  check(bs.parts[0].calls.length === 1 && Contra.serialize(bs).includes('(16) Neighbors balance & swing'), 'a line with two figures stays one figure in the dance, written as it was');
  check(bsc.calls.map(k => `${k.beats} ${k.fig} ${k.who} ${k.src}`).join(' | ') === '4 balance neighbors 0 | 12 swing neighbors 0', 'and is danced as its two steps, the second by the same people');
  check(read('(8) Women allemande left 1 & 1/2') === '8 allemande robins' && read('(8) long lines forward & back') === '8 longLines all' && read('(8) In long lines, go forward and back') === '8 longLines all', '"1 & 1/2", "forward & back" and names with "and" stay whole');
  check(/circle/.test(read('(8) circle left 3 places')) && Contra.parseDance('A1\n(8) circle left 3 places').parts[0].calls[0].turns === 0.75, '"circle left 3 places" is three quarters');
  check(['(8) larks do si do 1½', '(8) robins gyre once', '(8) right left through', '(8) partners see saw', '(4) partners pass by right shoulders'].map(read).join() === '8 dosido larks,8 shoulderRound robins,8 rightLeftThrough all,8 seesaw partners,4 passThrough partners', 'ContraDB spellings: do si do, gyre, right left through, see saw, pass by');
  check(read('(8) robins do si do 1½ or swing to partner') === '8 dosido robins', 'who is the first dancers named, and "or ..." alternatives are ignored');
  check(read('(2) slide left along set') === '2 shift all' && read('(4) swing through') === '4 swingThrough all', '"slide left along the set" is a shift; "swing through" is the wave figure, not a swing');
  check(['(8) twos arch ones dive', '(8) larks cross trails', '(8) partner right elbow', '(8) larks right-hand chain'].map(read).join() === '8 archDive all,8 crossTrails all,8 armTurn partners,8 chain larks', 'arch and dive, cross trails, elbow turns and the right-hand chain are read');
  const box = Contra.compile(Contra.parseDance('A1\n(8) Neighbors swing\n(8) Balance & box circulate - robins cross while larks loop right'), { lines: 1, sets: 1, passes: 1 });
  check(box.calls.map(k => k.fig).join() === 'swing,balance,boxCirculate' && box.calls[2].who === 'robins', '"balance & box circulate - robins cross" is a balance then a box circulate with the robins crossing');
  check(Contra.parseDance('A1\n(8) Ones swing, end facing down').parts[0].calls[0].end === -Math.PI / 2, '"end facing down" is read');
  // A dance that progresses partway through B2 (pass through to new neighbors after a circle) comes out right.
  const mid = Contra.compile(Contra.parseDance('A1\n(4) Neighbors balance\n(12) Neighbors swing\nA2\n(8) Long lines forward & back\n(8) Robins chain\nB1\n(4) Partners balance\n(12) Partners swing\nB2\n(6) Circle left 3 places\n(2) Pass through\n(8) Next neighbors do si do'), { lines: 1, sets: 3, passes: 4 });
  check(mid.progression.firstBad === -1, `circle left 3/4, pass through to the next neighbors, do-si-do with them: progresses (${mid.passes.map(p => p.check.good + '/' + p.check.total).join(', ')})`);
}

// Promenading round the set to new neighbors (a Becket progression), threading the needle, and a wave in words.
{
  const k = Contra.parseDance('A1\n(8) partners promenade counterclockwise around set one place to meet new neighbors').parts[0].calls[0];
  check(k.fig === 'promenadeAround' && k.dir === 1 && k.turns === 0.25 && k.meet, '"promenade counterclockwise around the set one place to meet new neighbors" is a quarter round the hands-four');
  check(Contra.parseDance('A1\n(8) promenade single file around the circle 3 places').parts[0].calls[0].fig !== 'promenadeAround', 'a single-file promenade is something else');
  check(Contra.parseDance('A1\n(8) down the hall and thread the needle').parts[0].calls[0].thread === true, '"down the hall and thread the needle" is read');
  const w = Contra.parseDance('A1\n(4) form an ocean wave & balance - robins by left hands and partners by right hands').parts[0].calls[0].form;
  check(w.rel === 'P' && w.hand === 'R' && w.centers === 'R', '"robins by left hands and partners by right hands" is a wave with partners on the ends by right hands, robins in the middle');
  // In a Becket set, promenading one place is half a place along your own side (counter-clockwise: the right side
  // up, the left side down), so new neighbors stand on the diagonal: couple 1 (on the left, Becket CCW) faces couple 4.
  const c = Contra.compile(Contra.parseDance('FormationBase: Becket - CCW\nA1\n(8) Partners promenade counterclockwise around the set one place to meet new neighbors\n(8) Neighbors do-si-do'), { lines: 1, sets: 3, passes: 1 });
  const at = (num, t) => { const k = c.couples.find(q => q.num === num), a = Contra.poseAt(c, k.lark, t), b = Contra.poseAt(c, k.robin, t); return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, a: a.a }; };
  const one0 = at(1, 0), one = at(1, 8), four = at(4, 8), toward = Math.atan2(four.y - one.y, four.x - one.x);
  check(Math.abs(one.x - one0.x) < 0.05 && Math.abs(one0.y - one.y - 0.5) < 0.05 && Math.abs(Math.atan2(Math.sin(one.a - toward), Math.cos(one.a - toward))) < 0.15 && Math.abs(Math.abs(four.x - one.x) - 1.2) < 0.1,
    `after promenading one place, couple 1 has moved half a place down its side and faces couple 4 on the diagonal`);
  check(c.passes[0].groups.length > 0 && c.puzzled.length === 0, 'and nobody is left confused');
  check(Contra.parseDance('FormationBase: becket\nA1\n(8) Partners promenade counterclockwise around the set one place').formation === 'becketCCW', 'a plain "Becket" dance that promenades counterclockwise is read as Becket CCW');
}

// Long lines hold hands all along each side, across hands-fours; short lines and short wavy lines (Ryan).
{
  const c = Contra.compile(Contra.parseDance('A1\n(8) In long lines, go forward and back\n(8) Neighbors swing'), { lines: 1, sets: 3, passes: 2 });
  for (const p of [0, 1]) { const k = c.calls.find(q => q.pass === p && q.fig === 'longLines');
    check(k.holds.length === 10 && new Set(k.holds.flatMap(h => [h.a, h.b])).size === 12, `long lines: everyone on each side holds hands with those beside them, across hands-fours (time ${p + 1}: ${k.holds.length} holds)`); }
  const read = t => Contra.parseDance('A1\n' + t).parts[0].calls[0];
  check(read('(8) In short lines, go forward and back').fig === 'shortLines' && read('(8) In short lines, go forward and back').fb, '"in short lines, go forward and back" is a line of four across the set, forward and back');
  check(read('(4) Short wavy lines').fig === 'formWave' && read('(4) In short wavy lines, balance').fig === 'balanceWave', '"short wavy lines" forms a wave of four; "in short wavy lines, balance" balances it');
  const s = Contra.compile(Contra.parseDance('A1\n(8) Neighbors swing, end facing down\n(8) In short lines, go forward and back'), { lines: 1, sets: 2, passes: 1 }), k = s.calls[1];
  const ys = s.dancers.map(d => Contra.poseAt(s, d.id, k.t0 + 2.5).y);
  check(k.holds.length === 6 && Math.max(...ys.slice(0, 4)) - Math.min(...ys.slice(0, 4)) < 0.05, 'short lines: each hands-four makes one line across the set, hands joined');
}

// Spin the top ends in a true wave at right angles to the first: everyone faces straight across it, alternately,
// all four holding hands, so a balance goes straight forward and back.
{
  const c = Contra.compile(Contra.parseDance('A1\n(4) Form a wave of four (NR, WL)\n(8) Spin the top\n(4) Balance the wave'), { lines: 1, sets: 1, passes: 1 });
  const ps = c.dancers.map(d => Contra.poseAt(c, d.id, 12)).sort((a, b) => a.y - b.y), across = q => Math.abs(Math.sin(q.a)) < 0.05;
  check(ps.every(q => Math.abs(q.x - ps[0].x) < 0.05) && ps.every(across) && ps.every((q, i) => i === 0 || Math.cos(q.a) * Math.cos(ps[i - 1].a) < 0) && new Set(c.calls[1].holds.filter(h => h.t1 > 11.9).map(h => [h.a, h.b].sort().join())).size === 3,
    'spin the top ends in a wave along the set, everyone facing straight across it alternately, all four holding hands');
}

// Becket couples waiting out work out where to be from the dancers in the middle (Ryan: "often on a diagonal, but
// not always"): a dance that progresses on the diagonal partway through (slice) comes out right at odd and even
// sizes, where couples wait out at both ends, with nobody bumping.
{
  const t = 'FormationBase: Becket - CW\nA1\n(8) Slice left and straight back ⁋\n(8) Neighbors do-si-do\nA2\n(16) Neighbors balance & swing\nB1\n(8) Long lines forward & back\n(8) Robins chain\nB2\n(16) Partners balance & swing';
  for (const [lines, sets] of [[1, 3], [1, 4], [2, 3]]) {
    const c = Contra.compile(Contra.parseDance(t), { lines, sets, passes: 6 });
    check(c.progression.firstBad === -1 && !c.warnings.some(w => w.bump), `Becket, progressing on the diagonal partway through, ${lines} line(s) of ${sets}: every time through right (${c.passes.map(p => p.check.good + '/' + p.check.total).join(' ')}), nobody bumps`);
  }
}

// "Neighbors promenade" pairs each lark with his neighbor (not his partner across the set); a Sicilian circle whose
// couples can't find another couple keeps them where they are (it used to lose them: positions became NaN).
{
  const k = Contra.parseDance('A1\n(8) neighbors promenade').parts[0].calls[0];
  check(k.who === 'neighbors', '"neighbors promenade" is read as neighbors');
  const c = Contra.compile(Contra.parseDance('A1\n(8) Neighbors swing\n(8) Neighbors promenade\n(8) Neighbors do-si-do\n(8) Partners swing'), { lines: 1, sets: 2, passes: 1 });
  const across = c.calls[1], l = c.couples[0].lark, sw = c.dancers.find(d => d.id !== l && d.role === 'robin' && d.couple !== c.couples[0].id);
  check(across.holds.some(h => (h.a === l && h.b === sw.id) || (h.b === l && h.a === sw.id)), 'a neighbors promenade holds hands with the neighbor');
  const s = Contra.compile(Contra.parseDance('FormationBase: Sicilian Circle\nA1\n(8) Circle left 3 places\n(8) Partners California twirl\n(16) Partners balance & swing'), { lines: 1, sets: 4, passes: 3 });
  check(s.dancers.every(d => [0, 40, 70, 100].every(t => Number.isFinite(Contra.poseAt(s, d.id, t).x))), 'a Sicilian circle never loses its dancers, even when couples can\'t pair up');
}

// Fixes from checking moves against their definitions (November 2026).
{
  const read = t => Contra.parseDance('A1\n' + t).parts[0].calls[0];
  const r = read('(4) larks roll away neighbors with a half sashay');
  check(r.fig === 'rollAway' && r.who === 'neighbors' && r.roller === 'larks', '"larks roll away neighbors": the larks roll their neighbors (not each other)');
  check(read('(8) right left through (with courtesy turn)').fig === 'rightLeftThrough', '"right left through (with courtesy turn)" is a right left through');
  check(read("(4) Rory O'More left to new neighbors").fig === 'slideWave', "Rory O'More is a slide in the wave, never a slide along the set");
  // Long waves holding right hands: each has the other on their right.
  const w = Contra.compile(Contra.parseDance('A1\n(8) In long lines, go forward and back\n(4) Form long waves (NR, women face in)\n(4) Balance the wave'), { lines: 1, sets: 2, passes: 1 });
  const ok = w.couples.every(k => { const l = Contra.poseAt(w, k.lark, 12), nb = w.couples.find(q => q.num === (k.num % 2 ? k.num + 1 : k.num - 1)), rb = Contra.poseAt(w, nb.robin, 12);
    return ((rb.x - l.x) * Math.sin(l.a) - (rb.y - l.y) * Math.cos(l.a)) > 0; });
  check(ok, 'in long waves holding right hands, each lark has the robin beside him on his right');
  // A contra gate (Ryan): a hinge, the gated walking forward and the gater backing up, until facing as the call says.
  const gr = read('(8) twos gate ones to face down the set');
  check(gr.fig === 'gate' && gr.who === 'neighbors' && gr.gaters === '2' && gr.face === 'down', '"twos gate ones to face down the set" is read: the twos gate their neighbors, ending facing down');
  check(read('(8) larks gate neighbors to face into the set').who === 'neighbors' && read('(8) larks gate neighbors to face into the set').gaters === 'L', '"larks gate neighbors": the larks gate their neighbors (not each other)');
  const gt = Contra.compile(Contra.parseDance('A1\n(8) Long lines forward & back\n(8) Twos gate ones to face down the set\n(8) Down the hall\n(8) Up the hall and bend into a ring'), { lines: 1, sets: 2, passes: 1 });
  const g4 = gt.dancers.slice(0, 4).map(d => ({ d, p: Contra.poseAt(gt, d.id, 16) })).sort((a, b) => a.p.x - b.p.x);
  check(g4.every(q => Math.abs(q.p.y - g4[0].p.y) < 0.05 && Math.abs(Math.sin(q.p.a) + 1) < 0.05) && g4[1].d.ones && g4[2].d.ones && !g4[0].d.ones, 'twos gate ones to face down: a line of four across the set facing down, the ones in the middle');
  // Neighbors swing to face down: the hands-four ends as an evenly spaced line of four across the set.
  const s = Contra.compile(Contra.parseDance('A1\n(16) Neighbors balance & swing, end facing down the hall\n(8) Down the hall\n(8) Up the hall and bend into a ring'), { lines: 1, sets: 2, passes: 1 });
  const xs = s.dancers.slice(0, 4).map(d => Contra.poseAt(s, d.id, 16).x).sort((a, b) => a - b);
  check(xs.every((x, i) => i === 0 || Math.abs(x - xs[i - 1] - 0.7) < 0.1) && !s.warnings.some(w => w.bump), 'swinging to face down the hall ends in an evenly spaced line of four, nobody bumping');
  // A long wave down the middle (Ryan): the robins step in to one line along the center of the set, neighbors in
  // the line facing opposite walls, hands joined all the way along (across hands-fours too); the larks stay on the sides.
  const cw = Contra.compile(Contra.parseDance('A1\n(16) Partners balance & swing\nA2\n(8) Robins dance in to a long wave in the center - balance the wave and remain\n(8) Larks dance in to a long wave in the center - balance the wave\nB1\n(16) Partners balance & swing\nB2\n(8) Circle left 3/4\n(8) Pass through'), { lines: 1, sets: 3, passes: 1 });
  const line = t => cw.dancers.map(d => ({ d, p: Contra.poseAt(cw, d.id, t) })).filter(q => Math.abs(q.p.x) < 0.1).sort((a, b) => a.p.y - b.p.y);
  const r20 = line(20), alt = q => q.every((e, i) => i === 0 || Math.cos(e.p.a) * Math.cos(q[i - 1].p.a) < -0.9);
  check(r20.length === 6 && r20.every(q => q.d.id.endsWith('R')) && alt(r20) && r20.every((q, i) => i === 0 || Math.abs(q.p.y - r20[i - 1].p.y - 1) < 0.05),
    'robins dance in: every robin in one evenly spaced line down the middle, facing alternate walls');
  const hs = cw.calls.find(k => k.fig === 'balanceWave').holds;
  check(r20.every((q, i) => i === 0 || hs.some(h => [h.a, h.b].includes(q.d.id) && [h.a, h.b].includes(r20[i - 1].d.id))), 'the robins in the middle line hold hands with the robins beside them, across hands-fours too');
  const r28 = line(28);
  check(r28.length === 12 && alt(r28), '"…and remain", then larks dance in: everyone in the one long line, facing alternate walls');
  const solo = Contra.compile(Contra.parseDance('A1\n(16) Partners balance & swing\nA2\n(8) Robins dance in to a long wave in the center - balance the wave\n(8) Larks dance in to a long wave in the center - balance the wave\nB1\n(16) Partners balance & swing\nB2\n(8) Circle left 3/4\n(8) Pass through'), { lines: 1, sets: 3, passes: 1 });
  const out = solo.dancers.filter(d => d.id.endsWith('R')).map(d => Contra.poseAt(solo, d.id, 28));
  check(out.every(p => Math.abs(Math.abs(p.x) - 0.6) < 0.05 && Math.cos(p.a) * p.x < 0) && !solo.warnings.some(w => w.bump), 'larks dance in: the robins back out to their own side and face in, nobody bumping');
}

// Confused dancers (speech bubbles on the floor): nobody in the test dances; everyone during a figure the simulator
// can't read; dancers who end a time through in the wrong place.
{
  // (Only lost dancers where the progression doesn't work: the tempest test dance has no progressing figure.)
  const dir = path.join(__dirname, '..', 'dances'), muddled = fs.readdirSync(dir).filter(f => {
    const c = Contra.compile(Contra.parseDance(fs.readFileSync(path.join(dir, f), 'utf8')), { lines: 1, sets: 3, passes: 3 });
    return c.puzzled.some(q => q.why !== 'lost' || c.progression.firstBad < 0);
  });
  check(!muddled.length, `nobody is confused in the test dances, except lost where the progression doesn't work ${muddled.join(', ')}`);
  const odd = Contra.compile(Contra.parseDance('A1\n(8) Neighbors swing\n(8) Frobnicate the robins\nA2\n(16) Partners balance & swing'), { lines: 1, sets: 2, passes: 1 });
  check(odd.dancers.every(d => odd.puzzled.some(q => q.id === d.id && q.why === 'unread' && q.t0 === 8 && q.t1 === 16)), 'everyone is confused during a figure the simulator can\'t read');
  const lost = Contra.compile(Contra.parseDance('A1\n(16) Neighbors swing\nA2\n(16) Partners swing\nB1\n(16) Circle left\nB2\n(16) Partners swing'), { lines: 1, sets: 3, passes: 2, noRescue: true });
  check(lost.progression.firstBad === 0 && lost.puzzled.some(q => q.why === 'lost' && q.t0 === 60), 'a dance that doesn\'t progress leaves dancers confused around the end of the time through');
  // A card with its progression mark on the wrong line: the engine tries the other moments to change neighbors,
  // keeps the latest one where everyone ends up one place along, and says so.
  const misMarked = Contra.parseDance('A1\n(16) Neighbors balance & swing\nA2\n(8) Long lines forward & back\n(8) Robins chain\nB1\n(16) Partners balance & swing ⁋\nB2\n(8) Circle left 3/4\n(8) Pass through');
  const asWritten = Contra.compile(misMarked, { lines: 1, sets: 3, passes: 3, noRescue: true }), rescued = Contra.compile(misMarked, { lines: 1, sets: 3, passes: 3 });
  check(asWritten.progression.firstBad >= 0 && rescued.progression.firstBad < 0 && rescued.rescuedAt === -1 && !rescued.puzzled.length
    && /change neighbors at the end of the time through/.test((rescued.warnings.find(w => w.rescue) || {}).text || ''),
    'a progression mark on the wrong line: the dancers change neighbors where the dance works (here at the end), with a note');
}

// Robins on a Wire (Will Mentor), pasted from The Caller's Box with its glossary links: figures danced at the same
// time ("Women balance long wave in center || Men shift left"), N2 neighbors, and the swing's usual ending.
// (Kept here rather than in dances/ until the couples at the ends come back in cleanly in the second time through.)
{
  const d = Contra.parseDance(fs.readFileSync(path.join(__dirname, 'robins-on-a-wire.txt'), 'utf8')), calls = d.parts.flatMap(p => p.calls);
  check(d.title === 'Robins on a Wire' && d.author === 'Will Mentor' && d.formation === 'becketCW' && !/\]\(|https?:/.test(calls.map(k => k.text).join(' ')),
    'Robins on a Wire: read from The Caller\'s Box with its links (title, author, Becket CW, the links dropped)');
  check(calls.every(k => k.fig) && !d.warnings.some(w => w.level === 'bad'), 'every figure is read');
  const both = calls[3];
  check(both.fig === 'balanceWave' && both.with && both.with.length === 1 && both.with[0].fig === 'shift' && both.with[0].who === 'larks', '“Women balance long wave in center || Men shift left” is read as two figures at once');
  check(calls[2].fig === 'centerWave' && calls[2].who === 'robins' && calls[4].fig === 'allemande' && calls[4].who === 'robins' && calls[4].turns === 0.75, '“Women walk forward; form long wave in center” and “N2 women allemande right 3/4” are read');
  const c = Contra.compile(d, { lines: 1, sets: 3, passes: 3 }), at = (id, t) => Contra.poseAt(c, id, t), mids = ['0.1', '0.4', '0.3', '0.6'];
  // (The middle couples; the couples at the ends sit some of it out.)
  check(mids.every(n => Math.abs(at(`${n}R`, 16).x - at(`${n}R`, 20).x) < 0.05 && Math.abs(at(`${n}R`, 20).x) < 0.1), 'in A2 the robins balance in the long wave in the middle');
  check(mids.every(n => Math.abs(at(`${n}L`, 16).x - at(`${n}L`, 20).x) < 0.05 && Math.abs(Math.abs(at(`${n}L`, 20).y - at(`${n}L`, 16).y) - c.P.neighborGap) < 0.05), '… while the larks shift one place along their side');
  check(mids.every(n => Math.abs(at(`${n}R`, 31.99).y - at(`${n}L`, 31.99).y) < 0.15 && Math.sign(at(`${n}R`, 31.99).x) === -Math.sign(at(`${n}L`, 31.99).x)), 'the N2 neighbor swing finishes across from partner (the calling note)');
  check(mids.every(n => { const L = at(`${n}L`, 63.99), R = at(`${n}R`, 63.99);
    return Math.abs(Math.cos(L.a)) > 0.95 && Math.cos(L.a - R.a) > 0.95 && Math.sign(Math.cos(L.a)) === -Math.sign(L.x) && (R.x - L.x) * Math.sin(L.a) - (R.y - L.y) * Math.cos(L.a) > 0; }),
    'the partner swing ends facing across the set, robin on the lark\'s right (not turned toward the chain that follows)');
  check(c.progression.firstBad === -1, 'it progresses: everyone ends each time through where they should');
  check(!c.puzzled.some(q => q.t0 < c.perPass), 'nobody is confused in the first time through');
  const w = Contra.parseDance('A1\n(8) Robins allemande right 1 while larks shift left\n(8) Partners swing');
  check(w.parts[0].calls[0].fig === 'allemande' && w.parts[0].calls[0].with[0].who === 'larks' && Contra.parseDance('A1\n(4) Box circulate, robins cross while larks loop right').parts[0].calls[0].fig === 'boxCirculate',
    '“… while …” is two figures at once too (but not inside a figure’s own description, as in box circulate)');
}

// Checking many dances at once (the Dances panel): splitting a file of dances, and the quick review of each.
{
  const fine = fs.readFileSync(path.join(__dirname, '..', 'dances', fs.readdirSync(path.join(__dirname, '..', 'dances'))[0]), 'utf8');
  const many = Contra.splitDances(`${fine}\n=====\nBroken\nA1\n(8) Frobnicate the robins\n\n  ======== \n\n${fine}`);
  check(many.length === 3 && many[1].startsWith('Broken'), 'a file with dances separated by lines of ===== is split into each dance');
  const ok = Contra.review(fine), bad = Contra.review(many[1]);
  check(ok.ok && ok.title && ok.progression === -1 && !ok.unread.length, `a test dance reviews with no problems (${ok.title})`);
  check(!bad.ok && bad.title === 'Broken' && bad.unread.join() === 'Frobnicate the robins', 'a dance with a move it can\'t read lists that move');
}

// Dance cards (Gaye Fifer's idea): a card in caller's shorthand, with ditto marks and no beats, is written out in the
// usual layout, and every move on it is read.
{
  const card = 'Sidmouth Swirl    4x4  Bob Isaacs\n\nA1 Lines F&B; all circle R ½\nA2 corner alle L; grand R&L (starting w/ P)\nB1 all 8 "spin the top": P alle R½, robins star, L orbit to meet P\n" " " " P alle R½, larks star, R " " "\nB2 P B&S';
  const txt = Contra.fromCard(card), d = Contra.parseDance(txt), calls = d.parts.flatMap(p => p.calls);
  check(d.title === 'Sidmouth Swirl' && d.author === 'Bob Isaacs' && d.formation === 'fourFacingFour', `a dance card's first line gives the title, the formation (4x4) and the author (${d.title} / ${d.author} / ${d.formation})`);
  check(d.parts.map(p => p.name).join() === 'A1,A2,B1,B2' && d.parts.every(p => p.calls.reduce((s, k) => s + k.beats, 0) === 16), 'each part of the card gets its 16 beats, shared among its moves');
  check(calls.every(k => k.fig), 'every move on the card is read: ' + calls.map(k => k.fig).join(', '));
  check(/larks star, robins orbit to meet partner/.test(calls[5].text) && /^All eight spin the top/.test(calls[5].text), 'ditto marks repeat the words above them: ' + calls[5].text);
  const sh = Contra.parseDance('A1\n(8) N alle R 1 1/2\n(8) P dsd\nA2\n(16) N B&S\nB1\n(8) W chain\n(8) R&L thru').parts.flatMap(p => p.calls);
  check(sh.map(k => k.fig + ' ' + k.who).join() === 'allemande neighbors,dosido partners,balance neighbors,chain robins,rightLeftThrough all' && sh[0].hand === 'R' && sh[0].turns === 1.5,
    'shorthand typed in the Text tab is read too (N alle R 1 1/2, P dsd, N B&S, W chain, R&L thru)');
}

// Christine's cards (December 2026), in a made-up dance: "Title by Author (becket)" on one line; LL, S, PS, Ns, Rs, R sh R,
// C L 3/4, Cal. Twirl, allo., 1x, "R allo. w/P (½ way)"; commas between moves; a part on two lines is 8 beats a line.
{
  const card = 'Shorthand Sampler by Nobody In Particular (becket)\nA1: LL F&B\nRobins chain to N\nA2: Bal Ring, Petronella\nBal Ring, Petronella\n' +
    'B1: N R sh R & S\nB2: Larks L allemande 1½, PS';
  const d = Contra.parseDance(Contra.fromCard(card)), calls = d.parts.flatMap(p => p.calls), beats = d.parts.map(p => p.calls.map(k => k.beats).join('+')).join(' | ');
  check(d.title === 'Shorthand Sampler' && d.author === 'Nobody In Particular' && /^becket/.test(d.formation), `"Title by Author (becket)" gives the title, author and formation (${d.title} / ${d.author} / ${d.formation})`);
  check(calls.every(k => k.fig) && beats === '8+8 | 4+4+4+4 | 16 | 8+8', `every move is read, commas split moves, two lines are 8 beats each (${beats})`);
  check(calls[0].fig === 'longLines' && calls[2].fig === 'balanceRing' && calls[3].fig === 'petronella' && /^Neighbor right shoulder round & swing$/.test(calls[6].text) &&
    calls[7].fig === 'allemande' && calls[7].who === 'larks' && calls[7].hand === 'L' && calls[8].fig === 'swing' && calls[8].who === 'partners',
    `LL, Bal Ring, R sh R & S, Larks L allemande, PS are long lines, balance the ring, right shoulder round and swing, larks' left allemande, partner swing (${calls.map(k => k.fig).join(', ')})`);
  const e = Contra.expandShorthand;
  const pairs = [['C L 3/4', 'Circle left 3/4'], ['Bal Ring & Cal. Twirl to face new Ns', 'Balance Ring & California twirl to face new neighbors'], ['Cir. L 3/4', 'Circle left 3/4'],
    ['R allo. w/P (½ way) Robins L allo. (½)', 'Right allemande with partner ½, Robins left allemande ½'], ['N L. allemande 1x', 'Neighbor left allemande once'],
    ['Rs R. allemande 1 1/2', 'Robins right allemande 1 1/2'], ['Bal. & S partner', 'Partner balance and swing'], ['P S', 'Partner swing'], ['L allemande 1½', 'Larks allemande 1½']];
  const bad = pairs.filter(([a, b]) => e(a) !== b);
  check(!bad.length, `card shorthand is written out${bad.length ? ': ' + bad.map(([a, b]) => `"${a}" gave "${e(a)}", not "${b}"`).join('; ') : ''}`);
  // A Becket card that doesn't say which way, whose "Next neighbor swing" is with the robin on the larks' left (as in
  // Eight Years and Still Swinging): it only works counter-clockwise, so it's read that way, with the change of neighbors
  // just before the next neighbor (written with a capital N). Said to be clockwise, it stays clockwise.
  const bk = f => Contra.parseDance(`Made Up\n\nFormation: ${f}\n\nA1\n(8) Long lines forward and back\n(8) Robins chain to neighbor\nA2\n(8) Circle left 1/2\n(8) Neighbors do-si-do\n` +
    'B1\n(8) Neighbor swing\n(8) Next neighbor swing\nB2\n(8) Larks allemande left 1 1/2\n(8) Partner swing');
  const plain = bk('Becket'), cp = Contra.compile(plain, { lines: 1, sets: 3, passes: 3 });
  check(plain.formation === 'becketCCW' && cp.progression.firstBad === -1 && cp.rescuedAt == null && cp.changeAfter.join() === '4' && cp.warnings.some(w => /counter-clockwise, the way this dance progresses/.test(w.text)),
    `"Becket" with a next neighbor on the larks' left is danced counter-clockwise, changing neighbors before "Next neighbor swing" (${plain.formation}, after ${cp.changeAfter})`);
  check(bk('Becket CW').formation === 'becketCW' && Contra.compile(bk('Becket CW'), { lines: 1, sets: 3, passes: 3 }).kind === 'becket', '"Becket CW" stays clockwise');
  // Down the hall from partners on the sides of the set (as in Cascades): each couple wheels to face down, so the robin is
  // on the lark's right in the line; and a California twirl "to face new neighbors" is danced with partners.
  const cz = Contra.parseDance('Made Up Too\n\nFormation: Improper\n\nA1\n(16) Neighbors balance and swing\nA2\n(8) Larks allemande left 1 1/2\n(8) Partners swing\n' +
    'B1\n(8) Down the hall & turn as a couple\n(8) Up the hall & bend the line\nB2\n(8) Circle left 3/4\n(4) Balance the ring\n(4) California twirl to face new neighbors');
  const cc = Contra.compile(cz, { lines: 1, sets: 3, passes: 3 }), tw = cz.parts[3].calls[2];
  // (Couples waiting out at the ends aren't in a line: only those level with another couple count.)
  const rightHand = [0, 1, 2].every(p => { const t = p * cc.perPass + 35.5, at = cc.couples.map(q => [Contra.poseAt(cc, q.lark, t), Contra.poseAt(cc, q.robin, t)]);
    return at.every(([a, r], i) => !at.some(([b], j) => j !== i && Math.abs(b.y - a.y) < 0.1) || r.x < a.x); });
  check(tw.who !== 'neighbors' && cc.progression.firstBad === -1 && cc.rescuedAt == null && !cc.puzzled.length && rightHand,
    `down the hall from partners on the sides keeps each robin on her lark's right, and "California twirl to face new neighbors" is with partners: it progresses as written, nobody bumps (${tw.who || 'beside you'}, ${cc.puzzled.length} puzzled, rescued ${cc.rescuedAt}, right hand ${rightHand})`);
  const k = Contra.parseDance('A1\n(8) Down the hall, turn as a couple\n(8) Up the hall and bend the line').parts[0].calls[0];
  check(k.fig === 'downHall' && k.turn === 'couple', '"Down the hall, turn as a couple" is down the hall, turning as a couple at the end (not just the turn)');
  // Marching (as in March of the Coffee Zombies): "march 3 places counterclockwise" is a single file circle, hands free;
  // "step into a wave of 4 (PR, LL)" ends it in a wave, partners by right hands and larks by left.
  const mk = t => Contra.parseDance(Contra.fromCard('Made Up Three (becket)\nA1: ' + t)).parts[0].calls[0];
  const m1 = mk('March 3 places (counterclockwise, robins follow P)'), m2 = mk('w/ next Ns march 3 places (clockwise) & step into wave of 4 (PR, LL)');
  check(m1.fig === 'singleFile' && m1.dir === 'R' && m1.turns === 0.75 && m2.fig === 'singleFile' && m2.dir === 'L' && m2.form && m2.form.hand === 'R' && m2.form.centers === 'L' && m2.form.rel === 'P',
    `"march 3 places counterclockwise" is single file 3 places to the right; "… clockwise & step into wave of 4 (PR, LL)" ends in a wave, partners right, larks left (${JSON.stringify([m1.fig, m1.dir, m1.turns, m2.dir, m2.form])})`);
  // Robins in the middle, an oval round the whole set, and back (as in Zombie Walk): a pass through up and down in A1
  // brings new neighbors; "until robins stand left shoulder to left shoulder in the middle" ends the do-si-do there;
  // "with robins in the center, single file … the oval (larks clockwise, robins counterclockwise)" is two ovals, one
  // inside the other; "Return" goes back along the same way.
  const zw = Contra.parseDance('Made Up Four\n\nFormation: Becket\n\nA1\n(4) Circle left 3/4\n(4) Pass through up and down\n' +
    '(8) New neighbor do-si-do once and a little more, until robins stand left shoulder to left shoulder in the middle\n' +
    'A2\n(8) With robins in the center, single file promenade the oval (larks clockwise, robins counterclockwise)\n(8) Return\n' +
    'B1\n(8) Neighbor allemande left once\n(8) Robins allemande right 1 1/2\nB2\n(8) Partner balance\n(8) Partner swing');
  const zc = Contra.compile(zw, { lines: 1, sets: 3, passes: 3 }), [dz, oz, rz] = [zw.parts[0].calls[2], zw.parts[1].calls[0], zw.parts[1].calls[1]];
  const robinsZ = zc.dancers.filter(d => d.role === 'robin').map(d => d.id), larksZ = zc.dancers.filter(d => d.role === 'lark').map(d => d.id);
  // (In the middle of the set: dancers level with someone else, not waiting out at the ends.)
  const mids = robinsZ.filter(id => { const p = Contra.poseAt(zc, id, 16); return robinsZ.some(o => o !== id && Math.hypot(Contra.poseAt(zc, o, 16).x - p.x, Contra.poseAt(zc, o, 16).y - p.y) < 0.6); });
  const midOk = mids.length >= 4 && mids.every(id => Math.abs(Contra.poseAt(zc, id, 16).x) < 0.3);
  const inside = [18, 20, 22].every(t => robinsZ.every(id => larksZ.every(l => Math.abs(Contra.poseAt(zc, id, t).x) <= Math.abs(Contra.poseAt(zc, l, t).x) + 0.05)));
  const back = zc.dancers.every(d => { const p = Contra.poseAt(zc, d.id, 16), q = Contra.poseAt(zc, d.id, 32); return Math.hypot(p.x - q.x, p.y - q.y) < 0.05; });
  check(dz.endMiddle && dz.endMiddle.who === 'robins' && dz.turns > 1 && oz.scope === 'set' && oz.inner === 'robins' && oz.dirs.larks === 'L' && oz.dirs.robins === 'R' && rz.fig === 'retrace'
    && midOk && inside && back && zc.progression.firstBad === -1 && zc.rescuedAt == null && !zc.puzzled.length,
    `robins step into the middle, walk an oval inside the larks' oval, and everyone returns; it progresses as written (middle ${midOk} ${mids.length}, inside ${inside}, back ${back}, rescued ${zc.rescuedAt}, ${zc.puzzled.length} puzzled)`);
}

// Which shoulder a hey starts by (Ryan): the ones who start pass in the middle by the shoulder named, everyone passes by
// the other one on the ends, and everyone ends up in the same places either way.
{
  const passes = line => {
    const c = Contra.compile(Contra.parseDance(`Shoulders\n\nFormation: improper\nA1\n(8) Neighbor swing\n(8) ${line}\n`), { lines: 1, sets: 2, passes: 1 }), k = c.calls.find(q => q.fig === 'hey');
    const ids = c.dancers.slice(0, 4).map(d => d.id), P = u => ids.map(id => Contra.planAt(c, id, k.t0 + k.beats * u)), out = [];
    for (let n = 40; n < 360; n++) {
      const a = P(n / 400), b = P((n + 1) / 400);
      for (let i = 0; i < 4; i++) for (let j = 0; j < i; j++) if ((a[i].x - a[j].x) * (b[i].x - b[j].x) < 0 && Math.abs(a[i].y - a[j].y) < 1.1)
        out.push((Math.abs(a[i].x + a[j].x) < 0.3 ? 'middle ' : 'end ') + (ids[i].slice(-1) === ids[j].slice(-1) ? ids[i].slice(-1) : 'both') + ((b[i].x > a[i].x) === (a[j].y > a[i].y) ? ' left' : ' right'));
    }
    return { all: [...new Set(out)].sort().join(', '), first: out.find(q => q.startsWith('middle')), end: JSON.stringify(P(0.9999).map(q => [q.x, q.y].map(v => Math.round(v * 10)))) };
  };
  const rr = passes('Half hey, robins pass right to start'), rl = passes('Half hey, robins pass left to start'), ll = passes('Half hey, larks pass left to start'), lr = passes('Half hey, larks pass right to start');
  const right = 'end both left, middle L right, middle R right', left = 'end both right, middle L left, middle R left';
  check(rr.all === right && lr.all === right, `hey passing right to start: rights in the middle, lefts on the ends (${rr.all} / ${lr.all})`);
  check(rl.all === left && ll.all === left, `hey passing left to start: lefts in the middle, rights on the ends (${rl.all} / ${ll.all})`);
  check([rr, rl].every(q => q.first.startsWith('middle R')) && [ll, lr].every(q => q.first.startsWith('middle L')), 'the ones named pass first');
  check(new Set([rr, rl, ll, lr].map(q => q.end)).size === 1, 'everyone ends in the same place, whichever shoulder they start by');
}

// Heys (Ryan, Five Long Years): "larks start a half hey - lefts in center" is the larks passing left shoulders in the
// middle first; "robins ricochet" is the robins reaching out, bouncing off each other's hands and going back.
{
  const hk = t => Contra.parseDance('A1\n(8) ' + t).parts[0].calls[0];
  const a = hk('larks start a half hey - lefts in center, rights on ends passing by the left, robins ricochet');
  check(a.fig === 'hey' && a.starter === 'larks' && a.side === 'L' && a.turns === 0.5 && a.ricochet[0].who === 'robins', '"larks start a half hey - lefts in center, …, robins ricochet" is read: larks first, left shoulders, robins ricochet');
  check(hk('robins start a half hey - rights in center, lefts on ends').side === 'R' && hk('partners start a full hey - rights on ends, lefts in center').side === 'L', 'which shoulder in the center: "rights in center", or the other one from "rights on ends"');
  const dance = h => `A1\n(16) Neighbors balance & swing\nA2\n(8) ${h}\n(8) Partners swing\nB1\n(16) Partners balance & swing\nB2\n(8) Circle left 3 places\n(8) Neighbors swing`;
  const run = h => { const c = Contra.compile(Contra.parseDance(dance(h)), { lines: 1, sets: 2, passes: 1 }), k = c.calls.find(q => q.fig === 'hey'); return { c, k, ids: c.dancers.slice(0, 4).map(d => d.id) }; };
  const at = (r, id, t) => Contra.poseAt(r.c, id, t), near = (p, q) => Math.hypot(p.x - q.x, p.y - q.y) < 0.05;
  const half = run('Larks start a half hey - lefts in center, rights on ends, robins ricochet'), plain = run('Larks start a half hey - lefts in center, rights on ends');
  const robins = half.ids.filter(id => id.endsWith('R')), larks = half.ids.filter(id => id.endsWith('L'));
  const cx = half.ids.reduce((sum, id) => sum + at(half, id, half.k.t0).x, 0) / 4;
  check(robins.every(id => near(at(half, id, half.k.t1), at(half, id, half.k.t0))) && larks.every(id => near(at(half, id, half.k.t1), at(plain, id, plain.k.t1))),
    'half hey, robins ricochet: the robins end back where they started; the larks end where an ordinary half hey takes them');
  // (Nicole) On the way in they pass the other role by one shoulder; off the bounce they come back past them on the other side, and the two
  // trade places on that side of the set. As planned, and as drawn: smoothing into the swing must not cut the way back short.
  for (const r of [half, run('Robins start a half hey - rights in center, lefts on ends, larks ricochet'), run('Larks start a full hey - lefts in center, rights on ends, robins ricochet'),
    run('Robins start a full hey - rights in center, lefts on ends, larks ricochet'), run('Robins start a full hey - rights in center, lefts on ends, robins ricochet')])
    for (const [how, pose] of [['planned', Contra.poseAt], ['drawn', livePoseAt]]) {
      const P = (id, t) => pose(r.c, id, t), touch = r.k.holds.filter(h => r.ids.includes(h.a)).pop(), t0 = (touch.t0 + touch.t1) / 2, b = r.k.beats / r.k.turns / 16;   // (b: a beat of a half hey)
      check([touch.a, touch.b].every(id => {
        const side = Math.sign(P(id, t0).x - cx), others = r.ids.filter(q => q !== touch.a && q !== touch.b), by = t => others.map(q => P(q, t)).filter(q => (q.x - cx) * side > 0.3);
        let before = 0, after = 0, home = true;
        for (let t = t0 - 2 * b; t <= t0 + 2.75 * b; t += b / 8) { const p = P(id, t); if (t > t0 && (p.x - cx) * side < 0) home = false; for (const q of by(t)) { if (t < t0 && Math.abs(p.y - q.y) > Math.abs(before)) before = p.y - q.y; if (t > t0 && Math.sign(p.y - q.y) !== Math.sign(before) && Math.abs(p.y - q.y) > Math.abs(after)) after = p.y - q.y; } }
        return home && Math.abs(before) > 0.5 && Math.abs(after) > 0.5;
      }), `${r.k.text}, ${how}: past the other role on one side going in, and on the other side coming back from the bounce`);
    }
  // (Nicole) The connection holds for a full count or so, turning 30 to 60 degrees, and the hands go with the bodies.
  for (const h of ['Robins start a half hey - rights in center, lefts on ends, larks ricochet', 'Robins start a full hey - rights in center, lefts on ends, robins ricochet']) {
    const c = Contra.compile(Contra.parseDance(dance(h).replace(/A2\n\(8\)/, h.includes('full') ? 'A2\n(16)' : 'A2\n(8)')), { lines: 1, sets: 2, passes: 1 }), k = c.calls.find(q => q.fig === 'hey'), q = k.holds[0];
    let beats = 0, turn = 0, was = null, far = 0, first = null, near = 9, nearAt = 0;
    for (let t = k.t0; t < k.t1; t += 0.05) {
      if (!Contra.handsAt(c, t, { fives: false })[q.a].R.held) continue;
      const p = livePoseAt(c, q.a, t), r = livePoseAt(c, q.b, t), w = Math.atan2(p.y - r.y, p.x - r.x);
      if (was != null) { let d = w - was; d -= 2 * Math.PI * Math.round(d / (2 * Math.PI)); turn += d * 180 / Math.PI; } was = w; beats += 0.05; const d = Math.hypot(p.x - r.x, p.y - r.y); far = Math.max(far, d); if (first == null) first = t - k.t0; if (d < near) { near = d; nearAt = t - k.t0; }
    }
    check(beats > 0.95 && beats < 1.75 && Math.abs(turn) >= 30 && Math.abs(turn) <= 60 && far < 1.1, `${h}: hands hold for ${beats.toFixed(1)} beats, turning ${Math.abs(turn).toFixed(0)} degrees, never more than ${far.toFixed(2)} m apart`);
    // On the beat: hands meet as a beat starts (6 in a half hey), they're closest as it ends, and apart and going on the next.
    const on = Math.round(first), gone = Math.hypot(...['x', 'y'].map(z => livePoseAt(c, q.a, k.t0 + on + 1.75)[z] - livePoseAt(c, q.b, k.t0 + on + 1.75)[z]));
    check(Math.abs(first - on) < 0.11 && (h.includes('full') || on === 5) && Math.abs(nearAt - on - 1) < 0.35 && gone > 1.2, `${h}: in on ${on + 1}, away on ${on + 2} (hands meet ${first.toFixed(2)} beats in, closest at ${nearAt.toFixed(2)}, ${gone.toFixed(2)} m apart by ${(on + 1.75).toFixed(2)})`);
  }
  let closest = 9, crossed = false;
  for (let t = half.k.t0; t <= half.k.t1; t += 0.05) {
    const [p, q] = robins.map(id => at(half, id, t)); closest = Math.min(closest, Math.hypot(p.x - q.x, p.y - q.y));
    if (Math.sign(p.x - cx) !== Math.sign(at(half, robins[0], half.k.t0).x - cx)) crossed = true;
  }
  check(closest > 0.55 && !crossed && !half.c.warnings.some(w => w.bump), `the robins meet at arm's length and bounce back without crossing the set, nobody bumping (closest ${closest.toFixed(2)} m)`);
  check((half.k.holds || []).some(h => robins.includes(h.a) && robins.includes(h.b)), 'the robins touch hands as they bounce');
  const full = run('Larks start a full hey - lefts in center, rights on ends, robins ricochet both times');
  check(full.ids.every(id => near(at(full, id, full.k.t0 + full.k.beats), at(full, id, full.k.t0))), 'full hey with the robins ricocheting both times: everyone ends home, as in an ordinary hey');
  // Once, in a full hey, is the last time they meet, and it takes them across (Nicole: somebody who ricochets at the end of a hey
  // ends on a different side than they started).
  for (const [who, mine] of [['robins', 'R'], ['larks', 'L']]) for (const when of ['', ' second time', ' first time']) {
    const one = run(`Larks start a full hey - lefts in center, rights on ends, ${who} ricochet${when}`), x = (id, t) => at(one, id, t).x - cx;
    check(one.ids.every(id => (x(id, one.k.t0) * x(id, one.k.t0 + one.k.beats) < 0) === id.endsWith(mine)), `full hey, ${who} ricochet${when}: the ${who} end on the other side, the others on their own`);
  }
  // Whoever starts, whoever bounces, whichever time: all four end in the four places they began in, one each. (Those who start a hey come near
  // each other again just as it ends, without passing. Counted as a time they meet, that left them half a metre from any place.)
  const adrift = [];
  for (const form of ['improper', 'Becket']) for (const len of ['(8) Half hey', '(16) Hey']) for (const st of ['robins', 'larks']) for (const side of ['right', 'left']) for (const who of ['robins', 'larks']) for (const when of len === '(16) Hey' ? ['', ' first time', ' second time', ' both times'] : ['']) {
    const line = `${len}, ${st} pass ${side} to start, ${who} ricochet${when}`, c = Contra.compile(Contra.parseDance(`Formation: ${form}\nA1\n(8) Balance the ring\n${line}\nA2\n(8) Circle left`), { lines: 1, sets: 2, passes: 1 }), k = c.calls.find(q => q.fig === 'hey'), ids = c.dancers.slice(0, 4).map(d => d.id);
    const spots = ids.map(id => Contra.poseAt(c, id, k.t0)), ends = ids.map(id => Contra.poseAt(c, id, k.t1 - 1e-6)), took = ends.map(p => spots.findIndex(q => Math.hypot(p.x - q.x, p.y - q.y) < 0.2));
    if (took.includes(-1) || new Set(took).size < 4) adrift.push(`${form}: ${line}`);
  }
  check(!adrift.length, 'after any ricochet, all four are in the four places, one each' + (adrift.length ? ': ' + adrift.join('; ') : ''));
  check(Contra.review(fs.readFileSync(path.join(__dirname, '..', 'dances', 'five-long-years.txt'), 'utf8')).ok, 'Five Long Years (ricochet hey) runs with no problems');
}

// Changing neighbors partway through a Becket dance, out of a star (Becket in the Kitchen: "star left 4 places ⁋"):
// partners are still across the set, and each couple takes hands with the next couple along the set. Before, nobody
// found new neighbors, every couple was sent out to wait and the floor froze from the second time through.
{
  const t = fs.readFileSync(path.join(__dirname, '..', 'dances', 'becket-in-the-kitchen.txt'), 'utf8'), c = Contra.compile(Contra.parseDance(t), { lines: 1, sets: 3, passes: 4 });
  check(c.passes.every(p => p.outs.length < c.couples.length && p.groups.length >= 2), `Becket in the Kitchen: every time through, couples find new neighbors (waiting each time: ${c.passes.map(p => p.outs.length).join(', ')})`);
  const pairs = c.passes.map(p => p.groups.map(g => g.members.join('+')).sort().join(' '));
  check(new Set(pairs).size === pairs.length, 'and the hands-fours are different each time through: ' + pairs.join(' / '));
  check(Contra.review(t).ok, 'Becket in the Kitchen runs with no problems');
  const moved = c.dancers.some(d => { const a = Contra.poseAt(c, d.id, c.perPass * 2 + 40), b = Contra.poseAt(c, d.id, c.perPass * 2 + 60); return Math.hypot(a.x - b.x, a.y - b.y) > 0.3; });
  check(moved, 'the dancers are still dancing in the third time through');
}

// Dancers' experience (Ryan): how well the dancers read the progression, from 0% (clueless: whoever is nearest, standing
// still at the ends) to 100% (experts). A dance's progression difficulty is the least experience from which it works.
{
  const d111 = Contra.parseDance(fs.readFileSync(path.join(__dirname, '..', 'dances', '111.txt'), 'utf8'));
  const at = x => Contra.compile(d111, { lines: 1, sets: 3, passes: 4, params: { experience: x } }).progression.firstBad;
  check(at(0) >= 0 && at(0.25) < 0 && at(1) < 0, `111: clueless dancers get lost; beginners and up progress (wrong time: 0% ${at(0) + 1}, 25% ${at(0.25) + 1}, 100% ${at(1) + 1})`);
  const L111 = Contra.progressionLevel(d111), Lk = Contra.progressionLevel(Contra.parseDance(fs.readFileSync(path.join(__dirname, '..', 'dances', 'butter.txt'), 'utf8')));
  check(L111 && L111.name === 'beginner' && Lk && Lk.name === 'intermediate', `progression difficulty: 111 for beginners (${L111 && L111.name}), Butter for intermediate dancers (${Lk && Lk.name})`);
  // Clueless dancers keep dancing with the same neighbors; a beginner waiting at the end just switches sides.
  const c0 = Contra.compile(d111, { lines: 1, sets: 3, passes: 2, params: { experience: 0 } }), c25 = Contra.compile(d111, { lines: 1, sets: 3, passes: 2, params: { experience: 0.25 } });
  const same = c => c.passes.map(p => p.groups.map(g => g.members.join('+')).sort().join(' '));
  const o25 = c25.passes[1].outs[0], k25 = o25 && c25.couples.find(q => q.id === o25.couple), p25 = k25 && Contra.poseAt(c25, k25.lark, c25.passes[1].t0);
  check(new Set(same(c0)).size === 1 && o25 && Math.abs(o25.to.lark.x + p25.x) < 0.05, 'clueless dancers keep the same neighbors; beginners waiting at the end switch sides');
}

// Waiting out in a Becket dance that changes neighbors partway through (Becket in the Kitchen, Ryan, December 2026): the
// couple out at the top waits clear of the set, side by side facing down into it, the robin on the lark's right, and
// walks into its place over the 4 beats before the hands-fours next change.
{
  const c = Contra.compile(Contra.parseDance(fs.readFileSync(path.join(__dirname, '..', 'dances', 'becket-in-the-kitchen.txt'), 'utf8')), { lines: 1, sets: 3, passes: 3 });
  const st = c.passes[0].stages[0], o = st && st.outs.find(q => q.end === 'top'), k = o && c.couples.find(q => q.id === o.couple), at = (id, t) => Contra.poseAt(c, id, t);
  const change = st && c.passes[1].stages[0] ? c.passes[1].stages[0].t0 : null, top = Math.max(...c.dancers.map(d => c.start[d.id].y));
  const wait = change - 20, L = k && at(k.lark, wait), R = k && at(k.robin, wait);
  const right = L && ((R.x - L.x) * Math.sin(L.a) - (R.y - L.y) * Math.cos(L.a));
  check(k && Math.abs(L.y - R.y) < 0.05 && L.y > top + 0.4 && Math.abs(Math.sin(L.a) + 1) < 0.05 && Math.abs(Math.sin(R.a) + 1) < 0.05 && right > 0.5,
    `Becket in the Kitchen: the couple out at the top waits beyond the set, side by side facing down into it, the robin on the lark's right (${k && o.couple})`);
  const still = k && [k.lark, k.robin].every(id => Math.hypot(at(id, change - 4).x - at(id, wait).x, at(id, change - 4).y - at(id, wait).y) < 0.01);
  const arrived = k && [['lark', k.lark], ['robin', k.robin]].every(([r, id]) => Math.hypot(at(id, change).x - o.to[r].x, at(id, change).y - o.to[r].y) < 0.05);
  check(still && arrived && c.progression.firstBad < 0, `Becket in the Kitchen: they wait there, then walk into their place over the 4 beats before the hands-fours change (beat ${change})`);
}

// Long lines at the start of a time through (111, Ryan): couples waiting at the ends go forward and back with their
// line, holding hands only with dancers beside them, and switch sides afterwards, not across the set during it.
{
  const c = Contra.compile(Contra.parseDance(fs.readFileSync(path.join(__dirname, '..', 'dances', '111.txt'), 'utf8')), { lines: 1, sets: 3, passes: 3 });
  const k = c.calls.find(q => q.pass === 1 && q.fig === 'longLines'), outs = c.passes[1].outs.flatMap(o => { const q = c.couples.find(x => x.id === o.couple); return [q.lark, q.robin]; });
  const side = (id, t) => Math.sign(Contra.poseAt(c, id, t).x);
  check(outs.length && outs.every(id => side(id, k.t0) === side(id, k.t1) && side(id, k.t1) !== side(id, k.t1 + 8)), 'couples waiting at the ends stay on their side through the long lines, and switch sides after');
  let widest = 0;
  for (const hd of k.holds) for (let b = 0; b <= k.beats; b += 0.5) { const a = Contra.poseAt(c, hd.a, k.t0 + b), z = Contra.poseAt(c, hd.b, k.t0 + b); widest = Math.max(widest, Math.hypot(a.x - z.x, a.y - z.y)); }
  check(widest <= 1.05, `during the long lines no hand hold stretches past arm's reach along the line (${widest.toFixed(2)} m)`);
}

// Single file promenade (Ryan): around the hands-four, or the whole set (round the ends of the set), to the left
// (clockwise) or right, no hands, one behind the next.
{
  const rd = t => Contra.parseDance('A1\n(8) ' + t).parts[0].calls[0];
  check(rd('single file promenade three places').turns === 0.75 && rd('circle right 3 places single file').dir === 'R' && rd('Whole set single file promenade left 2 places').scope === 'set',
    'single file promenade is read: "three places", "circle right 3 places single file", "whole set single file promenade left 2 places"');
  const run = t => Contra.compile(Contra.parseDance(`A1\n(8) Long lines forward and back\n(8) ${t}\nA2\n(16) Partners balance & swing\nB1\n(16) Neighbors balance & swing\nB2\n(8) Circle left 3/4\n(8) Pass through`), { lines: 1, sets: 2, passes: 1 });
  const c = run('Whole set single file promenade left 1 place'), k = c.calls.find(q => q.fig === 'singleFile'), P0 = id => Contra.poseAt(c, id, k.t0), P1 = id => Contra.poseAt(c, id, k.t1);
  const ys = c.dancers.map(d => P0(d.id).y), top = Math.max(...ys), bot = Math.min(...ys);
  // Clockwise seen from above (band at the top): down the +x side, up the -x side; the dancers at the ends go round the corner.
  const ok = c.dancers.every(d => { const a = P0(d.id), b = P1(d.id);
    if (a.x > 0) return a.y > bot + 0.1 ? Math.abs(b.x - a.x) < 0.05 && Math.abs(b.y - (a.y - 1)) < 0.05 : b.x < 0 && Math.abs(b.y - bot) < 0.05;
    return a.y < top - 0.1 ? Math.abs(b.x - a.x) < 0.05 && Math.abs(b.y - (a.y + 1)) < 0.05 : b.x > 0 && Math.abs(b.y - top) < 0.05; });
  check(ok, 'whole set single file to the left, one place: everyone moves one spot clockwise, the dancers at the ends go round the corner to the other side');
  const mid = Contra.poseAt(c, c.dancers[0].id, (k.t0 + k.t1) / 2);
  check(!k.holds.some(h => h.fig === 'singleFile') && !c.warnings.some(w => w.bump && /single/i.test(w.text)), 'single file: no hands, and nobody bumps');
  const f = run('Single file promenade left 3 places'), kf = f.calls.find(q => q.fig === 'singleFile');
  const a0 = Contra.poseAt(f, '0.1L', kf.t0), a1 = Contra.poseAt(f, '0.1L', kf.t1), mid4 = Contra.poseAt(f, '0.1L', (kf.t0 + kf.t1) / 2);
  check(Math.abs(a1.x - (-0.6)) < 0.1 && Math.abs(a1.y - a0.y) < 0.15, `hands-four single file left 3 places: lark 1 ends three quarters of the way round, clockwise (${a1.x.toFixed(2)}, ${a1.y.toFixed(2)})`);
}

// 3, 33-33 by Steve Zakon-Anderson (the sample dance): 1st, 2nd and 3rd neighbors along the set. A lark chains down
// his side past three different robins (box the gnat with the third), comes back, and swings his original neighbor.
{
  const t = fs.readFileSync(path.join(__dirname, '..', 'dances', '3-33-33.txt'), 'utf8'), c = Contra.compile(Contra.parseDance(t), { lines: 1, sets: 4, passes: 2 });
  const at = (id, b) => Contra.poseAt(c, id, b), y0 = at('0.3L', 0).y;
  check([4, 8, 16].map(b => Math.round(y0 - at('0.3L', b).y)).join() === '1,2,3', `lark 3 travels down the set one place at each neighbor: 1st, 2nd, 3rd (${[4, 8, 16].map(b => (y0 - at('0.3L', b).y).toFixed(1)).join(', ')})`);
  const near = (b, who) => c.dancers.filter(d => d.id.endsWith('R')).sort((p, q) => Math.hypot(at(p.id, b).x - at('0.3L', b).x, at(p.id, b).y - at('0.3L', b).y) - Math.hypot(at(q.id, b).x - at('0.3L', b).x, at(q.id, b).y - at('0.3L', b).y))[0].id;
  check([3, 6, 14].map(b => near(b)).join() === "0.4R,0.6R,0.8R", `and meets three different robins on the way: 4, 6 and 8 (${[3, 6, 14].map(b => near(b)).join(', ')})`);
  check(Math.abs(at('0.3L', 32).y - (y0 - 1)) < 0.15 && Contra.review(t).ok, '3, 33-33 comes back to swing the original neighbor, and runs with no problems');
}

// 3, 33-33 on every time through (Ryan): when couples wait out at the ends (the 2nd, 4th ... times), they switch sides
// in the first 4 beats, ready for the 2nd neighbors coming to them, and dance in the chain, so the 3rd neighbors still
// meet for the box the gnat.
{
  const d = Contra.parseDance(fs.readFileSync(path.join(__dirname, '..', 'dances', '3-33-33.txt'), 'utf8'));
  for (const [lines, sets] of [[1, 2], [1, 3], [1, 4], [2, 3], [1, 6]]) {
    const c = Contra.compile(d, { lines, sets, passes: 8 });
    const apart = c.warnings.filter(w => /apart|bump/.test(w.text) || w.hands);
    // In every time through, each box the gnat is between two dancers side by side.
    const boxes = c.calls.filter(k => k.fig === 'boxTheGnat'), far = boxes.flatMap(k => (k.holds || []).filter(h => h.b && Math.hypot(Contra.poseAt(c, h.a, k.t0).x - Contra.poseAt(c, h.b, k.t0).x, Contra.poseAt(c, h.a, k.t0).y - Contra.poseAt(c, h.b, k.t0).y) > 1.2));
    check(c.progression.firstBad < 0 && !apart.length && !far.length && (sets < 3 || boxes.every(k => (k.holds || []).length)), `3, 33-33, ${lines} line(s) of ${sets}: every time through the chain meets side by side and progresses (${apart.map(w => w.text).join('; ') || 'no problems'})`);
  }
  // Couple 1, waiting at the top in the 2nd time through, still dances: the chain reaches them.
  const c = Contra.compile(d, { lines: 1, sets: 3, passes: 2 }), out = c.passes[1].outs.map(o => o.couple);
  const moved = out.every(id => { const k = c.couples.find(q => q.id === id); return c.calls.some(q => q.pass === 1 && /3rd neighbors box/.test(q.text) && (q.holds || []).some(h => h.a === k.lark || h.b === k.lark || h.a === k.robin || h.b === k.robin)); });
  check(out.length === 2 && moved, `couples waiting at the ends (${out.join(', ')}) join the chain: the 3rd neighbors' box the gnat reaches them`);
}

// 3, 33-33's chain wraps round the ends of the set (Ryan, December 2026): a dancer reaching an end with nobody further
// along their side takes hands with whoever is at the end of the other side, across the set, often their partner (a
// partner can be a neighbor here), and couples waiting out at the ends are in the chain. So nobody stands about.
{
  const d = Contra.parseDance(fs.readFileSync(path.join(__dirname, '..', 'dances', '3-33-33.txt'), 'utf8'));
  for (const [lines, sets] of [[1, 3], [1, 4], [2, 3]]) {
    const c = Contra.compile(d, { lines, sets, passes: 4 }), idle = [];
    for (const k of c.calls.filter(q => /^(2nd|3rd) neighbors/.test(q.text) && q.beats >= 4)) for (const dd of c.dancers) {
      const a = Contra.poseAt(c, dd.id, k.t0);
      if ([0.25, 0.5, 0.75, 1].every(u => { const b = Contra.poseAt(c, dd.id, k.t0 + u * k.beats); return Math.hypot(a.x - b.x, a.y - b.y) < 0.05; })) idle.push(`${dd.id} at ${k.t0}`);
    }
    check(!idle.length && c.progression.firstBad < 0, `3, 33-33, ${lines} line(s) of ${sets}: everyone dances every 2nd and 3rd neighbor move, four times through (${idle.slice(0, 4).join(', ') || 'nobody stands'})`);
  }
  const c = Contra.compile(d, { lines: 1, sets: 3, passes: 1 }), k = c.calls.find(q => q.text === '2nd neighbors pull by left');
  const across = (k.holds || []).filter(h => h.b && h.a.slice(0, -1) === h.b.slice(0, -1)).map(h => h.a.slice(0, -1));
  const swapped = across.length && across.every(id => Math.sign(Contra.poseAt(c, id + 'L', k.t0).x) === -Math.sign(Contra.poseAt(c, id + 'L', k.t1).x));
  check(swapped && new Set(across).size === 2, `the couples at the two ends pull by their partner across the end of the set at the 2nd neighbors (${[...new Set(across)].join(', ')})`);
}

// Trip to Brown University (Linda Leslie), as it copies from ContraDB: any line with a long wave and the center (or
// middle) is dancers stepping into a long wave down the middle (Ryan). "Ladles dance out while gentlespoons dance in to
// a long wave in the center - balance the wave" is the gentlespoons going in (the ladles backing out is part of it),
// then a balance.
{
  const d = Contra.parseDance(fs.readFileSync(path.join(__dirname, 'trip-to-brown-contradb.txt'), 'utf8')), calls = d.parts.flatMap(p => p.calls);
  check(calls.every(k => k.fig) && calls[0].fig === 'centerWave' && calls[0].who === 'robins' && calls[0].steps === 2
    && calls[1].fig === 'centerWave' && calls[1].who === 'larks' && calls[1].steps === 2,
    `Trip to Brown University: every line read; the ladles, then the gentlespoons, dance in to a long wave in the center and balance (${calls.slice(0, 2).map(k => `${k.fig} ${k.who}`).join(', ')})`);
  const c = Contra.compile(d, { lines: 1, sets: 3, passes: 3 }), at = (id, t) => Contra.poseAt(c, id, t);
  check(c.progression.firstBad === -1 && !c.puzzled.length && !c.warnings.some(w => w.level !== 'info'),
    `Trip to Brown University: three times through with nobody bumping or lost (${c.puzzled.length} puzzled, ${c.warnings.filter(w => w.level !== 'info').map(w => w.text).join(' / ')})`);
  const cx = c.dancers.reduce((s, q) => s + c.start[q.id].x, 0) / c.dancers.length;
  const inMiddle = (role, t) => c.dancers.filter(q => q.role === role).every(q => Math.abs(at(q.id, t).x - cx) < 0.2);
  const onSides = (role, t) => c.dancers.filter(q => q.role === role).every(q => Math.abs(at(q.id, t).x - cx) > 0.4);
  check(inMiddle('robin', 6) && onSides('lark', 6) && inMiddle('lark', 14) && onSides('robin', 14),
    'Trip to Brown University: the robins balance in the middle while the larks stay on the sides, then the other way round');
}
// Moves we know, written another way (Ryan: "look at other moves that might include variations on moves that we
// already have"), from the shared ContraDB dances.
{
  const read = t => Contra.parseDance(`A1\n(8) ${t}`).parts[0].calls[0];
  const cases = [
    ['larks back out and robins walk in to a long wavy line of robins', k => k.fig === 'centerWave' && k.who === 'robins' && !k.steps],
    ['robins to the middle to a long wave', k => k.fig === 'centerWave' && k.who === 'robins'],
    ['ones form a long wave in the center', k => k.fig !== 'centerWave'],
    ['balance the long wave in the center', k => k.fig === 'balanceWave'],
    ['right left grand', k => k.fig === 'grandRL'],
    ['star-thru corners', k => k.fig === 'starThrough'],
    ['3rd neighbors left shoulders around', k => k.fig === 'shoulderRound' && k.side === 'L'],
    ['robins forward and back', k => k.fig === 'forwardBack' && k.who === 'robins'],
    ['larks to the center', k => k.fig === 'adjust' && k.who === 'larks' && k.go === 'F'],
    ['larks go back', k => k.fig === 'adjust' && k.who === 'larks' && k.go === 'H'],
    ['robins to middle & back out', k => k.fig === 'forwardBack' && k.who === 'robins' && !k.steps],
    ['larks allemande ____ 1½ (look for next neighbor)', k => k.fig === 'allemande' && k.hand === 'handy' && k.turns === 1.5],
    ['handy hand allemande neighbor 1 1/2', k => k.fig === 'allemande' && k.hand === 'handy' && k.who === 'neighbors' && k.turns === 1.5],
  ];
  for (const [t, ok] of cases) { const k = read(t); check(ok(k), `read “${t}” (${k.fig} ${k.who || ''} ${k.side || k.hand || k.go || ''})`); }
  // The handy hand is the hand held in the wave: right in long waves holding right hands with neighbors, left in left ones.
  for (const [form, hand] of [['Long Waves, Larks Face Out', 'right'], ['Long Waves, Robins Face Out', 'left']]) {
    const dn = t => Contra.compile(Contra.parseDance(`FormationBase: Duple Minor - Improper - ${form}\nA1\n(8) ${t}`), { lines: 1, sets: 2, passes: 1 });
    const a = dn('neighbors allemande ____ once'), b = dn(`neighbors allemande ${hand} once`);
    check(a.dancers.every(q => Math.hypot(Contra.poseAt(a, q.id, 3).x - Contra.poseAt(b, q.id, 3).x, Contra.poseAt(a, q.id, 3).y - Contra.poseAt(b, q.id, 3).y) < 1e-6),
      `a handy-hand allemande in long waves (${form.toLowerCase()}) turns by the ${hand} hand, the one already held`);
  }
}
// The Dance card tab's example card (3, 33-33): a count after a move, "(4)", is its beats; a swing on its own is 8.
{
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'), ph = html.match(/id="cardText"[^>]*placeholder="([^"]*)"/)[1]
    .replace(/&#10;/g, '\n').replace(/&amp;/g, '&');
  const d = Contra.parseDance(Contra.fromCard(ph)), beats = d.parts.map(p => p.calls.map(k => k.beats).join('+')).join(' | ');
  check(d.title === '3, 33-33' && d.author === 'Steve Zakon-Anderson' && beats === '4+4+8 | 4+4+8 | 8+8 | 8+8' && d.parts.every(p => p.calls.every(k => k.fig)),
    `the Dance card tab's example card is 3, 33-33, read with its counts (${beats})`);
}

// Every pair in a swing swings at the same pace (Ryan, December 2026: in Butter the couple just back in from the top swung
// their new neighbor a whole turn slower than everyone else).
{
  const c = Contra.compile(Contra.parseDance(fs.readFileSync(path.join(__dirname, '..', 'dances', 'butter.txt'), 'utf8')), { lines: 1, sets: 3, passes: 4 });
  const turns = (k, a, b) => { let tot = 0, prev = null;
    for (let t = k.t0; t <= k.t1 + 1e-9; t += 0.1) { const A = Contra.poseAt(c, a, t), B = Contra.poseAt(c, b, t), g = Math.atan2(B.y - A.y, B.x - A.x); if (prev != null) tot += wrap(g - prev); prev = g; }
    return Math.abs(tot) / (2 * Math.PI); };
  let spread = 0;
  for (const k of c.calls.filter(q => q.fig === 'swing')) {
    const ts = [...new Map(k.holds.filter(h => h.fig === 'swing' && h.b).map(h => [[h.a, h.b].sort().join(), [h.a, h.b]])).values()].map(([a, b]) => turns(k, a, b));
    spread = Math.max(spread, Math.max(...ts) - Math.min(...ts));
  }
  check(spread < 0.25, `Butter: every pair in each swing turns the same number of times, four times through (${spread.toFixed(2)} turns apart at most)`);
}

// Butter (Gene Hubert), just as it copies from a ContraDB page (tests/butter-contradb.txt): each figure's beats on a line of their own, "by:",
// and ContraDB's ladles and gentlespoons. After the slide left the couples out at the ends wait a place further out,
// clear of the couple still standing in their spot, and step along into it at the next slide.
{
  const d = Contra.parseDance(fs.readFileSync(path.join(__dirname, 'butter-contradb.txt'), 'utf8'));
  const calls = d.parts.flatMap(p => p.calls);
  const plain = Contra.parseDance(fs.readFileSync(path.join(__dirname, '..', 'dances', 'butter.txt'), 'utf8')).parts.flatMap(p => p.calls);
  check(plain.map(k => [k.beats, k.fig, k.who, k.starter].join()).join('|') === calls.map(k => [k.beats, k.fig, k.who, k.starter].join()).join('|'),
    'Butter: copied from ContraDB, it reads the same as written out in dances/');
  check(d.title === 'Butter' && d.author === 'Gene Hubert' && d.parts.map(p => p.name).join() === 'A1,A2,B1,B2'
    && calls.map(k => k.beats).join() === '2,6,8,8,8,16,16' && calls.every(k => k.fig),
    `Butter: ContraDB's layout read (${calls.map(k => `${k.beats} ${k.fig}`).join(', ')})`);
  check(calls[4].fig === 'chain' && calls[4].who === 'robins' && calls[5].fig === 'hey', 'Butter: ladles chain is the robins\' chain');
  check(Contra.parseDance('111\nby Chris Page\n\nA1\n(8) neighbor swing').title === '111', 'a dance called "111" is still its title, not a count of beats');
  const c = Contra.compile(d, { lines: 1, sets: 3, passes: 3 });
  check(c.progression.firstBad === -1 && !c.puzzled.length && !c.warnings.some(w => w.level !== 'info'),
    `Butter: three times through with nobody bumping or lost (${c.puzzled.length} puzzled, ${c.warnings.filter(w => w.level !== 'info').length} warnings)`);
  const top = ['0.2L', '0.2R'].map(id => Contra.poseAt(c, id, 8)), robin1 = Contra.poseAt(c, '0.1R', 8);
  check(top.every(q => Math.hypot(q.x - robin1.x, q.y - robin1.y) > 0.6), 'Butter: the couple out at the top waits clear of the top hands-four');
}

// Starting in waves (Ryan): long waves with larks or robins facing out, and short waves across the set. Everyone starts
// already in the wave (from improper, nobody changing places for long waves), dances, and ends in it again one place on.
{
  const read = n => Contra.parseDance(`FormationBase: ${n}\nA1\n(8) Neighbor swing`).formation;
  check(read('Duple Minor - Improper - Long Waves, Larks Face Out') === 'longWavesLarksOut' && read('Duple Minor - Improper - Long Waves, Robins Face Out') === 'longWavesRobinsOut'
    && read('Duple Minor - Improper - Short Waves') === 'shortWaves' && read('Duple improper, long wavy lines, women facing in') === 'longWavesLarksOut'
    && read('long waves, ladies face out') === 'longWavesRobinsOut' && read('Becket, long waves') === 'becketCW' && read('Duple Minor - Improper') === 'improper',
    'wavy starting formations are read from their names (and ones that say who faces in or out)');
  const startOf = f => { const c = Contra.compile(Contra.parseDance(`FormationBase: ${Contra.FORMATIONS[f].name}\nA1\n(8) Neighbor swing`), { lines: 1, sets: 1, passes: 1 }); return { c, s: c.start }; };
  const imp = startOf('improper').s;
  const outward = (q, cx = 0) => Math.cos(q.a) * Math.sign(q.x - cx) > 0.9, inward = q => Math.cos(q.a) * Math.sign(q.x) < -0.9;
  for (const [f, outRole] of [['longWavesLarksOut', 'L'], ['longWavesRobinsOut', 'R']]) {
    const { s } = startOf(f), ids = Object.keys(s);
    check(ids.every(id => Math.hypot(s[id].x - imp[id].x, s[id].y - imp[id].y) < 0.01) && ids.every(id => (id.endsWith(outRole) ? outward : inward)(s[id])),
      `${Contra.FORMATIONS[f].name}: everyone in their improper place, ${outRole === 'L' ? 'larks' : 'robins'} facing out`);
  }
  const sw = startOf('shortWaves').s, order = Object.keys(sw).sort((a, b) => sw[a].x - sw[b].x);
  check(Object.values(sw).every(q => Math.abs(q.y - sw[order[0]].y) < 0.01) && order[1].endsWith('R') && order[2].endsWith('R')
    && order.every((id, i) => i === 0 || Math.cos(sw[id].a - sw[order[i - 1]].a) < -0.9),
    `short waves: a line of four across the set, robins in the middle, facing alternately up and down (${order.join(' ')})`);
  for (const f of ['long-waves-test', 'long-waves-robins-out-test', 'short-waves-test']) {
    const d = Contra.parseDance(fs.readFileSync(path.join(__dirname, '..', 'dances', `${f}.txt`), 'utf8'));
    const c = Contra.compile(d, { lines: 1, sets: 3, passes: 3 });
    check(c.progression.firstBad === -1 && !c.puzzled.length, `${d.title}: three times through, everyone progresses and nobody bumps (${c.puzzled.length} puzzled)`);
    // (Back in the wave at the end of each time through, one place on.)
    const end = Contra.poseAt(c, '0.3L', 64), st = c.start['0.3L'];
    check(Math.abs(Math.abs(end.y - st.y) - 1) < 0.15 && Math.cos(end.a - st.a) > 0.9, `${d.title}: lark 3 ends the time through facing as they started, one place on`);
  }
  check(/Long Waves, Larks Face Out/.test(Contra.serialize(Contra.parseDance(fs.readFileSync(path.join(__dirname, '..', 'dances', 'long-waves-test.txt'), 'utf8')))), 'the wavy formation is written back out by name');
}

// Plainer words and callers' shorthand (Ryan): N, N1, N2 and P for neighbors and partner; "<who> walk forward",
// "step back", "walk to the center" (a few steps); "Larks slide right" (only they move: a shift); two figures joined by
// "as" or "meanwhile". N2 is the 2nd neighbor along the set when the dance comes back to N1 (as 3, 33-33 can be
// written), and the next neighbors otherwise (Robins on a Wire).
{
  const one = l => Contra.parseDance(`A1\n(4) ${l}`).parts[0].calls[0];
  const is = (l, want) => { const k = one(l); return Object.entries(want).every(([key, v]) => (key === 'with' ? (k.with || []).map(w => `${w.fig}:${w.who}`).join() : k[key]) === v); };
  const cases = [
    ['N1 swing', { fig: 'swing', who: 'neighbors' }], ['Swing P', { fig: 'swing', who: 'partners' }], ['N swing', { fig: 'swing', who: 'neighbors' }],
    ['N2 women allemande right 3/4', { fig: 'allemande', who: 'robins', turns: 0.75 }], ['neighbor #2 swing', { fig: 'swing', who: 'neighbors' }],
    ['Women walk forward', { fig: 'adjust', who: 'robins', go: 'F' }], ['Robins step back', { fig: 'adjust', who: 'robins', go: 'B' }],
    ['Robins step forward a little', { fig: 'adjust', go: 'F', steps: 0.5 }], ['Larks walk to the center', { fig: 'adjust', who: 'larks', steps: 1.5 }],
    ['Everyone walk forward and back', { fig: 'forwardBack' }], ['Larks slide right', { fig: 'shift', who: 'larks', side: 'R' }],
    ['Men slide one place to the left', { fig: 'shift', who: 'larks', side: 'L' }], ["Rory O'More right", { fig: 'slideWave' }],
    ['Robins balance the wave as larks slide left', { fig: 'balanceWave', with: 'shift:larks' }],
    ['Ladies allemande right; meanwhile, men shift left', { fig: 'allemande', who: 'robins', with: 'shift:larks' }],
    ['Swing as a couple', { fig: 'swing' }],
  ];
  const bad = cases.filter(([l, w]) => !is(l, w)).map(([l]) => l);
  check(!bad.length, `plain words and shorthand read (${cases.length - bad.length} of ${cases.length}${bad.length ? '; not: ' + bad.join(' / ') : ''})`);
  const a = fs.readFileSync(path.join(__dirname, '..', 'dances', '3-33-33.txt'), 'utf8'), b = a.replace(/\b1st neighbors?\b/gi, 'N1').replace(/\b2nd neighbors?\b/gi, 'N2').replace(/\b3rd neighbors?\b/gi, 'N3');
  const ca = Contra.compile(Contra.parseDance(a), { lines: 1, sets: 4, passes: 3 }), cb = Contra.compile(Contra.parseDance(b), { lines: 1, sets: 4, passes: 3 });
  let most = 0; for (let t = 0; t < ca.total; t += 0.5) for (const d of ca.dancers) { const p = Contra.poseAt(ca, d.id, t), q = Contra.poseAt(cb, d.id, t); most = Math.max(most, Math.hypot(p.x - q.x, p.y - q.y)); }
  check(most < 0.01, `3, 33-33 written with N1, N2, N3 dances just as with "1st, 2nd, 3rd neighbors" (${most.toFixed(2)} m apart at most)`);
}

// A move with parts (Ryan, Gaye's Groove): a card can give a move's total beats, with its parts indented below, each
// with its own beats. The parts dance one after another as one move, and are written back out indented.
{
  const a = fs.readFileSync(path.join(__dirname, '..', 'dances', '111.txt'), 'utf8');
  const b = a.replace('(2) Neighbor pull by right\n(2) Men pull by left\n(12) Partner swing',
    '(16) Pull by and swing\n\t(2) Neighbor pull by right\n\t(2) Men pull by left\n\t(12) Partner swing');
  const db = Contra.parseDance(b), k = db.parts[2].calls;
  check(k.length === 1 && k[0].beats === 16 && k[0].subs && k[0].subs.length === 3 && !db.warnings.length,
    `the parts are read as one 16-beat move with 3 parts (${k.length} move(s), ${db.warnings.length} warning(s))`);
  const ca = Contra.compile(Contra.parseDance(a), { lines: 1, sets: 3, passes: 2 }), cb = Contra.compile(db, { lines: 1, sets: 3, passes: 2 });
  let most = 0; for (let t = 0; t < ca.total; t += 0.5) for (const d of ca.dancers) { const p = Contra.poseAt(ca, d.id, t), q = Contra.poseAt(cb, d.id, t); most = Math.max(most, Math.hypot(p.x - q.x, p.y - q.y)); }
  check(most < 0.01, `"111" with B1 as one move with parts dances just as before (${most.toFixed(2)} m apart at most)`);
  const out = Contra.serialize(db);
  check(/\(16\) Pull by and swing\n\t\(2\) Neighbor pull by right\n\t\(2\) Men pull by left\n\t\(12\) Partner swing/.test(out), 'the parts are written back out indented under the move');
  check(Contra.serialize(Contra.parseDance(out)) === out, 'reading it back gives the same card');
  const odd = Contra.parseDance('A1\n(16) Pull by and swing\n\t(2) Neighbor pull by right\n\t(2) Men pull by left\n\t(10) Partner swing');
  check(odd.parts[0].calls[0].beats === 14 && odd.warnings.length === 1, `when the parts don't add up to the total, the parts' beats count and a note says so (${odd.parts[0].calls[0].beats} beats)`);
  const k2 = Contra.parseDance(b); k2.parts[2].calls[0].beats = 8;
  check(/\t\(1\) Neighbor pull by right\n\t\(1\) Men pull by left\n\t\(6\) Partner swing/.test(Contra.serialize(k2)), 'changing the total shares the beats out among the parts');
  const plain = Contra.parseDance('A1\n(8) Neighbor swing\n    (8) Partner swing');
  check(plain.parts[0].calls.length === 2 && !plain.parts[0].calls[0].subs, 'one indented line on its own is just another move, not a part');
}

// Gaye's Groove (Rick Mohr), as Ryan pasted it from The Caller's Box (tests/gayes-groove-callersbox.txt): the tabs are lost
// in pasting, so a move ending in a colon ("(6) Revolving door:") takes the lines after it whose beats add up to its own as
// its parts. It starts in short waves (FormationDetail), walks forward on the diagonals to waves with N2 and N3, comes back
// to N2 for the swing, and progresses one place.
{
  const raw = Contra.parseDance(fs.readFileSync(path.join(__dirname, 'gayes-groove-callersbox.txt'), 'utf8'));
  const file = Contra.parseDance(fs.readFileSync(path.join(__dirname, '..', 'dances', 'gayes-groove.txt'), 'utf8'));
  const moves = raw.parts.map(p => p.calls.length).join(',');
  check(moves === '4,3,2,2' && raw.parts[2].calls[0].subs.length === 2 && raw.parts[3].calls[0].subs.length === 2 && raw.parts.every(p => p.calls.reduce((n, k) => n + k.beats, 0) === 16),
    `Gaye's Groove: Revolving door and the modified right and left through are each one move with two parts (moves per part ${moves})`);
  check(raw.formation === 'shortWaves' && !raw.warnings.length, `Gaye's Groove: starts in short waves, and every move reads (${raw.warnings.map(w => w.text).join(' / ') || 'no notes'})`);
  const moveLines = d => Contra.serialize(d).split('Figures:')[1];
  check(raw.formation === file.formation && moveLines(raw) === moveLines(file), "Gaye's Groove: pasted from The Caller's Box, it reads the same as written out in dances/");
  for (const [lines, sets] of [[1, 3], [1, 6], [2, 4]]) {
    const c = Contra.compile(file, { lines, sets, passes: 4 });
    check(c.progression.firstBad === -1 && !c.puzzled.length, `Gaye's Groove, ${lines} line(s) of ${sets} couples: four times through, everyone progresses and nobody bumps (${c.puzzled.length} puzzled)`);
  }
  const c = Contra.compile(file, { lines: 1, sets: 6, passes: 2 }), at = (id, t) => Contra.poseAt(c, id, t);
  const near = (a, b, t) => Math.hypot(at(a, t).x - at(b, t).x, at(a, t).y - at(b, t).y) < 0.8;
  // (Couple 5 are ones in the third hands-four: their N1 are couple 6, N2 couple 8 below, N3 couple 10.)
  check(near('0.5L', '0.6R', 2) && near('0.5L', '0.8R', 10) && near('0.5L', '0.10R', 18) && near('0.5L', '0.8R', 28),
    "Gaye's Groove: lark 5 is in a wave with his 1st neighbor, then his 2nd, then his 3rd, and swings his 2nd");
  const s0 = at('0.5L', 0), s1 = at('0.5L', 64);
  check(Math.abs(s0.x - s1.x) < 0.05 && Math.abs(s0.y - s1.y - c.P.neighborGap) < 0.05, `Gaye's Groove: after a time through lark 5 is back in his place in a wave, one place down the set (${(s0.y - s1.y).toFixed(2)} m)`);
}

// Facing star (Ryan): like a star, but in pairs (neighbors or partners) facing each other. One role walks forward
// round the star, the other backs up facing them; they put different hands in the middle and hold their free hands.
{
  const read = t => Contra.parseDance(`A1\n(8) ${t}`).parts[0].calls[0];
  const cases = [
    ['facing star clockwise 3 places with robins putting their left hands in and backing up', 'larks', 'R', 0.75],
    ['facing star counter-clockwise 3 places with robins putting their right hands in and backing up', 'larks', 'L', 0.75],
    ['facing star CW 2 places, robins walk forward', 'robins', 'R', 0.5],
    ['facing star 3 places with larks putting their left hands in and walking forward', 'larks', 'L', 0.75],
    ['facing star 3 places with robins putting their right hands in and backing up', 'larks', 'L', 0.75],
  ];
  for (const [t, who, side, turns] of cases) { const k = read(t); check(k.fig === 'facingStar' && k.who === who && k.side === side && k.turns === turns, `read “${t}” (${k.fig}: ${k.who} forward, ${k.side === 'L' ? 'counter-clockwise' : k.side === 'R' ? 'clockwise' : '?'}, ${k.turns})`); }
  check(read('star left 3 places').fig === 'star', 'a plain star is still a star');
  const dn = t => Contra.compile(Contra.parseDance(`A1\n(8) Neighbor swing\n(8) ${t}`), { lines: 1, sets: 1, passes: 1 });
  for (const [t, fwd, spin] of [['Facing star clockwise 3 places, larks walk forward', 'lark', -1], ['Facing star counterclockwise 3 places, robins walk forward', 'robin', 1]]) {
    const c = dn(t), k = c.calls[1], at = (id, u) => Contra.poseAt(c, id, k.t0 + (k.t1 - k.t0) * u), ids = c.dancers.map(q => q.id);
    const cx = u => ids.reduce((s, id) => s + at(id, u).x, 0) / 4, cy = u => ids.reduce((s, id) => s + at(id, u).y, 0) / 4;
    const pairs = k.holds.filter(h => !h.center), centers = k.holds.filter(h => h.center);
    const role = id => c.dancers.find(q => q.id === id).role;
    const fh = spin < 0 ? 'R' : 'L', bh = fh === 'R' ? 'L' : 'R';
    check(centers.length === 4 && centers.every(h => h.ah === (role(h.a) === fwd ? fh : bh)),
      `facing star (${t}): those walking forward put their ${fh === 'R' ? 'right' : 'left'} hands in the middle, those backing up their ${bh === 'R' ? 'right' : 'left'}`);
    const faces = pairs.every(h => { const p = at(h.a, 0.5), q = at(h.b, 0.5), d = Math.hypot(q.x - p.x, q.y - p.y);
      return role(h.a) !== role(h.b) && h.ah !== centers.find(x => x.a === h.a).ah && ((q.x - p.x) * Math.cos(p.a) + (q.y - p.y) * Math.sin(p.a)) / d > 0.9 && ((p.x - q.x) * Math.cos(q.a) + (p.y - q.y) * Math.sin(q.a)) / d > 0.9; });
    check(pairs.length === 2 && faces, `facing star (${t}): two pairs, each facing each other, holding their free hands`);
    // Which way each walks: round the star the way it turns, the forward role facing the way they go, the others backing.
    const ok = ids.every(id => { const p = at(id, 0.45), q = at(id, 0.55), vx = q.x - p.x, vy = q.y - p.y, rx = p.x - cx(0.5), ry = p.y - cy(0.5);
      const turnWay = Math.sign(rx * vy - ry * vx), along = vx * Math.cos(p.a) + vy * Math.sin(p.a);
      return turnWay === spin && (role(id) === fwd ? along > 0 : along < 0); });
    check(ok, `facing star (${t}): it turns ${spin < 0 ? 'clockwise' : 'counter-clockwise'}, the ${fwd}s walking forward and the others backing up`);
    check(!c.warnings.some(w => w.bump || w.hands), `facing star (${t}): no bumps or hand problems (${c.warnings.filter(w => w.bump || w.hands).map(w => w.text).join(' / ')})`);
  }
  // With no way to turn given, it turns so that the dancers named face each other.
  for (const face of ['neighbors', 'partners']) {
    const c = dn(`${face === 'neighbors' ? 'Neighbors' : 'Partners'} facing star 3 places, larks walk forward`), k = c.calls[1];
    const pairs = k.holds.filter(h => !h.center), num = id => id.split('.')[1].slice(0, -1);
    check(pairs.length === 2 && pairs.every(h => (num(h.a) === num(h.b)) === (face === 'partners')), `“${face} facing star”: ${face} face each other`);
  }
}
// No extremely fast hand holding (Ryan: in Trip to Brown University the couples out at the ends alternated hands very
// rapidly). Watching every hand in every test dance, a tenth of a beat at a time, two times through: once a hand takes
// hold of someone it holds them for at least half a beat, and doesn't flick between them and someone else (or
// between its own two hands) in the meantime.
{
  const fastHands = c => {
    const runs = {}, out = [];
    for (let t = 0; t <= c.total + 1e-9; t += 0.1) {
      const H = Contra.handsAt(c, t, { fives: false });   // (a high five is a touch, not a hold)
      for (const id in H) for (const h of ['L', 'R']) {
        const s = H[id][h].held ? String(H[id][h].with) : '-', r = runs[id + h] || (runs[id + h] = []);
        if (!r.length || r[r.length - 1].s !== s) r.push({ s, t });
      }
    }
    for (const k in runs) { const r = runs[k]; for (let i = 1; i < r.length - 1; i++) if (r[i].s !== '-' && r[i + 1].t - r[i].t < 0.5 - 1e-9) out.push(`${k.slice(0, -1)}'s ${k.slice(-1) === 'L' ? 'left' : 'right'} hand holds ${r[i].s} for ${(r[i + 1].t - r[i].t).toFixed(1)} beats at beat ${r[i].t.toFixed(1)} (${c.calls[Contra.callIndexAt(c, r[i].t)].text})`); }
    return out;
  };
  const files = [...fs.readdirSync(path.join(__dirname, '..', 'dances')).map(f => path.join(__dirname, '..', 'dances', f)), ...fs.readdirSync(__dirname).filter(f => f.endsWith('.txt')).map(f => path.join(__dirname, f))];
  for (const f of files) {
    const c = Contra.compile(Contra.parseDance(fs.readFileSync(f, 'utf8')), { lines: 1, sets: 3, passes: 2 }), bad = fastHands(c);
    check(!bad.length, `${path.basename(f)}: no hand is held for less than half a beat or flicks between people${bad.length ? ` (${bad.length}: ${bad[0]})` : ''}`);
  }
  // (The check itself: a hand that flicks on and off is caught.)
  const c = Contra.compile(Contra.parseDance(fs.readFileSync(path.join(__dirname, 'trip-to-brown-contradb.txt'), 'utf8')), { lines: 1, sets: 3, passes: 2 });
  const k = c.calls[0], flick = { ...k, holds: [...k.holds, ...[0, 1, 2].map(i => ({ fig: 'test', a: c.dancers[0].id, ah: 'L', b: c.dancers[1].id, bh: 'R', t0: k.t0 + 1 + i, t1: k.t0 + 1.6 + i }))] };
  check(fastHands({ ...c, calls: [flick, ...c.calls.slice(1)] }).length > 0, 'the fast-hands check catches a hand that flicks on and off');
}

// Reading every word of a line (December 2026).
{
  const one = t => Contra.parseDance(`A1\n(8) ${t}`).parts[0].calls[0];
  const pr = Contra.parseDance('A1\n(8) partners promenade along the set on the right\n(8) neighbors swing');
  check(pr.parts[0].calls[0].partial && pr.parts[0].calls[0].partial.includes('along the set') && pr.warnings.some(w => w.partial),
    'a line read without one of its details is flagged as only partly read');
  check(!one('neighbors balance & swing').partial && !one('robins chain to shadow').partial, 'fully read lines, and lines naming who you end up with, are not flagged');
  check(one('shadows allemande right 1½').who === 'shadows', 'shadows is a who');
  const ch = one('left diagonal robins chain');
  check(ch.fig === 'chain' && ch.diag === 'L', 'left diagonal robins chain: a chain on the left diagonal');
  check(one('pull by right diagonal').diag === 'R' && !one('partners courtesy turn to face across (ID next neighbors on left diagonal)').diag, 'diagonal on figures that can be danced on one, not on notes');
  const mr = one('mad robin, larks in front');
  check(mr.fig === 'madRobin' && mr.front === 'L' && mr.who === 'along', 'mad robin, larks in front: with the one beside you, larks pass in front');
  const pu = one('half poussette - robins pull neighbors back then left');
  check(pu.who === 'neighbors' && pu.pull === 'R' && pu.pullTo === 'L', 'half poussette - robins pull neighbors back then left: neighbors, robins pull, then left');
  const ob = Contra.parseDance('A1\n(8) larks allemande left once around while the robins orbit clockwise ½ around').parts[0].calls[0];
  check(ob.turns === 1 && ob.with && ob.with[0].fig === 'orbit' && ob.with[0].who === 'robins' && ob.with[0].turns === 0.5 && !ob.partial, 'allemande orbit: the larks turn once while the robins orbit half way');
  const hy = one('larks start a hey - lefts in center, rights on ends - until partners meet the second time');
  check(hy.until && hy.until.who === 'partners' && hy.until.n === 2, 'a hey until partners meet the second time');
  check(one('partners swing on robin\'s side').onSide === 'R' && one('twos swing in the center, ends facing up').end > 0, 'swing on robin\'s side; ends facing up');
  check(one('down the hall forward then backward').backward, 'down the hall forward then backward');
  const fw = Contra.parseDance('A1\n(4) form an ocean wave & balance - larks by right hands and partners by left hands').parts[0].calls[0];
  check(fw.fig === 'formWave' && fw.steps === 2 && fw.form.centers === 'L' && fw.form.rel === 'P', 'form an ocean wave & balance - (hands): the wave as the hands say, then the balance');
  // Danced: "larks pull partners back then left" goes the way A Thing of Trust's card says it does (clockwise).
  const pd = cw => `Formation: improper\nA1\n(6) half poussette - larks pull partners back then left${cw}\n(10) neighbors swing`;
  const [pa, pb] = ['', ' clockwise'].map(cw => Contra.compile(Contra.parseDance(pd(cw)), { lines: 1, sets: 2, passes: 1 }));
  check(pa.dancers.every(d => { const a = Contra.poseAt(pa, d.id, 2), b = Contra.poseAt(pb, d.id, 2); return Math.hypot(a.x - b.x, a.y - b.y) < 0.01; }),
    'half poussette - larks pull partners back then left: clockwise, as the card that says both has it');
}

// Zig zag and the zipper (Ryan, December 2026).
{
  const one = t => Contra.parseDance(`A1\n(8) ${t}`).parts[0].calls[0];
  check(['zig left zag right', 'zig left, zag right into a ring', 'weave the line', 'veer left, then right'].every(t => one(t).fig === 'zigzag' && one(t).side === 'L')
    && one('shadows zig right zag left').side === 'R', 'zig left zag right, weave the line, and a veer left then right are one move, a zig zag (zig right: the other way)');
  // The two couples of each four trade places along the set, each dancer staying on their own side, passing the one
  // on that side by the right shoulder.
  const zc = Contra.compile(Contra.parseDance('Formation: improper\nA1\n(6) zig left zag right ⁋\n(10) neighbors swing'), { lines: 1, sets: 3, passes: 1 });
  const mid = zc.dancers.map(d => d.id).filter(id => /^0\.[34]/.test(id));
  const swapped = mid.every(id => { const a = Contra.poseAt(zc, id, 0), b = Contra.poseAt(zc, id, 6), other = mid.find(j => j !== id && Math.sign(Contra.poseAt(zc, j, 0).x) === Math.sign(a.x));
    const o = Contra.poseAt(zc, other, 0); return Math.sign(b.x) === Math.sign(a.x) && Math.abs(b.y - o.y) < 0.15; });
  check(swapped, 'a zig zag: the couples of a four trade places along the set, everyone on their own side');
  // "* Zipper 2:" with its pull-bys below, or just "(16) Zipper 2": one move of four pull-bys, across and on the diagonal in turn.
  const zd = Contra.parseDance('A1\n* Zipper 2:\n(4) Neighbor pull by left\n(4) On right diagonal, same-role neighbor pull by right [W with N1, M with N2]\n(4) N2 neighbor pull by left\n(4) On right diagonal, same-role neighbor pull by right [W with N2, M with N3]');
  const zk = zd.parts[0].calls;
  check(zk.length === 1 && zk[0].text === 'Zipper 2' && zk[0].beats === 16 && zk[0].subs.length === 4, '"* Zipper 2:" and the four pull-bys under it are one move, Zipper 2, 16 beats');
  const zb = Contra.parseDance('A1\n(16) Zipper 2').parts[0].calls[0];
  check(zb.subs && zb.subs.length === 4 && zb.subs.every(q => q.beats === 4) && /across/.test(zb.subs[0].text) && /right diagonal, same-role/.test(zb.subs[1].text), '"(16) Zipper 2" on its own is written out as its four pull-bys');
  const sr = one('On right diagonal, same-role neighbor pull by right');
  check(sr.fig === 'pullBy' && sr.diag === 'R' && sr.sameRole, 'a same-role neighbor on the right diagonal is a pull by on that diagonal with your own role');
  // Danced in a Becket set: every couple meets new neighbors twice, two places on (a double progression).
  const zt = Contra.compile(Contra.parseDance('Formation: Becket\nA1\n(8) circle left 4 places\n(8) neighbors swing\nA2\n(8) long lines forward & back\n(8) partners swing\nB1\n(8) circle left 4 places\n(8) right and left through\nB2\n(16) Zipper 2'), { lines: 1, sets: 6, passes: 1 });
  check(zt.progression.expected === 2 && zt.progression.good === zt.progression.total, `Zipper 2 in a Becket set progresses twice, everyone in place after once through (${zt.progression.good}/${zt.progression.total})`);
}

// Walking forward out of a wave to the next wave (Nicole's "stays home" list, December 2026).
{
  const prog = (text, sets = 3) => { const c = Contra.compile(Contra.parseDance(text), { lines: 1, sets, passes: 3 }); return c.progression; };
  // A wave, a balance and a walk on in the first part: the walk is the move on, even in A1.
  const p1 = prog('Formation: improper\nA1\n(4) balance the wave\n(4) walk forward to new wave ⁋\n(4) form an ocean wave & balance - robins by left hands and neighbors by right hands\n(4) neighbors allemande right ½\nA2\n(16) partners balance & swing\nB1\n(8) larks allemande left 1½\n(8) neighbors swing\nB2\n(8) long lines forward & back\n(4) circle left 2 places\n(4) larks roll away partners with a half sashay\n(0) form an ocean wave - robins by left hands and neighbors by right hands');
  check(p1.firstBad < 0, `"walk forward to new wave ⁋" in A1 moves everyone on to new neighbors (${p1.good}/${p1.total})`);
  // "Form an ocean wave & balance - … hands and walk forward to ⁋": form, balance, then walk on (not pulled back into the old wave).
  const steps = Contra.parseDance('A1\n(4) form an ocean wave & balance - robins by left hands and neighbors by right hands and walk forward to ⁋').parts[0].calls[0];
  const p2 = prog('Formation: Becket\nA1\n(8) circle left 3 places\n(8) neighbors do si do 1¼ to\nA2\n(4) form an ocean wave & balance - robins by left hands and neighbors by right hands and walk forward to ⁋\n(12) next neighbors swing\nB1\n(8) larks allemande left 1½ to face partner\n(8) partners start a half hey - rights on ends, lefts in center\nB2\n(16) partners balance & swing');
  check(steps.steps === 3 && p2.firstBad < 0, `a walk on after the hands of a wave comes after the balance, and progresses (${p2.good}/${p2.total})`);
  // "Step forward ⁋" out of a wave is the walk on, not a single step.
  check(Contra.parseDance('A1\n(4) step forward ⁋').parts[0].calls[0].onward && !Contra.parseDance('A1\n(4) everyone step forward').parts[0].calls[0].onward, '"step forward ⁋" walks on to the next wave; a plain "step forward" is a step');
  // From long waves a box circulate leaves long waves, and a Rory O'More in long waves slides everyone a place along the set.
  const p3 = prog('Formation: Becket\nA1\n(8) circle left 3 places\n(8) neighbors swing\nA2\n(16) larks start a full hey - lefts in center, rights on ends - larks ricochet second time\nB1\n(0) form long waves - larks face in, robins face out with right hand to partner\n(8) balance & box circulate - larks cross while robins loop right\n(8) balance & Rory O\'More right ⁋\nB2\n(8) balance & box circulate - robins cross while larks loop right\n(8) partners swing');
  check(p3.firstBad < 0, `a box circulate from long waves keeps the waves, and a Rory O'More in them moves everyone on (${p3.good}/${p3.total})`);
  // "Walk forward to ⁋ / (0) form an ocean wave … next neighbors": the walk ends in the wave, made with whoever is there
  // (the new neighbors), as written, with no change of the moment needed.
  const wavy = Contra.compile(Contra.parseDance('Formation: improper\nA1\n(16) neighbors balance & swing\nA2\n(8) robins chain\n(4) form an ocean wave & balance - robins by left hands and neighbors by right hands\n(4) walk forward to ⁋\nB1\n(0) form an ocean wave - robins by left hands and next neighbors by right hands\n(4) balance\n(4) next neighbors allemande right ½\n(8) robins allemande left 1½\nB2\n(16) partners balance & swing'), { lines: 1, sets: 3, passes: 3 });
  const rows = {};
  for (const d of wavy.dancers) { const q = Contra.poseAt(wavy, d.id, 64 + 32); (rows[Math.round(q.y * 2)] = rows[Math.round(q.y * 2)] || []).push(q); }
  const waves = Object.values(rows).filter(r => r.length === 4).every(r => r.sort((a, b) => a.x - b.x).every((q, i) => i === 0 || Math.sign(Math.sin(q.a)) === -Math.sign(Math.sin(r[i - 1].a))));
  check(wavy.progression.firstBad < 0 && wavy.rescuedAt == null && !wavy.puzzled.length && Object.values(rows).some(r => r.length === 4) && waves,
    'walking forward into a wave with the next neighbors: the walk ends in that wave (facing alternately), and the dance progresses as written');
}

// The build stamp: a whole number and a real date, no later than today, and no commit named in the file itself
// (tools/preview.sh adds that to a preview's copy only).
{
  const m = html.match(/const BUILD = \{ number: (\d+), date: '(\d{4})-(\d{2})-(\d{2})', commit: '' \};/);
  const d = m && new Date(+m[2], +m[3] - 1, +m[4]);
  check(m && +m[1] > 0 && d.getMonth() === +m[3] - 1 && d <= new Date(), `the page has a build number and date (${m ? `build ${m[1]}, ${m[2]}-${m[3]}-${m[4]}` : 'missing'})`);
}

// The temporary hands-fours the page outlines: who each figure has dancing together.
{
  const load = f => Contra.compile(Contra.parseDance(fs.readFileSync(path.join(__dirname, '..', 'dances', f), 'utf8')), { lines: 1, sets: 3, passes: 2 });
  const gg = load('gayes-groove.txt'), key = ids => ids.slice().sort().join('+');
  const idsOf = (c, g) => g.members.flatMap(m => { const q = c.couples.find(x => x.id === m); return [q.lark, q.robin]; });
  const once = c => c.calls.every(k => { const all = k.fours.flat(); return new Set(all).size === all.length; });
  // In the second time through, the wave with the 3rd neighbors is a four of two couples from different hands-fours.
  const n3 = gg.calls.find(k => k.pass === 1 && /N3R/.test(k.text)), homes = new Set(gg.passes[1].groups.map(g => key(idsOf(gg, g))));
  check(once(gg) && n3 && n3.fours.some(f => f.length === 4 && !homes.has(key(f))), "Gaye's Groove: the wave with the 3rd neighbors is outlined as that four, not the hands-four (and nobody is in two fours)");
  // Butter: after the slide along the set, the fours are the new hands-fours.
  const bu = load('butter.txt'), circle = bu.calls.find(k => k.pass === 1 && /circle left/.test(k.text)), newHomes = new Set(bu.passes[1].stages[0].groups.map(g => key(idsOf(bu, g))));
  check(once(bu) && circle.fours.every(f => newHomes.has(key(f))), 'Butter: after the slide along the set, the circle is outlined with the new neighbors');
  // 3, 33-33 in a short set: each 3rd-neighbor four is the two couples meeting (the couples waiting out included), never
  // larks in one place and robins in another; nothing outlined is stretched along the set.
  const t3 = Contra.compile(Contra.parseDance(fs.readFileSync(path.join(__dirname, '..', 'dances', '3-33-33.txt'), 'utf8')), { lines: 2, sets: 3, passes: 2 });
  const spread = (c, k, ids) => Math.max(...[k.t0, (k.t0 + k.t1) / 2, k.t1].map(t => Math.max(...ids.flatMap(a => ids.map(b => { const p = Contra.poseAt(c, a, t), q = Contra.poseAt(c, b, t); return Math.hypot(p.x - q.x, p.y - q.y); })))));
  const gnat = t3.calls.find(k => k.pass === 1 && /box the gnat/.test(k.text)), coupleSet = f => [...new Set(f.map(id => id.slice(0, -1)))].sort().join('+');
  const heldTogether = gnat.holds.filter(h => h.b != null && h.a.slice(0, -1) !== h.b.slice(0, -1)).every(h => gnat.fours.some(f => f.includes(h.a) && f.includes(h.b)));
  check(once(t3) && heldTogether && gnat.fours.every(f => f.length === 4 || coupleSet(f).split('+').length === 1) && t3.calls.every(k => k.fours.every(f => spread(t3, k, f) <= 3.5)),
    '3, 33-33: the 3rd neighbors box the gnat in compact fours of the couples meeting, and no outline stretches along the set');
}

// Moves the card gives no beats ("(0) pass through"): they take their usual time from the move before, so nobody
// jumps; a "(0) MEANWHILE …" line is danced during the move above it. And no dance in dances/ has anyone jump.
{
  const jumps = c => { let m = 0; for (const d of c.dancers) for (const k of c.calls) { const b = Contra.poseAt(c, d.id, k.t0 - 1e-6), a = Contra.poseAt(c, d.id, k.t0 + 1e-6); m = Math.max(m, Math.hypot(a.x - b.x, a.y - b.y)); } return m; };
  const zero = Contra.compile(Contra.parseDance('Formation: improper\nA1\n(8) neighbors balance & swing\n(8) circle left 3 places\n(0) pass through\nA2\n(8) robins allemande left once\n(0) MEANWHILE larks wait\n(8) partners swing\nB1\n(8) long lines forward & back\n(8) robins chain\nB2\n(8) star left\n(8) neighbors swing'), { lines: 1, sets: 3, passes: 2 });
  const pt = zero.calls.find(k => k.pass === 0 && k.fig === 'passThrough'), circ = zero.calls.find(k => k.pass === 0 && k.fig === 'circle');
  check(pt && pt.t1 - pt.t0 === 2 && circ.t1 - circ.t0 === 6 && zero.total === 128 && jumps(zero) < 0.01,
    `a (0) pass through takes 2 beats from the circle before it, and nobody jumps (max ${jumps(zero).toFixed(3)} m)`);
  const al = zero.calls.find(k => k.pass === 0 && k.fig === 'allemande');
  check(al && al.t1 - al.t0 === 8 && /meanwhile larks wait/.test(al.text) && zero.calls.filter(k => k.pass === 0 && k.part === 'A2').length === 2,
    'a (0) MEANWHILE line is danced during the move above it');
  const bad = fs.readdirSync(path.join(__dirname, '..', 'dances')).filter(f => f.endsWith('.txt')).map(f => [f, jumps(Contra.compile(Contra.parseDance(fs.readFileSync(path.join(__dirname, '..', 'dances', f), 'utf8')), { lines: 2, sets: 3, passes: 2 }))]).filter(([, j]) => j > 0.01);
  check(!bad.length, `no dance in dances/ has anyone jump between figures ${bad.map(([f, j]) => `${f} ${j.toFixed(2)} m`).join(', ')}`);
}

// Lines the simulator couldn't read before (December 2026): cues, named moves, and wordings.
{
  const one = text => Contra.parseDance(`A1\n(8) ${text}`).parts[0].calls[0];
  const zero = text => Contra.parseDance(`A1\n(8) neighbors swing\n(0) ${text}`).parts[0].calls[1];
  check(['look away from partner to form minor set with shadow and first neighbor ⁋', 'larks find new larks', '1s take free hands', 'larks drop out at home', 'return to neighbors', 'INSIDE FOURSOME:'].every(t => zero(t).fig === 'cue'),
    'cue lines of no beats (look away…, find…, take hands, drop out, return to…, a heading) are read as cues');
  const rt = one('neighbors rang tang right');
  check(rt.subs && rt.subs.length === 2 && rt.subs[0].beats === 6 && /neighbors allemande right once/.test(rt.subs[0].text) && /larks cross/.test(rt.subs[1].text), 'a rang tang is an allemande once, then the larks cross over');
  const eb = one('eggbeater');
  check(eb.fig === 'allemande' && eb.who === 'larks' && eb.turns === 1.75 && eb.with && eb.with[0].who === 'robins' && eb.with[0].turns === 1.5 && eb.text === 'eggbeater',
    'an eggbeater is larks allemande right 1¾ while robins allemande left 1½ (the card still says eggbeater)');
  const rd = one('revolving door');
  check(rd.subs && rd.subs.map(q => q.beats).join() === '5,3' && /star promenade/.test(rd.subs[0].text), 'a revolving door is a star promenade halfway, then robins allemande right halfway');
  const al = one('neighbors allemande right ½ and a little bit more'), st = one('star left - hands across - 3 places 7/8ths until larks meet in temporary long wavy line');
  check(al.fig === 'allemande' && al.turns === 0.625 && st.fig === 'star' && st.who === 'all' && st.turns === 0.875,
    '"allemande ½ and a little bit more" is 5/8; "3 places 7/8ths until larks meet" is a star of everyone, 7/8 round');
  const tk = one('larks take partners'), ch = one('robins chain courtesy turn ¼ extra to face up & down set'), dr = one('star left 4 places, then robins drop out'), wi = one('circle left 3 places with next neighbor and shadow');
  check(tk.fig === 'giveAndTake' && tk.whom === 'partners' && ch.fig === 'chain' && dr.fig === 'star' && dr.who === 'all' && wi.fig === 'circle',
    'larks take partners; a chain with its courtesy turn; a star the robins drop out of; a circle "with next neighbor and shadow"');
  // A made-up dance: lines forward, larks take partners and swing; a cue with the progression mark.
  const take = Contra.compile(Contra.parseDance('Formation: improper\nA1\n(8) neighbors balance & swing\n(4) long lines forward\n(4) larks take partners\nA2\n(8) partners swing\n(8) robins chain\nB1\n(8) star left 3 places\n(0) look away from the star to face new neighbors ⁋\n(8) circle left 3 places\nB2\n(8) partners do si do\n(8) robins chain'), { lines: 1, sets: 3, passes: 2 });
  const k = take.calls.find(q => q.pass === 0 && q.fig === 'giveAndTake'), gap = id => { const p = Contra.poseAt(take, id, k.t1), q = Contra.poseAt(take, id.slice(0, -1) + 'R', k.t1); return Math.hypot(p.x - q.x, p.y - q.y); };
  check(k && take.dancers.filter(d => d.id.endsWith('L')).every(d => gap(d.id) < 0.8) && take.flatCalls.some(q => q.fig === 'star' && /⁋/.test(q.text)) && !take.flatCalls.some(q => q.fig === 'cue'),
    'larks take partners: each robin comes across to their lark; a cue is not danced, and its ⁋ goes with the star before it');
}

// Lost dances (December 2026): dancers who know the dance finish a swing that could go either way on the side
// where the dance carries on.
{
  // A made-up dance: the partner swing starts straight across the set, so either side would do; only one leads on.
  const d = Contra.parseDance('Formation: improper\nA1\n(16) neighbors balance & swing\nA2\n(8) circle left 4 places\n(8) larks allemande left 1½\nB1\n(16) partners balance & swing\nB2\n(8) circle left 3 places\n(8) pass through ⁋');
  const c = Contra.compile(d, { lines: 1, sets: 3, passes: 3 }), raw = Contra.compile(d, { lines: 1, sets: 3, passes: 3, noRescue: true });
  const k = c.swingFlip && c.swingFlip[0];
  check(raw.progression.firstBad >= 0 && c.progression.firstBad < 0 && c.rescuedAt == null && k != null && /^partners swing$/i.test(c.flatCalls[k].text)
    && c.warnings.some(w => w.level === 'info' && /“partners swing” could finish on either side/i.test(w.text)),
    `a swing from straight across finishes on the side where the dance progresses, and the Checks say so (flipped ${c.swingFlip}, as written breaks in time ${raw.progression.firstBad + 1})`);
}

// Progression words inside a move (Ryan, December 2026), in made-up dances. "Petronella turn to the left, to face next
// neighbors" in A1: each dancer goes one place to the left (clockwise), and that is where they meet new neighbors.
{
  const txt = 'Spin the Other Way\n\nFormation: Becket CW\n\nA1\n(4) Balance the ring\n(4) Petronella turn to the left, to face next neighbors\n' +
    '(4) Balance the ring\n(4) Petronella turn to the left\nA2\n(8) Circle left 3/4\n(8) Neighbors swing\nB1\n(8) Robins chain\n(8) Larks allemande left 1 1/2\nB2\n(16) Partners balance and swing';
  const d = Contra.parseDance(txt), calls = d.parts.flatMap(p => p.calls), c = Contra.compile(d, { lines: 1, sets: 3, passes: 3 });
  const right = Contra.compile(Contra.parseDance(txt.replace(/ to the left/g, '')), { lines: 1, sets: 3, passes: 3, noRescue: true });
  check(calls[1].left && !calls[3].text.includes('next') && c.progression.firstBad === -1 && c.rescuedAt == null && c.changeAfter.join() === '1' && right.progression.firstBad >= 0,
    `"petronella turn to the left, to face next neighbors" goes the other way round and moves everyone on right there; to the right it doesn't progress (left ${calls[1].left}, change after ${c.changeAfter}, rescued ${c.rescuedAt}, to the right ${right.progression.firstBad >= 0 ? 'lost' : 'ok'})`);
}
// "Partners promenade across on the left diagonal, to face new neighbors": each couple crosses the set and goes one
// place along to their left, meeting new neighbors there. That way round is clockwise, whatever the label says: a dance
// labelled counter-clockwise whose moves go clockwise is danced the way the moves go, with a note.
{
  const txt = f => `Corner Shop Promenade\n\nFormation: Becket ${f}\n\nA1\n(8) Partners promenade across on the left diagonal, to face new neighbors\n(8) Neighbors do-si-do\n` +
    'A2\n(16) Neighbors balance and swing\nB1\n(8) Circle left 3/4\n(8) Partners swing\nB2\n(8) Robins chain\n(8) Larks allemande left 1 1/2';
  const cw = Contra.parseDance(txt('CW')), ccw = Contra.parseDance(txt('CCW'));
  const c1 = Contra.compile(cw, { lines: 1, sets: 3, passes: 3 }), c2 = Contra.compile(ccw, { lines: 1, sets: 3, passes: 3 });
  check(cw.parts[0].calls[0].diag === 'L' && c1.progression.firstBad === -1 && c1.rescuedAt == null && c1.changeAfter.join() === '0' && !c1.warnings.some(w => /formation says Becket/.test(w.text)),
    `a promenade across on the left diagonal "to face new neighbors" moves couples on to them (diagonal ${cw.parts[0].calls[0].diag}, change after ${c1.changeAfter}, rescued ${c1.rescuedAt})`);
  check(ccw.formation === 'becketCW' && c2.progression.firstBad === -1 && c2.rescuedAt == null && c2.warnings.some(w => /says Becket counter-clockwise, but the dance's moves carry the couples clockwise/.test(w.text)),
    `labelled counter-clockwise, it is danced clockwise, the way its moves go, and the Checks say so (${ccw.formation})`);
  const slide = Contra.parseDance(txt('CCW').replace('(8) Larks allemande left 1 1/2', '(8) Larks allemande left 1 1/2, then slide left'));
  Contra.compile(slide, { lines: 1, sets: 3, passes: 3 });
  check(slide.formation === 'becketCCW', `when a move names the way round ("slide left"), the label is kept (${slide.formation})`);
}

// "Robins roll away partners, right to left, to a new lark" (made up, after Winter Slide): each robin stays and rolls
// her lark across in front of her and on, so a new lark comes to her side; it progresses. A plain roll away (a swap)
// here just undoes the one before, and the dance stays home.
{
  const txt = 'Rolling Along\n\nFormation: Becket CW\n\nA1\n(8) Circle left 3/4\n(8) Neighbors swing\nA2\n(8) Robins chain\n(8) Larks allemande left 1 1/2\n' +
    'B1\n(16) Partners balance and swing\nB2\n(4) Long lines forward\n(4) Larks roll away partners with a half sashay\n(4) Long lines back\n(4) Robins roll away partners, right to left, to a new lark';
  const d = Contra.parseDance(txt), last = d.parts[3].calls[3], c = Contra.compile(d, { lines: 1, sets: 3, passes: 3 });
  const plain = Contra.compile(Contra.parseDance(txt.replace(', to a new lark', '')), { lines: 1, sets: 3, passes: 3 });
  check(last.fig === 'rollAway' && last.onward && last.roller === 'robins' && c.progression.firstBad === -1 && c.rescuedAt == null && plain.progression.firstBad >= 0,
    `"robins roll away partners … to a new lark" rolls each lark on to the next robin, and the dance progresses; without those words it doesn't (onward ${last.onward}, plain ${plain.progression.firstBad >= 0 ? 'lost' : 'ok'})`);
}

// "Butterfly whirl (slide left to new neighbors)" (made up, after Whirl-A-Way): the slide in brackets is danced at the
// same time as the whirl, and the whirl ends facing into the set with the lark on the left (here, from long lines,
// once round). It progresses; without the slide it doesn't.
{
  const txt = 'Whirl Along\n\nFormation: Becket CW\n\nA1\n(8) Circle left 3/4\n(8) Neighbors swing\nA2\n(8) Robins chain\n(8) Larks allemande left 1 1/2\n' +
    'B1\n(16) Partners balance and swing\nB2\n(8) Long lines forward and back\n(4) Butterfly whirl (slide left to new neighbors)\n(4) Neighbors balance';
  const d = Contra.parseDance(txt), k = d.parts[3].calls[1], c = Contra.compile(d, { lines: 1, sets: 3, passes: 3 });
  const plain = Contra.compile(Contra.parseDance(txt.replace(' (slide left to new neighbors)', '')), { lines: 1, sets: 3, passes: 3 });
  check(k.fig === 'butterflyWhirl' && k.with && k.with[0].fig === 'shift' && c.progression.firstBad === -1 && c.rescuedAt == null && plain.progression.firstBad >= 0,
    `a slide in brackets is danced with the whirl, and the dance progresses; without it, it doesn't (with ${k.with && k.with[0].fig}, plain ${plain.progression.firstBad >= 0 ? 'lost' : 'ok'})`);
}

// Nobody walks between two dancers holding hands (Ryan: their hands can't pass through anyone), except under an arch.
// Made-up dances: neighbors promenading across an improper set, partners promenading across with the hands-fours close,
// neighbors who face across meeting in the middle and turning as a couple, a line going down the hall bending into a
// ring, and larks and robins allemanding at once; and every dance in dances/.
{
  const ARCH = /\barch|\bdive\b|thread the needle|\bunder\b/i;
  const walksThrough = c => {
    const ids = c.dancers.map(d => d.id), side = (a, b, p) => (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
    const along = (a, b, p) => ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / ((b.x - a.x) ** 2 + (b.y - a.y) ** 2);
    for (const k of c.calls) for (const h of k.holds || []) {
      if (h.b == null) continue;
      for (let t = h.t0; t < h.t1 - 1e-9; t += 0.05) {
        const now = c.calls.find(q => q.t0 <= t && q.t1 > t);
        if (now && (['archDive', 'ripSnort', 'oyster'].includes(now.fig) || ARCH.test(now.text))) continue;
        const t2 = Math.min(h.t1, t + 0.05), A = Contra.poseAt(c, h.a, t), B = Contra.poseAt(c, h.b, t), A2 = Contra.poseAt(c, h.a, t2), B2 = Contra.poseAt(c, h.b, t2);
        if (Math.hypot(B.x - A.x, B.y - A.y) < 0.05) continue;
        for (const x of ids) {
          if (x === h.a || x === h.b) continue;
          const P = Contra.poseAt(c, x, t), P2 = Contra.poseAt(c, x, t2), u1 = along(A, B, P), u2 = along(A2, B2, P2);
          if (side(A, B, P) * side(A2, B2, P2) < 0 && u1 > 0.05 && u1 < 0.95 && u2 > 0.05 && u2 < 0.95) return `${x} between ${h.a} and ${h.b} (${h.fig}) in ${k.part} "${k.text}" at beat ${t.toFixed(1)}`;
        }
      }
    }
    return null;
  };
  const tail = 'B1\n(16) Partners balance and swing\nB2\n(8) Circle left 3/4\n(8) Pass through to new neighbors';
  const made = [
    'Hand in Hand Across\n\nFormation: improper\n\nA1\n(8) Neighbors balance and swing\n(8) Robins chain\nA2\n(8) Neighbors promenade across the set\n(8) Partners do-si-do\n' + tail,
    'Hand in Hand Again\n\nFormation: improper\n\nA1\n(8) Neighbors balance and swing\n(8) Long lines forward and back\nA2\n(8) Partners promenade across the set\n(8) Robins chain\n' + tail,
    'Meet in the Middle\n\nFormation: improper\n\nA1\n(8) Neighbors balance and swing\n(8) Circle left 3/4\nA2\n(8) Partners swing, face across\n(8) Neighbors promenade\n' +
      'B1\n(8) Circle left 3/4\n(8) Neighbors do-si-do\nB2\n(8) Partners balance and swing\n(8) Pass through to new neighbors',
    'Ring at the Bottom\n\nFormation: improper\n\nA1\n(8) Neighbors balance and swing\n(8) Down the hall and bend into a ring\nA2\n(4) Balance the ring\n(4) Circle left 1/2\n(8) Neighbors swing\n' +
      'B1\n(16) Partners balance and swing\nB2\n(8) Circle left 3/4\n(8) Pass through to new neighbors',
    'Two at Once\n\nFormation: improper\n\nA1\n(8) Neighbors balance and swing\n(8) Long lines forward and back\nA2\n(8) Larks allemande left 1 1/2 || Robins allemande right 1 1/2\n(8) Partners swing\n' +
      'B1\n(8) Circle left 3/4\n(8) Neighbors do-si-do\nB2\n(8) Robins chain\n(8) Pass through to new neighbors',
  ];
  const dir = path.join(__dirname, '..', 'dances');
  const all = [...made, ...fs.readdirSync(dir).filter(f => f.endsWith('.txt')).map(f => fs.readFileSync(path.join(dir, f), 'utf8'))];
  const bad = all.map(t => [t.split('\n')[0], walksThrough(Contra.compile(Contra.parseDance(t), { lines: 1, sets: 3, passes: 3 }))]).filter(([, w]) => w);
  check(!bad.length, `nobody walks between two dancers holding hands (${all.length} dances${bad.length ? ': ' + bad.map(([n, w]) => `${n}: ${w}`).join('; ') : ''})`);
}

// Hey "until partners meet the second time" (made up): passing on an end loop is one meeting, not two, so partners
// meet the second time back on the side where the lark began the hey (Laura's 3/4 Century).
{
  const t = 'Second Meeting\n\nFormation: improper\n\nA1\n(16) Neighbors balance and swing\nA2\n(12) Larks start a hey - lefts in center, rights on ends - until partners meet the second time\n(4) Partners do-si-do\n' +
    'B1\n(16) Partners balance and swing\nB2\n(8) Circle left 3/4\n(8) Pass through to new neighbors';
  const c = Contra.compile(Contra.parseDance(t), { lines: 1, sets: 3, passes: 2, noRescue: true });
  const k = c.calls.find(q => q.pass === 0 && /until partners meet/.test(q.text)), L0 = Contra.poseAt(c, '0.1L', k.t0 + 0.01), L1 = Contra.poseAt(c, '0.1L', k.t1 - 0.01), R1 = Contra.poseAt(c, '0.1R', k.t1 - 0.01);
  check(k.until && Math.hypot(L1.x - R1.x, L1.y - R1.y) < 1.1 && Math.sign(L1.x) === Math.sign(L0.x), `hey until partners meet the second time: they meet on the lark's starting side (lark ${L1.x.toFixed(2)},${L1.y.toFixed(2)}, robin ${R1.x.toFixed(2)},${R1.y.toFixed(2)})`);
}

// A wave of larks down the middle (made up): "to a long wavy line of larks" is one role's wave in the middle, not long
// waves on the sides; out of a left allemande each keeps the left hand joined; a bare "balance" balances that wave; and
// a mark in A1 followed by "larks look for new larks" is where the neighbors change.
{
  const t = 'Larks in the Middle\n\nFormation: improper\n\nA1\n(16) Neighbors balance and swing ⁋\nA2\n(0) Larks look for new larks\n(8) Larks allemande left 3/4 to a long wavy line of larks\n(8) Balance\n' +
    'B1\n(16) Partners balance and swing\nB2\n(8) Circle left 3/4\n(8) Pass through to new neighbors';
  const c = Contra.compile(Contra.parseDance(t), { lines: 1, sets: 3, passes: 2, noRescue: true });
  const al = c.calls.findIndex(q => q.pass === 0 && /allemande/.test(q.text)), k = c.calls[al];
  check(k.centerEnd === 'larks' && !k.form, `"to a long wavy line of larks" is a wave of larks down the middle (${JSON.stringify(k.form || k.centerEnd)})`);
  check(c.calls[al + 1].fig === 'balanceWave', `a bare balance after it balances the wave (${c.calls[al + 1].fig})`);
  check(JSON.stringify(c.changeAfter) === '[1]', `A1 mark then "larks look for new larks": neighbors change after the A1 swing (${JSON.stringify(c.changeAfter)})`);
  const larks = c.dancers.filter(d => d.role === 'lark').map(d => ({ id: d.id, p: Contra.poseAt(c, d.id, k.t1 - 0.01) })).filter(q => Math.abs(q.p.x) < 0.1).sort((a, b) => a.p.y - b.p.y);
  const pairs = []; for (let i = 0; i + 1 < larks.length; i++) if (larks[i + 1].p.y - larks[i].p.y < 1.2) { pairs.push([larks[i], larks[i + 1]]); i++; }
  check(pairs.length > 0 && pairs.every(([lo, hi]) => Math.cos(lo.p.a) > 0.9 && Math.cos(hi.p.a) < -0.9), `out of the left allemande, the lower lark faces right and the upper left, left hands joined (${pairs.map(([a, b]) => `${a.id} ${Math.round(a.p.a * 57.3)}°/${b.id} ${Math.round(b.p.a * 57.3)}°`).join(', ')})`);
}

// The ones' moves of an old-style proper dance (made up, after The Caller's Box's glossary): down the outside behind
// the twos and back, the ones alone turning, leading down the center on their own sides and back, casting off from the
// middle, contra corners in a duple minor (one corner in the next hands-four), and the closing partner swing finishing
// across the set, as the dance began.
{
  const t = 'Outside Lanes\n\nFormation: Duple Minor - Proper\n\nA1\n(6) Ones go down the outside\n(2) Ones turn alone\n(8) Ones go up the outside\nA2\n(6) Ones down the center and turn alone\n(8) Ones up the center, cast off ⁋\n' +
    'B1\n(16) Ones turn contra corners\nB2\n(4) Partners balance\n(12) Partners swing';
  const c = Contra.compile(Contra.parseDance(t), { lines: 1, sets: 3, passes: 2, noRescue: true }), at = (id, tt) => Contra.poseAt(c, id, tt);
  const k = re => c.calls.find(q => q.pass === 0 && re.test(q.text)), down = k(/down the outside/), turn = k(/^Ones turn alone/), up = k(/up the outside/);
  const L0 = at('0.3L', down.t0 + 0.01), Lb = at('0.3L', down.t1 - 0.01), T0 = at('0.4L', down.t0 + 0.01), Tb = at('0.4L', down.t1 - 0.01);
  check(down.fig === 'outside' && Math.abs(Lb.y - (L0.y - 2)) < 0.15 && Math.abs(Lb.x) > Math.abs(T0.x) + 0.3 && Math.abs(Tb.x) < Math.abs(T0.x) - 0.2 && Math.abs(Tb.y - T0.y) < 0.05,
    `ones go down the outside: two places down, outside the twos, who step in to make room (lark ${L0.y.toFixed(2)} → ${Lb.y.toFixed(2)}, x ${Lb.x.toFixed(2)})`);
  const twoTurn = Math.abs(at('0.4L', turn.t1 - 0.01).a - at('0.4L', turn.t0 + 0.01).a), oneTurn = Math.abs(at('0.3L', turn.t1 - 0.01).a - at('0.3L', turn.t0 + 0.01).a);
  check(oneTurn > 2.5 && twoTurn < 0.3, `"ones turn alone" turns only the ones (ones ${Math.round(oneTurn * 57.3)}°, twos ${Math.round(twoTurn * 57.3)}°)`);
  const Lu = at('0.3L', up.t1 - 0.01);
  check(Math.hypot(Lu.x - L0.x, Lu.y - L0.y) < 0.2, `and up the outside brings them back to place (${Lu.x.toFixed(2)},${Lu.y.toFixed(2)})`);
  const ld = k(/down the center/), lu = k(/lead up/), cast = k(/cast off/);
  const side = [ld, lu].every(q => [0.1, 0.5, 0.9].every(f => at('0.3L', q.t0 + f * q.beats).x < -0.1 && at('0.3R', q.t0 + f * q.beats).x > 0.1));
  check(ld.fig === 'leadDown' && lu && side, `leading down and back up the center, each stays on their own side (proper: lark on the left)`);
  const Lc = at('0.3L', cast.t1 - 0.01), Rc = at('0.3R', cast.t1 - 0.01), Tc = at('0.4L', cast.t1 - 0.01);
  check(cast.fig === 'castOff' && Math.abs(Lc.y - (L0.y - 1)) < 0.2 && Lc.x < -0.45 && Rc.x > 0.45 && Math.abs(Tc.y - L0.y) < 0.2,
    `cast off from the middle: the ones end a place down on their own sides, the twos in their places (lark ${Lc.x.toFixed(2)},${Lc.y.toFixed(2)}; two ${Tc.y.toFixed(2)})`);
  const cc = k(/contra corners/), fours = new Map(cc.fours.flatMap((f, i) => f.map(id => [id, i])));
  const turnsWith = id => [...new Set(cc.holds.filter(h => h.a === id || h.b === id).map(h => (h.a === id ? h.b : h.a)))];
  const others = turnsWith('0.3L').filter(o => fours.get(o) !== fours.get('0.3L'));
  check(!c.warnings.some(w => /needs both corners/.test(w.text)) && turnsWith('0.3L').length === 3 && others.length >= 1,
    `contra corners in a duple minor: partner and both corners, one from another hands-four (${turnsWith('0.3L').join(', ')})`);
  // (Nicole: like a hey of a different shape, the ones never stop; each corner is home again after.)
  const pace = id => { const v = []; for (let t = cc.t0 + 1; t <= cc.t1 - 1.2; t += 0.25) { const p = at(id, t - 0.1), q = at(id, t + 0.1); v.push(Math.hypot(q.x - p.x, q.y - p.y) / 0.2); } return [Math.min(...v), Math.max(...v)]; };
  const paces = ['0.1L', '0.1R', '0.3L', '0.3R'].map(pace), home = ['0.4L', '0.4R'].map(id => { const p = at(id, cc.t0), q = at(id, cc.t1 - 0.01); return Math.hypot(p.x - q.x, p.y - q.y); });
  check(paces.every(([a, b]) => a > 0.4 && b < 0.65) && home.every(d => d < 0.1), `contra corners is an even walk, never stopping (${paces.map(p => p.map(x => x.toFixed(2)).join('-')).join(', ')} m a beat), and the corners end at home`);
  const sw = k(/Partners swing/), Ls = at('0.3L', sw.t1 - 0.01), Rs = at('0.3R', sw.t1 - 0.01);
  check(Ls.x < -0.45 && Rs.x > 0.45 && Math.abs(Ls.y - Rs.y) < 0.15, `the closing partner swing of a proper dance finishes across the set, lark on the left (${Ls.x.toFixed(2)},${Ls.y.toFixed(2)} / ${Rs.x.toFixed(2)},${Rs.y.toFixed(2)})`);
  check(c.progression.firstBad === -1, `and the dance progresses (first off: ${c.progression.firstBad})`);
  // (Nicole, Chorus Jig: the partner balance and swing after the ones' contra corners are the ones'; the twos stand.)
  const b2 = c.calls.filter(q => q.pass === 0 && q.part === 'B2'), still = id => [0.25, 0.5, 0.75, 1].every(f => {
    const p = at(id, b2[0].t0 + f * (b2[b2.length - 1].t1 - b2[0].t0)), q = at(id, b2[0].t0); return Math.hypot(p.x - q.x, p.y - q.y) < 0.1; });
  check(['0.4L', '0.4R'].every(still) && !['0.3L', '0.3R'].every(still), 'after the ones\' contra corners, "partners balance" and "partners swing" are danced by the ones; the twos stand');
}

// A hand cast (made up; The Caller's Box: Jefferson's Remorse calls its cast a gate): the ones lead up only as far as the
// twos, a line of four facing up, and the twos gate them round, three quarters, into the place below.
{
  const t = 'Gate Below\n\nFormation: improper\n\nA1\n(8) Circle left 4 places\n(8) Circle right 4 places\nA2\n(8) Star left 4 places\n(8) Star right 4 places\n' +
    'B1\n(4) Ones down the center and turn alone\n(4) Ones up the center\n(8) Twos gate ones to face into the set\nB2\n(16) Ones swing in the middle, end facing down ⁋';
  const c = Contra.compile(Contra.parseDance(t), { lines: 1, sets: 3, passes: 2, noRescue: true });
  const g = c.calls.find(q => q.pass === 0 && q.fig === 'gate'), O = Contra.poseAt(c, '0.3L', g.t1 - 0.01), T = Contra.poseAt(c, '0.4R', g.t1 - 0.01);
  check(O.y < T.y - 0.8 && Math.abs(O.x - T.x) < 0.2 && c.progression.firstBad === -1, `twos gate the ones below them, a place apart on the side (one ${O.x.toFixed(2)},${O.y.toFixed(2)}; two ${T.x.toFixed(2)},${T.y.toFixed(2)}), and it progresses`);
}

// The cast in a contra after leading up the center (Nicole, Chorus Jig): from a line of four facing up, each one turns with the two
// beside them, walking forward while the two backs up, and they finish facing in, the ones a place down. Near hands (the ones'
// palms down on the twos'), a cozy hold, or on their own.
{
  const jig = (cast, form = 'Proper', b2 = '(16) Ones balance and swing, end facing up') => Contra.compile(Contra.parseDance(`Chorus Jig\n\nFormation: Duple Minor - ${form}\n\nA1\n(8) Ones down the outside\n(8) Ones up the outside\nA2\n(8) Ones down the center\n(4) Ones up the center\n(4) ${cast}\nB1\n(16) Contra corners\nB2\n${b2}`), { lines: 1, sets: 3, passes: 1, noRescue: true });
  const castOf = c => c.calls.find(q => q.fig === 'castOff'), at = (c, id, t) => Contra.poseAt(c, id, t), mine = k => k.holds.filter(h => /^0\.[34]/.test(h.a));
  const c = jig('Ones cast off'), k = castOf(c), I = ['0.4L', '0.3L', '0.3R', '0.4R'].map(id => at(c, id, k.t0)), O = ['0.4L', '0.3L', '0.3R', '0.4R'].map(id => at(c, id, k.t1 - 0.01));
  check(I.every((p, i) => (!i || p.x > I[i - 1].x + 0.3) && Math.abs(p.y - I[0].y) < 0.3), `the ones come up between the twos, a line of four, before they cast (${I.map(p => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ')})`);
  check(O[0].y - O[1].y > 0.5 && O[3].y - O[2].y > 0.5 && O.every((p, i) => Math.cos(p.a) * (i < 2 ? 1 : -1) > 0.8), 'and finish facing in, the ones below the twos');
  const steps = Contra.describe(c, '0.3L', k.t0 + 2), two = Contra.describe(c, '0.4L', k.t0 + 2), said = h => [h.R, h.L].join(' ');
  check(mine(k).length === 2 && mine(k).every(h => h.over && /3/.test(h.a) && /4/.test(h.b)) && /palm down/.test(said(steps)) && /palm up/.test(said(two)), `each one's near hand rests on the two's, palm down on palm up (${steps.L}; ${two.R})`);
  // The twos make room (Nicole): a step in while the ones are down the outside, a step back while they're down the middle, and home after.
  const wide = t => Math.abs(at(c, '0.4L', t).x - (at(c, '0.4L', t).x + at(c, '0.4R', t).x) / 2), home = wide(0);
  check([4, 8, 12].every(t => wide(t) < home - 0.2) && Math.abs(wide(15.99) - home) < 0.05 && [19, 22, 25].every(t => wide(t) > home + 0.2), `the twos step in, stay in till the ones are back up the outside, and step back for the middle (${[0, 8, 16, 22].map(t => wide(t).toFixed(2)).join(', ')})`);
  const own = jig('Ones cast off on their own'), up = own.calls.find(q => /up the center/.test(q.text)), mid2 = up.holds.find(h => h.a === '0.3L' || h.b === '0.3L');
  check(Math.abs(Math.abs(at(own, '0.4L', up.t1 - 0.01).x - at(own, '0.4R', up.t1 - 0.01).x) / 2 - home) < 0.05, 'and are home again before a cast without hands');
  check((mid2.a === '0.3L' ? mid2.ah : mid2.bh) === 'R', 'coming back up the center, the ones have changed to the other near hands');
  // (Nicole: the ones turn in toward each other at the bottom, before they come back up the middle.)
  const down2 = c.calls.find(q => /down the center/.test(q.text)), spin = id => at(c, id, down2.t1 - 0.01).a - at(c, id, down2.t1 - 3).a, left = at(c, '0.3L', down2.t1).x < at(c, '0.3R', down2.t1).x ? ['0.3L', '0.3R'] : ['0.3R', '0.3L'];
  check(spin(left[0]) > 2.8 && spin(left[1]) < -2.8, `at the bottom of the center the ones turn in toward each other (${left.map(id => spin(id).toFixed(1)).join(', ')})`);
  const cozy = castOf(jig('Ones cast off in cozy hold')), alone = castOf(jig('Ones cast off on their own'));
  check(mine(cozy).length === 4 && mine(cozy).every(h => h.bh === 'back'), 'in a cozy hold, near arms go round each other');
  check(mine(alone).length === 0, 'on their own, nobody holds hands');
  const eng = castOf(jig('1s cast off', 'Proper', '(16) Circle left')), asked = castOf(jig('1s cast off with a hand hold', 'Proper', '(16) Circle left'));
  check(!eng.fromLine && asked.fromLine, 'an English dance keeps its own cast, unless it names a hold');
}

// Who's who, step by step, and the move checks (Nicole, December 2026). In 111, lark 2 box the gnats with robin 1.
{
  const fresh = file => Contra.compile(Contra.parseDance(fs.readFileSync(path.join(__dirname, '..', 'dances', file), 'utf8')), { lines: 1, sets: 3, passes: 2 });
  const c = fresh('111.txt'), r = Contra.relations(c, '0.2L', 30);
  check(r.partner === '0.2R' && r.neighbors.length === 1 && r.neighbors[0].n === 1 && r.neighbors[0].id === '0.1R', `who's who: lark 2's partner is robin 2 and 1st neighbor robin 1 (${r.partner}, ${r.neighbors.map(n => n.id)})`);
  const d = Contra.describe(c, '0.2L', 30);
  check(d.fig === 'boxTheGnat' && /robin 1.*right hand/.test(d.R) && d.L === 'free' && d.steps.length >= 2 && d.steps.every(s => s.t1 > s.t0),
    `step by step: in the box the gnat, lark 2's right hand holds robin 1's right, the left is free, in ${d.steps.length} steps (${d.R}; ${d.L})`);
  const sw = Contra.describe(c, '0.2L', 40);
  check(sw.fig === 'swing' && /back/.test(sw.R) && /right hand/.test(sw.L) && sw.on.some(o => /robin 2.*left hand on your right shoulder/.test(o)), `step by step: in the swing, the lark's right hand is on the robin's back, the left holds the robin's right, and the robin's left is on the lark's shoulder (${sw.R}; ${sw.L})`);
  // Every test dance: nobody's hand does two jobs, hands as each move is danced, the right people, nobody runs or spins.
  for (const f of fs.readdirSync(path.join(__dirname, '..', 'dances')).filter(f => f.endsWith('.txt'))) {
    const w = Contra.compile(Contra.parseDance(fs.readFileSync(path.join(__dirname, '..', 'dances', f), 'utf8')), { lines: 1, sets: 3, passes: 4 }).warnings.filter(w => w.logic && w.level === 'warn');
    check(!w.length, `${f}: the moves make sense${w.length ? ` (${w.length}: ${w[0].text})` : ''}`);
  }
  // And the checks catch what they should: a hand given a second job, hands held in a do-si-do, the wrong hand.
  const c2 = fresh('111.txt'), bal = c2.calls.find(q => q.pass === 0 && /Partner balance/.test(q.text));
  bal.holds.push({ fig: 'balance', a: '0.2L', ah: 'R', b: '0.1R', bh: 'L', t0: bal.t0, t1: bal.t1 });
  check(Contra.moveChecks(c2).some(w => w.kind === 'clash' && /lark 2’s right hand/.test(w.text)), 'the checks catch a right hand holding two people at once');
  const al = c2.calls.find(q => q.pass === 0 && /allemande left/.test(q.text));
  for (const h of al.holds) if (!h.center) { h.ah = 'R'; h.bh = 'R'; }
  check(Contra.moveChecks(c2).some(w => w.kind === 'hands' && w.where.includes('allemande left')), 'the checks catch an allemande left danced by right hands');
  const c3 = fresh('3-33-33.txt'), ds = c3.calls.find(q => q.pass === 0 && q.fig === 'dosido'), [a, b] = ds.together[0];
  ds.holds.push({ fig: 'dosido', a, ah: 'R', b, bh: 'R', t0: ds.t0, t1: ds.t1 });
  check(Contra.moveChecks(c3).some(w => w.kind === 'nohands'), 'the checks catch hands held in a do-si-do');
  check(Contra.review(fs.readFileSync(path.join(__dirname, '..', 'dances', '111.txt'), 'utf8')).logic === undefined, 'Check many dances reports move problems (none in 111)');
}

// The formation a dance meets new neighbors in (Nicole): Becket in the Kitchen lines up Becket but progresses improper.
{
  const pf = f => Contra.progressesIn(Contra.compile(Contra.parseDance(fs.readFileSync(path.join(__dirname, '..', 'dances', f), 'utf8')), { lines: 1, sets: 3, passes: 3 }));
  const got = ['111.txt', 'butter.txt', 'becket-in-the-kitchen.txt'].map(pf);
  check(got.join() === 'improper,Becket,improper', `progresses in: 111 improper, Butter Becket, Becket in the Kitchen improper (${got.join(', ')})`);
}

// A card laid out the way some choreographers write them (Nicole, December 2026), in a made-up dance: an all-caps title,
// "A duple improper contra by …" on its own line, indented parts with the count after each move, a part running onto
// a second line, "x 1.5", "~", "(with same Neighbors)" before a move, * marks and a Notes section.
{
  const card = 'THE WHISK AND BOWL\n     A duple improper contra by Nobody In Particular\n\n          A1:  N allem R x 1.5 (8), W 1/2 chain across (8)\n\n' +
    '          A2: Star L (hands across) x ~3/4 (8), N do si do* (8)\n\n          B1:  Bal and Sw Partner (face across)** (16)\n\n' +
    '          B2: 1/2 Prom (8), (with same Neighbors) Cir L 3/4 (6), pass thru (to meet new\n                 N\'s) (2)\n\n' +
    'Notes: *A made-up note, with (brackets) and a colon: here.\n**Another made-up note.';
  const txt = Contra.fromCard(card), d = Contra.parseDance(txt), calls = d.parts.flatMap(p => p.calls), beats = d.parts.map(p => p.calls.map(k => k.beats).join('+')).join(' | ');
  check(d.title === 'The Whisk and Bowl' && d.author === 'Nobody In Particular' && /improper/.test(d.formation), `an all-caps title and "A duple improper contra by …" give the title, author and formation (${d.title} / ${d.author} / ${d.formation})`);
  check(calls.every(k => k.fig) && beats === '8+8 | 8+8 | 16 | 8+6+2' && d.parts.length === 4, `counts after each move, a part on two lines and the notes are read (${beats})`);
  check(calls[0].fig === 'allemande' && calls[0].hand === 'R' && calls[1].fig === 'chain' && calls[1].who === 'robins' && calls[3].fig === 'dosido' && calls[5].fig === 'promenade',
    `"N allem R x 1.5", "W 1/2 chain", "N do si do*", "1/2 Prom" are read (${calls.map(k => k.fig).join(', ')})`);
  const c = Contra.compile(d, { lines: 1, sets: 3, passes: 3 });
  check(c.progression.firstBad === -1, 'the made-up card progresses');
  // In the robins chain the lark who stays faces the robin coming toward him, then stands beside her for the courtesy turn.
  const ch = c.calls.find(k => k.fig === 'chain' && k.pass === 0), len = ch.t1 - ch.t0, lark = (ch.together || []).flat().find(id => id.endsWith('L'));
  const robinAt = t => c.dancers.filter(q => q.id.endsWith('R')).map(q => q.id).sort((a, b) => { const p = Contra.poseAt(c, lark, t);
    const da = Contra.poseAt(c, a, t), db = Contra.poseAt(c, b, t); return Math.hypot(da.x - p.x, da.y - p.y) - Math.hypot(db.x - p.x, db.y - p.y); })[0];
  const comer = robinAt(ch.t0 + len / 2), wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
  const faceOff = t => { const p = Contra.poseAt(c, lark, t), q = Contra.poseAt(c, comer, t); return Math.abs(wrapA(Math.atan2(q.y - p.y, q.x - p.x) - p.a)) * 180 / Math.PI; };
  const sideBy = Math.abs(wrapA(Contra.poseAt(c, lark, ch.t0 + len / 2).a - Contra.poseAt(c, comer, ch.t0 + len / 2).a)) * 180 / Math.PI;
  check(faceOff(ch.t0 + len * 0.15) < 50 && faceOff(ch.t0 + len * 0.25) < 50 && sideBy < 20,
    `in a chain the one who stays faces the dancer coming toward them, then turns to stand beside them (off by ${faceOff(ch.t0 + len * 0.15).toFixed(0)}° and ${faceOff(ch.t0 + len * 0.25).toFixed(0)}°, then ${sideBy.toFixed(0)}° apart)`);
  // A promenade with dancers who start on opposite sides of the set gets a caution (some copies of a dance say
  // "neighbor promenade" where they mean partners); with partners side by side it doesn't.
  const across = w => w.filter(x => x.kind === 'across');
  const nd = Contra.parseDance(txt.replace('(8) 1/2 promenade', '(8) Neighbor 1/2 promenade'));
  const nw = across(Contra.compile(nd, { lines: 1, sets: 3, passes: 3 }).warnings);
  check(!across(c.warnings).length && nw.length === 1 && nw[0].level === 'warn', `a promenade starting across the set is a caution (${nw.map(x => x.text).join(' ') || 'none'})`);
}

// A made-up Sicilian circle (Nicole's Attleboro Reel notes, December 2026): "as couples do si do" is its own move
// (partners side by side, hands joined, do-si-do round the other couple), long lines are the two rings going in toward
// each other and back, and an arch and dive gets its proper 8 beats.
{
  const d = Contra.parseDance('Made Up Ring\n\nFormation: Sicilian circle\n\nA1\n(8) Neighbors do si do\n(8) As couples do si do\nA2\n(8) Star right 4 places\n(8) Star left 4 places\n' +
    'B1\n(8) Circle left 4 places\n(8) Circle right 4 places\nB2\n(8) Long lines forward and back\n(8) Ones arch, twos dive ⁋');
  const calls = d.parts.flatMap(p => p.calls), cd = calls[1];
  check(cd.fig === 'coupleDosido' && cd.who === 'partners', `"as couples do si do" is the couples do-si-do, with partners (${cd.fig}, ${cd.who})`);
  const c = Contra.compile(d, { lines: 1, sets: 6, passes: 3 }), k = c.calls.find(q => q.fig === 'coupleDosido' && q.pass === 0), ll = c.calls.find(q => q.fig === 'longLines' && q.pass === 0);
  check(c.progression.firstBad === -1 && !c.warnings.some(w => w.level === 'bad') && !c.warnings.some(w => /doesn't say who/.test(w.text)), 'the made-up Sicilian circle progresses, with no problems');
  const P = (id, t) => Contra.poseAt(c, id, t), gap = (t, a, b) => Math.hypot(P(a, t).x - P(b, t).x, P(a, t).y - P(b, t).y);
  const ts = [0.25, 0.5, 0.75].map(f => k.t0 + f * (k.t1 - k.t0)), wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
  const close = ts.every(t => gap(t, '0.1L', '0.1R') < 0.95), same = ts.every(t => Math.abs(wrapA(P('0.1L', t).a - P('0.1R', t).a)) < 0.2);
  const back = gap(ts[1], '0.1L', '0.2R') > 0.3 && gap(ts[1], '0.1R', '0.2L') > 0.3;
  check(close && same && back, `in the couples do-si-do partners stay side by side facing the same way, and the couples pass clear`);
  // Long lines: inner ring out and back in, outer ring in and back out (radius from the circle's middle).
  const rad = (id, t) => Math.hypot(P(id, t).x, P(id, t).y), m = (ll.t0 + ll.t1) / 2;
  const r0 = ['0.1L', '0.1R'].map(id => rad(id, ll.t0)), r1 = ['0.1L', '0.1R'].map(id => rad(id, m)), inner = r0[0] < r0[1] ? 0 : 1, outer = 1 - inner;
  // (Ryan: hands held all the way round the inner ring and all the way round the outer ring, two circles of hands.)
  const ringOf = id => rad(id, ll.t0) < (r0[0] + r0[1]) / 2, live = ll.holds.filter(h => h.b != null && h.t0 <= m && h.t1 >= m);
  const twoEach = c.dancers.every(d => live.filter(h => h.a === d.id || h.b === d.id).length === 2), sameRing = live.every(h => ringOf(h.a) === ringOf(h.b));
  check(twoEach && sameRing, `in long lines everyone holds hands with the two beside them in their own ring (${live.length} holds for ${c.dancers.length} dancers)`);
  check(r1[inner] > r0[inner] + 0.1 && r1[outer] < r0[outer] - 0.1, `long lines in a Sicilian circle: the inner ring goes out and the outer ring comes in (${r0.map(x => x.toFixed(2))} → ${r1.map(x => x.toFixed(2))})`);
}

// Nicole's notes, step 4 (December 2026), with made-up dances.
// A zipper written out as its four pull-bys, the way some cards share it: the left pull-bys across the set and the
// right ones on the diagonal with your own role, two changes of neighbors each time through (a double progression),
// each checked where it happens.
{
  const d = Contra.parseDance('Formation: Becket\nA1\n(8) circle left 4 places\n(8) neighbors swing\nA2\n(8) long lines forward & back\n(8) partners swing\nB1\n(8) circle left 4 places\n(8) right and left through\n' +
    'B2\n(4) pull by left across the set\n(4) pull by right diagonal\n(4) pull by left diagonal\n(4) pull by right diagonal - look for new robins');
  const z = d.parts[3].calls;
  check(z.every(k => k.zipped && k.fig === 'pullBy') && z.every((k, n) => k.hand === (n % 2 ? 'R' : 'L')) && z.filter((k, n) => n % 2).every(k => k.diag === 'R' && k.sameRole),
    'a zipper written out as pull-bys reads as one: left across the set, right on the right diagonal with your own role');
  const ok = [4, 6].map(sets => Contra.compile(d, { lines: 1, sets, passes: 3 })).map(c => c.progression.firstBad === -1 && c.progression.expected === 2 && !c.warnings.some(w => w.level !== 'info'));
  check(ok.every(Boolean), `and it progresses two places each time through, everyone in place, with no notes (4 and 6 couples: ${ok})`);
}
// An allemande "to a short wave", then "balance the wave": the turning hands stay joined into the wave.
{
  const c = Contra.compile(Contra.parseDance('Formation: Becket\nA1\n(4) Robins allemande left 1 to a short wave\n(4) Balance the wave\n(8) Partners swing\nA2\n(8) Circle left 3 places\n(8) Neighbors swing\n' +
    'B1\n(8) Robins chain\n(8) Long lines forward and back\nB2\n(8) Partners promenade across\n(8) Circle left 3 places ⁋'), { lines: 1, sets: 4, passes: 1 });
  const [al, bw] = c.calls.filter(k => k.t0 < 8), pair = h => h.b != null && h.ah === 'L' && h.bh === 'L', a = al.holds.find(pair), b = a && bw.holds.find(h => pair(h) && [h.a, h.b].sort().join() === [a.a, a.b].sort().join());
  check(a && b && a.t1 >= al.t1 - 1e-6 && b.t0 <= bw.t0 + 1e-6, `the robins' left hands stay joined from the allemande into the wave and its balance (${a && a.t1} → ${b && b.t0})`);
}
// Star promenade (Nicole: partners close side by side, near arms round each other; the named role's hands in the
// middle; it turns the way those hands go), then a butterfly whirl with partners close all the way round.
{
  const d = Contra.parseDance('Formation: Becket\nA1\n(8) Robins allemande right 1, pick up partner\n(4) Star promenade right ½\n(4) Butterfly whirl\nA2\n(8) Neighbors balance\n(8) Neighbors swing\n' +
    'B1\n(8) Robins chain\n(8) Circle left 3 places\nB2\n(8) Partners balance\n(8) Partners swing ⁋');
  const k = d.parts[0].calls[1];
  check(k.fig === 'starPromenade' && k.hand === 'R' && k.mate === 'partners', `"star promenade right" after "pick up partner": right hands in the middle, with partners (${k.hand}, ${k.mate})`);
  const c = Contra.compile(d, { lines: 1, sets: 4, passes: 1 }), sp = c.calls.find(q => q.fig === 'starPromenade'), bw = c.calls.find(q => q.fig === 'butterflyWhirl');
  const P = (id, t) => Contra.poseAt(c, id, t), gap = (t, a, b) => Math.hypot(P(a, t).x - P(b, t).x, P(a, t).y - P(b, t).y);
  const four = c.couples.slice(0, 2), mid = sp.t0 + sp.beats / 2, ctr = { x: four.reduce((s, q) => s + P(q.lark, mid).x + P(q.robin, mid).x, 0) / 4, y: four.reduce((s, q) => s + P(q.lark, mid).y + P(q.robin, mid).y, 0) / 4 };
  const r = id => Math.hypot(P(id, mid).x - ctr.x, P(id, mid).y - ctr.y), ang = (id, t) => Math.atan2(P(id, t).y - ctr.y, P(id, t).x - ctr.x);
  const inside = four.every(q => r(q.robin) < r(q.lark)), close = four.every(q => [0.3, 0.5, 0.7].every(f => gap(sp.t0 + f * sp.beats, q.lark, q.robin) < 0.6));
  const turn = Math.atan2(Math.sin(ang(four[0].robin, mid + 0.5) - ang(four[0].robin, mid)), Math.cos(ang(four[0].robin, mid + 0.5) - ang(four[0].robin, mid)));
  const hands = sp.holds.some(h => h.center && h.ah === 'R' && four.some(q => q.robin === h.a));
  check(inside && close && turn < 0 && hands, `in the star promenade the robins' right hands are in the middle, partners close beside them, turning clockwise (in ${inside}, close ${close}, turn ${turn.toFixed(2)})`);
  const whirl = four.every(q => [0.25, 0.5, 0.75].every(f => gap(bw.t0 + f * bw.beats, q.lark, q.robin) < 0.6));
  const w1 = four.every(q => gap(bw.t1, q.lark, q.robin) > 0.85);
  check(whirl && w1, `and in the butterfly whirl partners stay close all the way round, opening out to their places at the end (${four.map(q => gap(bw.t1, q.lark, q.robin).toFixed(2))})`);
  const wr = Contra.parseDance('A1\n(4) N2 neighbor star promenade 1/2 (WR)').parts[0].calls[0], nb = Contra.parseDance('A1\n(8) Larks allemande left 1, pick up neighbor\n(4) Star promenade left ½').parts[0].calls[1];
  check(wr.center === 'R' && wr.hand === 'R' && nb.mate === 'neighbors' && nb.hand === 'L', `"(WR)" is the robins' right hands in the middle; "pick up neighbor" makes it a neighbors' star promenade`);
}

// A revolving door (Nicole): you star promenade with the neighbor you swung, so the larks are dropped off on the other side
// of the set, not at the top and bottom, and the robins go on to their partners. Written out in parts, or just named.
{
  const named = s => 'Formation: improper\nA1\n(8) Neighbors balance\n(8) Neighbors swing\nA2\n(6) ' + s + '\n(10) Partners swing\nB1\n(8) Long lines forward and back\n(8) Robins chain\nB2\n(8) Star left\n(8) Star right';
  for (const [name, text] of [["Gaye's Groove", fs.readFileSync(path.join(__dirname, '..', 'dances', 'gayes-groove.txt'), 'utf8')], ['"Revolving door"', named('Revolving door')],
    ['"revolving door - robins take right hands & drop off neighbors on other side"', named('revolving door - robins take right hands & drop off neighbors on other side')]]) {
    const c = Contra.compile(Contra.parseDance(text), { lines: 1, sets: 4, passes: 1 }), sp = c.calls.find(q => q.fig === 'starPromenade'), al = c.calls.find(q => q.fig === 'allemande' && q.t0 === sp.t1), at = (id, t) => Contra.poseAt(c, id, t);
    const fours = sp.fours.filter(f => f.length === 4), larks = fours.flat().filter(id => c.dancers.find(d => d.id === id).role === 'lark'), mate = id => { const q = c.couples.find(x => x.lark === id); return q.robin; };
    const across = larks.every(id => { const p = at(id, sp.t0), q = at(id, al.t1); return Math.abs(q.x) > 0.45 && p.x * q.x < 0; });
    const level = fours.every(f => { const [a, b] = f.filter(id => larks.includes(id)); return Math.abs(at(a, al.t1).y - at(b, al.t1).y) < 0.3; });
    const met = larks.every(id => Math.hypot(at(id, al.t1).x - at(mate(id), al.t1).x, at(id, al.t1).y - at(mate(id), al.t1).y) < 0.8);
    check(fours.length > 1 && across && level && met, `revolving door, ${name}: the larks end on the other side of the set, level with each other, each met by their partner (across ${across}, level ${level}, partners ${met})`);
  }
}

// Same-role neighbors (Nicole): "Same-role neighbors", "SRN", "Same-role N2", "SRN2" pair larks with larks and robins
// with robins, the nearest ones or the next-but-one; "N2 larks" is the larks alone.
{
  const dance = line => 'Formation: improper\nA1\n(8) Neighbors balance\n(8) Neighbors swing\nA2\n(8) Long lines forward and back\n(8) Partners swing\n' +
    `B1\n(8) Robins chain\n(8) ${line}\nB2\n(8) Circle left 3 places\n(8) Partners California twirl ⁋`;
  const pairsOf = line => { const c = Contra.compile(Contra.parseDance(dance(line)), { lines: 1, sets: 4, passes: 1 }), k = c.calls.find(q => q.t0 === 40); return { who: k.who, pairs: (k.together || []).map(p => p.join('+')) }; };
  for (const [line, first, who] of [['Same-role neighbors allemande right 1', '0.1L+0.2L', 'sameRole'], ['SRN allemande right 1', '0.1L+0.2L', 'sameRole'],
    ['Same-role N2 allemande right 1', '0.1L+0.4L', 'sameRole'], ['SRN2 allemande right 1', '0.1L+0.4L', 'sameRole'], ['N2 larks allemande right 1', '0.1L+0.4L', 'larks']]) {
    const r = pairsOf(line), same = r.pairs.every(p => { const [a, b] = p.split('+'); return a.slice(-1) === b.slice(-1); });
    check(r.who === who && r.pairs[0] === first && same && (who === 'larks' ? r.pairs.every(p => /L\+.*L$/.test(p)) : r.pairs.includes(first.replace(/L/g, 'R'))),
      `"${line}" pairs ${who === 'larks' ? 'larks with larks' : 'larks with larks and robins with robins'} (${r.who}: ${r.pairs.slice(0, 4).join(' ')})`);
  }
}

// A dance that falls apart so that everybody is waiting out the second time through is still rated on somebody.
{ const d = Contra.parseDance('T\nFormation: Sicilian Circle\nA1\n(8) Partners swing\n(8) Neighbors swing'), c = Contra.compile(d, { lines: 1, sets: 3, passes: 3 }), r = Contra.rateDance(d), out = new Set((c.passes[1].outs || []).map(o => o.couple));
  check(c.dancers.every(q => out.has(q.couple)) && r.measures.dancers > 0 && r.measures.walk > 5, `rated on somebody, never nobody (${r.measures.dancers} dancers, ${r.measures.walk.toFixed(0)} m)`); }

// Three moves from cards in the library that were "not read yet": a petronella that goes halfway further, a mad robin that mirrors across the set, and partners slipping in and out of a circle.
{
  const at = (lead, line, form = 'Improper') => { const c = Contra.compile(Contra.parseDance(`T\nFormation: ${form}\nA1\n${lead}\n${line}`), { lines: 1, sets: form === 'Improper' ? 1 : 2, passes: 1, loop: false }), k = c.calls[c.calls.length - 1]; return { c, k, p: u => c.dancers.map(d => Contra.planAt(c, d.id, k.t0 + u * k.beats - 1e-6)) }; };
  const far = at('(4) Balance the ring', '(4) Petronella and halfway more'), P0 = far.p(0.001), P1 = far.p(1), swept = P0.map((p, i) => Math.round((Math.atan2(P1[i].y, P1[i].x) - Math.atan2(p.y, p.x) + 4 * Math.PI) % (2 * Math.PI) * 180 / Math.PI));
  check(far.k.fig === 'petronella' && swept.every(a => a === 135) && P1.every(p => Math.cos(p.a - Math.atan2(-p.y, -p.x)) > 0.99), `petronella and halfway more: a place and a half round, facing in (${swept.join(', ')} degrees)`);
  for (const [line, first] of [['(8) Mirror mad robin - twos beak-to-beak then ones beak-to-beak', '2'], ['(8) Mirror mad robin', '1']]) { const m = at('(8) Long lines forward and back', line), mid = u => m.c.dancers.filter(d => d.couple.endsWith(first)).every((d, i, all) => Math.abs(Contra.planAt(m.c, d.id, m.k.t0 + 8 * u).x) < 0.35);
    check(m.k.fig === 'madRobin' && mid(0.25) && !mid(0.75), `“${line}”: the ${first === '1' ? 'ones' : 'twos'} through the middle together first`); }
  const s = at('(8) Partner do-si-do', '(8) Sashay in & out', 'Circle Mixer'), r = u => s.p(u).reduce((t, p) => t + Math.hypot(p.x, p.y), 0) / s.c.dancers.length, pairs = s.k.holds.length / (s.c.dancers.length / 2);
  check(s.k.fig === 'forwardBack' && r(0.5) < r(0.001) - 0.4 && Math.abs(r(1) - r(0.001)) < 0.02 && pairs === 2, `sashay in and out: both hands, ${(r(0.001) - r(0.5)).toFixed(2)} m in and back out`);
}

// Room in a full hall (Nicole): a petronella spins out along the set, and a line of four reaches past its sides; a plain dance needs neither. Only for longways sets.
{
  const of = (a2, a1 = '(8) Neighbors do-si-do\n(8) Neighbors swing') => Contra.roomFor(Contra.parseDance(`Room\nFormation: Improper\nA1\n${a1}\nA2\n${a2}\nB1\n(8) Circle left 3/4\n(8) Partners swing\nB2\n(8) Circle left 3/4\n(8) Balance the ring, pass through to new neighbors`));
  const plain = of('(8) Long lines forward and back\n(8) Robins chain'), hall = of('(8) Down the hall in a line of four\n(8) Come back and bend the line'), spins = of('(8) Petronella\n(8) Neighbors swing', '(8) Petronella\n(8) Petronella');
  check(plain.wants === 'neither', `a plain dance fits a full hall (${plain.along.score.toFixed(2)} along, ${plain.between.score.toFixed(2)} between)`);
  check(spins.wants === 'along' && spins.along.text && spins.along.t >= 0 && spins.along.t < 64, `petronellas want room along the set (${spins.along.score.toFixed(2)}, most at “${spins.along.text}”)`);
  check(hall.between.score > 5 * plain.between.score && /hall|line/.test(hall.between.text), `a line of four wants room between the sets (${hall.between.score.toFixed(2)}, most at “${hall.between.text}”)`);
  check(Contra.roomFor(Contra.parseDance(fs.readFileSync(path.join(__dirname, '..', 'dances', 'square-test.txt'), 'utf8'))) === null, 'a square is not asked');
}

// Ratings (Ryan): Difficulty, Flow and Speed, 1–5 stars each, with reasons. Every test dance gets three ratings; a
// dance of easy moves is easier than one with contra corners or a hey; the same dance played faster (fewer beats for
// its moves) rates faster.
{
  const fsx = require('fs'), px = require('path'), dir = px.join(__dirname, '..', 'dances');
  const all = fsx.readdirSync(dir).filter(f => f.endsWith('.txt')).map(f => [f, Contra.rateDance(Contra.parseDance(fsx.readFileSync(px.join(dir, f), 'utf8')))]);
  const ok = r => r && ['difficulty', 'flow', 'speed'].every(k => Number.isInteger(r[k].stars) && r[k].stars >= 1 && r[k].stars <= 5 && r[k].why.length);
  check(all.every(([, r]) => ok(r)), `every test dance gets Difficulty, Flow and Speed, 1–5 stars, each with a reason (${all.filter(([, r]) => !ok(r)).map(([f]) => f).join(', ') || 'all'})`);
  const easy = 'Formation: improper\nA1\n(8) Long lines forward and back\n(8) Neighbors do si do\nA2\n(8) Neighbors balance\n(8) Neighbors swing\nB1\n(8) Circle left 3 places\n(8) Partners swing\nB2\n(8) Circle left 3 places\n(8) Partners balance ⁋\n';
  const hard = 'Formation: improper\nA1\n(8) Neighbors balance\n(8) Neighbors swing\nA2\n(16) Robins start a hey, pass right shoulders\nB1\n(16) Ones contra corners\nB2\n(8) Partners balance\n(8) Partners swing ⁋\n';
  const E = Contra.rateDance(Contra.parseDance(easy)), H = Contra.rateDance(Contra.parseDance(hard));
  check(E && H && E.difficulty.stars <= 2 && H.difficulty.stars >= 4 && H.difficulty.why.some(w => /contra corners/.test(w.text) && w.t === 32),
    `a dance of easy moves rates easy (${E && E.difficulty.stars}★), one with contra corners hard (${H && H.difficulty.stars}★: ${H && H.difficulty.why[0].text})`);
  const quick = easy.replace('(8) Neighbors do si do', '(4) Neighbors do si do\n(4) Partners do si do').replace('(8) Circle left 3 places\n(8) Partners balance', '(4) Circle left 3 places\n(4) Circle right 3 places\n(8) Partners balance');
  const Q = Contra.rateDance(Contra.parseDance(quick));
  check(Q && Q.speed.score > E.speed.score, `moves squeezed into fewer beats rate faster (${E.speed.score.toFixed(2)} → ${Q && Q.speed.score.toFixed(2)})`);
  const lv = Contra.rateDance(Contra.parseDance(easy), { level: { level: 1, name: 'expert' } });
  check(lv.difficulty.score > E.difficulty.score && lv.difficulty.why.some(w => /expert/.test(w.text)), 'a progression only experts can follow adds to Difficulty');
  // Flow is about free hands (docs/RATINGS.md): out of a swing the lark's left hand is free, and the robin's right.
  const D = (...m) => 'Formation: improper\nA1\n(8) Neighbors balance\n(8) Neighbors swing\nA2\n' + m.join('\n') + '\nB1\n(8) Circle left 3 places\n(8) Partners swing\nB2\n(8) Circle left 3 places\n(8) Partners balance ⁋\n';
  const F = t => Contra.rateDance(Contra.parseDance(t)).flow, good = F(D('(8) Larks allemande left 1 1/2', '(8) Partners swing')), bad = F(D('(8) Larks allemande right 1 1/2', '(8) Partners swing'));
  check(good.score < bad.score && bad.why.some(w => /larks need the right hand, which is still busy from “Neighbors swing”/.test(w.text) && w.t === 16) && !good.why.some(w => /still busy/.test(w.text)),
    `Flow: out of a swing, larks allemande left (${good.stars}★) flows; right (${bad.stars}★) needs a busy hand`);
  const S1 = F(D('(8) Robins chain', '(8) Star left')), S2 = F(D('(8) Robins chain', '(8) Star right'));
  check(!S1.why.some(w => /still busy/.test(w.text)) && S2.why.some(w => /larks need the right hand/.test(w.text)), 'Flow: a chain leads into a left-hand star; a right-hand star needs a busy hand');
  const rush = F(D('(4) Robins chain', '(4) Long lines go forward', '(8) Partners swing'));
  check(rush.why.some(w => /“Robins chain” is rushed: 4 beats/.test(w.text)), 'Flow: a move squeezed into half its beats is called rushed');
  // Turning the other way with the other hand is fine (choreographers do it all the time).
  const S3 = F(D('(8) Neighbors allemande right 1 1/2', '(8) Larks allemande left 1 1/2'));
  check(!S3.why.some(w => /still busy|turning/.test(w.text)), 'Flow: allemande right, then left, is no interruption');
  check(all.every(([, r]) => ['difficulty', 'flow', 'speed'].every(k => r[k].why.every(w => w.text && (w.t == null || (w.t >= 0 && w.t < 200))))) && all.every(([, r]) => r.map.length && Math.abs(r.map.reduce((s, q) => s + q.beats, 0) - (r.map[r.map.length - 1].t + r.map[r.map.length - 1].beats)) < 0.01),
    'every reason is text, some with a moment to go to; the dance at a glance covers every beat once');
  const again = F(D('(4) Next neighbors box the gnat', '(4) Next neighbors pull by right', '(8) Partners swing')), other = F(D('(4) Neighbors box the gnat', '(4) Next neighbors pull by right', '(8) Partners swing'));
  check(!again.why.some(w => /into “Next neighbors pull by right”: everyone needs/.test(w.text)) && other.why.some(w => /into “Next neighbors pull by right”: everyone needs/.test(w.text)), 'Flow: the same hand with the same person goes on; with somebody else it is busy');
  check(Contra.rateDance(Contra.parseDance(easy.replace('Neighbors do si do', 'Robins chain'))).difficulty.stars >= 2, 'one star for Difficulty means nothing to learn: a chain makes it two at least');
  // Honest when unsure: a line it can't read makes the stars a rough guess.
  const un = Contra.rateDance(Contra.parseDance(easy.replace('Neighbors do si do', 'Wibble the wobble')));
  check(E.sure && un && !un.sure && /couldn’t be read/.test(un.doubt.join()), 'a dance with a line it can’t read gets a rough guess, and says so');
  check(E.facts.partnerSwing === 8 && E.facts.neighborSwing === 8, 'for the caller: how long you swing your partner and your neighbor');
}

// A chain flows (Ryan): the one who crosses doesn't stop at beat 4 but walks on into the courtesy turn, with no jolt
// there (low jerk: the rate acceleration changes). In the courtesy turn the two circle the point midway between them, always
// opposite each other, going equally far and equally fast (Nicole).
{
  for (const [line, W, V] of [['(8) Robins chain', '0.1R', '0.1L'], ['(8) Larks chain', '0.1L', '0.1R']]) {
    const c = Contra.compile(Contra.parseDance(`Formation: improper\nA1\n(8) Neighbors balance\n(8) Neighbors swing\n${line}`), { lines: 1, sets: 2, passes: 1, loop: false });
    const k = c.calls[c.calls.length - 1], dt = 1 / 16, P = id => t => Contra.poseAt(c, id, t);
    const vel = (f, t) => { const a = f(t - dt / 2), b = f(t + dt / 2); return { x: (b.x - a.x) / dt, y: (b.y - a.y) / dt }; };
    const acc = (f, t) => { const a = vel(f, t - dt / 2), b = vel(f, t + dt / 2); return { x: (b.x - a.x) / dt, y: (b.y - a.y) / dt }; };
    const jerk = (f, t) => { const a = acc(f, t - dt / 2), b = acc(f, t + dt / 2); return Math.hypot(b.x - a.x, b.y - a.y) / dt; };
    const w = P(W), mid = k.t0 + k.beats / 2, sp = Math.hypot(vel(w, mid).x, vel(w, mid).y);
    let jm = 0, slowest = Infinity, drift = 0, uneven = 0, farW = 0, farV = 0;
    for (let t = mid - 1; t <= mid + 1; t += dt) { jm = Math.max(jm, jerk(w, t)); slowest = Math.min(slowest, Math.hypot(vel(w, t).x, vel(w, t).y)); }
    const pw = t => Contra.planAt(c, W, t), pv = t => Contra.planAt(c, V, t), end = { x: (pw(k.t1).x + pv(k.t1).x) / 2, y: (pw(k.t1).y + pv(k.t1).y) / 2 };
    for (let t = mid + 0.1; t < k.t1; t += dt) {
      const a = pw(t), b = pv(t), sw = Math.hypot(vel(pw, t).x, vel(pw, t).y), sv = Math.hypot(vel(pv, t).x, vel(pv, t).y);
      drift = Math.max(drift, Math.hypot((a.x + b.x) / 2 - end.x, (a.y + b.y) / 2 - end.y)); uneven = Math.max(uneven, Math.abs(sw - sv)); farW += sw * dt; farV += sv * dt;
    }
    check(slowest > 0.3 && jm < 6, `${line}: ${W} walks on through beat 4 (${sp.toFixed(2)} m/beat, never under ${slowest.toFixed(2)} around it, jerk at most ${jm.toFixed(1)})`);
    check(drift < 0.01 && uneven < 0.01 && Math.abs(farW - farV) < 0.01 && farV > 1, `${line}: in the courtesy turn ${W} and ${V} circle the point midway between them, equally far (${farW.toFixed(2)} and ${farV.toFixed(2)} m) and equally fast`);
    // As drawn, the one who stays steps over in two quick steps, on beats 3 and 4 (Nicole), the foot on that side first.
    for (const next of ['(8) Star left', '(4) Balance the ring']) {
      const c = Contra.compile(Contra.parseDance(`Formation: improper\nA1\n(8) Neighbors balance\n(8) Neighbors swing\n${line}\n${next}`), { lines: 1, sets: 2, passes: 1, loop: false }), k = c.calls[2];
      const v = t => livePoseAt(c, V, k.t0 + t), gone = t => Math.hypot(v(t).x - v(1).x, v(t).y - v(1).y), [s1, s2] = V.endsWith('L') ? ['R', 'L'] : ['L', 'R'];
      Contra.feetAt(c, V, k.t1); const step = (f, b) => { const q = c.feet[V][f].find(q => Math.abs(q.t1 - k.t0 - b + 1) < 0.01); return q ? Math.hypot(q.b.x - q.a.x, q.b.y - q.a.y) : 0; };
      check(gone(1.5) < 0.1 && gone(3.25) > 0.5 && step(s1, 3) > 0.3 && step(s2, 4) > 0.3, `${line} then ${next.slice(4)}: ${V} waits, then steps over on beats 3 and 4 (${s1} ${step(s1, 3).toFixed(2)} m, ${s2} ${step(s2, 4).toFixed(2)} m), there as the turn begins`);
    }
  }
}

// Somebody the move before left well out of place sets off for the turn sooner, and doesn't have to run.
{
  const c = Contra.compile(Contra.parseDance('FormationBase: becket\nA1\n(8) Slice left and straight back\n(8) Robins chain\nA2\n(8) Long lines forward and back\n(8) Robins chain\nB1\n(8) Star left\n(8) Partners swing\nB2\n(8) Circle left\n(8) Circle right'), { lines: 1, sets: 3, passes: 2 });
  const k = c.calls[1], v = t => Contra.planAt(c, '0.2L', t), way = Math.hypot(v(k.t0).x - v(k.t0 + 4).x, v(k.t0).y - v(k.t0 + 4).y); let top = 0;
  for (let t = k.t0; t < k.t1; t += 0.05) top = Math.max(top, Math.hypot(v(t + 0.05).x - v(t).x, v(t + 0.05).y - v(t).y) / 0.05);
  check(way > 1.2 && top < 1.35 && !c.warnings.some(w => /would have to run/.test(w.text)), `a chain with the lark ${way.toFixed(1)} m from the turn: nobody has to run (${top.toFixed(2)} m a beat at most)`);
}

// No slingshot out of a chain (Nicole): as drawn, the one who crosses walks steadily all the way, and never hurries out of
// the courtesy turn into whatever comes next: she's no quicker at the end than in the middle, nor sets off (from the
// last half beat, where the two overlap) quicker than the next move itself does (a hey's first pass is brisk).
{
  const quick = (c, id, t0, t1, f = livePoseAt) => { let m = 0; for (let t = t0; t <= t1 + 1e-9; t += 1 / 16) { const a = f(c, id, t - 1 / 32), b = f(c, id, t + 1 / 32); m = Math.max(m, Math.hypot(b.x - a.x, b.y - a.y) * 16); } return m; };
  for (const [line, W] of [['(8) Robins chain', '0.1R'], ['(8) Larks chain', '0.1L']]) for (const next of ['(8) Star left', '(8) Half hey, robins pass right to start', '(8) Circle left', '(8) Long lines forward and back', line]) {
    const c = Contra.compile(Contra.parseDance(`Formation: improper\nA1\n(8) Neighbors balance\n(8) Neighbors swing\nA2\n${line}\n${next}`), { lines: 1, sets: 2, passes: 1, loop: false });
    const k = c.calls[2], mid = quick(c, W, k.t0 + 2, k.t1 - 2), early = quick(c, W, k.t0 + 1, k.t0 + 2), late = quick(c, W, k.t1 - 1.5, k.t1 - 0.5), out = quick(c, W, k.t1 - 0.5, k.t1 + 0.5), own = quick(c, W, k.t1, k.t1 + 2, Contra.planAt);
    check(late <= mid && out <= Math.max(mid, own) && early > 0.6 * mid && mid < 0.75, `${line} then ${next.slice(4)}: ${W} walks steadily (${mid.toFixed(2)} m a beat at most in the middle) and isn't flung out at the end (${late.toFixed(2)}, then ${out.toFixed(2)})`);
  }
}

// And she keeps her momentum (Nicole, on Butter): the walk goes on through the end of the turn without sagging, and builds up
// into the hey without a lurch.
{
  const c = Contra.compile(Contra.parseDance(fs.readFileSync(path.join(__dirname, '..', 'dances', 'butter.txt'), 'utf8')), { lines: 1, sets: 3, passes: 1 });
  const i = c.calls.findIndex(k => k.fig === 'chain'), T = c.calls[i].t1, W = '0.1R', pace = t => { const a = livePoseAt(c, W, t - 0.05), b = livePoseAt(c, W, t + 0.05); return Math.hypot(b.x - a.x, b.y - a.y) * 10; };
  const over = (a, b) => { const o = []; for (let t = a; t <= b + 1e-9; t += 0.125) o.push(pace(T + t)); return o; }, walk = over(-4, -0.75), into = over(-0.75, 4);
  check(c.calls[i + 1].fig === 'hey' && Math.min(...walk) > 0.9 * Math.max(...walk) && Math.min(...over(-0.75, 1)) > 0.6 * walk[0] && Math.max(...into) < 2 * walk[0],
    `Butter: the robin keeps her walk to the end of the chain (${Math.min(...walk).toFixed(2)} to ${Math.max(...walk).toFixed(2)} m a beat) and builds up into the hey (never under ${Math.min(...over(-0.75, 1)).toFixed(2)}, never over ${Math.max(...into).toFixed(2)})`);
}

// Heys are skinny: everybody passes shoulder to shoulder, and nobody goes outside the lines (Nicole).
for (const line of ['(16) Hey, robins pass right to start', '(8) Half hey, robins pass right to start', '(8) Half hey, larks pass left to start', '(8) Half hey, robins pass left to start', '(16) Hey, larks pass right to start']) {
  const c = Contra.compile(Contra.parseDance(`Formation: improper\nA1\n(8) Neighbors balance\n(8) Neighbors swing\nA2\n(8) Long lines forward and back\n${line}`), { lines: 1, sets: 1, passes: 1, loop: false });
  const k = c.calls[3], ids = c.dancers.map(d => d.id), at = t => ids.map(id => livePoseAt(c, id, t)), cy = at(k.t0).reduce((s, p) => s + p.y, 0) / 4, near = {}; let wide = 0;
  for (let t = k.t0 + 1; t < k.t1 - 1; t += 0.05) { const ps = at(t); for (const p of ps) wide = Math.max(wide, Math.abs(p.y - cy)); for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) near[ids[i] + ids[j]] = Math.min(near[ids[i] + ids[j]] || 9, Math.hypot(ps[i].x - ps[j].x, ps[i].y - ps[j].y)); }
  const g = Object.values(near);
  check(Math.min(...g) > 0.4 && Math.max(...g) < 0.6 && wide < 0.52, `${line}: everybody passes everybody close, shoulder to shoulder (${Math.min(...g).toFixed(2)} to ${Math.max(...g).toFixed(2)} m), inside the lines (${wide.toFixed(2)} m from the middle)`);
}

// Long lines march (Nicole): off at once, a push on each of three steps, together on the fourth beat, and back the same, with a foot
// down on every beat; and nobody lurches out of them.
{
  const c = Contra.compile(Contra.parseDance('Formation: improper\nA1\n(8) Neighbors balance\n(8) Neighbors swing\nA2\n(8) Long lines forward and back\n(8) Partners swing'), { lines: 1, sets: 1, passes: 1, loop: false });
  const T = c.calls[2].t0, pace = (id, t) => { const p = livePoseAt(c, id, T + t - 0.02), q = livePoseAt(c, id, T + t + 0.02); return Math.hypot(q.x - p.x, q.y - p.y) * 25; }, v = t => pace('0.1L', t);
  check(v(0) < 0.05 && v(0.5) > 0.2 && [1, 2].every(b => v(b) < 0.5 * v(0.5)) && v(1.5) > 0.2 && v(2.5) > 0.2 && v(3.3) < 0.01 && v(3.9) < 0.01 && v(4.5) > 0.2 && v(7.3) < 0.01, 'long lines march: three crisp steps in, together, three back, together');
  Contra.feetAt(c, '0.1L', T + 9); const lands = [...c.feet['0.1L'].L, ...c.feet['0.1L'].R].map(q => q.t1 - T);
  check([0, 1, 2, 3, 4, 5, 6, 7].every(b => lands.some(t => Math.abs(t - b) < 0.05)), 'long lines: a foot comes down on every beat');
  let most = 0; for (const d of c.dancers) for (let t = 7; t < 9.5; t += 0.05) most = Math.max(most, pace(d.id, t));
  check(most < 0.8, `long lines, then a swing: they step off without a lurch (${most.toFixed(2)} m a beat at most)`);
}

// A balance before a swing is by both hands (Nicole), on one line or two, unless it names a hand; the lark's left and the robin's right stay
// joined into the swing. Other balances are as they were.
{
  const go = text => { const c = Contra.compile(Contra.parseDance('Formation: improper\nA1\n' + text), { lines: 1, sets: 1, passes: 1, loop: false }); return { c, hands: [...new Set(c.calls[0].holds.filter(h => !h.frame || h.bh === 'R').map(h => h.ah + h.bh))].sort().join() }; };
  const one = go('(16) Neighbors balance & swing'), two = go('(4) Neighbors balance\n(12) Neighbors swing'), named = go('(4) Neighbors balance (RH)\n(12) Neighbors swing'), other = go('(4) Neighbors balance\n(12) Partners swing'), none = go('(4) Neighbors balance - no hands\n(12) Neighbors swing');
  check(one.hands === 'LR,RL' && two.hands === 'LR,RL' && named.hands === 'RR' && other.hands === '' && none.hands === '', `a balance before a swing is by both hands, unless it says (${[one, two, named, other, none].map(q => q.hands || 'none').join('; ')})`);
  const back = one.c.calls[1].holds.find(h => h.bh === 'back'); let kept = true, bent = true;
  for (let t = 1; t < 14; t += 0.25) { const H = Contra.handsAt(one.c, t), k = H[back.a].L; kept = kept && k.held && k.with === back.b; }
  { const H = Contra.handsAt(one.c, 9), off = k => Math.abs((k.x - k.sh.x) * (k.elbow.y - k.sh.y) - (k.y - k.sh.y) * (k.elbow.x - k.sh.x)) / Math.hypot(k.x - k.sh.x, k.y - k.sh.y); bent = [H[back.a].L, H[back.a].R, H[back.b].L, H[back.b].R].every(k => off(k) > 0.05); }
  check(kept && bent && !one.c.warnings.some(w => w.hands), 'and the hands out to the side stay joined into the swing, where the arms bend at the elbow');
}

// Before a swing or a box the gnat a balance goes in and out (Nicole): carrying on from the move before they close in until beat 2, as near as a swing or
// a little nearer; from the "and" they push apart, a foot further, until beat 4; and from the next "and" they pull each other in.
{
  const bad = [], apart = (c, a, b, t) => { const p = livePoseAt(c, a, t), q = livePoseAt(c, b, t); return Math.hypot(p.x - q.x, p.y - q.y); };
  for (const before of ['(8) Circle left 3/4', '(8) Robins allemande right 1½', '(8) Partners do-si-do', '(8) Robins chain', '(8) Long lines forward and back', '(8) Half hey, robins pass right to start', '(16) Robins start a full hey, rights in the center, lefts on the ends'])
    for (const after of ['(4) Partners balance\n(12) Partners swing', '(16) Partners balance & swing', '(4) Partners balance (RH)\n(4) Partners box the gnat']) {
      const c = Contra.compile(Contra.parseDance(`Formation: improper\nA1\n(16) Neighbors balance and swing\nA2\n${before}\n${after}`), { lines: 1, sets: 2, passes: 1, loop: false }), k = c.calls[3], T = k.t0, to = /gnat/.test(after) ? 0.5 : 0.44;
      const g = t => apart(c, '0.1L', '0.1R', T + t), fail = [k.fig !== 'balance' && 'not the balance'];
      for (let t = -0.75; t < 1.2; t += 0.05) if (g(t + 0.05) > g(t) + 0.002) { fail.push(`parts at ${t.toFixed(2)}`); break; }
      if (Math.abs(g(1.4) - 0.42) > 0.01) fail.push(`in to ${g(1.4).toFixed(2)}`);
      if (Math.abs(g(3) - 0.72) > 0.01 || Math.abs(g(3.5) - 0.72) > 0.01) fail.push(`out to ${g(3).toFixed(2)}`);
      for (let t = 3.5; t < 4.95; t += 0.05) if (g(t + 0.05) > g(t) + 0.002) { fail.push(`not pulling in at ${t.toFixed(2)}`); break; }
      if (Math.abs(g(5) - to) > 0.02) fail.push(`pulls in to ${g(5).toFixed(2)}`);
      for (let t = -1; t < 5; t += 0.05) for (const d of c.dancers) { const p = livePoseAt(c, d.id, T + t), q = livePoseAt(c, d.id, T + t + 0.05); if (Math.hypot(p.x - q.x, p.y - q.y) > 0.05 * 0.9) { fail.push(`${d.id} lurches at ${t.toFixed(2)}`); t = 9; break; } }
      if (fail.some(Boolean)) bad.push(`${before} > ${after.replace(/\n/g, ', ')}: ${fail.filter(Boolean).join(', ')}`);
    }
  check(!bad.length, `a balance before a swing or a box the gnat: in until beat 2, out until beat 4, and pulled in, from any move before (${bad.join('; ')})`);
  const c = Contra.compile(Contra.parseDance('Formation: improper\nA1\n(4) Neighbors balance (RH)\n(4) Neighbors pull by right'), { lines: 1, sets: 1, passes: 1, loop: false });
  check(Math.abs(apart(c, '0.1L', '0.2R', 2) - 0.7) < 0.01 && !c.calls[0].rock, 'other balances are as they were');
}

// A swing is danced in a ballroom hold (Nicole): the joined hands out to the side, clear of both; his other hand on her back, on the
// side his arm comes round; her other hand on his shoulder.
{
  const c = Contra.compile(Contra.parseDance('Formation: improper\nA1\n(8) Neighbors swing'), { lines: 1, sets: 1, passes: 1, loop: false }), k = c.calls[0], l = k.holds.find(h => h.bh === 'back').a, r = k.holds.find(h => h.bh === 'back').b;
  let ok = true; for (let t = 2; t < 6; t += 0.25) {
    const H = Contra.handsAt(c, t), a = Contra.planAt(c, l, t), b = Contra.planAt(c, r, t), J = H[l].L, side = (p, q) => -(q.x - p.x) * Math.sin(p.a) + (q.y - p.y) * Math.cos(p.a), far = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
    ok = ok && far(J, H[r].R) < 0.02 && far(J, a) > 0.35 && far(J, b) > 0.35 && side(a, J) > 0.2 && side(b, J) < -0.2 && far(H[l].R, b) < 0.2 && side(b, H[l].R) > 0.05 && far(H[r].L, H[l].R.sh) < 0.02;
  }
  check(ok, 'swing: a ballroom hold, all the way round');
}

// A chain where the one who stays already stands where the turn starts, their own partner in the turn before them on the other side
// (Nicole): they turn in place while the others pull by, with no step to the side. After a swing they still step over.
{
  const go = (before, who) => { const c = Contra.compile(Contra.parseDance(`Formation: improper\nA1\n${before}\n(8) ${who} chain\nA2\n(8) Circle left`), { lines: 1, sets: 1, passes: 1, loop: false }), id = who === 'Robins' ? '0.1L' : '0.1R', at = t => livePoseAt(c, id, 8 + t), o = at(0.5); let far = 0, turn = 0;
    for (let t = 0.5; t <= 4; t += 0.1) { const p = at(t), q = at(t + 0.1); far = Math.max(far, Math.hypot(p.x - o.x, p.y - o.y)); turn += Math.atan2(Math.sin(q.a - p.a), Math.cos(q.a - p.a)); } return { far, turn }; };
  const r = go('(8) Long lines forward and back', 'Robins'), l = go('(8) Long lines forward and back', 'Larks'), s = go('(8) Neighbors swing', 'Robins');
  check(r.far < 0.05 && r.turn > 1.5 && l.far < 0.05 && l.turn < -1.5 && s.far > 0.4, `a chain to someone already in place: they turn where they stand (${r.far.toFixed(2)}, ${l.far.toFixed(2)} m; after a swing they step over ${s.far.toFixed(2)} m)`);
}

// Out of a swing and into a hey (Nicole): the couple open up side by side, robin on the right, facing straight across from their own side
// of the set as the hey begins; nobody whirls round to set off, and nobody is close to anyone for it.
{
  const out = [], deg = 180 / Math.PI, turnTo = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b)) * deg;
  for (const form of ['improper', 'Becket']) for (const swing of ['(8) Neighbors swing', '(16) Partners balance & swing']) for (const line of ['(16) Hey, robins pass right to start, robins ricochet', '(16) Hey, larks pass left to start', '(8) Half hey, robins pass right to start, larks ricochet']) {
    const c = Contra.compile(Contra.parseDance(`Formation: ${form}\nA1\n(8) Circle left 3/4\n${swing}\nA2\n${line}\nB1\n(8) Circle left`), { lines: 1, sets: 2, passes: 1, loop: false }), k = c.calls.findIndex(q => q.fig === 'hey'), T = c.calls[k].t0; let off = 0, far = 0, turn = 0, close = 9;
    for (const h of c.calls[k - 1].holds.filter(q => q.bh === 'back')) { const l = livePoseAt(c, h.a, T), r = livePoseAt(c, h.b, T), across = l.x > 0 ? Math.PI : 0;
      off = Math.max(off, Math.abs(turnTo(l.a, across)), Math.abs(turnTo(r.a, across)), Math.abs(turnTo(Math.atan2(r.y - l.y, r.x - l.x), across - Math.PI / 2))); far = Math.max(far, Math.abs(Math.abs(l.x) - 0.6), Math.abs(Math.abs(r.x) - 0.6)); }
    for (const d of c.dancers) for (let t = -2.5; t < 1.5; t += 0.1) { const p = livePoseAt(c, d.id, T + t); turn = Math.max(turn, Math.abs(turnTo(livePoseAt(c, d.id, T + t + 0.5).a, p.a))); for (const e of c.dancers) if (e.id > d.id) { const r = livePoseAt(c, e.id, T + t); close = Math.min(close, Math.hypot(p.x - r.x, p.y - r.y)); } }
    if (off > 5 || far > 0.1 || turn > 110 || close < 0.42) out.push(`${form}, ${swing}, ${line}: ${off.toFixed(0)} degrees off across, ${far.toFixed(2)} m off their side, ${turn.toFixed(0)} degrees in half a beat, ${close.toFixed(2)} m apart`);
  }
  check(!out.length, `a swing, then a hey: they open up to face across, and step off from there ${out.join('; ')}`);
}

// Nobody spins on their way into a hey (Nicole, on Butter): those who don't start only turn a little to where they're going.
{
  const most = {};
  for (const before of ['(8) Robins chain', '(8) Larks chain', '(8) Long lines forward and back']) for (const len of ['(16) Hey', '(8) Half hey']) for (const go of ['robins pass right', 'robins pass left', 'larks pass left', 'larks pass right']) {
    const c = Contra.compile(Contra.parseDance(`Formation: improper\nA1\n(8) Neighbors balance\n(8) Neighbors swing\nA2\n${before}\n${len}, ${go} to start`), { lines: 1, sets: 1, passes: 1, loop: false });
    const T = c.calls[3].t0, waits = go.startsWith('robins') ? ['0.1L', '0.2L'] : ['0.1R', '0.2R'];
    for (const id of waits) { let net = 0, p = livePoseAt(c, id, T - 1).a; for (let t = T - 1; t <= T + 2.5; t += 0.02) { const a = livePoseAt(c, id, t).a; net += wrap(a - p); p = a; } most[`${before.slice(4)} > ${len.slice(4).trim()}, ${go}`] = Math.max(most[`${before.slice(4)} > ${len.slice(4).trim()}, ${go}`] || 0, Math.abs(net) * 180 / Math.PI); }
  }
  const worst = Object.entries(most).sort((a, b) => b[1] - a[1])[0];
  check(worst[1] < 170, `going into a hey, nobody who waits spins round: at most ${worst[1].toFixed(0)}° (${worst[0]})`);
}

// Flow between moves (Ryan): people move smoothly from one move into the next when they can, without stopping dead at
// every join; a balance (and a move with beats of its own, box the gnat) keeps its snap; nobody is brought closer to
// anyone, hands aren't pulled apart, and nobody's facing jumps.
{
  const files = fs.readdirSync(path.join(__dirname, '..', 'dances')).filter(f => f.endsWith('.txt'));
  const opts = { lines: 1, sets: 3, passes: 1 };
  let joins = 0, stopsPlan = 0, stopsLive = 0, sameProg = true, ends = true, off0 = 0, closer = 0, stretched = 0, snaps = 0, wins = 0;
  const speed = (f, t) => { const a = f(t - 0.05), b = f(t + 0.05); return Math.hypot(b.x - a.x, b.y - a.y) / 0.1; };
  for (const f of files) {
    const dance = Contra.parseDance(fs.readFileSync(path.join(__dirname, '..', 'dances', f), 'utf8'));
    const c = Contra.compile(dance, opts), c0 = Contra.compile(dance, { ...opts, params: { flow: 0 } }), ids = c.dancers.map(d => d.id);
    if (c.progression.firstBad !== c0.progression.firstBad) sameProg = false;
    for (const id of ids) for (const t of [0, c.total]) { const p = livePoseAt(c, id, t), q = Contra.planAt(c, id, t); if (Math.hypot(p.x - q.x, p.y - q.y) > 1e-6) ends = false; }
    for (const id of ids) for (let t = 0; t <= c.total; t += 0.5) { const p = livePoseAt(c0, id, t), q = Contra.planAt(c0, id, t); off0 = Math.max(off0, Math.hypot(p.x - q.x, p.y - q.y), Math.abs(wrap(p.a - q.a))); }
    livePoseAt(c, ids[0], 1);
    const fl = c.flow;
    for (let k = 1; k < c.calls.length; k++) {
      const T = c.calls[k].t0, A = c.calls[k - 1];
      if (A.t1 !== T) continue;
      for (const id of ids) {
        if (!(fl.moving[id][k - 1] && fl.moving[id][k])) continue;
        joins++;
        if (speed(t => Contra.planAt(c, id, t), T) < 0.1) stopsPlan++;
        if (speed(t => livePoseAt(c, id, t), T) < 0.1) stopsLive++;
      }
      const w = fl.w[k];
      if (!w) continue;
      wins++;
      // (Hands held straight through the join, by the same two in both moves.)
      const pairs = (hs, keep) => new Set((hs || []).filter(h => h.b != null && keep(h)).map(h => [h.a, h.b].sort().join('|')));
      const inB = pairs(c.calls[k].holds, h => h.t0 <= T + 1e-6), held = [...pairs(A.holds, h => h.t1 >= T - 1e-6)].filter(p => inB.has(p)).map(p => p.split('|'));
      // (Two swinging are in each other's arms, and may come a little closer as they open up.)
      const swung = new Set([A, c.calls[k]].filter(q => q.fig === 'swing').flatMap(q => [...pairs(q.holds, h => h.frame)]));
      for (let t = T - w; t <= T + w + 1e-9; t += w / 8) {
        const live = Object.fromEntries(ids.map(id => [id, livePoseAt(c, id, t)])), plan = Object.fromEntries(ids.map(id => [id, Contra.planAt(c, id, t)]));
        const d = (P, a, b) => Math.hypot(P[a].x - P[b].x, P[a].y - P[b].y);
        for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) if (d(live, ids[i], ids[j]) < Math.min(c.P.bodyGap, d(plan, ids[i], ids[j])) - (swung.has([ids[i], ids[j]].sort().join('|')) ? 0.03 : 0.02)) closer++;
        for (const [a, b] of held) if (live[a] && live[b] && d(live, a, b) > Math.max(1.25, d(plan, a, b) + 0.12)) stretched++;   // (partners across the set are 1.2 m apart: hands joined at that are easy)
      }
    }
    for (const id of ids) {
      let prev = livePoseAt(c, id, 0), dp = 0;
      for (let t = 0.02; t <= c.total; t += 0.02) { const p = livePoseAt(c, id, t), da = Math.abs(wrap(p.a - prev.a)); if (da > 0.3 && da > 4 * dp) snaps++; dp = da; prev = p; }
    }
  }
  check(stopsLive <= 0.5 * stopsPlan, `flow: dancers moving on both sides of a join stop dead there less than half as often as each move on its own (${stopsLive} of ${joins} joins, from ${stopsPlan})`);
  check(sameProg, 'flow: every test dance progresses exactly as before (progression is worked out from the moves as planned)');
  check(ends, 'flow: the dance starts and ends exactly where it is planned to');
  check(off0 < 1e-9, `flow: with Settings flow at 0, every move is danced on its own, exactly as planned (${off0.toExponential(1)})`);
  check(!closer, `flow: in ${wins} blended joins, nobody comes closer to anyone than a body's width, or than the plan has them (${closer})`);
  check(!stretched, `flow: joined hands are never pulled further apart than the plan has them (${stretched})`);
  check(!snaps, `flow: nobody's facing jumps anywhere in the test dances (${snaps})`);
  // A balance keeps its snap: in the middle of it, everyone is exactly where the balance has them (before a swing, once they've come in).
  const bc = Contra.compile(Contra.parseDance('Formation: improper\nA1\n(8) Neighbors swing\n(4) Partners balance\n(12) Partners swing'), { lines: 1, sets: 2, passes: 1, loop: false });
  const bk = bc.calls[1];
  let bdiff = 0; for (let t = bk.t0 + 1.25; t <= bk.t1 - 0.25; t += 0.125) for (const d of bc.dancers) { const p = livePoseAt(bc, d.id, t), q = Contra.planAt(bc, d.id, t); bdiff = Math.max(bdiff, Math.hypot(p.x - q.x, p.y - q.y)); }
  check(bdiff < 1e-6, `flow: a balance keeps its snap, danced exactly on its beats (${bdiff.toFixed(3)} m off)`);
  // Box the gnat keeps its own beats (in on 1, out on 2, round by 4): flowing in and out only at its edges.
  const gc = Contra.compile(Contra.parseDance('Formation: improper\nA1\n(8) Neighbors swing\n(4) Neighbors box the gnat\n(4) Neighbors pull by right'), { lines: 1, sets: 2, passes: 1, loop: false });
  const gk = gc.calls[1];
  let gdiff = 0; for (let t = gk.t0 + 1; t <= gk.t1 - 1; t += 0.125) for (const d of gc.dancers) { const p = livePoseAt(gc, d.id, t), q = Contra.planAt(gc, d.id, t); gdiff = Math.max(gdiff, Math.hypot(p.x - q.x, p.y - q.y)); }
  check(gdiff < 1e-6, `flow: box the gnat keeps its own beats (${gdiff.toFixed(3)} m off in its middle)`);
  // A swing flows into a walk: the swing's last beats and a circle meet at a walking pace, not a stop.
  const sc = Contra.compile(Contra.parseDance('Formation: improper\nA1\n(8) Neighbors swing\n(8) Circle left'), { lines: 1, sets: 2, passes: 1, loop: false });
  check(speed(t => livePoseAt(sc, '0.1L', t), 8) > 0.1, `flow: a swing flows on into a circle without stopping dead (${speed(t => livePoseAt(sc, '0.1L', t), 8).toFixed(2)} m/beat at the join, as planned ${speed(t => Contra.planAt(sc, '0.1L', t), 8).toFixed(2)})`);
}

// Share links: a dance packed into a web address comes back the same.
{
  const crypto = require('crypto'), dir = path.join(__dirname, '..', 'dances');
  const same = t => Contra.serialize(Contra.parseDance(t)).replace(/\n(?:Figures:[ \t]*)?(?=\n)/g, '').trim();
  const bad = [];
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.txt'))) { const t = fs.readFileSync(path.join(dir, f), 'utf8'), u = Contra.unpackDance(Contra.packDance(t)); if (!u || same(u) !== same(t)) bad.push(f); }
  check(!bad.length, `share links: every dance in dances/ comes back the same${bad.length ? ': not ' + bad.join(', ') : ''}`);
  const odd = 'Zoë’s 🎻 Reel\nby Šárka\n\nA1\n(8) Neighbors swing\n(8) ça va ½ “ok”';
  check(same(Contra.unpackDance(Contra.packDance(odd))) === same(odd), 'share links: accents, quotes and emoji survive');
  // Links people have already sent must open for good: the code book can't change, only gain a version 2 beside it.
  const print = crypto.createHash('sha256').update(JSON.stringify(Contra.SHARE_WORDS)).digest('hex').slice(0, 16);
  check(print === '33d780c6d572ec64', 'share links: the code book is unchanged (never edit it: links already sent depend on it)');
  const old = Contra.unpackDance('10IJHBwfZSAwaBBG_4wqAwRBwBoRwqwFxHa1W7pBv');
  check(old && /^Made-up Reel\nby A Tester/.test(old) && /circle left 3 places/i.test(old), 'share links: a link made in December 2026 still opens');
  const k = Contra.packDance(odd); let slipped = 0;
  for (let i = 0; i < k.length; i++) { if (Contra.unpackDance(k.slice(0, i))) slipped++; if (Contra.unpackDance(k.slice(0, i) + (k[i] === 'x' ? 'y' : 'x') + k.slice(i + 1))) slipped++; }
  check(!slipped && [null, '', '1', '2abc', '<img>', '1' + 'A'.repeat(1e5)].every(x => Contra.unpackDance(x) === null), 'share links: a link cut short, mistyped or made up is refused');
  // The square code for phones. (Checked against codes that an outside reader, jsQR, read back letter for letter in December 2026.)
  {
    const mark = t => { const q = Contra.qrCode(t); return q ? `${q.length} ${require('crypto').createHash('sha1').update(q.map(r => r.map(Number).join('')).join()).digest('hex').slice(0, 12)}` : 'none'; }, long = n => 'https://untoldforce.github.io/folk-dance-simulator/#dance=' + 'abcXYZ019-_'.repeat(n);
    const got = [mark('Hands four!'), mark(long(16)), mark(long(40)), mark(long(60))].join(' | ');
    check(got === '21 b52c1ede6ba6 | 61 5cade6225426 | 77 b9b3b6b3aae3 | none', `share codes: the square codes are the ones a reader has read (${got})`);
  }
  // Answers remembered between dances (the courtesy turn's) never change one: a dance comes out the same first, last and after others.
  {
    const files = fs.readdirSync(dir).filter(f => f.endsWith('.txt')).slice(0, 6).map(f => fs.readFileSync(path.join(dir, f), 'utf8'));
    const danced = t => { const c = Contra.compile(Contra.parseDance(t), { lines: 1, sets: 2, passes: 1 }); return JSON.stringify(c.dancers.map(d => [3.3, 17.7, 40.1, 62.9].map(x => Contra.planAt(c, d.id, Math.min(x, c.total - 0.01))))); };
    const first = files.map(danced), again = files.slice().reverse().map(danced).reverse();
    check(first.every((x, i) => x === again[i]), 'remembered answers: every dance comes out the same whatever was danced before it');
  }
  check(Contra.packDance('Long\nA1\n' + '(8) Neighbors swing\n'.repeat(900)) === null, 'share links: a text far too long for a link is refused');
}

// Bigger progressions (Ryan, December 2026): couples crossing on a diagonal land in another hands-four each time, so the
// dancers are followed by where they stand, and the places counted from where they end up.
{
  const read = f => fs.readFileSync(path.join(__dirname, '..', 'dances', f), 'utf8');
  for (const [f, n] of [['penguin-pam.txt', 5], ['four-places-test.txt', 4], ['contra-quad.txt', 2]]) for (const sets of [3, 4, 7]) {
    // (Counted without the card's help: its Progression line is taken off.)
    const d = Contra.parseDance(read(f).replace(/^Progression:.*\n/m, '')), c = Contra.compile(d, { lines: 1, sets, passes: 5 }), bad = c.warnings.filter(w => w.level !== 'info');
    check(c.progression.expected === n && c.progression.firstBad < 0 && !bad.length && !c.puzzled.length && d.progression === n, `${d.title}, ${sets} hands-fours: ${n} places every time through, no bumps ${bad.map(w => w.text).join(' | ')}`);
    // By hand: a couple in the middle of a long line, away from the ends, is n places further up its side (or down the other).
    if (sets === 7) { const k = c.couples.filter(q => q.line === 0)[6], y = t => (Contra.planAt(c, k.lark, t).y + Contra.planAt(c, k.robin, t).y) / 2;
      check(Math.abs(Math.abs(y(c.perPass - 1e-6) - y(0)) - n * c.P.neighborGap) < 0.1, `… and couple ${k.num} has moved ${n} places along`); }
  }
  // Pasted from a ContraDB page, tabs between the part, the beats and the move; a dance to a 48-bar tune squeezed into B2.
  const tabs = 'Made-up Reel\nby: [A Tester](https://contradb.com/choreographers/1)\n\nformation: Becket\n\nA1\t8\tcircle left 3 places\n\t8\tneighbors swing\nA2\t16\tpartners balance & swing\nB1\t8\tleft diagonal right left through ⁋\n\t8\tright left through\nB2\t8\tcircle left\n\t8\tcircle right\n\t16\tladles start a full hey\n\t16\tpartners balance & swing\n';
  const d = Contra.parseDance(tabs);
  check(d.author === 'A Tester' && d.parts.map(p => p.name + p.calls.map(k => k.beats).join('+')).join() === 'A18+8,A216,B18+8,B28+8,C116,C216', 'a dance copied from ContraDB with tabs reads, and a 48-bar dance has parts C1 and C2');
  // In a half hey on the diagonal everyone comes out in the place of the dancer of their role in the other couple.
  const h = Contra.compile(Contra.parseDance(read('contra-quad.txt')), { lines: 1, sets: 4, passes: 1 }), k = h.calls.find(q => q.fig === 'hey' && q.diag);
  check(k.together.length === 3 && k.together.every(q => q.every(id => q.some(o => o !== id && o.slice(-1) === id.slice(-1) && Math.hypot(Contra.planAt(h, id, k.t1 - 1e-6).x - Contra.planAt(h, o, k.t0).x, Contra.planAt(h, id, k.t1 - 1e-6).y - Contra.planAt(h, o, k.t0).y) < 0.05))), 'a half hey on the diagonal trades the two couples’ places');
}

// "Shadow #2" and "2nd neighbors" say who, not how far (found by the ratings: a star called "rushed").
{
  const one = t => Contra.parseDance('A1\n(8) ' + t).parts[0].calls[0].turns;
  const got = ['star left 4 places with shadow #2', 'circle right 3 places to face 2nd neighbors', 'star left 1', '2nd neighbors allemande right 1 1/2'].map(one);
  check(got.join() === '1,0.75,1,1.5', `"#2" and "2nd neighbors" aren't added to how far a move goes (${got.join(', ')})`);
}

// The reasons given for ratings are in everyday words (Ryan: "0.5 times a dancer" isn't).
{
  const bad = [];
  for (const f of ['111', 'butter', 'gayes-groove']) { const r = Contra.rateDance(Contra.parseDance(fs.readFileSync(path.join(__dirname, '..', 'dances', f + '.txt'), 'utf8'))); if (/\d\.\d|m a beat|turns a beat|a dancer\)/.test(JSON.stringify(['difficulty', 'flow', 'speed'].map(k => r[k].why)))) bad.push(f); }
  check(!bad.length, `ratings: the reasons are in plain words${bad.length ? ': not ' + bad.join(', ') : ''}`);
}


// How long a move takes goes by how far it goes (Ryan: "if the standard movement takes 8 beats to go one full
// revolution, then a half revolution should take 4").
{
  const say = (fig, list) => list.map(t => Contra.usualBeats({ fig, turns: t })).join(), close = (a, b) => Math.abs(a - b) < 1e-9;
  let prop = true; for (const fig of ['allemande', 'circle', 'star', 'dosido', 'shoulderRound', 'hey', 'figureEight', 'grandRL', 'poussette', 'squareThrough'])
    for (const t of [0.25, 0.5, 0.75, 1, 1.5, 2]) prop = prop && close(Contra.beatsFor({ fig, turns: t }), t * Contra.beatsFor({ fig, turns: 1 }));
  check(prop && close(Contra.beatsFor({ fig: 'allemande', turns: 1.5 }), 8) && close(Contra.beatsFor({ fig: 'circle', turns: 0.5 }), 4), 'timing: half as far takes half as long (an allemande 1½ in 8, half a circle in 4)');
  check(say('allemande', [0.25, 0.5, 0.75, 1, 1.5]) === '2,4,4,6,8' && say('circle', [0.25, 0.5, 0.75, 1]) === '2,4,6,8' && say('dosido', [0.5, 1, 1.5]) === '4,8,8' && say('hey', [0.5, 1]) === '8,16',
    'timing: the usual beats for each amount are the ones dances are written in');
  const quick = (beats, text) => Contra.compile(Contra.parseDance(`A1\n(${beats}) ${text}`), { lines: 1, sets: 2 }).warnings.some(w => /feel quick/.test(w.text));
  check(!quick(4, 'Neighbors allemande right 1/2') && !quick(4, 'Neighbors allemande right 3/4') && !quick(6, 'Circle left 3/4') && quick(4, 'Neighbors allemande right 1 1/2') && quick(4, 'Circle left 1'), 'timing: the checks call a move quick only for how far it goes');
  const turns = t => Contra.parseDance('A1\n(8) ' + t).parts[0].calls[0].turns;
  const got = ['Robins do si do once - end in a line of 4', 'Neighbors gyre 1/2 to trade places right-2-3-4', 'Star left 3 places, robins drop out [4]', 'Neighbors do si do once and a half', 'Neighbors allemande right 1 & 3/4', 'Neighbors allemande left once around and a half'].map(turns);
  check(got.join() === '1,0.5,0.75,1.5,1.75,1.5', `timing: numbers later in the line aren't added to how far a move goes (${got.join(', ')})`);
  // Long lines forward (4), then a roll away (4): forward in the first, back during the second.
  const c = Contra.compile(Contra.parseDance('A1\n(8) Neighbor swing\n(4) Long lines forward\n(4) Robins roll away neighbors with a half sashay\nA2\n(8) Circle left 1\n(8) Star left 1'), { lines: 1, sets: 3 });
  const out = t => Math.abs(Contra.planAt(c, c.dancers[0].id, t).x), x = [8.01, 10, 11.99, 15.99].map(out);
  check(x[0] > x[1] + 0.1 && x[1] > x[2] + 0.1 && Math.abs(x[3] - x[0]) < 0.05, `long lines forward, then a roll away: forward, and back while rolling (${x.map(v => v.toFixed(2)).join(', ')} m from the middle)`);
}

// Dance Well and Prosper (Seth Tepfer, Will Mentor, Cis Hinkle), as Ryan pasted it from The Caller's Box: written out for two
// times through the tune, a slice while the ones roll away, and the men, then the women, turning contra corners.
{
  const raw = Contra.parseDance(fs.readFileSync(path.join(__dirname, 'dance-well-and-prosper-callersbox.txt'), 'utf8'));
  const file = Contra.parseDance(fs.readFileSync(path.join(__dirname, '..', 'dances', 'dance-well-and-prosper.txt'), 'utf8')), calls = d => JSON.stringify(d.parts.map(p => [p.name, p.calls.map(k => [k.beats, k.text])]));
  check(raw.title === 'Dance Well and Prosper' && /^Seth Tepfer/.test(raw.author) && calls(raw) === calls(file) && raw.parts.map(p => p.name).join() === 'A1,A2,B1,B2,2A1,2A2,2B1,2B2',
    'Dance Well and Prosper: pasted from The Caller\'s Box it has its title and eight parts');
  check(Contra.compile(Contra.parseDance(Contra.unpackDance(Contra.packDance(Contra.serialize(file)))), { lines: 1, sets: 3, passes: 1 }).perPass === 128, 'and a share link keeps all eight');
  for (const [lines, sets, passes] of [[1, 3, 4], [2, 4, 3], [1, 7, 3]]) {
    const c = Contra.compile(file, { lines, sets, passes }), bad = c.warnings.filter(w => w.level !== 'info');
    check(c.progression.firstBad < 0 && c.progression.expected === 2 && !bad.length && !c.puzzled.length, `Dance Well and Prosper: ${lines} × ${sets} hands-fours, ${passes} times: everyone progresses twice, nobody bumps ${bad.map(w => w.text).join(' | ')}`);
  }
  const c = Contra.compile(file, { lines: 1, sets: 4, passes: 2 }), at = (id, t) => Contra.planAt(c, id, t), couple = id => id.slice(0, -1);
  const slices = c.calls.filter(k => k.fig === 'slice');
  // In the slice the ones trade places as they slide: afterward the men are across from each other, and the women.
  const across = slices.map(k => { const ds = c.dancers.map(d => ({ id: d.id, r: d.id.slice(-1), ...at(d.id, k.t1 - 1e-6) })), cx = 0;   // (one line, down the middle)
    return ds.every(d => ds.filter(e => Math.sign(e.x - cx) !== Math.sign(d.x - cx) && Math.abs(e.y - d.y) < 0.1).every(e => e.r === d.r)); });
  check(across.length === 4 && across.every(Boolean), 'slice left while the ones roll away: everyone ends across from someone of their own role');
  const moved = slices.map(k => c.dancers.filter(d => { const mate = c.dancers.find(e => e.id !== d.id && couple(e.id) === couple(d.id)); return (at(d.id, k.t0).y - at(mate.id, k.t0).y) * (at(d.id, k.t1 - 1e-6).y - at(mate.id, k.t1 - 1e-6).y) < 0; }).length);
  check(moved[0] === 8, `and in the first, only the ones trade places (${moved[0]} of 16 dancers)`);
  // Contra corners: each active turns the one across, a corner, the one across, the other corner; corners are the other role.
  for (const [k, R] of c.calls.filter(k => k.fig === 'contraCorners' && k.pass === 0).map((k, i) => [k, 'LR'[i]])) {
    const pairs = k.holds.map(h => [h.a, h.b, h.ah]), act = new Set(pairs.filter(q => q[2] === 'R').flatMap(q => q.slice(0, 2)));
    const own = [...act].map(id => pairs.filter(q => q[2] === 'L' && q.includes(id)).map(q => q.find(x => x !== id)));
    check([...act].every(id => id.endsWith(R)) && own.flat().every(id => !id.endsWith(R)) && own.filter(q => q.length === 2 && q[0] !== q[1]).length >= act.size - 2 && own.every(q => q.length >= 1) && pairs.filter(q => q[2] === 'L').every(q => act.has(q[0]) || act.has(q[1])),
      `${k.text}: ${act.size} actives, all ${R === 'L' ? 'larks' : 'robins'}, each turning two different corners of the other role (one, at the very end of the line)`);
  }
  check(c.warnings.some(w => /2A2: “Ladies chain to neighbor N2”.*goes to your partner/.test(w.text)) && !c.warnings.some(w => /A2: “Ladies chain to partner”.*the card says/.test(w.text)), 'a chain that can\'t go to who the card says is pointed out');
  const r = Contra.rateDance(file);
  check(r.sure && r.facts.partnerSwing === 8 && r.facts.neighborSwing === 8, 'ratings: a dance for two times through is measured for each time through the tune');
}

// High fives (Ryan, December 2026): the ends of long lines, and of short lines that meet, as real dancers do.
{
  const dance = (form, line) => Contra.compile(Contra.parseDance(`FormationBase: ${form}\nA1\n(8) ${line}\n(8) Circle left once\nA2\n(8) Neighbor swing\n(8) ${line}`), { lines: 1, sets: 2, passes: 1 });
  const c = dance('Duple Minor - Improper', 'In long lines, go forward and back'), f = Contra.highFives(c, 0);
  check(f.length === 2 && f.every(q => q.a.slice(0, -1) === q.b.slice(0, -1) && Math.abs(q.t - 3) <= 0.5), `high fives: long lines have two, at the top and the bottom, as the lines meet (${f.map(q => q.a + '+' + q.b + '@' + q.t).join(' ')})`);
  const H = Contra.handsAt(c, f[0].t), a = H[f[0].a][f[0].ah], b = H[f[0].b][f[0].bh];
  check(a.held && b.held && Math.hypot(a.x - b.x, a.y - b.y) < 0.02, 'and the two hands really touch');
  const later = Contra.handsAt(c, 6.5)[f[0].a][f[0].ah], plain = Contra.handsAt(c, f[0].t, { fives: false })[f[0].a][f[0].ah];
  check(!later.held && !plain.held, 'and come down again; without high fives that hand stays at the side');
  check(!c.warnings.some(w => w.logic), 'and the checks have nothing to say about them');
  for (const form of ['Four Facing Four', 'Six Facing Six']) for (const line of ['In short lines, go forward and back', 'In long lines, go forward and back']) {
    const q = dance(form, line), k = q.calls[0], n = Contra.highFives(q, 0), mid = (k.t0 + k.t1) / 2, y = (id, t) => Contra.planAt(q, id, t).y;
    check(n.length === 4 && n.every(h => Math.abs(y(h.a, mid) - y(h.b, mid)) < Math.abs(y(h.a, k.t0) - y(h.b, k.t0)) - 0.3), `high fives: ${form}, "${line}": the lines go toward each other, with one at each end of each pair of lines (${n.length})`);
  }
  check(!Contra.highFives(dance('Duple Minor - Improper', 'In short lines, go forward and back'), 0).length, 'high fives: none where a short line faces nobody');
  check(!Contra.highFives(dance('Sicilian Circle', 'In long lines, go forward and back'), 0).length, 'high fives: none in a Sicilian circle, whose lines have no ends');
  check(!Contra.highFives(c, 1).length, 'high fives: none in other moves');
}

// English country and square dance moves (December 2026; docs/REVIEW.md): each line is read as the right figure, and
// everyone finishes in the right place.
{
  const dance = (form, ...ls) => Contra.compile(Contra.parseDance(`FormationBase: ${form}\nA1\n` + ls.map(l => { const [t, b] = l.split('|'); return `(${b || 8}) ${t}`; }).join('\n')), { lines: 1, sets: 1, passes: 1 });
  const WORDS = {
    ripSnort: ['Rip and snort', "Rip 'n snort", 'Couple three rip and snort'], grandSquare: ['Grand square', 'Sides face, grand square', 'Half grand square'], grandChain: ['Four ladies chain', 'Four robins chain 3/4', 'All four ladies grand chain'],
    leadOut: ['Heads lead to the right', 'Couple one lead to the right', 'Couple one on to the next', 'Heads go home'], splitRing: ['Couple one split the ring', 'Heads down the center, split the ring, and separate'],
    peek: ['Take a little peek', 'Heads take a peek'], roundCouple: ['Around that couple', 'Through that couple'], roundTwo: ['Chase the rabbit', 'Lady round the lady', 'Robin round the robin'],
    oyster: ['Dive for the oyster'], birdie: ['Birdie in the cage'], basket: ['Basket swing', 'Swing like thunder'], face: ['Heads face your corner'],
    leadAway: ['Neighbors lead out to the wall and back'], leadThrough: ['Ones lead through the twos and cast back'], toBottom: ['Ones cast to the bottom'], coupleRound: ['Partners waltz around'], fallBack: ['Lines fall back and come forward'],
  };
  const wrong = []; for (const [fig, ls] of Object.entries(WORDS)) for (const l of ls) { const k = Contra.parseDance(`FormationBase: Square\nA1\n(8) ${l}`).parts[0].calls[0]; if (k.fig !== fig) wrong.push(`“${l}” is ${k.fig}, not ${fig}`); }
  check(!wrong.length, `squares and English: ${Object.values(WORDS).flat().length} ways of calling the new moves are read ${wrong.slice(0, 6).join('; ')}`);
  const at = (c, id, t = c.total) => Contra.planAt(c, '0.' + id, t), far = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
  const home = (form, ...ls) => { const c = dance(form, ...ls); return Math.max(...c.dancers.map(d => far(Contra.planAt(c, d.id, c.total - 1e-6), c.start[d.id]))); };
  for (const [form, ...ls] of [['Square', 'Rip and snort|16'], ['Square', 'Couple 4 rip and snort|16'], ['Square', 'Grand square|32'], ['Square', 'Half grand square|16'], ['Square', 'Couple one split the ring|12'], ['Square', 'Four ladies chain', 'Four ladies chain'],
    ['Square', 'Heads lead to the right|4', 'Heads around that couple', 'Heads take a little peek', 'Heads go home|4'], ['Square', 'Heads lead to the right|4', 'Dive for the oyster', 'Heads birdie in the cage|16', 'Heads on to the next|4', 'Heads chase the rabbit|16', 'Heads go home|4'],
    ['Triplet - Proper', 'Six changes of a circular hey|12'], ['Duple Minor - Proper', 'Neighbors lead out and back'], ['Duple Minor - Proper', 'Ones lead through and cast back'], ['Duple Minor - Proper', 'Lines fall back and come forward'],
    ['Duple Minor - Proper', 'Partners waltz around|16'], ['Duple Minor - Proper', 'Ones lead down the middle and back'], ['Duple Minor - Proper', 'Partners half promenade', 'Partners half promenade']])
    { const h = home(form, ...ls); check(h < 0.12, `${form}: ${ls.map(l => l.split('|')[0]).join(', ')}: everyone finishes at home (${h.toFixed(2)} m off)`); }
  const s = dance('Square', 'Couple one lead to the right|4'), v = s.dancers.filter(d => far(Contra.planAt(s, d.id, 3.999), s.start[d.id]) > 0.3).map(d => d.id).join();
  check(v === '0.1L,0.1R' && far(at(s, '1L', 3.999), at(s, '2R', 3.999)) < 1.4 && far(at(s, '1R', 3.999), at(s, '2L', 3.999)) < 1.4, 'couple one leads to the right: only they move, lark facing the robin of couple two');
  const g = dance('Square', 'Four ladies chain'), g3 = dance('Square', 'Four ladies chain 3/4|10');
  check(far(at(g, '1R', 7.999), at(g, '3R', 0)) < 0.12 && far(at(g3, '1R', 9.999), at(g3, '2R', 0)) < 0.12, 'four ladies chain: across the square; ¾: to the next one round');
  // Partners who are across the square after a chain aren't a couple out visiting.
  check(home('Square', 'Heads ladies chain', 'Heads ladies chain') < 0.12, 'heads chain over and back: home again');
  const r = dance('Square', 'Rip and snort|16'), under = [4, 5, 6, 7, 8].some(t => { const m = { x: (at(r, '3L', t).x + at(r, '3R', t).x) / 2, y: (at(r, '3L', t).y + at(r, '3R', t).y) / 2 }; return Math.min(far(at(r, '1L', t), m), far(at(r, '1R', t), m)) < 0.7; });
  check(under, 'rip and snort: couple one goes under the arch couple three make');
  const four = dance('Duple Minor - Improper', 'Balance the ring|4', 'Rip and snort, 1s arch, 2s dive through'); check(four.dancers.every(d => far(Contra.planAt(four, d.id, 11.999), four.start[d.id]) < 0.1) && at(four, '2L', 7.5).y > at(four, '1L', 7.5).y, 'rip and snort in a contra: the twos go under the ones’ arch, round, and home');
  // Any square figure in any formation: it dances, or stands still and says why. It never breaks the page.
  const K = require('./cases'), broken = [];
  for (const f of ['Duple Minor - Improper', 'Duple Minor - Becket CW', 'Triplet - Proper', 'Triple Minor - Proper', 'Sicilian Circle', 'Four Facing Four', 'Circle Mixer - 8 Couples', 'Grid Square']) for (const [n, t] of [...K.SQUARE, ...K.VISITING, ...K.TRIPLET]) {
    try { const c = dance(f, `${t}|${n}`); for (const d of c.dancers) for (let u = 0; u < n; u += 2) { const p = Contra.poseAt(c, d.id, u); if (!Number.isFinite(p.x + p.y + p.a)) throw Error('nowhere'); } } catch (e) { broken.push(`${f}: ${t}: ${e.message}`); } }
  check(!broken.length, `square figures in other formations never break the page ${broken.slice(0, 5).join('; ')}`);
  check(dance('Duple Minor - Improper', 'Grand square|32').warnings.some(w => /needs a square/.test(w.text)), 'a grand square in a contra: Checks says it needs a square');
  const b = dance('Triplet - Proper', 'Ones cast to the bottom'); check(at(b, '1L', 7.999).y < at(b, '3L', 7.999).y - 0.5 && at(b, '1L', 7.999).x < 0, 'cast to the bottom: the ones are last, on their own sides');
}

// Two hands are two hands, however it's written (Ryan: "two handed turns are using only one hand"): Penguin Pam's card says "two hand turn".
{
  const ways = ['Partner two-hand turn', 'Partners two hand turn 1½', 'Partners two handed turn once', 'Neighbors 2-hand turn', 'Partner turn both hands', 'Turn your partner with two hands', 'P 2HT', 'First corners two hands turn'], bad = [];
  for (const w of ways) { const c = Contra.compile(Contra.parseDance(`Formation: improper\nA1\n(8) ${w}`), { lines: 1, sets: 1, passes: 1, loop: false }), H = Contra.handsAt(c, 4), who = c.dancers.filter(d => H[d.id].L.with && H[d.id].R.with && H[d.id].L.with === H[d.id].R.with); if (who.length < (/corners/.test(w) ? 2 : 4)) bad.push(w); }
  check(!bad.length, `a two-hand turn is by both hands, however it's written ${bad}`);
  check(['Partner right hand turn', 'Neighbor left hand turn', 'Turn partner by the right hand'].every(w => Contra.parseFigure(w).fig === 'handTurn') && Contra.parseFigure('Partners two hand turn 1½').turns === 1.5, 'and one hand is still one');
}
// A dolphin hey: the pair are one, one right behind the other, and the lead changes at each end.
for (const [form, line] of [['improper', 'Ones dolphin hey'], ['improper', 'Twos dolphin hey'], ['proper', 'Ones dolphin hey'], ['improper', 'Ones half dolphin hey'], ['improper', 'Dolphin hey, start with ones passing second lark by right shoulders'], ['improper', 'Dolphin hey, start with larks passing second robin by left shoulders']]) {
  const c = Contra.compile(Contra.parseDance(`Formation: ${form}\nA1\n(16) ${line}`), { lines: 1, sets: 1, passes: 1, loop: false }), n = /Twos/.test(line) ? '2' : '1', a = `0.${n}L`, b = `0.${n}R`, rest = c.dancers.map(d => d.id).filter(i => i !== a && i !== b), at = (i, t) => Contra.planAt(c, i, t), far = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
  let least = 9, most = 0, near = 9, fast = 0, turn = 0, was = 0, swaps = 0, behind = 0, all = 0;
  for (let t = 3; t <= 13; t += 0.1) { const p = at(a, t), q = at(b, t), d = far(p, q); least = Math.min(least, d); most = Math.max(most, d); for (const r of rest) near = Math.min(near, far(p, at(r, t)), far(q, at(r, t)));
const g = [t - 0.1, t + 0.1].map(z => { const v = at(a, z), w = at(b, z); return { x: v.x + w.x, y: v.y + w.y }; }), h = Math.atan2(g[1].y - g[0].y, g[1].x - g[0].x), on = ((p.x - q.x) * Math.cos(h) + (p.y - q.y) * Math.sin(h)) / d, lead = Math.sign(on); all++; if (Math.abs(on) > 0.7) behind++; if (was && lead !== was) swaps++; was = lead; }
  for (let t = 0.1; t < 15.9; t += 0.1) for (const i of [a, b]) fast = Math.max(fast, far(at(i, t - 0.05), at(i, t + 0.05)) / 0.1);
  check(least > 0.38 && most < 0.72 && near > 0.33 && fast < 1.45 && swaps === (/half/.test(line) ? 1 : 2) && behind / all > 0.6, `${form}: ${line}: the two go as one (${least.toFixed(2)} to ${most.toFixed(2)} m apart, ${near.toFixed(2)} from the others, ${fast.toFixed(2)} m a beat, ${swaps} changes of lead, ${Math.round(100 * behind / all)}% one behind the other)`);
}

console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
process.exit(failures ? 1 : 0);
