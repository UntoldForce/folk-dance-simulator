// The moves people make (the move editor): paths of nodes, danced by anybody, anywhere, and kept in a dance's own text.
// node tests/moves.js
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const C = new Function(html.match(/<script id="engine">([\s\S]*?)<\/script>/)[1] + '\nreturn Contra;')();
let bad = 0, n = 0; const ok = (yes, what) => { n++; if (!yes) { bad++; console.log('FAIL  ' + what); } };
const near = (a, b, e = 0.02) => Math.abs(a - b) <= e, far = (p, q) => Math.hypot(p.x - q.x, p.y - q.y), up = Math.PI / 2;

// A trade by the right hand, a little like an allemande half, with a stop on the way back.
const TRADE = C.tidyMove({ name: 'Bramble Trade', beats: 4, size: 2, who: 'partners', about: 'Trade places, right hands.', people: [
  { key: 'L1', path: [{ x: 0, y: -0.6, a: up }, { x: 0.35, y: 0, look: 1 }, { x: 0, y: 0.6, a: -up }] }, { key: 'R1', path: [{ x: 0, y: 0.6, a: -up }, { x: -0.35, y: 0, look: 0 }, { x: 0, y: -0.6, a: up }] }],
  holds: [{ a: 0, ah: 'R', b: 1, bh: 'R', t0: 0.5, t1: 3.5 }] });
ok(TRADE && TRADE.people.length === 2 && TRADE.beats === 4, 'a move can be made from facts');

// --- Smooth, and exactly through its nodes ---
const LONG = C.tidyMove({ name: 'Wander', beats: 16, size: 1, people: [{ key: 'L1', path: [{ x: 0, y: 0, a: up }, { x: 1, y: 1, t: 4, pin: true }, { x: 2, y: 0 }, { x: 1, y: -1, stop: true }, { x: 0, y: -2, look: 'way' }, { x: -1.5, y: -1, t: 13, pin: true, look: 'way' }, { x: 0, y: 0, a: up + 2 * Math.PI }] }] });
{ const S = C.solveMove(LONG).people[0];
  LONG.people[0].path.forEach((q, i) => ok(far(S.at(S.T[i]), q) < 1e-6, `node ${i + 1} is on the path`)); ok(near(S.T[1], 4, 1e-9) && near(S.T[5], 13, 1e-9), 'pinned nodes keep their beats');
  const h = 0.01; let jump = 0, turn = 0; for (let t = h; t < 16 - h; t += h) { const a = S.at(t - h), b = S.at(t), c = S.at(t + h); jump = Math.max(jump, Math.hypot(a.x - 2 * b.x + c.x, a.y - 2 * b.y + c.y) / h / h); turn = Math.max(turn, Math.abs(c.a - b.a) / h); }
  ok(jump < 4, `no jerks along a path (${jump.toFixed(2)} m/beat²)`); ok(turn < 5, `no snapping round (${turn.toFixed(2)} rad/beat)`);
  const v = t => far(S.at(t - h), S.at(t + h)) / 2 / h; ok(v(0.01) < 0.01 && v(15.99) < 0.01 && v(S.T[3]) < 0.02, 'still at both ends, and at a stop'); }

// --- In a link, and back ---
for (const m of [TRADE, LONG]) { const s = C.packMove(m), back = C.unpackMove(s); ok(back && JSON.stringify(back) === JSON.stringify(m), `${m.name} comes back from a link the same (${s.length} letters)`);
  let caught = 0; for (let i = 0; i < 60; i++) { const k = (i * 7) % s.length, t = s.slice(0, k) + (s[k] === 'A' ? 'B' : 'A') + s.slice(k + 1); if (!C.unpackMove(t)) caught++; } ok(caught >= 58, `a damaged link is noticed (${caught} of 60)`); }
