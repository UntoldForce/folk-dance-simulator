  // ---------- Many lines, danced once ----------
  // A big hall (Ryan: up to 1000 dancers, as at Dance Flurry). Every line of a contra does the same thing at the same time, so for a lot of
  // dancers one line is worked out and the others are copies of it, each standing in its own place across the hall. Working out each of ten
  // long lines took ten times as long, and more. A copy is a compiled dance like any other: everyone in it has a name, a place and
  // hands, and whoever reads it needn't know.
  //   c.one: the line that was worked out (a compiled dance itself); c.from: whose copy each dancer is, { '3.7L': { id: '0.7L', dx: 9 } }.
  // Small dances are worked out in full, as they always were. So are the ones whose lines dance with each other (a grid) and a Sicilian circle.
  const COPY_OVER = 60, COPY_KINDS = new Set(['longways', 'becket', 'triple', 'set', 'tempest', 'f4f', 'square']);
  // How many lines to copy for this dance: 0, if it's to be worked out in full. (`opts.copies`: true or false to say so.)
  function linesToCopy(dance, opts) {
    const F = FORMATIONS[dance.formation] || FORMATIONS.improper, n = opts.lines || 2; if (n < 2 || F.grid || opts.copies === false || !COPY_KINDS.has(F.kind)) return 0;
    return opts.copies || n * layoutFloor(1, opts.sets || 3, { ...DEFAULTS, ...(opts.params || {}) }, F).dancers.length > COPY_OVER ? n : 0;
  }
  // How much floor a dance takes, without dancing it: { dancers, x and y (how far across the hall and along it, in metres, from the first place to the last, with room at the ends for couples waiting out), kind, copies (whether its lines are copied from one) }.
  function floorPlan(dance, opts = {}) {
    const F = FORMATIONS[dance.formation] || FORMATIONS.improper, sets = opts.sets || 3, round = F.kind === 'sicilian', { dancers, start } = layoutFloor(round ? 1 : opts.lines || 2, round ? Math.max(SICILIAN_MIN, sets) : sets, DEFAULTS, F), p = Object.values(start), wide = q => Math.max(...p.map(z => z[q])) - Math.min(...p.map(z => z[q]));
    return { dancers: dancers.length, x: wide('x'), y: wide('y') + (/longways|becket|triple/.test(F.kind) ? 2 : 0), kind: F.kind, copies: !F.grid && COPY_KINDS.has(F.kind) };
  }
  // Something worked out for a line, moved to another: names changed (`to`), and places moved across by dx.
  function movedAcross(v, to, dx, k) {
    if (typeof v === 'string') return to.get(v) || v; if (typeof v === 'function') return u => movedAcross(v(u), to, dx, k); if (!v || typeof v !== 'object' || v instanceof Map) return v;
    if (Array.isArray(v)) return v.map(q => movedAcross(q, to, dx, k)); const out = {};
    for (const n in v) out[to.get(n) || n] = n === 'line' ? k : typeof v[n] === 'number' ? (n === 'cx' || n === 'x' && typeof v.y === 'number' ? v[n] + dx : v[n]) : movedAcross(v[n], to, dx, k);
    return out;
  }
  function copyLines(one, n, dance, opts) {
    const F = FORMATIONS[dance.formation] || FORMATIONS.improper, L = layoutFloor(n, opts.sets || 3, one.P, F).lines, one0 = layoutFloor(1, opts.sets || 3, one.P, F).lines[0].cx, from = {};
    const lines = L.map(({ cx }, k) => { const dx = cx - one0, name = id => k + id.slice(id.indexOf('.')), to = new Map([...one.dancers, ...one.couples].map(q => [q.id, name(q.id)])); for (const d of one.dancers) from[to.get(d.id)] = { id: d.id, dx, line: k }; return { k, dx, to, move: v => movedAcross(v, to, dx, k) }; });
    const each = list => lines.flatMap(l => l.move(list || [])), all = o => Object.assign({}, ...lines.map(l => l.move(o)));
    // (Worked out when somebody first asks: hardly anybody does.)
    const later = (o, name, make) => { let v; Object.defineProperty(o, name, { enumerable: true, configurable: true, get: () => (v === undefined ? (v = make()) : v), set: q => { v = q; } }); };
    const segs = {}; for (const l of lines) for (const d of one.dancers) later(segs, l.to.get(d.id), () => one.segs[d.id].map(s => ({ ...s, f: l.move(s.f) })));
    const calls = one.calls.map(k => { const q = { ...k }; for (const name of ['holds', 'together', 'fours']) if (k[name]) later(q, name, () => each(k[name])); delete q.fives; return q; });
    const stage = s => { const q = { ...s }; for (const name of ['groups', 'outs']) if (s[name]) later(q, name, () => each(s[name])); return q; };
    const passes = one.passes.map(p => { const q = stage(p); if (p.stages) q.stages = p.stages.map(stage); if (p.want) later(q, 'want', () => all(p.want)); if (p.check) q.check = { ...p.check, good: p.check.good * n, total: p.check.total * n, off: each(p.check.off) }; return q; });
    const xs = lines.map(l => l.dx), b = one.bounds, c = { ...one, dancers: each(one.dancers), couples: lines.flatMap(l => one.couples.map(k => l.move({ id: k.id, line: 0, num: k.num, role: k.role, lark: k.lark, robin: k.robin, waits: k.waits }))), start: all(one.start), final: all(one.final), segs, calls, passes, puzzled: each(one.puzzled),
      bounds: { ...b, minX: b.minX + Math.min(...xs), maxX: b.maxX + Math.max(...xs) } };
    delete c.feet; delete c.sway; delete c.flow; delete c.paced;
    for (const [name, value] of Object.entries({ one, from, copyMoves: lines, lastFeet: { t: NaN, of: {} }, lastPose: { t: NaN, of: null } })) Object.defineProperty(c, name, { value });
    return c;
  }
  // Where a copy is, from where the dancer it's a copy of is.
  const across = (p, dx) => (p ? { ...p, x: p.x + dx } : p), copyOf = (c, id, read) => { const f = c.from[id]; return across(read(c.one, f.id), f.dx); };
  // (Where the first line is at the last moment anybody asked about is kept: whoever draws the others will ask for the same again.)
  const copyPose = (c, id, t) => { const f = c.from[id], m = c.lastPose; if (m.t !== t) { m.t = t; m.of = new Map(); } let p = m.of.get(f.id); if (!p) m.of.set(f.id, p = poseAt(c.one, f.id, t)); return { ...p, x: p.x + f.dx }; };
  const copyFeet = (c, id, t) => { const f = c.from[id], m = c.lastFeet; if (m.t !== t) { m.t = t; m.of = {}; } const q = m.of[f.id] || (m.of[f.id] = feetAt(c.one, f.id, t)); return { ...q, L: across(q.L, f.dx), R: across(q.R, f.dx) }; };
  const copySteps = (c, id, until) => { const f = c.from[id], st = stepsOf(c.one, f.id, until), go = q => ({ ...q, a: across(q.a, f.dx), b: across(q.b, f.dx), ...(q.kick ? { kick: across(q.kick, f.dx) } : {}) }); return { ...st, start: { L: across(st.start.L, f.dx), R: across(st.start.R, f.dx) }, L: st.L.map(go), R: st.R.map(go) }; };
  const copyHands = (c, t, o) => { const H = handsAt(c.one, t, o); return Object.assign({}, ...c.copyMoves.map(l => l.move(H))); };
