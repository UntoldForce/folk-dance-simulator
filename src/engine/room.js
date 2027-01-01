  // ---------- How much room a dance wants, and which way ----------
  // Nicole's idea: does a dance want more room along the set, or between sets? A caller can then ask for more, shorter lines or fewer, longer ones.
  // The simulator's hall is roomy, and its dancers never stray, so there every dance has room enough. So this squeezes them, as a full hall does: couples closer
  // together along the set, and the sets closer together. Then it watches how near people come to those they aren't dancing with: the hands-four next along, and the next set over.
  // (Only longways sets that progress. The dance on the floor isn't touched: this is a hall of its own.)
  const SQUEEZED = { neighborGap: 0.8, lineSpacing: 2.3 };   // (m; about as close as a full hall gets: a usual one has a metre or more along the set, and 2.5 to 3 from set to set)
  const TOO_NEAR = 0.75;                                     // (m between two people's middles: nearer, and elbows meet)
  const ROOM_AT = { along: 1.5, between: 0.9 };              // (how crowded it must be to be worth a caller's while; about one dance in six each way: DESIGN.md)
  // { along, between: { score, t, text } | and which move it's most at; wants: 'along', 'between', 'both' or 'neither' }; null where it can't tell.
  function roomFor(dance, opts = {}) {
    const params = { ...(opts.params || {}), ...SQUEEZED }, c = compile(dance, { lines: 2, sets: 4, passes: 2, params, copies: false });
    if (!/^(longways|becket)$/.test(c.kind) || c.passes.length < 2 || c.progression.firstBad >= 0) return null;
    const pass = c.passes[1], couple = {}, out = { along: {}, between: {} }; let looks = 0;
    for (const k of c.couples) couple[k.lark] = couple[k.robin] = k.id;
    for (let t = c.perPass + 0.01; t < 2 * c.perPass; t += 0.5) {
      // Who dances with whom at this moment (the last time the hands-fours changed).
      const now = (pass.stages || []).filter(q => q.t0 <= t).pop() || pass, four = {}, i = callIndexAt(c, t);
      (now.groups || pass.groups).forEach((g, n) => { for (const k of [g.ones, g.twos]) if (k) four[k] = n; });
      const at = c.dancers.map(d => ({ ...planAt(c, d.id, t), line: d.line, four: four[couple[d.id]] })).filter(p => p.four != null); looks += at.length;
      at.forEach((a, n) => { for (let m = 0; m < n; m++) { const b = at[m], gap = TOO_NEAR - dist(a, b); if (a.four === b.four || gap <= 0) continue; const way = a.line === b.line ? out.along : out.between; way[i] = (way[i] || 0) + gap * gap; } });
    }
    const sum = way => { const all = Object.entries(way).sort((a, b) => b[1] - a[1]), k = all[0] && c.calls[all[0][0]]; return { score: 1000 * all.reduce((s, q) => s + q[1], 0) / looks, ...(k ? { t: k.t0 - c.perPass, text: k.text } : {}) }; };
    const along = sum(out.along), between = sum(out.between), A = along.score >= ROOM_AT.along, B = between.score >= ROOM_AT.between;
    return { along, between, wants: A && B ? 'both' : A ? 'along' : B ? 'between' : 'neither' };
  }