for (const x of [null, {}, { size: 2 }, { size: 2, people: [] }, { size: 5, people: [1, 2, 3, 4, 5] }, { size: 1, people: [{ path: [] }] }, { size: 1, people: [{ path: 'x' }] }]) ok(C.tidyMove(x) === null, 'nonsense isn’t a move: ' + JSON.stringify(x));
{ const m = C.tidyMove({ name: '<img src=x onerror=1> Hi', beats: 1e9, size: 1, people: [{ path: [{ x: 1e9, y: NaN }, { x: 'a', y: null, a: Infinity }] }] }); ok(m && !/[<>=]/.test(m.name) && m.beats <= 64 && Math.abs(m.people[0].path[0].x) <= 12 && m.people[0].path.every(q => Number.isFinite(q.x) && Number.isFinite(q.y)), 'wild numbers and names are put right'); }

// --- In a dance ---
const card = (form, a1, m) => `Title: Test\nFormation: ${form}\n\nA1\n${a1}\nA2\n(16) Circle left once\nB1\n(16) Partner swing\nB2\n(16) Long lines forward and back\n\n${m.map(q => 'Move:\t' + C.packMove(q)).join('\n')}\n`;
for (const form of ['Improper', 'Becket']) {
  const d = C.parseDance(card(form, '(4) Partner Bramble Trade\n(4) Neighbor Bramble Trade\n(8) Star left once', [TRADE])), c = C.compile(d);
  ok(d.parts[0].calls[0].fig === 'made' && d.parts[0].calls[0].who === 'partners' && d.parts[0].calls[1].who === 'neighbors', form + ': a line can name a made move and who dances it');
  ok(!c.warnings.some(w => w.level === 'bad' && /Trade/.test(w.text)), form + ': and it dances without a fault: ' + c.warnings.filter(w => /Trade/.test(w.text)).map(w => w.text)[0]);
  for (const q of c.couples) { const a = c.start[q.lark], b = c.start[q.robin], x = C.planAt(c, q.lark, 4 - 1e-6), y = C.planAt(c, q.robin, 4 - 1e-6); if (c.calls[0].together.some(g => g.includes(q.lark))) ok(far(a, y) < 0.12 && far(b, x) < 0.12, `${form}: partners trade places (${far(a, y).toFixed(2)}, ${far(b, x).toFixed(2)})`); }
  ok(c.calls[0].holds.some(h => h.ah === 'R' && h.bh === 'R'), form + ': by the right hand');
  let hop = 0; for (const z of c.dancers) for (let t = 0; t < 16; t += 0.02) hop = Math.max(hop, far(C.poseAt(c, z.id, t), C.poseAt(c, z.id, t + 0.02)) / 0.02); ok(hop < 2.5, form + `: nobody jumps (${hop.toFixed(2)} m/beat)`);
  const s = C.serialize(d), e = C.parseDance(s); ok(/^Move:/m.test(s) && e.parts[0].calls[0].made && e.parts[0].calls[0].made.id === TRADE.id && C.serialize(e) === s, form + ': the dance keeps its move when it’s saved');
}
{ const d = C.parseDance(card('Improper', '(8) Partner Bramble Trade\n(8) Star left once', [TRADE])), c = C.compile(d), t = c.calls[0]; ok(t.t1 - t.t0 === 8, 'it can be given other beats'); }
{ const d = C.parseDance('Title: T\nFormation: Improper\n\nA1\n(8) Partner Bramble Trade\n(8) Circle left once\n'); ok(d.parts[0].calls[0].fig !== 'made', 'without the move, the words are only words'); C.useMoves([TRADE]); const e = C.parseDance('Title: T\nFormation: Improper\n\nA1\n(8) Partner Bramble Trade\n(8) Circle left once\n'); ok(e.parts[0].calls[0].fig === 'made' && /^Move:/m.test(C.serialize(e)), 'a move kept on the device is known, and joins the dance'); C.useMoves([]); }
{ const d = C.parseDance('Title: T\nFormation: Improper\n\nA1\n(8) Star left once\n\nMove:\tAAAAAAAAAAAAAAAAAAAA\n'); ok(d.warnings.some(w => /damaged/.test(w.text)), 'a damaged move in a dance is said'); }

