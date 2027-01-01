  // Where the plan has a dancer: each move on its own, without the flow from one move into the next (see flowOf).
  // The checks of who dances with whom, and where, read this; what's drawn is poseAt.
  function planAt(c, id, t) {
    if (c.one) return copyOf(c, id, (one, q) => planAt(one, q, t));
    if (!c.calls.length) return c.start[id];
    t = Math.max(0, Math.min(c.total, t));
    return segAt(c, null, id, callIndexAt(c, t), t);
  }
  function poseAt(c, id, t) {
    if (c.one) return copyPose(c, id, t);
    if (!c.calls.length) return c.start[id];
    t = Math.max(0, Math.min(c.total, t));
    return atHumanPace(c, id, t);
  }
  // (Before anybody who'd turn faster than a person can, or be jolted, is steadied: human-pace.js.)
  function poseDrawn(c, id, t) {
    const i = callIndexAt(c, t), fl = flowOf(c), k = fl && (fl.outs[i] && t < c.calls[i].t0 + OPEN.b ? i : fl.outs[i + 1] && t > c.calls[i + 1].t0 - OPEN.a ? i + 1 : 0);
    if (k) return openAt(c, fl, id, k, t);
    const p = drawnAt(c, fl, id, i, t), b = fl && (fl.coming[i] ? i : fl.coming[i + 1] ? i + 1 : 0);
    return b ? closingAt(c, fl, id, b, t, p) : p;
  }
  // Into a balance in and out (Nicole: they carry on from the move before, still moving toward each other until beat 2). Many moves open out to
  // the dancers' places in their last beat, and so the two drifted apart just before coming in. Here they start closing as the move
  // before ends, at the pace they're already closing, and the gap between them only gets smaller. (Where the two are together, which way they lie from
  // each other, and which way they face are as they were.)
  const CLOSING = 0.75;   // beats before the balance
  function closingAt(c, fl, id, k, t, p) {
    const call = c.calls[k], T = call.t0, a = T - Math.min(CLOSING, (c.calls[k - 1].t1 - c.calls[k - 1].t0) / 4), b = T + fl.coming[k] * (call.t1 - T);
    if (t <= a || t >= b) return p;
    const two = (call.together || []).find(q => q.length === 2 && q.includes(id)); if (!two) return p;
    const at = (id, t) => drawnAt(c, fl, id, callIndexAt(c, t), t), gap = t => dist(at(two[0], t), at(two[1], t)), key = two.join(), kept = fl.closed[k] || (fl.closed[k] = {});
    const z = kept[key] || (kept[key] = (() => { const g0 = gap(a), g1 = gap(b), v = (gap(a + 0.05) - gap(a - 0.05)) / 0.1 * (b - a); return { g0, g1, v: g0 > g1 + 0.01 ? Math.max(0, Math.min(1.8, v / (g1 - g0))) : 0 }; })());
    if (z.g0 < z.g1) return p;
    const o = at(two[0] === id ? two[1] : two[0], t), c0 = mid(p, o), now = dist(p, o); if (now < 0.05) return p;
    const s = lerp(z.g0, z.g1, carryEase((t - a) / (b - a), z.v, 0)) / now;
    return { ...p, x: c0.x + (p.x - c0.x) * s, y: c0.y + (p.y - c0.y) * s };
  }
  // Out of a swing and into a hey (Nicole): the swing finishes in its own time, the couple opening up side by side to face across the set,
  // robin on the right, by its last beat; and then they step off. (Blended into each other like other moves, the robin left from the middle
  // of the turn, stranded between the lines, and whirled round to set off.) So here only which way they face is smoothed: round
  // evenly to face across, the way the swing was turning, and from there to where they're going.
  const OPEN = { a: 2.5, b: 1.25, w: 0.25, pace: 0.5 };   // opening up from `a` beats before the hey, turned to where they're going `b` after it starts; `w` how long the two moves overlap, `pace` how briskly they step off
  const glide = (x, p0, v0, p1, v1) => p0 + x * (v0 + x * (3 * (p1 - p0) - 2 * v0 - v1 + x * (2 * (p0 - p1) + v0 + v1)));   // (from p0 to p1, setting off at pace v0 and arriving at v1)
  function openAt(c, fl, id, k, t) {
    const T = c.calls[k].t0, at = (id, t) => drawnAt(c, fl, id, callIndexAt(c, t), t), p = at(id, t); let o = fl.outs[k];
    if (o === true) {
      o = fl.outs[k] = {};
      for (const h of c.calls[k - 1].holds) if (h.bh === 'back') {
        const l = c.segs[h.a][k - 1].f(1), r = c.segs[h.b][k - 1].f(1), across = Math.atan2(r.y - l.y, r.x - l.x) + Math.PI / 2, e = 0.05;
        for (const id of [h.a, h.b]) {
          const pace = t => wrap(at(id, t + e).a - at(id, t - e).a) / (2 * e), a = at(id, T - OPEN.a).a, v = pace(T - OPEN.a); let n = 0, was = a;
          for (let q = 1; q <= 40; q++) { const b = at(id, T - OPEN.a + OPEN.a * q / 40 - 1e-6).a; n += wrap(b - was); was = b; }   // (as far round as the swing takes them)
          n += wrap(across - was);
          o[id] = { a, n, v: v * OPEN.a, m: wrap(at(id, T + OPEN.b).a - across), z: pace(T + OPEN.b) * OPEN.b };
        }
      }
    }
    const z = o[id]; if (!z) return p;
    return { ...p, a: t < T ? z.a + glide((t - T + OPEN.a) / OPEN.a, 0, z.v, z.n, 0) : z.a + z.n + glide((t - T) / OPEN.b, 0, 0, z.m, z.z) };
  }
  function drawnAt(c, fl, id, i, t) {
    if (fl) {
      const w0 = fl.w[i], w1 = fl.w[i + 1], seg = c.segs[id][i];
      if (w0 && t < seg.t0 + w0 && fl.moving[id][i] + fl.moving[id][i - 1]) return flowAt(c, fl, id, i, w0, t);
      if (w1 && t > seg.t1 - w1 && fl.moving[id][i] + fl.moving[id][i + 1]) return flowAt(c, fl, id, i + 1, w1, t);
    }
    return segAt(c, fl, id, i, t);
  }

  // Flow from one move into the next (Ryan, December 2026). Each move, as planned, starts and ends at rest (most
  // ease in and out the smoothest way, "minimum jerk"), so on its own a dancer would stop dead at every join. People
  // don't. They carry on into the next movement as they finish the last, and blend the two (movement scientists call
  // it coarticulation: overlapping movements, Flash and Henis). Two things, the same for every figure:
  // - Carrying through. Where a move eases to a stop and the next eases out of one, both are danced with a different
  //   timing: they still go the same way, past the same places, in the same order, but they arrive and set off at
  //   walking pace (`P.flowCarry`: the pace at the join, as a share of the move's average pace). Everyone in a move
  //   keeps the same timing, so couples, rings and held hands keep their shape.
  // - Overlapping. Around each join, over a short window, the end of one move and the start of the next are danced at
  //   once: the last stretch of the first is drawn out to finish a little late, the first stretch of the second
  //   starts a little early, and the dancer does both, adding up the two movements. Where they go the same way the
  //   dancer carries straight on; where they turn a corner it is rounded off; where the second goes back the way the
  //   first came the dancer still slows, as anyone must, but without a jolt. This also softens moves that start or end
  //   abruptly.
  // Respecting the dance: where everyone is at each join is unchanged but for the corner cut, and so is where they end
  // each move; nothing in the plans changes. Moves whose snap is the point (a balance, setting, a clap, an honour: Ryan,
  // the jolt of a balance is part of the fun; long lines: Nicole, they march) keep it: they don't carry through, and overlap a quarter of a beat at
  // most. A window is up to a beat either side of the join, and at most a quarter of either move, so a short move
  // keeps its shape. (`P.flow`, 0 to 1, scales it all: 0 dances each move on its own, as before.)
  const FLOW_CRISP = new Set(['balance', 'balanceWave', 'balanceRing', 'set', 'clap', 'honour']);
  // Long lines march: their own timing stays as crisp as it's planned. Moves arrive in them and stand, ready (a chain keeps its
  // walk), and in the move after them they step off again, no faster than its usual pace.
  const FLOW_MARCH = new Set(['longLines']);
  // Moves with beats of their own inside (box the gnat: in on 1, out on 2, round by 4; a petronella turn's spin and
  // claps; a twirl) keep their timing too: they blend at the joins but don't carry through.
  // (Contra corners is an even walk of its own from start to end: Nicole.)
  const FLOW_TIMED = new Set(['contraCorners', 'boxTheGnat', 'swatTheFlea', 'petronella', 'californiaTwirl', 'dixieTwirl', 'starThrough']);
  // A hey that ends with a ricochet keeps its own timing at the end too: off the bounce each comes back past the other dancer on their other
  // side, and carrying through into a swing danced the bounce late and cut that off (Nicole).
  const lateBounce = k => k.fig === 'hey' && !!k.ricochet && (k.holds || []).some(h => (h.t0 + h.t1) / 2 > k.t1 - (k.t1 - k.t0) / 4 / (k.turns || 0.5));
  const flowLate = x => 2 * x - 2 * x ** 3 + x ** 4;   // the first move's clock across the window (x 0 to 1): finishes late
  // The new timing: an easing from 0 to 1 setting off at pace r0 and arriving at pace r1 (smooth: no sudden change of
  // acceleration), read through the inverse of the minimum-jerk easing the moves were planned with.
  const mjInv = y => { if (y <= 0) return 0; if (y >= 1) return 1; let lo = 0, hi = 1; for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (mj(m) < y) lo = m; else hi = m; } return (lo + hi) / 2; };
  const carryEase = (u, r0, r1) => mj(u) + r0 * (u - 6 * u ** 3 + 8 * u ** 4 - 3 * u ** 5) + r1 * (-4 * u ** 3 + 7 * u ** 4 - 3 * u ** 5);
  // A move with a pace of its own can't be read through that inverse: a chain walks steadily and slows only in the courtesy turn,
  // so its middle was danced at half speed and its last half beat at double, a slingshot out of the turn (Nicole). It goes by how
  // far its walker has walked instead: a table of the ground covered, by the one who goes furthest, read back the other way.
  // (For a move that eases the usual way, the two are the same.)
  const FLOW_WALKED = new Set(['chain']);
  function walkedOf(fs) {
    const N = 128, far = f => { let m = 0, p = f(0); for (let i = 1; i <= 8; i++) { const q = f(i / 8); m += Math.hypot(q.x - p.x, q.y - p.y); p = q; } return m; };
    let f = fs[0], most = -1; for (const g of fs) { const m = far(g); if (m > most + 1e-6) { most = m; f = g; } }
    if (!(most > 0.1)) return null;
    const e = 1e-4, pace = [], sum = [0];   // (the pace at each step, and the ground covered so far, the pace changing evenly in between)
    for (let i = 0; i <= N; i++) { const a = Math.max(0, i / N - e), b = Math.min(1, i / N + e), p = f(a), q = f(b); pace.push(Math.hypot(q.x - p.x, q.y - p.y) / (b - a)); }
    for (let i = 0; i < N; i++) sum.push(sum[i] + (pace[i] + pace[i + 1]) / 2 / N);
    const all = sum[N];
    return y => { if (y <= 0) return 0; if (y >= 1) return 1; const d = y * all; let lo = 0, hi = N; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (sum[m] <= d) lo = m; else hi = m; }
      const a = pace[lo], b = pace[lo + 1] - a, r = (d - sum[lo]) * N; return (lo + 2 * r / (a + Math.sqrt(Math.max(0, a * a + 2 * b * r)) || 1)) / N; };
  }
  // How much of the usual pace to carry through this end of a move, so nobody there goes faster than the one who walks
  // furthest goes on average (1: all of it; less where a move does more of its going at that end).
  function endShare(fs, end) {
    const d = 0.04, at = u => (end ? 1 - u : u); let most = 0, quick = 0;
    for (const f of fs) { let m = 0, p = f(0); for (let i = 1; i <= 16; i++) { const q = f(i / 16); m += Math.hypot(q.x - p.x, q.y - p.y); p = q; }
      const a = f(at(0)), b = f(at(d)); most = Math.max(most, m); quick = Math.max(quick, Math.hypot(b.x - a.x, b.y - a.y) / mj(d)); }
    return quick > most ? most / quick : 1;
  }
  // Out of a chain (or, once they've opened up, a swing) and straight into a full hey, the hey's quick first pass was a lurch, and then a wait (Nicole). Its first four beats
  // (`until`, as a share of the move) go by the ground covered instead, at an even pace, by whoever is quickest at each moment;
  // from there on it keeps its own timing.
  const FLOW_RUSHED = new Set(['hey']);
  function openingOf(fs, until) {
    const N = 64, tab = {};
    return (u, own) => {   // (`own`: the timing it would have had)
      if (u >= until) return own(u);
      const V = own(until); let T = tab[V];
      if (!T) {
        const e = 1e-3, sum = [0], pace = [];
        for (let i = 0; i <= N; i++) { const a = V * Math.max(0, i / N - e), b = V * (i / N + e); let m = 0; for (const f of fs) { const p = f(a), q = f(b); m += (Math.hypot(q.x - p.x, q.y - p.y) / (b - a) * V) ** 8; } pace.push(m ** 0.125); }
        const low = 0.25 * pace.reduce((x, y) => x + y, 0) / N; for (let i = 0; i <= N; i++) pace[i] = Math.hypot(low, pace[i]);
        for (let i = 0; i < N; i++) sum.push(sum[i] + (pace[i] + pace[i + 1]) / 2 / N);
        T = tab[V] = { V, sum, all: sum[N], end: pace[N] / V * (own(until + e) - own(until - e)) / (2 * e) * until };   // (`end`: how fast they're going when it hands back)
      }
      const x = u / until, g = T.all * (1.3 * (x - 2 * x * x + x ** 3) + 3 * x * x - 2 * x ** 3) + T.end * (x ** 3 - x * x);
      let lo = 0, hi = N; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (T.sum[m] <= g) lo = m; else hi = m; }
      return T.V * Math.max(0, lo + (g - T.sum[lo]) / (T.sum[hi] - T.sum[lo])) / N;
    };
  }
  function flowOf(c) {
    if (c.flow !== undefined) return c.flow;
    const P = c.P || DEFAULTS, scale = P.flow != null ? P.flow : 1, carry = scale * (P.flowCarry != null ? P.flowCarry : 0.8), n = c.calls.length;
    if (!(scale > 0) || n < 2) return (c.flow = null);
    const ids = Object.keys(c.segs), moving = {}, r0 = new Array(n).fill(0), r1 = new Array(n).fill(0), w = new Array(n + 1).fill(0);
    const moves = s => { const p0 = s.f(0); for (const u of [0.2, 0.4, 0.6, 0.8, 1]) { const p = s.f(u); if (Math.hypot(p.x - p0.x, p.y - p0.y) > 0.03) return 1; } return 0; };
    for (const id of ids) moving[id] = c.segs[id].map(moves);
    // Does every dancer's motion (where they are and which way they face) ease to rest at this end of call k, the
    // minimum-jerk way? (Then its timing can be changed to carry through without a jolt; a move that ends some other
    // way is left as it is.)
    const eased = (k, end) => ids.every(id => {
      const f = c.segs[id][k].f, at = d => f(end ? 1 - d : d), a = at(0), b = at(0.01), q = at(0.02);
      const ok = (d1, d2) => d2 < 1e-7 || Math.log2(d2 / Math.max(d1, 1e-12)) > 2.5;
      const turn = (x, y) => (x.a == null || y.a == null ? 0 : Math.abs(wrap(y.a - x.a)));
      return ok(Math.hypot(b.x - a.x, b.y - a.y), Math.hypot(q.x - a.x, q.y - a.y)) && ok(turn(a, b), turn(a, q));
    });
    for (let k = 1; k < n; k++) {
      const A = c.calls[k - 1], B = c.calls[k];
      if (Math.abs(A.t1 - B.t0) > 1e-6 || !ids.some(id => moving[id][k - 1] || moving[id][k])) continue;
      // (A balance in and out is walked into, its first step carrying on from the move before: Nicole. It's crisp from there on.)
      const crisp = FLOW_CRISP.has(A.fig) || (FLOW_CRISP.has(B.fig) && !B.rock);
      const opens = A.fig === 'swing' && B.fig === 'hey';   // (see openAt)
      w[k] = scale * Math.min(opens ? OPEN.w : crisp || FLOW_MARCH.has(B.fig) ? 0.25 : FLOW_MARCH.has(A.fig) ? 0.5 : 1, (A.t1 - A.t0) / 4, (B.t1 - B.t0) / 4);
      if (w[k] < 0.05) w[k] = 0;
      if (!crisp && carry > 0 && ids.some(id => moving[id][k - 1] && moving[id][k])) {
        // (A walk carries all its pace on into the next move, not the usual share of it: Nicole, there was a sag before the hey
        // in Butter. A little over the average, as it set off slower.)
        if (!opens && !FLOW_TIMED.has(A.fig) && !FLOW_MARCH.has(A.fig) && !lateBounce(A) && !(FLOW_MARCH.has(B.fig) && !FLOW_WALKED.has(A.fig)) && eased(k - 1, 1)) r1[k - 1] = FLOW_WALKED.has(A.fig) ? 1.35 * carry : carry;
        if (!FLOW_TIMED.has(B.fig) && !FLOW_MARCH.has(B.fig) && eased(k, 0)) r0[k] = opens ? (B.t1 - B.t0 > 10 ? carry * OPEN.pace / 0.8 : 0) : carry;
        // (Beside a move that keeps a steady walk, the other sets off or arrives no faster than its own usual pace: some moves
        // do most of their going at one end, a star coming in to join hands, and that was a second lurch out of the turn. The same setting off from long lines, where they stand.)
        if ((FLOW_WALKED.has(A.fig) || FLOW_MARCH.has(A.fig) && !FLOW_WALKED.has(B.fig)) && r0[k]) r0[k] *= endShare(ids.map(id => c.segs[id][k].f), 0);
        // (Into a balance they come in already closing, so the move before arrives at no more than its usual pace: out of a hey that was a lurch.)
        if (B.rock && r1[k - 1]) r1[k - 1] *= endShare(ids.map(id => c.segs[id][k - 1].f), 1);
        if (FLOW_WALKED.has(B.fig) && r1[k - 1]) r1[k - 1] *= endShare(ids.map(id => c.segs[id][k - 1].f), 1);
      }
    }
    // Nobody may be brought closer to anyone than the plan has them, or than a body's width (`P.bodyGap`), and joined
    // hands may not be pulled further apart than the plan has them: each dancer rounds their own corner, and two
    // corners can meet or part. Where they would, that join slows (less carrying through) and then narrows.
    const walked = c.calls.map((k, i) => (FLOW_WALKED.has(k.fig) && (r0[i] || r1[i]) ? walkedOf(ids.map(id => c.segs[id][i].f)) : null));
    const outOf = (i, fig) => i && w[i] && r0[i] && c.calls[i - 1].fig === fig && FLOW_RUSHED.has(c.calls[i].fig) && c.calls[i].t1 - c.calls[i].t0 > 10;
    const opening = c.calls.map((k, i) => (outOf(i, 'chain') || outOf(i, 'swing') ? openingOf(ids.map(id => c.segs[id][i].f), Math.min(0.5, 4 / (k.t1 - k.t0))) : null));
    // A ricochet is on the beat (Nicole: in on 6, away on 7): a hey with one carries through at its ends, but by the time the hands meet,
    // until they've let go, it's danced in its own time.
    const beat = c.calls.map((k, i) => { const h = k.fig === 'hey' && k.ricochet && (r0[i] || r1[i]) && k.holds || [], at = t => (t - k.t0) / (k.t1 - k.t0); return h.length ? { a: at(Math.min(...h.map(q => q.t0))), b: at(Math.max(...h.map(q => q.t1))) } : null; });
    const outs = c.calls.map((k, i) => i > 0 && w[i] > 0 && k.fig === 'hey' && c.calls[i - 1].fig === 'swing' && c.calls[i - 1].t1 - c.calls[i - 1].t0 >= 4);   // (true until it's worked out: see openAt)
    const coming = c.calls.map(k => (k.rock ? ROCK.in / 4 / Math.max(1, Math.round((k.t1 - k.t0) / 4)) : 0));   // (how much of a balance is its first step in)
    const fl = { w, r0, r1, moving, coming, closed: {}, walked, opening, beat, outs }, G = P.bodyGap, idx = Object.fromEntries(ids.map((id, i) => [id, i]));
    const unsafe = k => {
      const T = c.calls[k].t0, t0 = T - w[k];
      // (The hands that matter are those held straight through the join, by the same two in both moves: new hands
      // join as the dancers arrive, a moment after the move begins, and old ones let go as they leave.)
      const pairsAt = (hs, keep) => new Set((hs || []).filter(h => h.b != null && keep(h) && idx[h.a] != null && idx[h.b] != null).map(h => [h.a, h.b].sort().join('|')));
      const inA = pairsAt(c.calls[k - 1].holds, h => h.t1 >= T - 1e-6), inB = pairsAt(c.calls[k].holds, h => h.t0 <= T + 1e-6);
      // (Two who swing are close already, and in each other's arms: they may come a hand's thickness closer as they open up.)
      const swung = new Set([k - 1, k].filter(n => c.calls[n].fig === 'swing').flatMap(n => [...pairsAt(c.calls[n].holds, h => h.frame)]));
      const held = [...inA].filter(key => inB.has(key)).map(key => key.split('|'));
      // (Only where people are matters here, not which way they face, so this is flowAt's path without its facing: the
      // moves' timing worked out once for everyone, and the plan only for a pair that's come close or holds hands.)
      const segA = ids.map(id => c.segs[id][k - 1]), segB = ids.map(id => c.segs[id][k]), n = ids.length, X = new Float64Array(n), Y = new Float64Array(n);
      const a1 = segA.map(g => g.f(clockOf(fl, segA[0], k - 1, T))), b0 = segB.map(g => g.f(0)), flows = ids.map(id => moving[id][k - 1] || moving[id][k]);
      for (let q = 0; q <= 16; q++) {
        const t = t0 + (2 * w[k] * q) / 16, x = (t - (T - w[k])) / (2 * w[k]), m = mj(x), before = t < T, segs = before ? segA : segB, vp = clockOf(fl, segs[0], before ? k - 1 : k, t);
        const va = clockOf(fl, segA[0], k - 1, T - w[k] + w[k] * flowLate(x)), vb = clockOf(fl, segB[0], k, T + w[k] * (1 - flowLate(1 - x))), plan = [], planOf = i => plan[i] || (plan[i] = segs[i].f(vp));
        const apart = (i, j) => { const p = planOf(i), r = planOf(j); return Math.hypot(p.x - r.x, p.y - r.y); };
        for (let i = 0; i < n; i++) {
          if (!flows[i]) { const p = planOf(i); X[i] = p.x; Y[i] = p.y; continue; }
          const pa = segA[i].f(va), pb = segB[i].f(vb);
          X[i] = pa.x + pb.x - b0[i].x + (b0[i].x - a1[i].x) * m; Y[i] = pa.y + pb.y - b0[i].y + (b0[i].y - a1[i].y) * m;
        }
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
          const dx = X[i] - X[j], dy = Y[i] - Y[j]; if (dx * dx + dy * dy >= G * G) continue;
          if (Math.hypot(dx, dy) < Math.min(swung.has([ids[i], ids[j]].sort().join('|')) ? G - 0.015 : G, apart(i, j)) - 0.005) return true;
        }
        for (const [ha, hb] of held) { const i = idx[ha], j = idx[hb];
          if (Math.hypot(X[i] - X[j], Y[i] - Y[j]) > apart(i, j) + 0.08) return true; }
      }
      return false;
    };
    for (let k = 1; k < n; k++) {
      if (!w[k] || !unsafe(k)) continue;
      // (Through a tight corner the dancers slow, as people do: half the pace, then none, then a narrower window.)
      const a = r1[k - 1], b = r0[k];
      r1[k - 1] = a / 2; r0[k] = b / 2;
      if (!unsafe(k)) continue;
      // (Out of a swing: before stopping, try finishing the swing in its own time and stepping off at the full pace.)
      if (c.calls[k - 1].fig === 'swing' && b) { r1[k - 1] = 0; r0[k] = b; if (!unsafe(k)) continue; }
      r1[k - 1] = r0[k] = 0;
      while (w[k] && unsafe(k)) { w[k] /= 2; if (w[k] < 0.15) w[k] = 0; }
    }
    return (c.flow = fl);
  }
  // How far through its move (0 to 1) a dancer is at time t, with the timing changed to carry through where it does.
  // (Everyone in the move is as far through it, so the last answer is kept: it's asked for again and again.)
  function clockOf(fl, seg, k, t) {
    const u = Math.max(0, Math.min(1, (t - seg.t0) / (seg.t1 - seg.t0)));
    if (!fl || !(fl.r0[k] || fl.r1[k])) return u;
    if (fl.coming[k]) return u < fl.coming[k] ? fl.coming[k] * mjInv(carryEase(u / fl.coming[k], fl.r0[k], 0)) : u;
    const a = fl.r0[k], b = fl.r1[k], g = fl.walked[k], q = fl.last || (fl.last = {}); if (q.u === u && q.a === a && q.b === b && q.g === g) return q.v;
    q.u = u; q.a = a; q.b = b; q.g = g; const own = u => (g || mjInv)(carryEase(u, a, b)), o = fl.opening[k], z = fl.beat[k]; let v = o ? o(u, own) : own(u);
    if (z) v = u + (v - u) * (u < z.a ? 1 - mj(u / z.a) : u > z.b ? mj((u - z.b) / (1 - z.b)) : 0);
    return (q.v = v);
  }
  // One move's pose at time t (k: the call), with its timing changed to carry through where it does.
  function segAt(c, fl, id, k, t) {
    const seg = c.segs[id][k], v = clockOf(fl, seg, k, t), p = seg.f(v), g = facingGuard(seg);
    if (!g.length || p.a == null) return p;
    let a = p.a;
    for (const j of g) a += j.J * (mj((v - j.w0) / (j.w1 - j.w0)) - (v >= j.hi ? 1 : 0));
    return { ...p, a };
  }
  // Nobody's facing jumps (Ryan: no sudden movements the dance doesn't call for). A move's own facing can, here and
  // there, change all at once (a turn worked out the short way round toward a moving target flips side as the target
  // passes behind). Looked for once per move per dancer: wherever the facing changes much faster than just before and
  // just after, the change is found exactly and spread into a quick turn (about half a beat for a half turn). The
  // move's two ends are left exactly as planned, so moves still join up. Real fast turns (a twirl, a spin) are steady,
  // not a single jump, and are left alone.
  function facingGuard(seg) {
    if (seg.fg) return seg.fg;
    seg.fg = [];
    const beats = seg.t1 - seg.t0;
    if (!(beats > 0) || seg.f.still) return seg.fg;
    const N = Math.max(8, Math.ceil(beats * 20)), A = [];
    for (let i = 0; i <= N; i++) { const a = seg.f(i / N).a; if (a == null || Number.isNaN(a)) return seg.fg; A.push(a); }
    const d = A.slice(1).map((a, i) => Math.abs(wrap(a - A[i])));
    for (let i = 0; i < d.length; i++) {
      if (d[i] < 0.3 + 1.2 * Math.max(d[i - 1] || 0, d[i + 1] || 0)) continue;
      // Narrow down where it happens: keep the half where the facing changes more.
      let lo = i / N, hi = (i + 1) / N, alo = A[i];
      for (let n = 0; n < 30; n++) {
        const m = (lo + hi) / 2, am = seg.f(m).a;
        if (Math.abs(wrap(am - alo)) > Math.abs(wrap(seg.f(hi).a - am))) hi = m; else { lo = m; alo = am; }
      }
      const J = wrap(seg.f(hi).a - alo);
      if (Math.abs(J) < 0.3) continue;
      const h = (0.15 + 0.15 * Math.abs(J) / Math.PI) / beats;
      seg.fg.push({ hi, J, w0: Math.max(0, hi - h), w1: Math.min(1, hi + h) });
    }
    return seg.fg;
  }
  // The pose at time t within the window (half-width w) around the join before call k.
  function flowAt(c, fl, id, k, w, t) {
    const T = c.calls[k].t0, x = (t - (T - w)) / (2 * w);
    const tb = T + w * (1 - flowLate(1 - x)), pa = segAt(c, fl, id, k - 1, T - w + w * flowLate(x)), pb = segAt(c, fl, id, k, tb), b0 = c.segs[id][k].f(0);
    // (Where the first move doesn't end quite where, or facing quite the way, the next begins, the difference is made
    // up smoothly across the window, not all at once at its end.)
    const a1 = segAt(c, fl, id, k - 1, T), m = mj(x);
    const out = { ...pb, x: pa.x + pb.x - b0.x + (b0.x - a1.x) * m, y: pa.y + pb.y - b0.y + (b0.y - a1.y) * m };
    if (pa.a != null && pb.a != null && b0.a != null) {
      // How far B has turned so far, counted in small steps: a facing may be written a whole turn apart from one
      // moment to the next (the same way to face), and a quick turn must still count as one turn, not none.
      let turned = 0, prev = b0.a;
      for (let i = 1; i <= 4; i++) { const q = i < 4 ? segAt(c, fl, id, k, T + (tb - T) * i / 4).a : pb.a; turned += wrap(q - prev); prev = q; }
      out.a = pa.a + turned + (a1.a != null ? wrap(b0.a - a1.a) * m : 0);
    }
    return out;
  }

