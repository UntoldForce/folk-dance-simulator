  // ---------- Hands ----------
  // Who holds whose hand during each figure, as { a, ah, b, bh, u0, u1 }: dancer index a's hand ah ('R', 'L', or
  // 'near' for whichever hand is toward the other) holds b's hand bh from u0 to u1 through the figure. bh can also be
  // a place on b ('back': a hand at the middle of their back; 'shoulderR'/'shoulderL': on their shoulder), which b
  // doesn't hold. A hold with `center` (a star) reaches into the middle of those dancers instead. Figures not listed
  // are danced without hands.
  const hold = (a, ah, b, bh, u0 = 0, u1 = 1) => ({ a, ah, b, bh, u0, u1 });
  const BODY_SPOTS = new Set(['back', 'shoulderR', 'shoulderL']);
  const ballroom = (l, r) => [hold(l, 'L', r, 'R', 0.15, 0.85), hold(l, 'R', r, 'back', 0.15, 0.85), hold(r, 'L', l, 'shoulderR', 0.15, 0.85)].map(h => ({ ...h, frame: true }));
  // Who each dancer is nearest at a moment of a figure (to find who meets whom), among those `ok` allows.
  const nearestAt = (fns, i, u, ok) => { const p = fns[i](u); let best = null, bd = Infinity;
    fns.forEach((f, j) => { if (j === i || !ok(j)) return; const q = f(u), d = Math.hypot(p.x - q.x, p.y - q.y); if (d < bd) { bd = d; best = j; } }); return best; };
  // Hands joined with your neighbours in the wave the figure ends in, from u0 to the end.
  const waveHolds = (name, u0) => (ps, call, ctx) => waveNeighbours(FIGURES[name].plan(ps, call, ctx).map(f => f(1))).map(([i, j]) => hold(i, 'near', j, 'near', u0, 1));
  const roleAt = (ctx, i) => (ctx.keys && ctx.keys[i] ? ctx.keys[i][0] : i === 0 ? 'L' : 'R');
  const larkFirst = ctx => (roleAt(ctx, 1) === 'L' && roleAt(ctx, 0) !== 'L' ? [1, 0] : [0, 1]);
  // Neighbors around a ring (in order around its middle) hold near hands.
  const ringHolds = (ps, u0, u1) => {
    if (ps.length < 3) return ps.length === 2 ? [hold(0, 'near', 1, 'near', u0, u1)] : [];
    const c = centroid(ps), order = ps.map((d, i) => i).sort((i, j) => angleTo(c, ps[i]) - angleTo(c, ps[j]));
    return order.map((i, k) => hold(i, 'near', order[(k + 1) % order.length], 'near', u0, u1));
  };
  const sameHand = (h, u0, u1) => ps => [hold(0, h, 1, h, u0, u1)];
  // Dancers standing in one or more rings round a middle (split where the distance from it jumps by half a metre): each
  // holds near hands with the dancers either side in their ring, where they're within reach (1.6 m).
  const ringsHolds = ps => {
    const c = centroid(ps), byR = ps.map((d, i) => i).sort((i, j) => dist(c, ps[i]) - dist(c, ps[j])), rings = [[]];
    byR.forEach((i, n) => { if (n && dist(c, ps[i]) - dist(c, ps[byR[n - 1]]) > 0.5) rings.push([]); rings[rings.length - 1].push(i); });
    return rings.flatMap(r => { const o = r.slice().sort((i, j) => angleTo(c, ps[i]) - angleTo(c, ps[j]));
      return o.length < 2 ? [] : o.map((i, k) => [i, o[(k + 1) % o.length]]).filter(([i, j], k) => (o.length > 2 || k === 0) && dist(ps[i], ps[j]) < 1.6).map(([i, j]) => hold(i, 'near', j, 'near')); });
  };
  // A line side by side facing F: each takes the right hand of the one on their right in their left.
  // The order a hands-four stands in its line going down the hall, from the left end as you face down (see downHall).
  const hallOrder = (ps, ctx) => [0, 1, 2, 3].sort((i, j) => Math.abs(ps[j].x - ps[i].x) > 0.3 ? ps[j].x - ps[i].x : Math.sign((ps[i].x + ps[j].x) / 2 - ctx.cx) * (ps[i].y - ps[j].y));
  const lineHolds = (ps, F, u0, u1, idx = ps.map((d, i) => i)) => {
    const rx = Math.sin(F), ry = -Math.cos(F), o = idx.slice().sort((i, j) => (ps[i].x * rx + ps[i].y * ry) - (ps[j].x * rx + ps[j].y * ry));
    return o.slice(1).map((j, k) => hold(o[k], 'R', j, 'L', u0, u1));
  };
  // Pairs of partners (L1 with R1 ...) among the dancers of a plan, by their keys.
  const partnerPairs = ctx => (ctx.keys || []).flatMap((k, i) => (k[0] === 'L' && ctx.keys.indexOf('R' + k.slice(1)) >= 0 ? [[i, ctx.keys.indexOf('R' + k.slice(1))]] : []));
  const HOLDS = {
    made: (ps, call, ctx) => madeHolds(ps, call, ctx),   // (see the moves people make)
    // (Held from when they've come together, a fifth of the way in, as the allemande plan has it, until they part.)
    allemande: (ps, call) => sameHand(handOf(call, ps[0], ps[1]), 0.2, 0.8)(ps),
    armTurn: (ps, call) => sameHand(call.side, 0.12, 0.88)(ps),
    handTurn: (ps, call) => sameHand(call.side, 0.08, 0.92)(ps),
    bentleyAllemande: (ps, call) => sameHand(call.side, 0.1, 0.9)(ps),
    twoHandTurn: () => [hold(0, 'R', 1, 'L', 0.08, 0.92), hold(0, 'L', 1, 'R', 0.08, 0.92)],
    balance: (ps, call) => (call.hand ? sameHand(call.hand, 0, 1)(ps) : []),
    pullBy: (ps, call) => sameHand(call.hand, 0, 0.6)(ps),
    boxTheGnat: sameHand('R', 0, 1),
    swatTheFlea: sameHand('L', 0, 1),
    // Swing (ballroom hold): his left hand holds her right out to the side, his right arm goes round to her left shoulder
    // blade, her left hand rests on his right shoulder (`frame`: held as in a ballroom; see handGeometry).
    // (Held from when they've come together, 15% of the way in, as the swing plan has it, until they open out.)
    swing: (ps, call, ctx) => { const [l, r] = larkFirst(ctx); return ballroom(l, r); },
    californiaTwirl: (ps, call, ctx) => { const [l, r] = larkFirst(ctx); return [hold(l, 'R', r, 'L')]; },
    starThrough: (ps, call, ctx) => { const [l, r] = larkFirst(ctx); return [hold(l, 'R', r, 'L', 0, 0.8)]; },
    // Courtesy turn: left hands joined in front, the lark's right hand at the small of her back.
    courtesyTurn: (ps, call, ctx) => { const [l, r] = larkFirst(ctx); return [hold(l, 'L', r, 'L'), hold(l, 'R', r, 'back')]; },
    turnAsCouple: () => [hold(0, 'near', 1, 'near')],
    butterflyWhirl: () => [hold(0, 'near', 1, 'near')],
    gate: () => [hold(0, 'near', 1, 'near')],
    rollAway: () => [hold(0, 'near', 1, 'near', 0, 0.9)],
    halfSashay: () => [hold(0, 'near', 1, 'near', 0, 0.9)],
    poussette: (ps, call) => whoSets(call.who === 'neighbors' ? 'neighbors' : 'partners', { L1: 0, R1: 1, L2: 2, R2: 3 })
      .flatMap(([i, j]) => [hold(i, 'R', j, 'L'), hold(i, 'L', j, 'R')]),
    coupleDosido: (ps, call) => whoSets(call.who === 'neighbors' ? 'neighbors' : 'partners', { L1: 0, R1: 1, L2: 2, R2: 3 })
      .map(([i, j]) => hold(i, 'near', j, 'near')),
    // Long lines: hands along each side, with whoever is beside you (across hands-fours too: see linesAcross).
    // (In a circle, a circle mixer's ring or a Sicilian circle's inner and outer rings, each ring holds hands all round:
    // Nicole's step-by-step checks found a circle mixer's ring split in two between partners.)
    longLines: (ps, call, ctx) => ctx.sq && ps.length > 4 ? ringsHolds(ps) : [-1, 1].flatMap(side => { const on = ps.map((d, i) => i).filter(i => Math.sign(ps[i].x - ctx.cx) === side).sort((i, j) => ps[i].y - ps[j].y);
      return on.slice(1).filter((j, k) => Math.abs(ps[j].y - ps[on[k]].y) < 1.6 * ctx.p.neighborGap).map((j, k) => hold(on[k], 'near', j, 'near')); }),
    shortLines: (ps, call) => lineHolds(ps, shortLineFacing(ps, call), call.fb ? 0.25 : 0.6, 1),
    circle: ps => ringHolds(ps, 0.08, 0.92),
    balanceRing: ps => ringHolds(ps, 0, 1),
    star: (ps, call) => ps.map((d, i) => ({ a: i, ah: call.side === 'L' ? 'L' : 'R', center: true, u0: 0.1, u1: 0.9 })),
    facingStar: (ps, call, ctx) => { const st = facingStarSetup(ps, call, ctx);
      return [...ps.map((d, i) => ({ a: i, ah: st.center(i), center: true, u0: 0.1, u1: 0.9 })), ...st.pairs.map(([i, j]) => hold(i, st.free(i), j, st.free(j), 0.15, 0.85))]; },
    starPromenade: (ps, call, ctx) => { const { role, hand } = starPromenadeWho(call), other = hand === 'R' ? 'L' : 'R', mates = starPromenadeMates(ps, call, ctx);
      return ps.flatMap((d, i) => { const mate = mates[i];
        if (roleAt(ctx, i) !== role) return [];
        // (The hand in the middle, and near arms round each other's backs.)
        return [{ a: i, ah: hand, center: true, u0: 0.15, u1: 1 }, ...(mate >= 0 ? [hold(i, other, mate, 'back', 0.15, 1), hold(mate, hand, i, 'back', 0.15, 1)] : [])]; }); },
    // Chain: the travellers take hands passing in the middle, then courtesy turn with the one across.
    chain: (ps, call, ctx) => {
      const mover = call.who === 'larks' ? 'L' : 'R', hand = mover === 'R' ? 'R' : 'L', movers = ps.map((d, i) => i).filter(i => roleAt(ctx, i) === mover);
      const out = movers.length === 2 ? [hold(movers[0], hand, movers[1], hand, 0.15, 0.35)] : [];
      for (const m of movers) {
        const t = ps.map((d, i) => i).find(i => roleAt(ctx, i) !== mover && Math.sign(ps[i].x - ctx.cx) !== Math.sign(ps[m].x - ctx.cx));
        if (t != null) {
          // (A larks chain mirrors it: right hands joined, the robin's left hand at the lark's back.)
          out.push(hold(t, mover === 'R' ? 'L' : 'R', m, mover === 'R' ? 'L' : 'R', 0.5, 1), hold(t, mover === 'R' ? 'R' : 'L', m, 'back', 0.5, 1)); }
      }
      return out;
    },
    // Right and left through: courtesy turn with the one who crossed beside you.
    rightLeftThrough: (ps, call, ctx) => ps.map((d, i) => i).filter(i => roleAt(ctx, i) === 'L').flatMap(l => {
      const r = ps.map((d, i) => i).find(i => roleAt(ctx, i) === 'R' && Math.sign(ps[i].x - ctx.cx) === Math.sign(ps[l].x - ctx.cx));
      return r == null ? [] : [hold(l, 'L', r, 'L', 0.5, 1), hold(l, 'R', r, 'back', 0.5, 1)];
    }),
    openChain: (ps, call, ctx) => {
      const mover = call.who === 'larks' ? 'L' : 'R', h = mover === 'R' ? 'R' : 'L', g = mover === 'R' ? 'L' : 'R', movers = ps.map((d, i) => i).filter(i => roleAt(ctx, i) === mover);
      if (movers.length !== 2) return [];
      const out = [hold(movers[0], h, movers[1], h, 0.18, 0.34)];
      for (const m of movers) {
        const other = movers.find(o => o !== m), t = ps.map((d, i) => i).find(i => roleAt(ctx, i) !== mover && Math.sign(ps[i].x - ctx.cx) === Math.sign(ps[other].x - ctx.cx));
        if (t != null) out.push(hold(m, g, t, g, 0.45, 1));
      }
      return out;
    },
    contraCorners: (ps, call, ctx) => cornersPlan(ps, call, ctx).holds,
    swingThrough: (ps, call, ctx) => waveHolds('swingThrough', 0.9)(ps, call, ctx),
    // The wave down the middle: the two in the middle of each hands-four hold hands.
    // (Within the hands-four here; the line is joined across hands-fours where the dance is put together.)
    // A ricochet: the two press palms, like a high ten, as they bounce off each other (`palm`: nobody is held; the 3D view and the words say so).
    hey: (ps, call, ctx) => (call.ricochet ? heyPlan(ps, call, ctx).touches || [] : []).flatMap(q => [hold(q.i, 'R', q.j, 'L', q.u, q.v), hold(q.i, 'L', q.j, 'R', q.u, q.v)]).map(h => ({ ...h, palm: true })),
    centerWave: (ps, call, ctx) => middleLine(FIGURES.centerWave.plan(ps, call, ctx).map(f => f(1)), ctx.cx).map(([i, j]) => hold(i, 'near', j, 'near', 0.7, 1)),
    // Arch and dive: each couple holds inside hands (the arch is the archers' joined hands).
    archDive: (ps, call, ctx) => [['1'], ['2']].flatMap(([n]) => { const cp = [0, 1, 2, 3].filter(i => (ctx.keys[i] || '')[1] === n); return cp.length === 2 ? [hold(cp[0], 'near', cp[1], 'near')] : []; }),
    // Square through (and rights and lefts): a hand with each one met, right then left..., as in a pull by.
    squareThrough: (ps, call, ctx) => {
      const n = Math.max(1, Math.round(call.turns || 2)), fns = FIGURES.squareThrough.plan(ps, call, ctx), out = [];
      const w = ctx.sq && ps.every(d => Math.abs(d.x) > 1) ? 0.25 : 0, U = u => w + (1 - w) * u;
      for (let k = 0; k < n; k++) {
        const u = U((k + 0.5) / n), h = k % 2 ? 'L' : 'R', seen = new Set();
        ps.forEach((d, i) => { const j = nearestAt(fns, i, u, () => true), key = [i, j].sort().join();
          if (j != null && !seen.has(key)) { seen.add(key); out.push(hold(i, h, j, h, U((k + (k ? 0.2 : 0)) / n), U((k + 0.6) / n))); } });   // after turning to face them
      }
      return out;
    },
    // Give and take: the takers take two hands with the one opposite and pull them back across.
    giveAndTake: (ps, call, ctx) => {
      const taker = call.who === 'larks' ? 'L' : 'R', fns = FIGURES.giveAndTake.plan(ps, call, ctx);
      return ps.flatMap((d, i) => { if (roleAt(ctx, i) !== taker) return [];
        const j = nearestAt(fns, i, 0.5, j => roleAt(ctx, j) !== taker);
        return j == null ? [] : [hold(i, 'R', j, 'L', 0.4, 0.95), hold(i, 'L', j, 'R', 0.4, 0.95)]; });
    },
    // Flutterwheel: the leaders join right hands in the middle, then each takes the one they bring across on her left arm.
    flutterwheel: (ps, call, ctx) => {
      const lead = call.reverse ? 'L' : 'R', fns = FIGURES.flutterwheel.plan(ps, call, ctx), leads = ps.map((d, i) => i).filter(i => roleAt(ctx, i) === lead), out = [];
      if (leads.length === 2) out.push(hold(leads[0], lead === 'R' ? 'R' : 'L', leads[1], lead === 'R' ? 'R' : 'L', 0.12, 0.5));
      for (const i of leads) { const j = nearestAt(fns, i, 0.6, j => roleAt(ctx, j) !== lead); if (j != null) out.push(hold(i, lead === 'R' ? 'L' : 'R', j, lead === 'R' ? 'R' : 'L', 0.5, 0.95)); }
      return out;
    },
    // Slice: hands along each side, as in long lines.
    slice: (ps, call, ctx) => HOLDS.longLines(ps, call, ctx),
    // Forward and back: a whole ring holds hands all round; couples (heads, sides) hold inside hands.
    forwardBack: (ps, call, ctx) => (ps.length > 4 ? ringHolds(ps, 0, 1) : partnerPairs(ctx).map(([l, r]) => hold(l, 'near', r, 'near'))),
    // Waves: hands with the dancers beside you in the wave, once you're in it (or throughout a balance).
    formWave: (ps, call, ctx) => waveHolds('formWave', 0.7)(ps, call, ctx),
    passOcean: (ps, call, ctx) => waveHolds('passOcean', 0.75)(ps, call, ctx),
    tradeWave: (ps, call, ctx) => waveHolds('tradeWave', 0.85)(ps, call, ctx),
    slideWave: (ps, call, ctx) => waveHolds('slideWave', 0.85)(ps, call, ctx),
    circulate: (ps, call, ctx) => waveHolds('circulate', 0.85)(ps, call, ctx),
    walkDodge: (ps, call, ctx) => waveHolds('walkDodge', 0.85)(ps, call, ctx),
    scootBack: (ps, call, ctx) => waveHolds('scootBack', 0.9)(ps, call, ctx),
    spinTop: (ps, call, ctx) => waveHolds('spinTop', 0.9)(ps, call, ctx),
    balanceWave: ps => waveNeighbours(ps).map(([i, j]) => hold(i, 'near', j, 'near')),
    promenadeAcross: (ps, call, ctx) => promenadePairs(ps, ctx, call.who).flatMap(([l, r]) => [hold(l, 'R', r, 'R', 0.05, 1), hold(l, 'L', r, 'L', 0.05, 1)]),
    promenadeAround: (ps, call, ctx) => ctx.sq ? HOLDS.promenade(ps, call, ctx) : promenadePairs(ps, ctx, call.who).flatMap(([l, r]) => [hold(l, 'R', r, 'R', 0.15, 0.85), hold(l, 'L', r, 'L', 0.15, 0.85)]),
    dixieTwirl: ps => lineHolds(ps, ps[0].a != null ? ps[0].a : -Math.PI / 2, 0, 1),
    castAcross: (ps, call, ctx) => { const lead = call.who === 'larks' ? 'L' : 'R', two = ps.map((d, i) => i).filter(i => roleAt(ctx, i) === lead);
      return two.length === 2 ? [hold(two[0], 'near', two[1], 'near', 0.08, 0.4)] : []; },
    castOff: (ps, call, ctx) => {
      const act = call.who === 'twos' ? '2' : '1', of = k => ps.map((d, i) => i).filter(i => (ctx.keys[i] || '')[1] === k), a = of(act), o = of(act === '1' ? '2' : '1'), out = [];
      if (call.long && a.length === 2) out.push(hold(a[0], 'near', a[1], 'near', 0.15, 0.3));
      if (ctx.english && o.length === 2) out.push(hold(o[0], 'near', o[1], 'near', 0.3, 0.75));
      return out;
    },
    leadDown: (ps, call, ctx) => { const act = call.who === 'twos' ? '2' : '1', two = ps.map((d, i) => i).filter(i => (ctx.keys[i] || '')[1] === act);
      return two.length === 2 ? (call.back ? [hold(two[0], 'near', two[1], 'near', 0.1, 0.47), hold(two[0], 'near', two[1], 'near', 0.55, 0.9)] : [hold(two[0], 'near', two[1], 'near', 0.15, 1)]) : []; },
    // Threading the needle, the ends let go as they go under; the centers keep their arch.
    // (Hands with whoever is beside you in the line as it forms: the same order as the line itself.)
    downHall: (ps, call, ctx) => { const o = hallOrder(ps, ctx), u1 = call.thread ? 0.62 : 1;
      return o.slice(1).map((j, k) => hold(o[k], 'R', j, 'L', 0.15, call.thread && k === 1 ? 1 : u1)); },
    // Up the hall: hands again once everyone has turned to face up.
    upHall: ps => lineHolds(ps, Math.PI / 2, 0.12, 0.75),
    upDouble: (ps, call, ctx) => partnerPairs(ctx).map(([l, r]) => hold(l, 'near', r, 'near')),
    // Promenade: the skating hold, right hands and left hands joined.
    promenade: (ps, call, ctx) => !ctx.sq ? HOLDS.promenadeAcross(ps, call, ctx) : call.star ? promenadePairs(ps, ctx, call.who).flatMap(([l, r]) => [{ a: l, ah: 'L', center: true, u0: 0.2, u1: 0.8 }, hold(l, 'R', r, 'back', 0.2, 0.8), hold(r, 'L', l, 'back', 0.2, 0.8)]) : promenadePairs(ps, ctx, call.who).flatMap(([l, r]) => [hold(l, 'R', r, 'R', 0.15, 0.85), hold(l, 'L', r, 'L', 0.15, 0.85)]),
    ripSnort: (ps, call, ctx) => { if (!ctx.sq) { const [d, a] = snorters(ps, call, ctx), n = (i, j, u0 = 0, u1 = 1) => hold(i, 'near', j, 'near', u0, u1); return d.length < 2 || a.length < 2 ? [] : [n(d[0], d[1], 0, 0.3), n(d[0], a[0]), n(d[1], a[1]), n(a[0], a[1])]; }
      const i = (role, k) => ctx.keys.indexOf(role + ((((call.couple || 1) - 1 + k) % 4) + 1)), near = (a, b, u0 = 0, u1 = 1) => hold(a, 'near', b, 'near', u0, u1);
      const [L0, R0, L1, R1, L2, R2, L3, R3] = [0, 1, 2, 3].flatMap(k => [i('L', k), i('R', k)]);
      return [near(L0, R0, 0, 0.37), near(R0, L1, 0, 0.94), near(L1, R1, 0, 0.94), near(R1, L2, 0, 0.94), near(L2, R2, 0, 0.94), near(R2, L3, 0, 0.94), near(L3, R3, 0, 0.94), near(R3, L0, 0, 0.94)]; },
    grandChain: (ps, call, ctx) => { const mover = call.who === 'larks' ? 'L' : 'R', h = mover === 'R' ? 'R' : 'L', o = h === 'R' ? 'L' : 'R', fns = FIGURES.grandChain.plan(ps, call, ctx), of = r => ps.map((d, i) => i).filter(i => ctx.keys[i][0] === r);
      return of(mover).flatMap(i => { const j = nearestAt(fns, i, 1, j => ctx.keys[j][0] !== mover); return [{ a: i, ah: h, center: true, u0: 0.12, u1: 0.42 }, hold(j, o, i, o, 0.5, 1), hold(j, h, i, 'back', 0.5, 1)]; }); },
    leadOut: (ps, call, ctx) => (ctx.crew || [1, 3]).map(k => hold(ctx.keys.indexOf('L' + k), 'near', ctx.keys.indexOf('R' + k), 'near', 0, 1)),
    roundCouple: (ps, call, ctx) => { const v = visitSpots(ps, ctx), a = v.act.map(q => q[0]), o = v.oth.map(q => q[0]); if (a.length < 2 || o.length < 2) return [];
      return call.loop ? [hold(a[0], 'near', o[0], 'near', 0, 0.94), hold(a[1], 'near', o[1], 'near', 0, 0.94), hold(o[0], 'near', o[1], 'near', 0, 0.94), hold(a[0], 'near', a[1], 'near', 0, 0.42)]
        : call.through ? [hold(a[0], 'near', a[1], 'near', 0.05, 0.5)] : [hold(a[0], 'near', a[1], 'near', 0.45, 0.9)]; },
    oyster: ps => ringHolds(ps, 0, 1),
    birdie: (ps, call, ctx) => { const v = visitSpots(ps, ctx), B = (v.act.find(a => a[1] > 0) || [])[0], C = (v.act.find(a => a[1] < 0) || [])[0], [a, b] = v.oth.map(q => q[0]); if (B == null || C == null) return [];
      return [hold(a, 'near', b, 'near', 0.04, 0.98), ...[[C, 0.1, 0.48], [B, 0.55, 0.88]].flatMap(([m, u0, u1]) => [hold(m, 'near', a, 'near', u0, u1), hold(m, 'near', b, 'near', u0, u1)])]; },
    basket: ps => ringHolds(ps, 0.12, 0.88),
    leadAway: (ps, call, ctx) => [-1, 1].flatMap(s => { const on = ps.map((d, i) => i).filter(i => (Math.sign(ps[i].x - ctx.cx) || 1) === s).sort((i, j) => ps[i].y - ps[j].y); return on.length < 2 ? [] : call.oneWay ? [hold(on[0], 'near', on[1], 'near', 0.2, 1)] : [hold(on[0], 'near', on[1], 'near', 0.12, 0.46), hold(on[0], 'near', on[1], 'near', 0.6, 0.97)]; }),
    leadThrough: (ps, call, ctx) => { const a = [0, 1, 2, 3].filter(i => ctx.keys[i][1] === (call.who === 'twos' ? '2' : '1')); return [hold(a[0], 'near', a[1], 'near', 0.12, 0.4)]; },
    toBottom: (ps, call, ctx) => { const a = ps.map((d, i) => i).filter(i => ctx.keys[i][1] === String(call.couple || 1)); return call.inside && a.length === 2 ? [hold(a[0], 'near', a[1], 'near', 0.12, 0.75)] : []; },
    coupleRound: (ps, call, ctx) => whoSets(call.who === 'neighbors' ? 'neighbors' : 'partners', { L1: 0, R1: 1, L2: 2, R2: 3 }).flatMap(([i, j]) => { const [l, r] = (ctx.keys[i] || 'L')[0] === 'L' ? [i, j] : [j, i];
      return call.spin ? ballroom(l, r) : [hold(l, 'R', r, 'R', 0.15, 0.85), hold(l, 'L', r, 'L', 0.15, 0.85)]; }),
    // Grand right and left: a hand with each person met, right then left, as they pass.
    grandRL: (ps, call, ctx) => {
      if (!ctx.sq) return HOLDS.squareThrough(ps, { ...call, turns: Math.max(1, Math.round((call.turns || 0.5) * 4)) }, ctx);
      const n = ctx.sq.n, step = Math.PI / n, span = (call.turns || 0.5) * TAU, out = [];
      ctx.keys.forEach((key, i) => {
        if (key[0] !== 'L') return;
        for (let m = 0; step / 2 + m * step <= span + 1e-9; m++) {
          const s = 0.12 + 0.76 * ((step / 2 + m * step) / span), j = ctx.keys.indexOf('R' + (((+key.slice(1) - 1 + m) % n) + 1)), h = m % 2 ? 'L' : 'R';
          if (j >= 0) out.push(hold(i, h, j, h, s - 0.05, s + 0.05));
        }
      });
      return out;
    },
  };

  // Where each dancer's hands are: shoulders 0.17 m either side, arms reach 0.6 m. A held hand meets its partner's
  // halfway between the two shoulders (stretched toward it if that's out of reach); a free hand hangs by the side.
  // A hold eases in and out over 0.4 beats. `poseOf(id)` gives each dancer's pose at time t.
  const SHOULDER = 0.17, REACH = 0.6;
  const FRAME_OUT = 0.3, BLADE = 0.1;   // a ballroom hold: how far out to the side the joined hands are, and how far round her back his other hand is
  const MIN_HOLD = 1;   // beats: the shortest a hand is held (taking hold and letting go included)
  // Holds where crossing an arm in front of or behind the body is part of the figure.
  const CROSSED_ON_PURPOSE = new Set(['downHall', 'swing', 'courtesyTurn', 'promenade', 'promenadeAcross', 'promenadeAround', 'dixieTwirl', 'boxTheGnat', 'swatTheFlea', 'californiaTwirl', 'starThrough', 'chain', 'rightLeftThrough', 'poussette', 'twoHandTurn']);
  function shoulder(p, h) { const s = h === 'R' ? 1 : -1; return { x: p.x + s * SHOULDER * Math.sin(p.a), y: p.y - s * SHOULDER * Math.cos(p.a) }; }
  function nearHand(p, q) { return dist(shoulder(p, 'R'), q) < dist(shoulder(p, 'L'), q) ? 'R' : 'L'; }
  function handGeometry(ids, holds, poseOf, t) {
    const out = {};
    for (const id of ids) {
      const p = poseOf(id);
      out[id] = {};
      for (const h of ['L', 'R']) { const sh = shoulder(p, h); out[id][h] = { sh, x: sh.x + 0.1 * Math.cos(p.a), y: sh.y + 0.1 * Math.sin(p.a), held: false }; }
    }
    for (const k of holds) {
      if (t < k.t0 || t > k.t1) continue;
      const ease = mj(Math.min((t - k.t0) / 0.4, (k.t1 - t) / 0.4, 1)), pa = poseOf(k.a);
      // `reach` is how far the hand has gone out toward its hold (0 at the side, 1 there).
      const set = (id, h, target, other) => {
        const hand = out[id][h], d = dist(hand.sh, target), r = Math.min(d, REACH), ux = d ? (target.x - hand.sh.x) / d : 0, uy = d ? (target.y - hand.sh.y) / d : 0;
        out[id][h] = { sh: hand.sh, x: lerp(hand.x, hand.sh.x + ux * r, ease), y: lerp(hand.y, hand.sh.y + uy * r, ease), held: ease > 0.5, reach: ease, with: other, stretch: d - REACH, to: target, ...(k.palm ? { palm: true } : {}), ...(k.z ? { z: k.z } : {}) };
        // (In a ballroom hold the arms are rounded, not poles: each elbow lifts out, away from the other dancer.)
        if (k.frame) {
          const h2 = out[id][h], q = poseOf(other), dx = h2.x - h2.sh.x, dy = h2.y - h2.sh.y, l = Math.hypot(dx, dy) || 1, m = mid(h2.sh, h2), away = Math.sign((m.x - q.x) * -dy + (m.y - q.y) * dx) || 1;
          const by = away * ease * Math.min(k.bh === 'back' ? 0.08 : 0.04, Math.sqrt(Math.max(0, 0.3 * 0.3 - l * l / 4)));
          h2.elbow = { x: m.x - dy / l * by, y: m.y + dx / l * by };
        }
      };
      if (k.center) {
        const c = centroid(k.center.map(poseOf)), ah = k.ah;
        set(k.a, ah, c, null);
        continue;
      }
      const pb = poseOf(k.b), ah = k.ah === 'near' ? nearHand(pa, pb) : k.ah;
      // A hand on someone (the back, a shoulder): only the one reaching moves a hand.
      if (BODY_SPOTS.has(k.bh)) {
        const spot = k.bh === 'back' ? { x: pb.x - 0.1 * Math.cos(pb.a), y: pb.y - 0.1 * Math.sin(pb.a) } : shoulder(pb, k.bh === 'shoulderR' ? 'R' : 'L');
        if (k.frame && k.bh === 'back') { spot.x -= BLADE * Math.sin(pb.a); spot.y += BLADE * Math.cos(pb.a); }   // (her left shoulder blade: the side his arm comes round)
        set(k.a, ah, spot, k.b); out[k.a][ah].touch = true;
        continue;
      }
      const bh = k.bh === 'near' ? nearHand(pb, pa) : k.bh, m = mid(out[k.a][ah].sh, out[k.b][bh].sh);
      // In a ballroom hold the joined hands are out to the side, to the lark's left and the robin's right.
      if (k.frame) {
        const sx = Math.sin(pb.a) - Math.sin(pa.a), sy = Math.cos(pa.a) - Math.cos(pb.a), sl = Math.hypot(sx, sy) || 1, px = -(pb.y - pa.y), py = pb.x - pa.x, pl = Math.hypot(px, py) || 1;
        const x = sx / sl + px / pl, y = sy / sl + py / pl, l = Math.hypot(x, y) || 1; m.x += x / l * FRAME_OUT; m.y += y / l * FRAME_OUT;
      }
      // Hands can't meet inside someone: side by side (a courtesy turn, a promenade) they join out in front.
      const fx = Math.cos(pa.a) + Math.cos(pb.a), fy = Math.sin(pa.a) + Math.sin(pb.a), fl = Math.hypot(fx, fy);
      for (let i = 0; i < 6 && fl > 0.5 && Math.min(dist(m, pa), dist(m, pb)) < 0.26; i++) { m.x += (fx / fl) * 0.05; m.y += (fy / fl) * 0.05; }
      set(k.a, ah, m, k.b); set(k.b, bh, m, k.a);
    }
    return out;
  }