// Each size, from every place it could start.
const at = (r, k, of) => ({ x: r * Math.cos(k / of * 2 * Math.PI), y: r * Math.sin(k / of * 2 * Math.PI) });
const FOUR = C.tidyMove({ name: 'Quarter Drift', beats: 4, size: 4, people: ['L1', 'R1', 'L2', 'R2'].map((key, i) => { const spots = [[-0.7, -0.6], [0.7, -0.6], [0.7, 0.6], [-0.7, 0.6]], p = spots[i], q = spots[(i + 1) % 4]; return { key, path: [{ x: p[0], y: p[1], look: 'mid' }, { x: q[0], y: q[1], look: 'mid' }] }; }) });
{ const c = C.compile(C.parseDance(card('Improper', '(4) Quarter Drift\n(12) Star left once', [FOUR]))); ok(c.calls[0].fig === 'made' && !c.warnings.some(w => /Drift/.test(w.text) && w.level === 'bad'), 'a move for four: ' + c.warnings.map(w => w.text).filter(s => /Drift/.test(s))[0]);
  const g = c.calls[0].together.find(q => q.length === 4); ok(g && g.every(id => far(c.start[id], C.planAt(c, id, 4 - 1e-6)) > 0.8 && g.some(o => far(c.start[o], C.planAt(c, id, 4 - 1e-6)) < 0.1)), 'everybody moves on a place'); }
const EIGHT = C.tidyMove({ name: 'Grand Drift', beats: 8, size: 8, people: C.MOVE_KEYS[8].map((key, i) => { const S = C.compile(C.parseDance('Title: S\nFormation: Square\n\nA1\n(8) Circle left once\n')), id = Object.keys(S.start), p = S.start[id[i]], cx = id.reduce((s, k) => s + S.start[k].x / id.length, 0), cy = id.reduce((s, k) => s + S.start[k].y / id.length, 0); const x = p.x - cx, y = p.y - cy; return { key: { L: 'L', R: 'R' }[/L$/.test(id[i]) ? 'L' : 'R'] + id[i].match(/\d+(?=[LR])/)[0], path: [{ x, y, look: 'mid' }, { x: -y, y: x, look: 'mid' }] }; }) });
ok(EIGHT, 'a move for eight'); { const c = C.compile(C.parseDance(card('Square', '(8) Grand Drift\n(8) Circle left once', [EIGHT]))); ok(c.calls[0].fig === 'made' && c.dancers.every(d => far(c.start[d.id], C.planAt(c, d.id, 8 - 1e-6)) > 1), 'danced by a square: ' + c.warnings.map(w => w.text)[0]); const e = C.compile(C.parseDance(card('Improper', '(8) Grand Drift\n(8) Circle left once', [EIGHT]))); ok(e.warnings.some(w => /square/.test(w.text)), 'and anywhere else, a note says it needs one'); }
{ const c = C.compile(C.parseDance(card('Improper', '(16) Robins Wander', [LONG]))); const move = r => c.dancers.filter(d => d.role === r).map(d => { let m = 0; for (let t = 0; t < 16; t++) m = Math.max(m, far(c.start[d.id], C.planAt(c, d.id, t))); return m; }); ok(move('robin').every(m => m > 1.5) && move('lark').every(m => m < 0.2), 'a move for one, danced by the robins only'); }

// --- What a body can do ---
for (let i = 0; i < 4000; i++) { const r = k => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); }, h = C.handLimit({ f: r(1) * 4 - 2, s: r(2) * 4 - 2, z: r(3) * 4 - 1 }), L = C.LIMBS, d = Math.hypot(h.f, h.s - L.shoulderSide, h.z - L.shoulderUp), g = C.handLimit(h);
  if (d > L.arm + 0.05 || !(Number.isFinite(d))) { ok(false, `a hand ${d.toFixed(2)} m from its shoulder`); break; } if (Math.hypot(g.f - h.f, g.s - h.s, g.z - h.z) > 0.06) { ok(false, 'a hand that’s allowed is left alone: ' + JSON.stringify([h, g])); break; }
  const q = C.footLimit({ f: r(4) * 4 - 2, s: r(5) * 4 - 2, a: r(6) * 6 - 3 }); if (Math.abs(q.f) > 0.47 || q.s > 0.51 || q.s < -0.21 || q.a > 1.06 || q.a < -0.36) { ok(false, 'a foot where no foot goes'); break; } }
