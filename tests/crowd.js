// Big dances (src/engine/copies.js): with a lot of dancers one line is worked out and the others are copies of it. Every dance in dances/ is danced both ways here, and nobody may be able to tell.
// Run: node tests/crowd.js
const fs = require('fs'), path = require('path'), at = p => path.join(__dirname, '..', p), w = {};
new Function('window', 'x', fs.readFileSync(at('index.html'), 'utf8').match(/<script id="engine">([\s\S]*?)<\/script>/)[1] + ';window.Contra = window.Contra || Contra;')(w);
const { Contra } = w; let failures = 0; const check = (ok, msg) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${msg}`); if (!ok) failures++; };
const far = (p, q) => Math.hypot(p.x - q.x, p.y - q.y), files = fs.readdirSync(at('dances')).filter(f => f.endsWith('.txt')), read = f => Contra.parseDance(fs.readFileSync(at('dances/' + f), 'utf8'));
// (A Four Facing Four's lines are close enough together to take hands with the wrong one, so three of its lines don't all do the same: a copy's do. In a visiting square two hands may be as near as each other, and either is taken.)
const ALONE = { 'sidmouth-swirl.txt': 9, 'visiting-square.txt': 1 };
let worst = 0, copied = 0; const bad = [], words = c => JSON.stringify([c.dancers, c.couples.map(k => [k.id, k.line, k.num, k.role, k.lark, k.robin]), c.passes.map(p => [p.groups.map(g => [g.line, g.ones, g.twos, g.members].join()).sort(), p.outs.map(o => o.couple).sort(), p.check]), c.puzzled.map(q => [q.id, q.t0, q.t1, q.why].join()).sort(), c.warnings.map(q => q.text)]);
for (const f of files) {
  const d = read(f), o = { lines: 3, sets: 4, passes: 3 }, a = Contra.compile(d, { ...o, copies: false }), b = Contra.compile(d, { ...o, copies: true }); if (!b.one) { if (!/grid/i.test(d.formation)) bad.push(`${f} isn't copied`); continue; } copied++;
  let off = 0, hands = 0; for (let t = 0.3; t < a.total; t += 3.71) { const H = Contra.handsAt(a, t), G = Contra.handsAt(b, t); for (const { id } of a.dancers) { off = Math.max(off, far(Contra.poseAt(a, id, t), Contra.poseAt(b, id, t)), far(Contra.planAt(a, id, t), Contra.planAt(b, id, t)), far(Contra.feetAt(a, id, t).L, Contra.feetAt(b, id, t).L), far(Contra.feetAt(a, id, t).R, Contra.feetAt(b, id, t).R)); for (const h of 'LR') hands = Math.max(hands, far(H[id][h], G[id][h])); } }
  if (Math.max(off, hands) > (ALONE[f] || 0.012)) bad.push(`${f}: ${off.toFixed(3)} m, hands ${hands.toFixed(3)} m`); if (!ALONE[f]) { worst = Math.max(worst, off, hands); if (words(a) !== words(b)) bad.push(`${f}: who's with whom`); }
}
check(!bad.length, `${copied} dances danced once and copied are the same as danced in full, to ${(worst * 1000).toFixed(0)} mm: places, feet, hands, who's with whom, and what's wrong ${bad.join('; ')}`);
{
  const d = read('butter.txt'), small = Contra.compile(d, { lines: 3, sets: 5, passes: 2 }), t = performance.now(), c = Contra.compile(d, { lines: 12, sets: 25, passes: 8 }); Contra.poseAt(c, '11.50L', 20); Contra.handsAt(c, 20); const ms = performance.now() - t;
  check(!small.one, `up to 60 dancers, every line is worked out, as ever (${small.dancers.length})`); check(c.dancers.length === 1200 && c.one.dancers.length === 100 && ms < 8000, `1,200 dancers are ready in ${(ms / 1000).toFixed(1)} s`);
  const p = Contra.poseAt(c, '0.7L', 33), q = Contra.poseAt(c, '11.7L', 33); check(Math.abs(q.x - p.x - 33) < 1e-9 && q.y === p.y && c.bounds.maxX - c.bounds.minX > 34, 'twelve lines, 3 m apart');
  const all = c.calls.every(k => !k.fours || k.fours.length === 12 * c.one.calls[c.calls.indexOf(k)].fours.length); check(all && Object.keys(Contra.handsAt(c, 12)).length === 1200 && Contra.relations(c, '11.7L', 20).partner === '11.7R', 'everybody has their hands, their hands-four and their partner');
}
for (const [f, lines, sets] of [['butter.txt', 3, 4], ['becket-in-the-kitchen.txt', 2, 5], ['square-test.txt', 4, 1], ['tempest-test.txt', 2, 3], ['circle-mixer-test.txt', 2, 4]]) {
  const d = read(f), p = Contra.floorPlan(d, { lines, sets }), c = Contra.compile(d, { lines, sets, passes: 3 }), x = c.bounds.maxX - c.bounds.minX, y = c.bounds.maxY - c.bounds.minY; check(p.dancers === c.dancers.length && Math.abs(p.x - x) < 0.3 && p.y - y > -0.3 && p.y - y < 1, `${f}: how much floor it takes is known without dancing it (${p.x.toFixed(1)} × ${p.y.toFixed(1)} m; ${x.toFixed(1)} × ${y.toFixed(1)} danced)`);
}
{
  const off = [], slow = []; for (const f of Object.keys(Contra.FORMATIONS)) for (const [lines, sets] of [[1, 1], [3, 4], [12, 25]]) try {
    const d = Contra.parseDance(`FormationBase: ${Contra.FORMATIONS[f].name}\nA1\n(8) Circle left once\n(8) Swing your partner`); d.formation = f; const p = Contra.floorPlan(d, { lines, sets }); if (!(p.dancers > 0 && p.x > 0 && p.y >= 0) || p.kind !== Contra.FORMATIONS[f].kind) off.push(`${f} ${lines} × ${sets}: ${JSON.stringify(p)}`);
    if (sets === 25 && !p.copies && p.dancers > 240) continue; const t = performance.now(), c = Contra.compile(d, { lines, sets, passes: 2 }); if (performance.now() - t > 6000) slow.push(f); if (c.dancers.length !== p.dancers) off.push(`${f} ${lines} × ${sets}: ${p.dancers} expected, ${c.dancers.length} danced`);
  } catch (e) { off.push(`${f} ${lines} × ${sets}: ${e.message}`); }
  check(!off.length && !slow.length, `every formation can be as small as it goes and as big, and its number of dancers is known beforehand ${off.join('; ')} ${slow.join(', ')}`);
}
console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed'); process.exit(failures ? 1 : 0);
