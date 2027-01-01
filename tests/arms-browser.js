// Arms go round people, not through them (src/body/clear.js): every dance in dances/ and every move on its own, in 3D, as it's drawn. Every elbow, forearm and hand is measured against every body and head,
// and against every other arm, by a measure of its own (not the one the page uses). Half of them in trousers, half in long dresses: what people wear mustn't matter.
//   node tests/arms-browser.js            SHOW=1: the worst moments, by move
// A little contact is dancing (an arm round a back, one arm lying on another), and where the dance itself squeezes two people through a gap narrower than they are, an arm has nowhere to go. So:
// the share of moments when an arm is well inside somebody (6 cm), and for each of the moves people see most, no more than a few in all, once it's going.
const fs = require('fs'), path = require('path'), { FIGS, LEADINS, TRIPLET, SQUARE } = require('./cases');
function measure() {
  const RING = [[-0.13, 0.12, 0.17], [-0.03, 0.114, 0.158], [0.04, 0.1, 0.141], [0.13, 0.103, 0.146], [0.225, 0.113, 0.162], [0.295, 0.108, 0.176], [0.345, 0.09, 0.17], [0.378, 0.073, 0.142], [0.408, 0.06, 0.08], [0.43, 0.045, 0.05]];
  const at = (M, b, p) => [0, 1, 2].map(r => M[b * 12 + r * 4] * p[0] + M[b * 12 + r * 4 + 1] * p[1] + M[b * 12 + r * 4 + 2] * p[2] + M[b * 12 + r * 4 + 3]), mix = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);
  const into = (M, b, p) => { const o = b * 12, d = [0, 1, 2].map(r => p[r] - M[o + r * 4 + 3]); return [0, 1, 2].map(n => { const v = [M[o + n], M[o + 4 + n], M[o + 8 + n]]; return (v[0] * d[0] + v[1] * d[1] + v[2] * d[2]) / (v[0] ** 2 + v[1] ** 2 + v[2] ** 2); }); };
  const body = (M, p, r) => { const q = into(M, BONE.chest, p); if (q[2] < RING[0][0] || q[2] > RING[RING.length - 1][0]) return 0; let i = 0; while (q[2] > RING[i + 1][0]) i++; const u = (q[2] - RING[i][0]) / (RING[i + 1][0] - RING[i][0]), w = [1, 2].map(n => RING[i][n] + (RING[i + 1][n] - RING[i][n]) * u), e = (Math.abs(q[0] / w[0]) ** 2.5 + Math.abs(q[1] / w[1]) ** 2.5) ** 0.4 || 1e-3, l = Math.hypot(q[0], q[1]); return l / e - l + r; };
  const head = (M, p, r) => { const q = into(M, BONE.head, p), e = Math.hypot(q[0] / 0.1, q[1] / 0.088, (q[2] - 0.135) / 0.135) || 1e-3, l = Math.hypot(q[0], q[1], q[2] - 0.135); return l / e - l + r; };
  window.armsIn = (text, o, step, set) => {
    if (WARDROBE.set !== set) { WARDROBE.set = set; WARDROBE.v++; } const c = Contra.compile(Contra.parseDance(text), o), per = {}; let n = 0;
    for (let t = 0; t < c.total; t += step) { const k = c.calls[Contra.callIndexAt(c, t)], F = posed(peopleAt(c, t)), H = Contra.handsAt(c, t), going = t > k.t0 + 1.5 && t < k.t1 - 1.5; n += F.length;
      for (const f of F) for (const h of ['L', 'R']) { const S = at(f.M, BONE[h].arm, [0, 0, 0]), E = at(f.M, BONE[h].fore, [0, 0, 0]), W = at(f.M, BONE[h].hand, [0, 0, -0.235]), T = at(f.M, BONE[h].hand, [0, 0, -0.33]), hold = H[f.d.id][h];
        const pts = [[mix(S, E, 0.5), 0.037, 1], [mix(S, E, 0.7), 0.037], [mix(S, E, 0.85), 0.037], ...[0, 0.2, 0.4, 0.6, 0.8].map(u => [mix(E, W, u), 0.033]), ...(hold.touch ? [] : [0.15, 0.5, 0.9].map(u => [mix(W, T, u), 0.012]))];
        let most = 0, whose = null; for (const g of F) if (Math.hypot(g.x - f.x, g.y - f.y) < 1.1) for (const [p, r, top] of pts) { if (g === f && top) continue; const d = Math.max(body(g.M, p, r), head(g.M, p, r)) - (g === f ? 0.012 : 0); if (d > most) { most = d; whose = g; } }
        const q = per[k.fig || 'nothing'] || (per[k.fig || 'nothing'] = { deep: 0, going: 0, worst: 0, at: '' }); if (most > 0.06) { q.deep++; if (going) q.going++; } if (most > q.worst) { q.worst = most; q.at = `${f.d.id}'s ${h === 'L' ? 'left' : 'right'} arm in ${whose === f ? 'their own body' : whose.d.id} at beat ${t}, “${k.text}”`; } } }
    return { n, per }; };
}
(async () => {
  const { page, done, check } = await require('./page')(), o = '(8) In long lines, go forward and back', L = [], put = (form, lead, b, t, sets) => L.push([`${t} ${form}`, `${form ? `FormationBase: ${form}\n` : ''}A1\n${lead}\n(${b}) ${t}`, { lines: 1, sets, passes: 1, loop: false }]);
  const dir = path.join(__dirname, '..', 'dances'); for (const f of fs.readdirSync(dir)) if (f.endsWith('.txt')) L.push([f, fs.readFileSync(path.join(dir, f), 'utf8'), { lines: 1, sets: 3, passes: 1 }]);
  for (const [b, t] of FIGS) put('', o, b, t, 2); for (const [f, l, b, t] of LEADINS) put(f, l, b, t, 3); for (const [b, t] of TRIPLET) put('Triplet - Proper', o, b, t, 1); for (const [b, t] of SQUARE) put('Square', '(8) Heads forward and back', b, t, 1);
  const pages = await Promise.all([0, 1, 2, 3].map(async () => { const q = await page(); await q.evaluate(measure); return q; })), all = {}; let i = 0, n = 0, deep = 0;
  await Promise.all(pages.map(async q => { while (i < L.length) { const k = i++, [name, text, how] = L[k], r = await q.evaluate(([a, b, c]) => armsIn(a, b, 0.5, c), [text, how, k % 2 ? 'ball' : 'trousers']); n += r.n; for (const [fig, v] of Object.entries(r.per)) { const w = all[fig] || (all[fig] = { deep: 0, going: 0, worst: 0, at: '' }); deep += v.deep; w.deep += v.deep; w.going += v.going; if (v.worst > w.worst) { w.worst = v.worst; w.at = `${name}: ${v.at}`; } } } }));
  if (process.env.SHOW) for (const [f, v] of Object.entries(all).sort((a, b) => b[1].deep - a[1].deep).slice(0, 40)) console.log(`${f}: ${v.deep} (${v.going} going), at most ${(v.worst * 100).toFixed(0)} cm, ${v.at}`);
  check(100 * deep / n < 0.4, `An arm is well inside somebody at ${(100 * deep / n).toFixed(2)} of every 100 moments of ${L.length} dances and moves (it was 4 or so before clear.js)`);
  const seen = ['swing', 'circle', 'star', 'allemande', 'dosido', 'longLines', 'chain', 'promenade', 'promenadeAcross', 'rightLeftThrough', 'courtesyTurn', 'balance', 'madRobin', 'hey', 'twoHandTurn', 'petronella', 'downHall'].filter(f => all[f] && all[f].going > 10);
  check(!seen.length, `Hardly ever (10 moments at most), once they're going, in the moves people see most ${seen.map(f => `\n      ${f}: ${all[f].going}, ${(all[f].worst * 100).toFixed(0)} cm, ${all[f].at}`).join('')}`);
  await done();
})();