n++;
{ const m = C.tidyMove({ name: 'Wave Hello', beats: 4, size: 1, people: [{ key: 'L1', path: [{ x: 0, y: 0, a: up }, { x: 0, y: 0, a: up }], R: [{ t: 1, f: 0.2, s: 0.35, z: 1.7 }, { t: 3, f: 0.2, s: 0.5, z: 1.7 }], feet: [{ t: 1, h: 'L', f: 0.2, s: 0.1 }, { t: 2, h: 'L', f: 0, s: 0.1 }, { t: 3, h: 'R', f: 0.4, s: 0.1, kind: 'kick' }] }] }), c = C.stageMove(m), H = C.handsAt(c, 2).get ? null : C.handsAt(c, 2), id = c.dancers[0].id;
  ok(H && H[id].R.free && H[id].R.free.z > 1.6 && !H[id].L.free, 'a free hand goes where it’s sent'); ok(C.handsAt(c, 2)[id].R.x > 0.2, 'out to the right side'); const F = [0, 1.05, 2.05, 3].map(t => C.feetAt(c, id, t)); ok(F.every(f => f && f.L && f.R) && F[1].L.y > 0.12 && F[3].R.y > 0.25, 'the feet step where they’re told: ' + JSON.stringify(F.map(f => [f.L.y, f.R.y].map(y => +y.toFixed(2))))); }
{ const m = C.tidyMove({ name: 'Crash', beats: 2, size: 2, people: [{ key: 'L1', path: [{ x: 0, y: -2, a: up }, { x: 0, y: 2, a: up }] }, { key: 'R1', path: [{ x: 0, y: 2, a: -up }, { x: 0, y: -2, a: -up }] }], holds: [{ a: 0, ah: 'R', b: 1, bh: 'R', t0: 0, t1: 2 }] }), k = new Set(C.moveProblems(m).map(q => q.kind)); ok(k.has('fast') && k.has('bump') && k.has('stretch'), 'running, bumping and stretching are noticed: ' + [...k]); ok(!C.moveProblems(TRADE).length, 'and a good move has nothing said: ' + C.moveProblems(TRADE).map(q => q.text)); }

// --- Basic moves, opened as nodes --- (contra corners is for six, which a made move can’t be)
const { FIGS, LEADINS, SQUARE } = require('./cases'), turnOff = a => Math.abs((((a % 6.283185307) + 9.42477796) % 6.283185307) - Math.PI);
let traced = 0, worst = { e: 0 }, most = 0;
const trace = (form, lead, b, text) => {
  const c = C.compile(C.parseDance(`Title: T\nFormation: ${form}\n\nA1\n${lead ? lead + '\n' : ''}(${b}) ${text}\n`), { lines: 1, sets: 1, passes: 1, loop: false }), k = c.calls[c.calls.length - 1], ids = C.tracers(c, k); if (!ids) return ok(false, `${text}: nobody to trace`);
  const m = C.traceMove(c, k, ids); if (!m) return ok(false, `${text}: not traced (${ids})`); traced++; most = Math.max(most, ...m.people.map(p => p.path.length));
  const S = C.solveMove(m), p0 = C.planAt(c, ids[0], k.t0 + 1e-6), o = { x: p0.x - S.people[0].start.x, y: p0.y - S.people[0].start.y }; let e = 0, a = 0;
  ids.forEach((id, i) => { for (let t = 0.02; t < k.t1 - k.t0; t += 0.1) { const p = C.planAt(c, id, k.t0 + t), q = S.people[i].at(t); e = Math.max(e, Math.hypot(p.x - o.x - q.x, p.y - o.y - q.y)); a = Math.max(a, turnOff(p.a - q.a)); } }); if (e > worst.e) worst = { e, text };
  ok(e < 0.2 && a < 0.5, `${text}: as nodes it’s the same move (${(e * 100).toFixed(0)} cm, ${(a * 57.3).toFixed(0)}°)`); return { c, k, ids, m };
};
for (const [b, text] of FIGS) if (b) trace('Duple Minor - Improper', '', b, text); for (const [f, l, b, text] of LEADINS) if (!/contra corners/.test(text)) trace(f, l, b, text); for (const [b, text] of SQUARE) trace('Square', '(8) Heads forward and back', b, text);
ok(traced > 150 && most <= 48, `${traced} basic moves open as nodes (furthest out: ${worst.text}, ${(worst.e * 100).toFixed(1)} cm; at most ${most} nodes each)`);
// Somebody's own way of a basic move: used where that move comes up, and nowhere else.
{ const { c, k, m } = trace('Duple Minor - Improper', '', 8, 'Neighbor do-si-do once'), wide = C.tidyMove({ ...m, people: m.people.map(p => ({ ...p, path: p.path.map((q, i) => (i && i < p.path.length - 1 ? { ...q, x: q.x * 1.6 } : q)) })) }), text = card('Improper', '(8) Neighbor do-si-do once\n(8) Neighbor do-si-do 1 & 1/2', []);
  const wideOf = (c, t0) => { let w = 0; const id = c.dancers[0].id, x = C.planAt(c, id, t0 + 1e-6).x; for (let t = 0.1; t < 7.9; t += 0.1) w = Math.max(w, Math.abs(C.planAt(c, id, t0 + t).x - x)); return w; };
  const a = C.compile(C.parseDance(text)); C.useMine([{ sig: C.sayOf(k), move: wide }]); const b = C.compile(C.parseDance(text)); C.useMine([]); const again = C.compile(C.parseDance(text));
  ok(wideOf(b, 0) > wideOf(a, 0) * 1.4, `my do-si-do is danced where one comes up (${wideOf(a, 0).toFixed(2)} → ${wideOf(b, 0).toFixed(2)} m)`); ok(near(wideOf(b, 8), wideOf(a, 8), 1e-6), 'and not where a different one does'); ok(b.calls[0].fig === 'dosido' && near(wideOf(again, 0), wideOf(a, 0), 1e-9), 'it’s still a do-si-do, and putting it away puts it back'); }
