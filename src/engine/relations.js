  // Who's who for one dancer at time t (Nicole): their partner; their neighbors, N1 the one in their hands-four now and
  // N2, N3 the next ones they'll meet along the set (The Caller's Box numbering: "your current neighbor is N1, your next
  // neighbor in the direction of progression is N2"); and their shadow, in a dance that names one: whoever they dance
  // its shadow moves with (The Caller's Box: "someone who is always in your hands-four at that point of the dance, who
  // is not your partner"). Neighbors only where the dance is made of hands-fours of ones and twos; `out` says which
  // end a couple waiting out is at (they have no neighbor until they come back in, so the next one met is N2).
  // The neighbor of the given couple's lark (or robin) in the hands-four they're in at time t, if any.
  function relationsNeighbor(c, k, lark, t) {
    const marks = []; c.passes.forEach(ps => [ps, ...(ps.stages || [])].forEach((st, s) => marks.push({ T: s ? st.t0 : ps.t0, groups: st.groups || [] })));
    const m = marks.filter(x => x.T <= t + 1e-6).pop() || marks[0]; if (!m) return null;
    const g = m.groups.find(g => g.ones === k.id || g.twos === k.id); if (!g || g.ones == null || g.twos == null) return null;
    const o = c.couples.find(q => q.id === (g.ones === k.id ? g.twos : g.ones)); return o ? (lark ? o.robin : o.lark) : null;
  }
  function relations(c, id, t) {
    const d = c.dancers.find(q => q.id === id); if (!d) return null;
    const k = c.couples.find(q => q.id === d.couple), lark = d.role === 'lark';
    const out = { id, partner: lark ? k.robin : k.lark, neighbors: [], shadow: null, out: null };
    const opp = cid => { const o = c.couples.find(q => q.id === cid); return o ? (lark ? o.robin : o.lark) : null; };
    const settings = [];
    c.passes.forEach((ps, p) => [ps, ...(ps.stages || [])].forEach((st, s) => settings.push({ T: s ? st.t0 : ps.t0, groups: st.groups || [], outs: st.outs || [] })));
    // (A dance that numbers its neighbors, "N2 neighbor swing", counts them from the top of the time through, as its card
    // does, even after it has moved on to the next one; otherwise N1 is whoever they're with now, as "progress to new
    // neighbors … neighbors swing" has it.)
    const numbered = c.calls.some(q => /\bN[2-9]\b|\b(2nd|second|3rd|third)\s+neighbou?rs?\b/i.test(q.text || ''));
    const at = Math.max(0, settings.filter(s => s.T <= t + 1e-6).length - 1);
    const top = c.passes[Math.min(c.passes.length - 1, c.perPass ? Math.floor(Math.max(0, t) / c.perPass) : 0)].t0;
    const now = numbered ? Math.min(at, settings.findIndex(s => s.T >= top - 1e-6)) : at;
    let n = 0, last;
    for (let i = now; i < settings.length && out.neighbors.length < 3; i++) {
      const g = settings[i].groups.find(g => g.ones === k.id || g.twos === k.id);
      const other = g && g.ones != null && g.twos != null ? (g.ones === k.id ? g.twos : g.ones) : null;
      if (i === now) {
        if (!other) { const o = settings[i].outs.find(o => (o.couple && o.couple.id || o.couple) === k.id); out.out = o ? o.end : null; n = 1; }
        if (!other && !out.out) break;   // (not a dance of hands-fours: a square, a set, a circle)
      }
      if (other && other !== last) { n++; out.neighbors.push({ n, id: opp(other), couple: other }); last = other; }
    }
    // The shadow: who they dance the moves that name shadows with. Shadows progress together, so it's the same person
    // all through the dance: whoever they dance those moves with most often, over every time through (at the ends of
    // the set a move can go without one, or with someone else).
    const named = c.calls.filter(q => q.who === 'shadows' || /\bshadows?\b/i.test(q.text || ''));
    const withWhom = q => { for (const s of q.together || []) if (s.length === 2 && s.includes(id)) return s[0] === id ? s[1] : s[0];
      for (const h of q.holds || []) if (h.b != null && !h.center) { if (h.a === id) return h.b; if (h.b === id) return h.a; } return null; };
    const votes = new Map();
    for (const q of named) {
      const w = withWhom(q); if (!w || w === out.partner) continue;
      const nb = relationsNeighbor(c, k, lark, q.t0); if (w === nb) continue;
      votes.set(w, (votes.get(w) || 0) + 1 / (1 + Math.abs((q.t0 + q.t1) / 2 - t) / 1000));
    }
    if (votes.size) out.shadow = [...votes].sort((x, y) => y[1] - x[1])[0][0];
    // (A move that names shadows without anyone being paired with them, "form a minor set with shadow and first
    // neighbor": as the simulator pairs shadows, the nearest dancer of the other role who is neither partner nor neighbor.)
    else if (named.length) {
      const pass = c.perPass ? Math.floor(Math.max(0, t) / c.perPass) : 0, q = named.find(q => q.pass === pass) || named[0];
      const me = planAt(c, id, q.t0), nb = relationsNeighbor(c, k, lark, q.t0);
      const cand = c.dancers.filter(o => o.role !== d.role && o.id !== out.partner && o.id !== nb).map(o => [o.id, dist(me, planAt(c, o.id, q.t0))]).filter(x => x[1] < 1.7).sort((x, y) => x[1] - y[1])[0];
      if (cand) { out.shadow = cand[0]; out.shadowGuessed = true; }
    }
    out.namesShadow = named.length > 0;
    return out;
  }

