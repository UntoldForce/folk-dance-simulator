// The safety net for work that mustn't change the dancing: every dance in dances/, and every figure on its own (tests/cases.js),
// danced and compared with how they went when they were last recorded (tests/recording.json.br): where everyone is, which way they
// face, their feet and their hands, every half beat, and what the checks and the ratings say.
// Run: node tests/recording.js           compares, and says what's different, who and when
//      node tests/recording.js --save    records how they go now. Only when the dancing was meant to change: look at what's different first.
const fs = require('fs'), path = require('path'), vm = require('vm'), zlib = require('zlib'), { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const root = path.join(__dirname, '..'), file = path.join(__dirname, 'recording.json.br');
const html = fs.readFileSync(process.env.PAGE || path.join(root, 'index.html'), 'utf8');   // (PAGE: another copy of the page to try)
const sandbox = {}; vm.createContext(sandbox);
vm.runInContext(html.match(/<script id="engine">([\s\S]*?)<\/script>/)[1] + '\nthis.Contra = Contra;', sandbox);
const { Contra } = sandbox;

const STEP = 0.5, NEAR = 2, TURN = 3;   // every half beat; the same means within 2 mm and 0.3 degrees
const mm = v => Math.round(v * 1000), deg = a => Math.round(a * 1800 / Math.PI);   // millimeters, and tenths of a degree

// What to dance: [name, the dance's text, how many sets and times through].
const { FIGS, LEADINS, TRIPLET, SQUARE, VISITING } = require('./cases'), out8 = '(8) In long lines, go forward and back';
const list = fs.readdirSync(path.join(root, 'dances')).filter(f => f.endsWith('.txt')).sort().map(f => [f.replace('.txt', ''), fs.readFileSync(path.join(root, 'dances', f), 'utf8'), { lines: 1, sets: 4, passes: 2 }]);
const figure = (form, lead, beats, text, sets) => list.push([`${text} (${beats})${form ? `, ${form}` : ''}${lead === out8 ? '' : `, after ${lead.split('\n').join(', ')}`}`, `${form ? `FormationBase: ${form}\n` : ''}A1\n${lead}\n(${beats}) ${text}`, { lines: 1, sets, passes: 1 }]);
for (const [beats, text] of FIGS) figure('', out8, beats, text, 2);
for (const [form, lead, beats, text] of LEADINS) figure(form, lead, beats, text, 3);
for (const [beats, text] of TRIPLET) figure('Triplet - Proper', out8, beats, text, 1);
for (const [beats, text] of SQUARE) figure('Square', '(8) Heads forward and back', beats, text, 1);
for (const [beats, text] of VISITING) figure('Square', '(8) Heads lead to the right', beats, text, 1);

// Dance it, and write down what happens. A dancer at one moment: [x, y, facing, left foot x, y, facing, right foot x, y, facing,
// left hand x, y, whose hand it holds, right hand x, y, whose].
function record([, text, o]) {
  const dance = Contra.parseDance(text), c = Contra.compile(dance, o), who = c.dancers.map(d => d.id), at = [];
  for (let n = 0; n * STEP <= c.total + 1e-9; n++) {
    const t = n * STEP, hands = Contra.handsAt(c, t);
    at.push(who.map(id => {
      const p = Contra.poseAt(c, id, t), f = Contra.feetAt(c, id, t), foot = q => q ? [mm(q.x), mm(q.y), deg(q.a)] : [0, 0, 0];
      const hand = q => q && q.held ? [mm(q.x), mm(q.y), q.with || '?'] : [0, 0, ''], h = hands[id] || {};
      return [mm(p.x), mm(p.y), deg(p.a), ...foot(f && f.L), ...foot(f && f.R), ...hand(h.L), ...hand(h.R)];
    }));
  }
  const r = Contra.rateDance(dance);
  return { who, at, checks: c.warnings.map(w => w.text), stars: r ? ['difficulty', 'flow', 'speed'].map(k => r[k] ? [r[k].stars, +r[k].score.toFixed(3)] : null) : null };
}

// The first thing that's different between two recordings of a dance, and the farthest anyone is from where they were.
const far = (p, q, i) => Math.hypot(p[i] - q[i], p[i + 1] - q[i + 1]), turned = (a, b) => { const d = Math.abs(a - b) % 3600; return Math.min(d, 3600 - d); };
const called = id => id.replace(/^\d+\.(\d+)([LR])$/, (m, n, x) => `${x === 'L' ? 'lark' : 'robin'} ${n}`);   // "0.3L" is lark 3
function different(was, now) {
  if (was.who.join() !== now.who.join()) return 'different dancers';
  if (was.at.length !== now.at.length) return `${(now.at.length - 1) * STEP} beats, not ${(was.at.length - 1) * STEP}`;
  let first = '', most = 0;
  const say = (n, i, what) => { first = first || `${called(now.who[i])} ${what} at beat ${n * STEP}`; };
  now.at.forEach((row, n) => row.forEach((q, i) => {
    const p = was.at[n][i], d = far(p, q, 0); most = Math.max(most, d);
    if (d > NEAR) say(n, i, `is ${(d / 10).toFixed(1)} cm away from before`);
    if (turned(p[2], q[2]) > TURN) say(n, i, `faces ${Math.round(turned(p[2], q[2]) / 10)}° away from before`);
    for (const [k, side] of [[3, 'left'], [6, 'right']]) if (far(p, q, k) > NEAR || turned(p[k + 2], q[k + 2]) > TURN) say(n, i, `has the ${side} foot somewhere else`);
    for (const [k, side] of [[9, 'left'], [12, 'right']]) if (p[k + 2] !== q[k + 2]) say(n, i, `has the ${side} hand ${q[k + 2] ? `in ${called(q[k + 2])}’s` : 'free'}, not ${p[k + 2] ? `in ${called(p[k + 2])}’s` : 'free'},`); else if (far(p, q, k) > NEAR) say(n, i, `has the ${side} hand somewhere else`);
  }));
  if (first) return first + (most > NEAR ? ` (the farthest anyone gets is ${(most / 10).toFixed(1)} cm)` : '');
  if (was.checks.join('\n') !== now.checks.join('\n')) return `the checks say: ${now.checks.join(' / ') || 'nothing'}; before: ${was.checks.join(' / ') || 'nothing'}`;
  if (JSON.stringify(was.stars) !== JSON.stringify(now.stars)) return `rated ${JSON.stringify(now.stars)}, before ${JSON.stringify(was.stars)}`;
  return '';
}

// Kept small in the file: one dancer and one number at a time, each written as how much it changed since the half beat before.
const COLS = 15, words = k => k === 11 || k === 14;
const pack = r => ({ ...r, at: r.who.map((_, i) => Array.from({ length: COLS }, (_, k) => { let last = 0; return r.at.map(row => { const v = row[i][k]; if (words(k)) return v; const d = v - last; last = v; return d; }); })) });
const unpack = r => { const at = r.at[0][0].map(() => r.who.map(() => [])); r.at.forEach((cols, i) => cols.forEach((col, k) => { let v = 0; col.forEach((d, n) => { v = words(k) ? d : v + d; at[n][i][k] = v; }); })); return { ...r, at }; };
const small = o => { const { BROTLI_PARAM_QUALITY: Q, BROTLI_PARAM_LGWIN: W } = zlib.constants; return zlib.brotliCompressSync(JSON.stringify(o), { params: { [Q]: 11, [W]: 24 } }); };

// Four at a time (each worker takes every fourth dance), since there are a couple of hundred.
const HANDS = 4;
if (!isMainThread) { for (let n = workerData; n < list.length; n += HANDS) parentPort.postMessage([list[n][0], record(list[n])]); } else (async () => {
const got = {}; await Promise.all(Array.from({ length: HANDS }, (_, n) => new Promise((ok, no) => new Worker(__filename, { workerData: n }).on('message', ([name, r]) => { got[name] = r; }).on('error', no).on('exit', ok))));
const now = {}; for (const [name] of list) now[name] = got[name];
const names = Object.keys(now), dances = names.filter(n => fs.existsSync(path.join(root, 'dances', n + '.txt'))).length;
if (process.argv.includes('--save')) {
  fs.writeFileSync(file, small(Object.fromEntries(names.map(n => [n, pack(now[n])]))));
  console.log(`Recorded ${dances} dances and ${names.length - dances} figures (${Math.round(fs.statSync(file).size / 1024)} KB)`);
} else {
  const was = JSON.parse(zlib.brotliDecompressSync(fs.readFileSync(file))), gone = Object.keys(was).filter(n => !now[n]), fresh = names.filter(n => !was[n]);
  let failures = gone.length; for (const n of gone) console.log(`FAIL  ${n}: recorded, but not danced any more`);
  for (const n of names) if (was[n]) { const d = different(unpack(was[n]), now[n]); if (d) { failures++; console.log(`FAIL  ${n}: ${d}`); } }
  for (const n of fresh) console.log(`NEW   ${n}: not recorded yet`);
  console.log(failures ? `\n${failures} not as they were recorded. If the dancing was meant to change, look at each one, then record it: node tests/recording.js --save`
    : `PASS  ${dances} dances and ${names.length - dances} figures go just as they were recorded${fresh.length ? ` (but for ${fresh.length} new)` : ''}`);
  process.exit(failures ? 1 : 0);
}
})();