// The engine's own steps, written out, are the same steps.
{ const { c, k, ids } = trace('Duple Minor - Improper', '', 4, 'Neighbor balance'), S = C.writtenSteps(c, ids[0], k.t0, k.t1); ok(S.length >= 3 && S.every(q => q.t >= 0 && q.t < 4 && Math.abs(q.f) < 0.5 && Math.abs(q.s) < 0.5), `a balance’s steps can be written out (${S.map(q => q.h + q.t.toFixed(1)).join(' ')})`); }
// --- Moves in a dance's link ---
{ const text = C.serialize(C.parseDance(card('Improper', '(4) Partner bramble trade\n(4) Partner bramble trade\n(8) Neighbor do-si-do', [TRADE]))), link = C.packDance(text), back = C.unpackDance(link), one = t => t.replace(/\n+/g, '\n').trim();
  ok(back && one(back) === one(text) && C.parseDance(back).parts[0].calls[0].fig === 'made', 'a dance’s link carries its moves'); ok(link.split('.').length === 2, 'once each'); ok(C.unpackDance(link.slice(0, -3)) === null, 'a link cut short isn’t a dance');
  const plain = C.packDance(card('Improper', '(16) Neighbor swing', [])); ok(!plain.includes('.') && C.unpackDance(plain), 'a dance without any has the link it always had'); }
// --- My way of a move that ends where it began: danced across the set as well as along it ---
{ const text = 'Title: T\nFormation: Improper\n\nA1\n(8) Neighbor do-si-do\n(8) Partner do-si-do\nA2\n(16) Circle left once', c = C.compile(C.parseDance(text)), k = c.calls[0], ids = C.tracers(c, k), m = structuredClone(C.traceMove(c, k, ids, { name: 'x' })); m.people.forEach(p => p.path.forEach((q, i) => { if (i && i < p.path.length - 1) { q.x *= 1.25; q.y *= 1.25; } }));
  C.useMine([{ sig: C.sayOf(k), move: m }]); const b = C.compile(C.parseDance(text)); C.useMine([]); const wider = i => ids.some(id => far(C.planAt(c, id, c.calls[i].t0 + 3), C.planAt(b, id, c.calls[i].t0 + 3)) > 0.03); ok(wider(0), 'my do-si-do, with neighbors'); ok(b.dancers.some(d => far(C.planAt(c, d.id, 11), C.planAt(b, d.id, 11)) > 0.03), 'and with partners, the other way round'); }

console.log(`${n} checks of made moves, ${bad} failed`); process.exit(bad ? 1 : 0);
