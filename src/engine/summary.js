  // After each time through: is everyone where the progression should have put them, facing the same way
  // (couples who were out: where their new role stands, facing in)?
  // Only where each dancer stands counts, within PLACE_TOLERANCE (a third of a place along the line): by the end of
  // a time through dancers are already turning toward the next figure, and couples finishing a star or a chain stand
  // a little in from their spots.
  const PLACE_TOLERANCE = 0.35;
  function checkPass(want, after) {
    const off = [];
    let good = 0, total = 0;
    for (const [id, e] of Object.entries(want)) {
      const f = after[id];
      const ok = Math.hypot(f.x - e.x, f.y - e.y) < PLACE_TOLERANCE;
      total++; if (ok) good++; else off.push(id);
    }
    return { good, total, off };
  }

  function summarize(passInfo, expected) {
    const firstBad = passInfo.findIndex(p => p.check.good < p.check.total);
    return { passes: passInfo.length, firstBad, expected, ...(firstBad >= 0 ? passInfo[firstBad].check : passInfo[0].check) };
  }

  // Who each couple danced with, time by time: a neighbor couple's number, or "out at the top/bottom".
  function meetings(c, coupleId) {
    const byId = Object.fromEntries(c.couples.map(k => [k.id, k]));
    return c.passes.map(p => {
      const sq = p.groups.find(g => g.square != null && g.members.includes(coupleId));
      if (sq) return { square: sq.square + 1, as: sq.members.indexOf(coupleId) + 1 };
      const set = p.groups.find(g => g.set && g.members.includes(coupleId));
      if (set) return { place: set.members.indexOf(coupleId) + 1 };
      const g = p.groups.find(g => g.ones === coupleId || g.twos === coupleId);
      if (g) return { with: byId[g.ones === coupleId ? g.twos : g.ones].num, as: g.ones === coupleId ? 'ones' : 'twos' };
      const o = p.outs.find(o => o.couple === coupleId);
      return { out: o ? o.end : '?' };
    });
  }

  function callIndexAt(c, t) {
    let lo = 0, hi = c.calls.length - 1;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (c.calls[m].t0 <= t) lo = m; else hi = m - 1; }
    return lo;
  }

  // Holds that carry on from one figure into the next (the same two people, the same hands, let go for less than
  // `gap` beats) become one hold, so hands stay joined from a balance into a pull by, or a circle into a balance.
  function joinHolds(calls, gap = 0.75) {
    const open = new Map();
    for (const k of calls) {
      k.holds = k.holds.map(h => {
        if (h.center) return h;
        const key = `${h.a}.${h.ah}|${h.b}.${h.bh}`, alt = `${h.b}.${h.bh}|${h.a}.${h.ah}`, prev = open.get(key) || open.get(alt);
        if (prev && h.t0 >= prev.t0 && h.t0 - prev.t1 < gap) { prev.t1 = Math.max(prev.t1, h.t1);
          // (Kept on into a swing, it becomes part of the swing's hold as they come together: `frameAt`.)
          if (h.frame && !prev.frame) Object.assign(prev, { a: h.a, ah: h.ah, b: h.b, bh: h.bh, frame: true, frameAt: h.frameAt == null ? h.t0 : h.frameAt });
          if (CROSSED_ON_PURPOSE.has(h.fig)) prev.fig = h.fig; return prev; }
        open.set(key, h);
        return h;
      }).filter((h, i, all) => all.indexOf(h) === i);
    }
    // A joined hold also belongs to the figures it runs on into.
    const spans = [...new Set(calls.flatMap(k => k.holds))];
    for (const k of calls) for (const h of spans) if (h.t0 < k.t1 && h.t1 > k.t0 && !k.holds.includes(h)) k.holds.push(h);
  }

  // Hand checks over the first time through, one note per figure: hands that can't reach (more than about
  // 0.3 m beyond arm's length), a hand held by two people at once, and a hand reaching across the body to
  // someone on the other side.
  function handChecks(calls, poseAt) {
    const out = [];
    for (const k of calls) {
      if (!k.holds || !k.holds.length) continue;
      const ids = [...new Set(k.holds.flatMap(h => [h.a, h.b, ...(h.center || [])]).filter(Boolean))];
      let stretch = 0, twice = false, across = false;
      for (let t = k.t0; t <= k.t1 + 1e-9; t += 0.25) {
        // Judge the middle of each hold; at its ends the hands are still reaching for each other or letting go.
        const poseOf = id => poseAt(id, t), live = k.holds.filter(h => { const e = Math.max(0.4, 0.2 * (h.t1 - h.t0)); return t >= h.t0 + e && t <= h.t1 - e; }), used = new Set();
        const geo = handGeometry(ids, live, poseOf, t);
        for (const h of live) {
          if (h.center) continue;
          const pa = poseOf(h.a), pb = poseOf(h.b), ah = h.ah === 'near' ? nearHand(pa, pb) : h.ah, onBody = BODY_SPOTS.has(h.bh), bh = onBody ? null : h.bh === 'near' ? nearHand(pb, pa) : h.bh;
          stretch = Math.max(stretch, geo[h.a][ah].stretch || 0, onBody ? 0 : geo[h.b][bh].stretch || 0);
          for (const key of onBody ? [h.a + ah] : [h.a + ah, h.b + bh]) { if (used.has(key)) twice = true; used.add(key); }
          // Reaching across: the right hand to someone well over on your left (or the left hand to the right).
          if (!CROSSED_ON_PURPOSE.has(h.fig) && !onBody) for (const [p, q, hand] of [[pa, pb, ah], [pb, pa, bh]]) if (dist(p, q) > 0.5 && (hand === 'R' ? 1 : -1) * Math.sin(angleTo(p, q) - p.a) > 0.7) across = true;
        }
      }
      // A hand let go of one person and taken by someone else in under a quarter of a beat.
      const quick = k.holds.some(h => !h.center && h.t0 >= k.t0 && h.t0 < k.t1 && [[h.a, h.ah], ...(BODY_SPOTS.has(h.bh) ? [] : [[h.b, h.bh]])].some(([id, hand]) =>
        calls.some(q => q.holds.some(o => o !== h && !o.center && o.t1 <= h.t0 + 1e-9 && h.t0 - o.t1 < 0.25 && o.t1 > o.t0 &&
          ((o.a === id && o.ah === hand && o.b !== (id === h.a ? h.b : h.a)) || (o.b === id && o.bh === hand && o.a !== (id === h.a ? h.b : h.a)))))));
      const where = `${k.part}: “${k.text}”`;
      if (quick) out.push({ level: 'info', hands: true, text: `${where}: someone lets go of one hand and takes it again with someone else almost at once.` });
      if (stretch > 0.3) out.push({ level: 'warn', hands: true, text: `${where}: hands would have to stretch ${(stretch + 2 * REACH).toFixed(1)} m apart to stay joined.` });
      if (twice) out.push({ level: 'warn', hands: true, text: `${where}: someone holds two people with the same hand at once.` });
      if (across) out.push({ level: 'info', hands: true, text: `${where}: someone reaches across their body to take a hand, which can feel awkward.` });
    }
    return out;
  }

