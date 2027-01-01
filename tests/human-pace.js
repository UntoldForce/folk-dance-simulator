// Nobody whirls and nobody is thrown about (src/engine/human-pace.js): every dance in dances/ and every figure on its own (tests/cases.js), looked
// at twenty times a beat. Nobody may turn more than half a turn in any one beat, or be pushed harder than a person could push off from the floor.
// Run: node tests/human-pace.js        (node tests/human-pace.js library: the dances in library/ too, if they've been fetched; some of those lose their way, and only turning counts)
const fs = require('fs'), path = require('path'), vm = require('vm'), { Worker, isMainThread, parentPort, workerData } = require('worker_threads'), root = path.join(__dirname, '..');
const sandbox = {}; vm.createContext(sandbox); vm.runInContext(fs.readFileSync(process.env.PAGE || path.join(root, 'index.html'), 'utf8').match(/<script id="engine">([\s\S]*?)<\/script>/)[1] + '\nthis.Contra = Contra;', sandbox); const { Contra } = sandbox;
const H = 0.05, wrap = a => a - 2 * Math.PI * Math.round(a / 2 / Math.PI), DEG = 180 / Math.PI;
const MOST = { turn: 180, pace: 270, push: 6 };   // degrees in a beat; degrees a beat, at any moment; metres a beat, each beat

const { FIGS, LEADINS, TRIPLET, SQUARE, VISITING } = require('./cases'), out8 = '(8) In long lines, go forward and back', list = [];
for (const dir of ['dances', ...(process.argv.includes('library') || workerData && workerData.library ? ['library/contradb'] : [])]) for (const f of fs.existsSync(path.join(root, dir)) ? fs.readdirSync(path.join(root, dir)).filter(f => f.endsWith('.txt')).sort() : []) list.push([f.replace('.txt', ''), fs.readFileSync(path.join(root, dir, f), 'utf8'), { lines: 1, sets: 3, passes: 2 }, dir]);
const add = (form, lead, b, text, sets) => list.push([`${text}${form ? `, ${form}` : ''}`, `${form ? `FormationBase: ${form}\n` : ''}A1\n${lead}\n(${b}) ${text}`, { lines: 1, sets, passes: 1 }, 'figure']);
for (const [b, t] of FIGS) add('', out8, b, t, 2); for (const [f, l, b, t] of LEADINS) add(f, l, b, t, 3); for (const [b, t] of TRIPLET) add('Triplet - Proper', out8, b, t, 1);
for (const [b, t] of SQUARE) add('Square', '(8) Heads forward and back', b, t, 1); for (const [b, t] of VISITING) add('Square', '(8) Heads lead to the right', b, t, 1);

function look([name, text, o]) {
  const c = Contra.compile(Contra.parseDance(text), o), N = Math.round(c.total / H), half = Math.round(0.5 / H), most = { turn: [0], pace: [0], push: [0] };
  for (const { id } of c.dancers) {
    const P = [], A = [0]; for (let n = 0; n <= N; n++) { P.push(Contra.poseAt(c, id, n * H)); if (n) A.push(A[n - 1] + wrap(P[n].a - P[n - 1].a)); }
    const say = (key, v, n) => { if (v > most[key][0]) { const k = c.calls.find(q => n * H < q.t1 - 1e-6) || c.calls[c.calls.length - 1]; most[key] = [v, `${id} at beat ${(n * H).toFixed(1)}, “${k.text}”`]; } };
    for (let n = 0; n <= N; n++) { const a = Math.max(0, n - half), b = Math.min(N, a + 2 * half); say('turn', Math.abs(A[b] - A[a]) * DEG, n); if (n) say('pace', Math.abs(A[n] - A[n - 1]) / H * DEG, n); if (n > 1 && n < N - 1) say('push', Math.hypot(P[n + 2].x - 2 * P[n].x + P[n - 2].x, P[n + 2].y - 2 * P[n].y + P[n - 2].y) / (4 * H * H), n); }
  }
  return most;
}
if (isMainThread) {
  const all = list.map(() => null); let next = 0, done = 0; const W = Math.min(4, require('os').cpus().length);
  for (let w = 0; w < W; w++) { const z = new Worker(__filename, { workerData: { library: process.argv.includes('library') } }), give = () => (next < list.length ? z.postMessage(next++) : z.terminate()); z.on('message', ([i, r]) => { all[i] = r; if (++done === list.length) report(all); give(); }); give(); }
} else parentPort.on('message', i => parentPort.postMessage([i, look(list[i])]));
function report(all) {
  let bad = 0; const says = { turn: v => `turns ${Math.round(v)}° in a beat`, pace: v => `turns at ${Math.round(v)}° a beat for a moment`, push: v => `is jolted (${v.toFixed(1)} m a beat, each beat)` };
  all.forEach((r, i) => { for (const key in MOST) if (r[key][0] > MOST[key] && !(key === 'push' && list[i][3].startsWith('library'))) { bad++; console.log(`FAIL  ${list[i][0]}: ${says[key](r[key][0])}: ${r[key][1]}`); } });
  const top = key => { const i = all.reduce((b, r, k) => (r[key][0] > all[b][key][0] ? k : b), 0); return `${says[key](all[i][key][0])} (${list[i][0]}, ${all[i][key][1]})`; };
  console.log(`${list.length} dances and moves, ${bad} moments no person could dance. The most anybody ${top('turn')}; ${top('pace')}; ${top('push')}`); process.exit(bad ? 1 : 0);
}
