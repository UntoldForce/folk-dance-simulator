  // ---------- Hands ----------
  // Who holds whose hand during each figure, as { a, ah, b, bh, u0, u1 }: dancer index a's hand ah ('R', 'L', or
  // 'near' for whichever hand is toward the other) holds b's hand bh from u0 to u1 through the figure. bh can also be
  // a place on b ('back': a hand at the middle of their back; 'shoulderR'/'shoulderL': on their shoulder), which b
  // doesn't hold. A hold with `center` (a star) reaches into the middle of those dancers instead. Each figure's file says its own
  // (src/figures/); HOLDS (hands.js) has them all.
  // `palm` presses the two palms together, fingers up; `over` rests a's hand, palm down, on b's, palm up.
  const hold = (a, ah, b, bh, u0 = 0, u1 = 1) => ({ a, ah, b, bh, u0, u1 });
  const BODY_SPOTS = new Set(['back', 'shoulderR', 'shoulderL']);
  const ballroom = (l, r) => [hold(l, 'L', r, 'R', 0.15, 0.85), hold(l, 'R', r, 'back', 0.15, 0.85), hold(r, 'L', l, 'shoulderR', 0.15, 0.85)].map(h => ({ ...h, frame: true }));
  // Who each dancer is nearest at a moment of a figure (to find who meets whom), among those `ok` allows.
  const nearestAt = (fns, i, u, ok) => { const p = fns[i](u); let best = null, bd = Infinity;
    fns.forEach((f, j) => { if (j === i || !ok(j)) return; const q = f(u), d = Math.hypot(p.x - q.x, p.y - q.y); if (d < bd) { bd = d; best = j; } }); return best; };
  // Hands joined with your neighbours in the wave the figure ends in, from u0 to the end.
  const waveHolds = (name, u0) => (ps, call, ctx) => waveNeighbours(FIGURES[name].plan(ps, call, ctx).map(f => f(1))).map(([i, j]) => hold(i, 'near', j, 'near', u0, 1));
  // The two allemandes inside a move from a wave of four (swing through, spin the top), and then the new wave's hands: each end and the center
  // beside them by the hand they hold, then the new centers by the other. `mid`: how far through the move the first one ends.
  const waveTurnHolds = (name, mid, u1) => (ps, call, ctx) => {
    const wave = waveHolds(name, 0.9)(ps, call, ctx); if (ps.length !== 4) return wave;
    const fs = FIGURES[name].plan(ps, call, ctx), order = q => [0, 1, 2, 3].sort((a, b) => q[a].x - q[b].x), a = order(ps), b = order(fs.map(f => f(mid)));
    const h1 = Math.abs(wrap((ps[a[0]].a || 0) - Math.PI / 2)) < 1.0 ? 'R' : 'L', h2 = h1 === 'R' ? 'L' : 'R', high = (i, j, h, u, v) => ({ ...hold(i, h, j, h, u, v), high: true });
    return [high(a[0], a[1], h1, 0, mid * 0.85), high(a[2], a[3], h1, 0, mid * 0.85), high(b[1], b[2], h2, mid * 1.1, u1), ...wave];
  };
  const roleAt = (ctx, i) => (ctx.keys && ctx.keys[i] ? ctx.keys[i][0] : i === 0 ? 'L' : 'R');
  const larkFirst = ctx => (roleAt(ctx, 1) === 'L' && roleAt(ctx, 0) !== 'L' ? [1, 0] : [0, 1]);
  // Neighbors around a ring (in order around its middle) hold near hands.
  const ringHolds = (ps, u0, u1) => {
    if (ps.length < 3) return ps.length === 2 ? [hold(0, 'near', 1, 'near', u0, u1)] : [];
    const c = centroid(ps), order = ps.map((d, i) => i).sort((i, j) => angleTo(c, ps[i]) - angleTo(c, ps[j]));
    return order.map((i, k) => hold(i, 'near', order[(k + 1) % order.length], 'near', u0, u1));
  };
  const sameHand = (h, u0, u1) => ps => [hold(0, h, 1, h, u0, u1)];
  // An allemande's hold: open palms flat together, fingers up, wrists straight, just below the shorter one's shoulder (`high`; Nicole).
  const palmHand = (h, u0, u1) => ps => [{ ...hold(0, h, 1, h, u0, u1), high: true }];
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
  // For the Checks: the hand a move's words name, and the hands they ask for when both give the same one.
  const namedHand = call => [call.hand, call.side].find(h => h === 'R' || h === 'L') || null;
  const bothGive = h => (h === 'R' || h === 'L' ? { [h]: { kind: 'hand', theirs: h } } : {});
