  // ---------- Shared pieces for figures ----------
  // Waves (The Caller's Box: "wave of four", "long wave"). Adjacent dancers face opposite ways, hands joined.
  // spec.kind 'short': a wave of four in a line across the set at the group's height, spaced 0.7 m; the centers
  //   are dancers of role spec.centers ('R' robins by default) and each end takes hands with the center next to
  //   them (`pair(end, center)` says who may stand together; default anyone). spec.hand 'R' (right-handed: the ends
  //   hold right hands, the centers left) or 'L'. Facing alternates along the line.
  // spec.kind 'long': long waves on the sides: on each side of the set its two dancers stand one place apart along
  //   it, the one of role spec.faceIn ('R' by default) facing in and the other facing out, joined by spec.hand.
  // Returns target poses by dancer index.
  function waveTargets(ps, keys, ctx, spec) {
    const c = centroid(ps), hand = spec.hand === 'L' ? -1 : 1, out = [], role = i => (keys[i] || 'R')[0];
    if (spec.kind === 'long') {
      for (const side of [-1, 1]) {
        const on = ps.map((d, i) => i).filter(i => Math.sign(ps[i].x - ctx.cx) === side || (Math.abs(ps[i].x - ctx.cx) < 0.05 && side > 0 && !out[i]));
        if (on.length !== 2) continue;
        let fin = on.find(i => role(i) === (spec.faceIn || 'R'));
        if (fin == null || on.every(i => role(i) === role(fin))) fin = on.slice().sort((a, b) => ps[a].y - ps[b].y)[0];
        const fout = on.find(i => i !== fin), x = ctx.cx + side * ctx.p.partnerGap / 2, inA = side > 0 ? Math.PI : 0;
        // Holding right hands, the dancer facing in has the other on their right.
        let up = side * hand;
        const h = ctx.p.neighborGap / 2;
        // (Already standing one place apart on their side, they keep their places: everyone in a long wave holds hands
        // on both sides, so the named hand is just held with the dancer on the other side, as with the next neighbors
        // when a time through ends in long waves. Ryan, December 2026.)
        const off = u => Math.abs(ps[fin].x - x) + Math.abs(ps[fout].x - x) + Math.abs(ps[fin].y - (c.y - u * h)) + Math.abs(ps[fout].y - (c.y + u * h));
        if (role(fin) !== role(fout) && off(-up) < 0.3 && off(-up) < off(up)) up = -up;
        out[fin] = { x, y: c.y - up * h, a: inA };
        out[fout] = { x, y: c.y + up * h, a: inA + Math.PI };
      }
      return out;
    }
    const xs = [-1.05, -0.35, 0.35, 1.05].map(v => ctx.cx + v), up = Math.PI / 2;
    const faces = hand > 0 ? [up, -up, up, -up] : [-up, up, -up, up];
    // Centers of one role (lark, robin, robin, lark), or spec.centers 'mix': alternating lark, robin, lark, robin
    // with a mixed pair in the middle (`centerPair` says who may stand together there).
    if (ps.length !== 4) return out;
    const ok = spec.pair || (() => true), okC = spec.centerPair || (() => true);
    const fits = o => (spec.centers === 'any' ? true : spec.centers === 'mix' ? o.every((i, k) => k === 0 || role(i) !== role(o[k - 1])) : role(o[1]) === (spec.centers || 'R') && role(o[2]) === (spec.centers || 'R'));
    const perms = a => (a.length < 2 ? [a] : a.flatMap((x, k) => perms(a.filter((y, j) => j !== k)).map(r => [x, ...r])));
    let best = null;
    for (const order of perms([0, 1, 2, 3]).filter(fits)) {
      // The centers step forward into the wave, keeping the way they face where they can (from couples facing
      // each other, the two in the middle meet without turning round).
      const turn = [1, 2].reduce((sum, k) => sum + (ps[order[k]].a == null ? 0 : Math.abs(wrap(faces[k] - ps[order[k]].a))), 0);
      const cost = order.reduce((sum, i, k) => sum + dist(ps[i], { x: xs[k], y: c.y }), 0) + 0.3 * turn + (ok(order[0], order[1]) && ok(order[3], order[2]) ? 0 : 100) + (okC(order[1], order[2]) ? 0 : 100);
      if (!best || cost < best.cost) best = { cost, order };
    }
    if (!best) return out;
    best.order.forEach((i, k) => (out[i] = { x: xs[k], y: c.y, a: faces[k] }));
    return out;
  }
  // The wave a call ends in ("; form long waves (NR, women face in)", "; form wave of four (NR,WL)").
  const relTest = (rel, keys) => (rel === 'P' ? (a, b) => keys[a].slice(1) === keys[b].slice(1) : rel === 'N' ? (a, b) => keys[a].slice(1) !== keys[b].slice(1) : null);
  const waveSpec = (call, ps, keys) => ({ ...call.form, pair: relTest(call.form.rel, keys), centerPair: relTest(call.form.centerRel, keys) });
  // Dancers in the wave beside each other (for hand holds): pairs of indices about 0.7-1.0 m apart.
  function waveNeighbours(t) {
    const idx = t.map((q, i) => (q ? i : -1)).filter(i => i >= 0), out = [];
    // (Side by side, facing opposite ways: not two facing each other across the set.)
    const beside = (p, q) => Math.abs((q.x - p.x) * Math.cos(p.a) + (q.y - p.y) * Math.sin(p.a)) < 0.5 * dist(p, q);
    for (const i of idx) for (const j of idx) if (i < j && dist(t[i], t[j]) < 1.05 && Math.abs(wrap(t[i].a - t[j].a)) > 2.5 && beside(t[i], t[j])) out.push([i, j]);
    return out;
  }
  // Neighbors in a long line down the middle of the set (the center wave): standing on the center line, one after
  // another along it a sensible distance apart, facing opposite ways.
  function middleLine(t, cx, P = DEFAULTS) {
    const on = t.map((q, i) => i).filter(i => t[i] && Math.abs(t[i].x - cx) < 0.2).sort((i, j) => t[i].y - t[j].y), out = [];
    for (let k = 1; k < on.length; k++) { const a = t[on[k - 1]], b = t[on[k]];
      if (b.y - a.y > 0.3 * P.neighborGap && b.y - a.y < 1.2 * P.neighborGap && Math.abs(wrap(a.a - b.a)) > 2.5) out.push([on[k - 1], on[k]]); }
    return out;
  }
  // Move from where everyone is to the wave over the figure (straight there, turning to face the wave's way).
  const intoWave = (ps, t, from = 0) => ps.map((d, i) => {
    const e = t[i];
    if (!e) return () => d;
    return u => { const s = mj(clamp01((u - from) / (1 - from))), head = dist(d, e) > 0.2 ? angleTo(d, e) : e.a;
      return { x: lerp(d.x, e.x, s), y: lerp(d.y, e.y, s), a: u < 0.7 ? settle(d.a, head, u, 0.2) : lerpAngle(head, e.a, mj((u - 0.7) / 0.3)) }; };
  });
  // A test of a dancer's key ("L1", "R2": role, then couple) for "ones", "twos", "larks" or "robins"; null for anyone.
  const whoKey = who => who === 'ones' ? k => k[1] === '1' : who === 'twos' ? k => k[1] === '2' : who === 'larks' ? k => k[0] === 'L' : who === 'robins' ? k => k[0] === 'R' : null;
  // Contra corners as a timeline of allemandes (see FIGURES.contraCorners): the dancers' paths, and the hand holds.
  function cornersPlan(ps, call, ctx) {
    // (Usually an active couple's; "men turn contra corners" (Dance Well and Prosper) is the two men of each hands-four,
    // across from each other after one couple has rolled away, with the women for corners. `role`: which.)
    const role = { larks: 'L', robins: 'R' }[call.who], act = call.who === 'twos' ? '2' : '1';
    const keys = ctx.keys || [], A = ps.map((d, i) => i).filter(i => (role ? (keys[i] || '')[0] === role : (keys[i] || '')[1] === act));
    const out = { fns: ps.map(d => () => d), holds: [] };
    // The active couples: partners are the two actives of one hands-four (keys "L1#3": "#3" names the hands-four when
    // the whole line is planned at once, as for a duple minor, where one corner is in the next hands-four).
    const tag = i => (keys[i] || '').split('#')[1] || '', couples = [...new Set(A.map(tag))].map(g => A.filter(i => tag(i) === g)).filter(c => c.length === 2);
    if (!couples.length) return out;
    const gap = ctx.p.neighborGap, cur = ps.slice(), segs = [];
    // A corner: the dancer on your right (first) or left (second) diagonal as you face across, one place along on the
    // other side (The Caller's Box), whichever hands-four they are in. Each is turned by one active at a time.
    const corner = (i, side, used) => {
      const d = ps[i], F = d.x > ctx.cx ? Math.PI : 0, t = { x: 2 * ctx.cx - d.x, y: d.y - side * Math.cos(F) * gap };
      const j = ps.map((q, k) => k).filter(k => !A.includes(k) && !used.has(k)).sort((a, b) => dist(ps[a], t) - dist(ps[b], t))[0];
      if (j == null || dist(ps[j], t) >= 0.6) return null;
      used.add(j); return j;
    };
    const corners = side => { const used = new Set(); return couples.flat().map(i => [i, corner(i, side, used)]); };   // (not someone waiting out, who has nobody across to turn with)
    const run = (u0, u1, pairs, hand, turns) => {
      const fns = {};
      for (const [i, j] of pairs.filter(q => q[1] != null)) {
        // (Each turns to face the other as they meet; the blend below eases them round from how they stood.)
        const fs = FIGURES.allemande.plan([{ ...cur[i], a: angleTo(cur[i], cur[j]) }, { ...cur[j], a: angleTo(cur[j], cur[i]) }], { hand, turns }, ctx);
        fns[i] = fs[0]; fns[j] = fs[1];
        out.holds.push(hold(i, hand, j, hand, u0 + 0.12 * (u1 - u0), u1 - 0.12 * (u1 - u0)));
      }
      for (const k in fns) cur[k] = fns[k](1);
      segs.push({ u0, u1, fns });
    };
    run(0, 0.14, couples, 'R', 5 / 8);
    run(0.14, 0.44, corners(1), 'L', 1);
    run(0.44, 0.62, couples, 'R', 3 / 4);
    run(0.62, 0.92, corners(-1), 'L', 1);
    out.fns = ps.map((d, i) => u => {
      let state = d;
      for (const sg of segs) {
        if (!sg.fns[i]) continue;
        if (u < sg.u0) return state;
        // (Turning smoothly from how they stood into each allemande.)
        if (u <= sg.u1) { const v = (u - sg.u0) / (sg.u1 - sg.u0), p = sg.fns[i](v), a0 = sg.fns[i](0).a;
          return state.a == null || p.a == null || a0 == null ? p : { ...p, a: p.a + wrap(state.a - a0) * (1 - mj(clamp01(v / 0.3))) }; }
        state = sg.fns[i](1);
      }
      return state;
    });
    return out;
  }
  // A hey for three along one side (sideSign -1 or +1): the three dancers `idx` weave a figure eight along it, the
  // top one starting down toward the middle; a half hey swaps the ends. Returns paths by dancer index.
  // A walk through given places at given moments: pts are [u, x, y], u from 0 to 1 through the figure, starting from where the
  // dancer stands. Smooth all the way, stopping only at the start and end (and between two moments at one place). They face
  // the way they walk, turning to `end` (an angle, or worked out from where they finish) as they arrive; `look`: [from, to, f] faces
  // f(u) between those moments.
  const turned = (p, th) => [p.x * Math.cos(th) - p.y * Math.sin(th), p.x * Math.sin(th) + p.y * Math.cos(th)];
  const faceMiddle = p => Math.atan2(-p.y, -p.x);
  function route(d, pts, { end = null, look = null } = {}) {
    const P = [[0, d.x, d.y], ...pts], n = P.length, V = P.map(() => [0, 0]);
    for (let k = 1; k < n - 1; k++) { const h0 = P[k][0] - P[k - 1][0], h1 = P[k + 1][0] - P[k][0];
      for (const c of [1, 2]) { const s0 = (P[k][c] - P[k - 1][c]) / h0, s1 = (P[k + 1][c] - P[k][c]) / h1; V[k][c - 1] = Math.hypot(P[k][1] - P[k - 1][1], P[k][2] - P[k - 1][2]) < 1e-6 || Math.hypot(P[k][1] - P[k + 1][1], P[k][2] - P[k + 1][2]) < 1e-6 ? 0 : (s0 * h1 + s1 * h0) / (h0 + h1); } }
    const at = u => {
      if (u >= P[n - 1][0]) return { x: P[n - 1][1], y: P[n - 1][2] };
      let k = 0; while (k < n - 2 && u > P[k + 1][0]) k++;
      const h = P[k + 1][0] - P[k][0], s = clamp01((u - P[k][0]) / h), a = 2 * s ** 3 - 3 * s * s + 1, b = s ** 3 - 2 * s * s + s, c = 3 * s * s - 2 * s ** 3, e = s ** 3 - s * s;
      const f = q => a * P[k][q] + b * h * V[k][q - 1] + c * P[k + 1][q] + e * h * V[k + 1][q - 1];
      return { x: f(1), y: f(2) };
    };
    // Which way they walk, looked up from a table (standing still, the way they last went), smoothed so nobody snaps round.
    const N = 120, raw = []; let last = null;
    for (let k = 0; k <= N; k++) { const p = at(Math.max(0, (k - 0.5) / N)), q = at(Math.min(1, (k + 0.5) / N)), v = Math.hypot(q.x - p.x, q.y - p.y); raw.push(v * N > 0.8 ? (last = last == null ? Math.atan2(q.y - p.y, q.x - p.x) : last + wrap(Math.atan2(q.y - p.y, q.x - p.x) - last)) : last); }
    const first = raw.find(a => a != null) ?? d.a ?? 0, A = raw.map(a => (a == null ? first : a)), W = 4, F = A.map((a, k) => { let s = 0, m = 0; for (let j = Math.max(0, k - W); j <= Math.min(N, k + W); j++) { s += A[j]; m++; } return s / m; });
    const fin = end == null ? null : typeof end === 'function' ? end(at(1)) : end;
    const walk = u => { const x = clamp01(u) * N, k = Math.min(N - 1, Math.floor(x)); return lerp(F[k], F[k + 1], x - k); };
    const e0 = P[n - 1][0] - 0.12;
    return u => {
      let a = walk(u);
      if (look) a = lerpAngle(a, look[2](u), mj((u - look[0]) / 0.08) - mj((u - look[1]) / 0.08));
      if (fin != null) a = lerpAngle(a, fin, mj((u - e0) / 0.12));
      return { ...at(u), a: settle(d.a, a, u, 0.1) };
    };
  }
  // One couple visiting another: the visitors (keys 1) at x = g and the others (keys 2) at x = -g, each h either side of the
  // line between them. `act` and `oth` are [dancer, which side]; `still` has the others stand in place (spread to `h2`).
  function visitSpots(ps, ctx) {
    const g = ctx.p.visitGap || 0.6, h = ctx.p.visitHalf || ctx.p.neighborGap / 2, of = n => { const q = [0, 1, 2, 3].filter(i => (ctx.keys[i] || '')[1] === n).sort((i, j) => ps[j].y - ps[i].y); return q.map((i, k) => [i, k ? -1 : 1]); };
    const act = of('1'), oth = of('2');
    return { g, h, act, oth, still(h2 = h) { const out = ps.map(d => () => ({ ...d }));
      for (const [i, s] of oth) { const d = ps[i]; out[i] = u => ({ x: d.x + (-g - d.x) * mj(u / 0.2), y: d.y + (s * h - d.y) * mj(u / 0.2) + s * (h2 - h) * (mj(u / 0.15) - mj((u - 0.85) / 0.15)), a: settle(d.a, 0, u, 0.15) }); }
      return out; } };
  }
  function heyThreeOnSide(ps, idx, sideSign, call) {
    const out = {}, order = idx.slice().sort((i, j) => ps[j].y - ps[i].y);
    const c = centroid(order.map(i => ps[i])), A = Math.max(0.6, (ps[order[0]].y - ps[order[2]].y) / 2 + 0.15), B = 0.35 * (call.side === 'L' ? -1 : 1) * sideSign;
    const track = t => ({ x: c.x + B * Math.sin(2 * t), y: c.y + A * Math.cos(t) }), span = (call.turns || 1) * TAU;
    order.forEach((i, k) => {
      const d = ps[i], t0 = [0, 4 * Math.PI / 3, 2 * Math.PI / 3][k], path = s => track(t0 + span * s);
      const end = call.turns === 0.5 ? { x: d.x, y: 2 * c.y - d.y } : { x: d.x, y: d.y };
      out[i] = u => {
        const s = trap(u, 0.1);
        let p = path(s);
        if (u < 0.15) { const k2 = mj(u / 0.15); p = { x: lerp(d.x, p.x, k2), y: lerp(d.y, p.y, k2) }; }
        if (u > 0.85) { const k2 = mj((u - 0.85) / 0.15); p = { x: lerp(p.x, end.x, k2), y: lerp(p.y, end.y, k2) }; }
        return { x: p.x, y: p.y, a: settle(d.a, heading(path, s), u, 0.1) };
      };
    });
    return out;
  }
  // A figure eight for dancer i around the other couple of a hands-four: cross through the middle between them,
  // cast around the one on the far side, and come back up; `halves` 2 goes on around the other one to home.
  // `backward` runs the same track the other way (casting first); the robin crosses half a step ahead of the lark.
  function eightPath(ps, keys, i, ctx, halves, backward, beyond = 0.45) {
    // (Half of it, casting first: the way across from the other side, backwards.)
    if (backward && halves === 1) {
      const d = ps[i], far = ps.map((q, k) => (k === i ? { ...q, x: 2 * ctx.cx - q.x } : q)), f = eightPath(far, keys, i, ctx, 1, false, beyond);
      return u => { const p = f(1 - u); return { x: p.x, y: p.y, a: settle(d.a, p.a + Math.PI, u, 0.1) }; };
    }
    const act = keys[i][1], c = centroid(ps), pts = [{ x: ps[i].x, y: ps[i].y }];
    let cur = ps[i];
    for (let h = 0; h < halves; h++) {
      const sx = cur.x > ctx.cx ? -1 : 1, q = ps[[0, 1, 2, 3].find(k => keys[k][1] !== act && Math.sign(ps[k].x - ctx.cx) === sx)];
      if (!q) break;   // nobody to go round on that side (couples not facing across): the figure isn't danced from here
      const dy = Math.sign(q.y - cur.y) || -1;
      // Round the one cast around at about 0.42 m (inside, beyond by `beyond`, outside), so as not to brush past them.
      // The robin crosses first, a little nearer the others; the lark crosses just behind her.
      const pass = (keys[i][0] === 'L' ? -1 : 1) * 0.15;
      pts.push({ x: c.x, y: (cur.y + q.y) / 2 + dy * pass }, { x: q.x - sx * 0.4, y: q.y - dy * 0.15 }, { x: q.x - sx * 0.3, y: q.y + dy * beyond * 0.7 },
        { x: q.x, y: q.y + dy * beyond }, { x: q.x + sx * 0.42, y: q.y }, { x: q.x + sx * 0.25, y: cur.y - dy * 0.05 }, { x: q.x, y: cur.y });
      cur = { x: q.x, y: cur.y };
    }
    if (pts.length < 2) return () => ({ ...ps[i] });
    const fwd = spline(pts), path = backward ? s => fwd(1 - s) : fwd, lag = keys[i][0] === 'L' ? 0.08 : 0;
    return u => { const s = trap(clamp01((u - lag) / (1 - 0.08)), 0.15), p = path(s);
      return { x: p.x, y: p.y, a: settle(ps[i].a, heading(path, s), u, 0.1) }; };
  }
  // Promenade partners: each lark with the robin beside him, or his partner when two robins are about as close.
  // ("Neighbors promenade": each lark with his neighbor, the robin beside him who isn't his partner.)
  function promenadePairs(ps, ctx, who) {
    const taken = new Set(), out = [];
    ctx.keys.forEach((key, i) => {
      if (key[0] !== 'L') return;
      const own = n => ctx.keys[n] === 'R' + key.slice(1), pref = n => dist(ps[i], ps[n]) + (who === 'neighbors' ? (own(n) ? 0.6 : 0) : own(n) ? -0.4 : 0);
      const j = ctx.keys.map((k, n) => n).filter(n => ctx.keys[n][0] === 'R' && !taken.has(n)).sort((a, b) => pref(a) - pref(b))[0];
      if (j != null) { taken.add(j); out.push([i, j]); }
    });
    return out;
  }
  // Which way a short line faces: as the call says, else the way its dancers mostly face (up or down), else down.
  const shortLineFacing = (ps, call) => {
    if (call.face) return call.face === 'up' ? Math.PI / 2 : -Math.PI / 2;
    const s = ps.reduce((sum, d) => sum + (d.a == null ? 0 : Math.sin(d.a)), 0);
    return s > 0.5 ? Math.PI / 2 : -Math.PI / 2;
  };
  const centroid = ps => ({ x: ps.reduce((s, d) => s + d.x, 0) / ps.length, y: ps.reduce((s, d) => s + d.y, 0) / ps.length });
  // A smooth path through points (Catmull-Rom), and the direction of travel along it.
  function spline(pts) {
    const n = pts.length - 1;
    return s => {
      const v = clamp01(s) * n, i = Math.min(n - 1, Math.floor(v)), t = v - i;
      const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n, i + 2)];
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
      return { x: f(p0.x, p1.x, p2.x, p3.x), y: f(p0.y, p1.y, p2.y, p3.y) };
    };
  }
  // The same path, at an even pace (s is the share of the distance along it).
  function evenly(path, n = 120) {
    const len = [0];
    for (let i = 1; i <= n; i++) len.push(len[i - 1] + dist(path((i - 1) / n), path(i / n)));
    return s => { const want = clamp01(s) * len[n]; let i = 1; while (i < n && len[i] < want) i++;
      return path((i - 1 + (want - len[i - 1]) / ((len[i] - len[i - 1]) || 1)) / n); };
  }
  const heading = (path, s) => { const a = path(Math.max(0, s - 0.01)), b = path(Math.min(1, s + 0.01)); return Math.atan2(b.y - a.y, b.x - a.x); };
  // Which way a pair standing side by side faces: the way the lark faces if known, else across into the set.
  const facingOf = (lark, robin, ctx) => (lark.a != null ? lark.a : mid(lark, robin).x > ctx.cx ? Math.PI : 0);

  // A point on an oval around c: `r` along the starting direction a0, at most `side` across it, `phi` round from a0.
  // How far apart partners walk in promenade hold (side by side, his right arm behind her, hands joined in front).
  const PROMENADE_WIDTH = 0.5;
  // Pairs turning in a line squeeze their turn this way so they keep clear of the pairs beside them.
  const ovalAt = (c, a0, r, side, phi) => { const along = r * Math.cos(phi), across = Math.min(r, side) * Math.sin(phi);
    return { x: c.x + along * Math.cos(a0) - across * Math.sin(a0), y: c.y + along * Math.sin(a0) + across * Math.cos(a0) }; };
  // How far a pair can turn out sideways before meeting the next pair along the line, a neighbor-gap away.
  const roomBeside = P => (P.neighborGap - P.bodyGap) / 2;
  // Two dancers turn around each other by `sweep`, `gap` apart, facing each other offset by `look`.
  function turnPair([p, q], sweep, gap, look, P) {
    const c = mid(p, q), r0 = dist(p, q) / 2, rt = Math.min(r0, gap / 2), dir = Math.sign(sweep) || -1, a00 = angleTo(c, p);
    return [p, q].map(d => {
      const a0 = angleTo(c, d);
      return u => {
        const th = sweep * trap(u, 0.25), r = lerp(r0, rt, u < 0.2 ? mj(u / 0.2) : u > 0.8 ? mj((1 - u) / 0.2) : 1);
        const at = ovalAt(c, a00, r, P ? roomBeside(P) : r, a0 - a00 + th);
        return { x: at.x, y: at.y, a: settle(d.a, angleTo(at, c) - dir * look, u) };
      };
    });
  }
  // Box the gnat (mirror = 1) and swat the flea (mirror = -1).
  function gnatPlan([lark, robin], ctx, mirror) {
    const P = ctx.p, c = mid(lark, robin), r0 = dist(lark, robin) / 2, rClose = P.gnatClose / 2, rReach = P.gnatReach / 2;
    return [[lark, robin, -mirror], [robin, lark, mirror]].map(([d, o, turn]) => {
      const a0 = angleTo(c, d), face = angleTo(d, o), delta = turn * Math.PI;
      return u => {
        if (u < 0.5) {
          const r = u < 0.25 ? lerp(r0, rClose, mj(u / 0.25)) : lerp(rClose, rReach, mj((u - 0.25) / 0.25));
          return { x: c.x + r * Math.cos(a0), y: c.y + r * Math.sin(a0), a: settle(d.a, face, u, 0.15) };
        }
        const s = mj((u - 0.5) / 0.5), ang = a0 - mirror * Math.PI * s, r = rReach - P.gnatArchTuck * Math.sin(Math.PI * s);
        return { x: c.x + r * Math.cos(ang), y: c.y + r * Math.sin(ang), a: face + delta * s };
      };
    });
  }
  // Roll away (roll = true) or half sashay: trade places side by side; the robin passes in front.
  function sashayPlan(lark, robin, ctx, roll) {
    const F = facingOf(lark, robin, ctx), fx = Math.cos(F), fy = Math.sin(F);
    const rightward = (lark.x - robin.x) * Math.sin(F) - (lark.y - robin.y) * Math.cos(F) > 0;   // robin moves to her right?
    return [[lark, robin, -0.15, 0], [robin, lark, 0.35, roll ? (rightward ? -TAU : TAU) : 0]].map(([d, o, fwd, spin]) => u => {
      const s = mj(u), b = Math.sin(Math.PI * s);
      return { x: lerp(d.x, o.x, s) + fx * fwd * b, y: lerp(d.y, o.y, s) + fy * fwd * b, a: settle(d.a, F, u, 0.15) + spin * mj((u - 0.1) / 0.8) };
    });
  }
  // The roller stays (facing as they were); the one rolled crosses in front of them, spinning once, to the place as far
  // beyond them on the other side. (Returns [lark, robin].)
  function rollOnPlan(roller, rolled, ctx, robinRolls) {
    const F = facingOf(roller, rolled, ctx), fx = Math.cos(F), fy = Math.sin(F), to = { x: 2 * roller.x - rolled.x, y: 2 * roller.y - rolled.y };
    const rightward = (to.x - rolled.x) * Math.sin(F) - (to.y - rolled.y) * Math.cos(F) > 0;
    const plans = [u => ({ x: roller.x - fx * 0.12 * Math.sin(Math.PI * mj(u)), y: roller.y - fy * 0.12 * Math.sin(Math.PI * mj(u)), a: settle(roller.a, F, u, 0.15) }),
      u => { const s = mj(u), b = Math.sin(Math.PI * s);
        return { x: lerp(rolled.x, to.x, s) + fx * 0.4 * b, y: lerp(rolled.y, to.y, s) + fy * 0.4 * b, a: settle(rolled.a, F, u, 0.15) + (rightward ? -TAU : TAU) * mj((u - 0.1) / 0.8) }; }];
    return robinRolls ? [plans[1], plans[0]] : plans;
  }
  // Do-si-do (side -1, right shoulders) and seesaw (side 1, left shoulders): around each other, always facing the same way.
  function dosidoPlan([p, q], side, turns, ctx) {
    const c = mid(p, q), r0 = dist(p, q) / 2, sweep = side * (turns || 1) * TAU, rh = Math.min(r0, ctx.p.dosidoGap / 2);
    // (A do si do 1¼ ends across the line it started on, as the allemande ¾ does: at arm's length there.)
    const odd = Math.abs((((turns || 1) % 0.5) + 0.5) % 0.5 - 0.25) < 0.05, re = odd ? Math.max(rh, r0 - 0.8) : r0;
    return [[p, q], [q, p]].map(([d, o]) => {
      const a0 = angleTo(c, d), face = angleTo(d, o);
      // (From across a square there's a walk in first: eased, as it's much further than arm's length.)
      return u => { const ang = a0 + sweep * trap(u, 0.15), near = r0 < 1.2 ? Math.sin(Math.PI * clamp01(u)) ** 0.6 : mj(Math.min(u, 1 - u) / 0.42), r = lerp(u > 0.5 ? re : r0, ctx.p.dosidoGap / 2, near);
        return { x: c.x + r * Math.cos(ang), y: c.y + r * Math.sin(ang), a: settle(d.a, face, u, 0.2) }; };
    });
  }
  // Four dancers in a ring around their center, spread evenly, turning by `sweep`; facing from `faceAt(angle)`.
  // With `open`, the ring opens back out to where everyone stood at the end (English circles end at home).
  // A facing star's turn (spin: 1 counter-clockwise, -1 clockwise), its forward role ('L' or 'R'), each dancer's
  // hand in the middle, and the facing pairs [forward dancer, the one they face]. With no way to turn given, it
  // turns the way that has the forward role facing the dancers named ("neighbors facing star"), else clockwise.
  function facingStarSetup(ps, call, ctx) {
    const fwd = call.who === 'robins' ? 'R' : 'L', role = i => (ctx.keys[i] || '')[0], num = i => (ctx.keys[i] || '').slice(1);
    const c = centroid(ps), order = ps.map((d, i) => i).sort((i, j) => angleTo(c, ps[i]) - angleTo(c, ps[j])), n = order.length;
    const pairsFor = spin => order.filter(i => role(i) === fwd).map(i => {
      // (The one ahead round the ring, of the other role.)
      const k = order.indexOf(i);
      for (let s = 1; s < n; s++) { const j = order[(k + spin * s + n * n) % n]; if (role(j) !== fwd) return [i, j]; }
      return null;
    }).filter(Boolean);
    let spin = call.side === 'L' ? 1 : call.side === 'R' ? -1 : null;
    if (spin == null) {
      const named = call.face === 'partners' ? (i, j) => num(i) === num(j) : call.face === 'neighbors' ? (i, j) => num(i) !== num(j) : null;
      spin = named && pairsFor(1).every(([i, j]) => named(i, j)) && !pairsFor(-1).every(([i, j]) => named(i, j)) ? 1 : -1;
    }
    const fHand = spin < 0 ? 'R' : 'L', bHand = fHand === 'R' ? 'L' : 'R';
    return { spin, fwd, pairs: pairsFor(spin), center: i => (role(i) === fwd ? fHand : bHand), free: i => (role(i) === fwd ? bHand : fHand) };
  }
  function ringPlan(ps, sweep, rRing, faceAt, open, exact) {
    const c = centroid(ps), n = ps.length, a0s = ps.map(d => angleTo(c, d));
    const order = a0s.map((a, i) => i).sort((i, j) => a0s[i] - a0s[j]), even = {};
    const offset = Math.atan2(...['sin', 'cos'].map(fn => order.reduce((s, i, k) => s + Math[fn](a0s[i] - (TAU * k) / n), 0)));
    order.forEach((i, k) => (even[i] = a0s[i] + wrap(offset + (TAU * k) / n - a0s[i])));
    return ps.map((d, i) => {
      const r0 = dist(c, d);
      return u => { const ang = lerp(a0s[i], even[i], mj(u / 0.2)) + sweep * trap(u, 0.2), r = lerp(r0, exact ? rRing : Math.min(r0, rRing), mj(u / 0.2) - (open ? mj((u - 0.8) / 0.2) : 0));
        return { x: c.x + r * Math.cos(ang), y: c.y + r * Math.sin(ang), a: settle(d.a, faceAt(ang), u) }; };
    });
  }
  // A couple turning together draws in close (hip to hip, `coupleTuck` from the middle each) while it is turned
  // across its starting line, and opens back out to `r0` when lined up again, so it doesn't sweep into the people
  // beside it. `th` is how far it has turned.
  // Making room (Nicole): while the ones go down the outside, the others take a step in (`by` less than 0), and while they go down the
  // middle, a step back; they stay there if the ones are coming straight back (`away`), and go home as they do (`cameBack`).
  const ASIDE = 0.25;
  const aside = (d, move, around, by) => {
    const half = around.p.partnerGap / 2, side = Math.sign(d.x - around.cx) || 1, over = around.cx + side * (half + by), home = move.cameBack ? around.cx + side * half : d.x, across = side > 0 ? Math.PI : 0;
    return u => ({ ...d, x: lerp(lerp(d.x, over, mj(clamp01(u / 0.3))), home, move.away ? 0 : mj(clamp01((u - 0.72) / 0.28))), a: settle(d.a, across, u, 0.2) });
  };
  const tuckR = (r0, th, P) => (r0 > P.coupleTuck ? P.coupleTuck + (r0 - P.coupleTuck) * Math.cos(th) ** 2 : r0);
  // A couple turning together around the point between them by `sweep` (counter-clockwise positive).
  // Who has a hand in the middle of a star promenade, and which: as the card says ("robins star promenade",
  // "star promenade right"), else robins with right hands after the robins' right allemande (The Menagerie), else larks'
  // left hands, the usual.
  function starPromenadeWho(call) {
    const role = call.center || (call.hand === 'R' ? 'R' : 'L');
    return { role, hand: call.hand || (role === 'R' ? 'R' : 'L') };
  }
  // Who walks beside whom in a star promenade: partners or neighbors as the card says ("N2 neighbor star promenade"
  // in Gaye's Groove) or the move before ("pick up neighbor"), else partners. (As a part of a bigger move its own words come
  // first: its line is only the heading, "Revolving door".)
  function starPromenadeMates(ps, call, ctx) {
    const keys = ctx.keys || [], ix = k => keys.indexOf(k), mates = new Array(ps.length).fill(-1);
    const byPartner = [['L1', 'R1'], ['L2', 'R2']], byNeighbor = [['L1', 'R2'], ['L2', 'R1']];
    const ok = m => m.every(([a, b]) => ix(a) >= 0 && ix(b) >= 0), says = /\bpartners?\b|\bneighbou?rs?\b|\bN\d\b/i, words = says.test(call.text || '') ? call.text : call.line || '';
    const pick = call.mate ? (call.mate === 'neighbors' ? byNeighbor : byPartner) : call.who === 'neighbors' || /\bneighbou?rs?\b|\bN\d\b/i.test(words) ? byNeighbor : byPartner;
    if (ok(pick)) for (const [a, b] of pick) { mates[ix(a)] = ix(b); mates[ix(b)] = ix(a); }
    return mates;
  }
  // (`close`: the pair stay close together all the way round, as in a butterfly whirl (Nicole), coming in at the
  // start and opening out again only at the very end.)
  function pivotPair([p, q], ctx, sweep, close) {
    const c = mid(p, q), F = facingOf(p, q, ctx);
    return [p, q].map(d => {
      // (Opening out at the end to stand as a couple usually does, side by side a place apart, even when they began
      // closer, as from a star promenade; not in the middle of the set, where the other couple is.)
      const a0 = angleTo(c, d), r0 = dist(c, d), rc = Math.min(r0, ctx.p.coupleTuck), r1 = ctx.sq || Math.abs(c.x - ctx.cx) < 0.3 ? r0 : Math.max(r0, ctx.p.neighborGap / 2);
      return u => { const th = sweep * trap(u, 0.25), ang = a0 + th, out = mj(clamp01((u - 0.85) / 0.15));
        const r = close ? (out > 0 ? lerp(rc, r1, out) : lerp(r0, rc, mj(clamp01(u / 0.15)))) : tuckR(r0, th, ctx.p);
        return { x: c.x + r * Math.cos(ang), y: c.y + r * Math.sin(ang), a: settle(d.a, F, u, 0.15) + th }; };
    });
  }
  // The finish of a chain or a right and left through: the traveller (index `mover`, or both when null) crosses
  // to the side centred on M, then the couple courtesy turns there (sgn 1 counter-clockwise) to face F1.
  // A chain (Ryan, December 2026) flows; a right and left through is, for now, danced as before (courtesyTogether).
  // (In a chain the one who walks forward in the turn (the robin in a robins chain, the lark in a larks chain)
  // doesn't stop at beat 4: after the pull-by she curves on toward her partner and comes in
  // beside him already turning the way the turn goes, and the turn carries her on round, slowing to a stop. The other
  // steps over into the place his own robin left as she comes (two steps, on beats 3 and 4), and is already backing round
  // when they meet. The two
  // turn about the point midway between them, always opposite each other, going equally far and equally fast (Nicole).
  // They meet close, beside each other, a little before facing straight out of the set, so the turn is a bit more than
  // half a circle, and open out to their places as they finish.)
  // The smoothest way from a, at rest, through `via` (at time tv, going at velocity vv) to b, arriving with velocity
  // vb and acceleration ab (times 0 to 1): a "minimum jerk" path, the kind that describes people's reaching and
  // walking movements well (Flash and Hogan): in each coordinate, two quintics joined smoothly at `via`.
  function smoothestVia(a, via, tv, vv, b, vb, ab) {
    const T2 = 1 - tv, solve = (A, y) => { const n = y.length; A = A.map((r, i) => [...r, y[i]]);
      for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
        [A[c], A[p]] = [A[p], A[c]]; for (let r = 0; r < n; r++) if (r !== c) { const f = A[r][c] / A[c][c]; for (let k = c; k <= n; k++) A[r][k] -= f * A[c][k]; } }
      return A.map((r, i) => r[n] / r[i]); };
    // Unknowns: a3, a4, a5 (the first piece, from rest at a) and b1..b5 (the second, from `via`).
    const t = tv, rows = [
      [t ** 3, t ** 4, t ** 5, 0, 0, 0, 0, 0],                                   // reaches via
      [3 * t ** 2, 4 * t ** 3, 5 * t ** 4, 0, 0, 0, 0, 0],                        // at velocity vv
      [0, 0, 0, 1, 0, 0, 0, 0],                                                   // (both pieces)
      [6 * t, 12 * t ** 2, 20 * t ** 3, 0, -2, 0, 0, 0],                          // acceleration and its change match there
      [6, 24 * t, 60 * t ** 2, 0, 0, -6, 0, 0],
      [0, 0, 0, T2, T2 ** 2, T2 ** 3, T2 ** 4, T2 ** 5],                          // reaches b
      [0, 0, 0, 1, 2 * T2, 3 * T2 ** 2, 4 * T2 ** 3, 5 * T2 ** 4],               // with velocity vb
      [0, 0, 0, 0, 2, 6 * T2, 12 * T2 ** 2, 20 * T2 ** 3]];                       // and acceleration ab
    const co = ['x', 'y'].map(k => solve(rows, [via[k] - a[k], vv[k], vv[k], 0, 0, b[k] - via[k], vb[k], ab[k]]));
    return v => { const o = {}; ['x', 'y'].forEach((k, j) => { const c = co[j];
      if (v <= tv) o[k] = a[k] + v ** 3 * (c[0] + v * (c[1] + v * c[2]));
      else { const q = v - tv; o[k] = via[k] + q * (c[3] + q * (c[4] + q * (c[5] + q * (c[6] + q * c[7])))); } }); return o; };
  }
  function courtesyTogether(ps, couple, M, F1, sgn, P, mover = null) {
    const h = P.neighborGap / 2, right = { x: Math.sin(F1), y: -Math.cos(F1) }, out = {};
    // At the end the robin is on the lark's right; half a turn earlier their places are swapped.
    const fin = { R: { x: M.x + right.x * h, y: M.y + right.y * h }, L: { x: M.x - right.x * h, y: M.y - right.y * h } };
    const meet = { R: fin.L, L: fin.R }, F0 = F1 - sgn * Math.PI, split = 0.5;
    const along = {};
    for (const role of ['L', 'R']) {
      const i = couple[role], d = ps[i], m = meet[role], crosses = mover === null || mover === i;
      const head = angleTo(d, m), nx = -Math.sin(head), ny = Math.cos(head), side = sgn > 0 ? 1 : -1;
      // In a chain the traveller pulls by in the middle of the set: her path bends through the center,
      // passing the other traveller by the named shoulder, then out to meet her partner for the turn.
      const C = mover !== null ? centroid(ps) : null;
      const bend = C && { x: 2 * (C.x + nx * side * P.passOffset) - (d.x + m.x) / 2, y: 2 * (C.y + ny * side * P.passOffset) - (d.y + m.y) / 2 };
      const path = along[role] = s => (crosses && bend
        ? { x: (1 - s) ** 2 * d.x + 2 * (1 - s) * s * bend.x + s * s * m.x, y: (1 - s) ** 2 * d.y + 2 * (1 - s) * s * bend.y + s * s * m.y }
        : { x: lerp(d.x, m.x, s) + nx * (crosses ? side * P.passOffset * Math.sin(Math.PI * s) : 0), y: lerp(d.y, m.y, s) + ny * (crosses ? side * P.passOffset * Math.sin(Math.PI * s) : 0) });
      const other = role === 'L' ? 'R' : 'L';
      // The one who stays (in a chain) turns to face the dancer coming toward them and gives the left hand;
      // as that dancer passes their left shoulder they keep turning toward them (to the left, in a robins
      // chain), so they end side by side, ready for the courtesy turn. A larks chain is the mirror image.
      const look = w => angleTo(along[role](mj(w)), along[other](mj(w)));
      out[i] = u => {
        if (u < split) {
          const v = u / split, s = mj(v), p = path(s), dir = heading(path, s);
          if (!crosses) {
            const a = settle(d.a, look(v), v, 0.3);
            return { x: p.x, y: p.y, a: v > 0.7 ? a + wrap(F0 - a) * mj((v - 0.7) / 0.3) : a };
          }
          const a = settle(d.a, dir, v, 0.3);
          return { x: p.x, y: p.y, a: v > 0.7 ? a + wrap(F0 - dir) * mj((v - 0.7) / 0.3) : a };
        }
        const th = sgn * Math.PI * mj((u - split) / (1 - split)), a0 = angleTo(M, m), r = tuckR(dist(M, m), th, P);
        return { x: M.x + r * Math.cos(a0 + th), y: M.y + r * Math.sin(a0 + th), a: F0 + th };
      };
    }
    return out;
  }
  const turnMemo = new Map();
  function courtesyFinish(ps, couple, M, F1, sgn, P, mover) {
    if (mover === null) return courtesyTogether(ps, couple, M, F1, sgn, P);
    const h = P.neighborGap / 2, right = { x: Math.sin(F1), y: -Math.cos(F1) }, out = {}, split = 0.5;
    // At the end the robin is on the lark's right.
    const fin = { R: { x: M.x + right.x * h, y: M.y + right.y * h }, L: { x: M.x - right.x * h, y: M.y - right.y * h } };
    // W walks (crosses, then forward round the turn); V stays on his side, and backs round.
    const F0 = F1 - sgn * Math.PI, W = sgn > 0 ? 'R' : 'L', V = W === 'R' ? 'L' : 'R';
    // The turn: the couple turns by th (from th0, a little short of facing out, round to facing in) about their middle, M,
    // each r from it, on opposite sides.
    const beta = angleTo(fin[W], fin[V]), g0 = P.courtesyClose ?? 0.3, rOf = (s, th) => tuckR(lerp(g0, h, s), th, P);
    const C4 = centroid(ps), dW = ps[couple[W]], dV = ps[couple[V]];
    const meetAt = (th, sd) => { const r = sd * rOf(0, th); return { x: M.x + r * Math.cos(beta + th), y: M.y + r * Math.sin(beta + th) }; };
    const lead = P.courtesyLead ?? 0.3;
    const th0 = -sgn * lead, span = Math.PI + lead, meet = { [V]: meetAt(th0, -1), [W]: meetAt(th0, 1) };
    // The turn's pace: the walker carries on at the speed she arrived (`arrive`, per unit of the move) and slows
    // smoothly to a stop; worked out as a table of how far they've turned, read back smoothly.
    // (No faster than she can come from the middle without swinging wide: half again her pace from there.)
    const head = angleTo(dW, meet[W]), Q = { x: C4.x - Math.sin(head) * sgn * P.passOffset, y: C4.y + Math.cos(head) * sgn * P.passOffset };
    const turnLen = span * (g0 + h) / 2, arrive = Math.min((P.courtesyArrive ?? 1) * turnLen / (1 - split), 1.5 * dist(Q, meet[W]) / (split / 2)), Vw = arrive * (1 - split), NT = 96;
    // (Her own pace, that is: the couple opens out as they turn, so how fast they turn is worked out from where that
    // takes her.)
    // (The same couple's turn comes up again and again, each time through the dance, so it's remembered: this search was more
    // than half the time it took to load a dance. Remembered only for exactly the same place and pace, and worked out
    // with the arithmetic in the same order as ever, because where a dancer could turn either way, the last digit
    // decides which. Same dancing, only sooner.)
    const FADE = P.turnFade ?? 3, tabKey = [sgn, Vw, th0, span, h, g0, FADE, P.coupleTuck, beta, M.x, M.y].join();
    let known = turnMemo.get(tabKey);
    if (!known) {
      const e = 1e-4, tuck = P.coupleTuck, W2 = 2 * NT + 1;   // (the pace is asked for at every half step)
      const s0 = new Float64Array(W2), s1 = new Float64Array(W2), sm = new Float64Array(W2), dw = new Float64Array(W2), base = new Float64Array(W2), ws = new Float64Array(W2);
      for (let k = 0; k < W2; k++) { const w = k % 2 ? ((k - 1) / 2 + 0.5) / NT : k / 2 / NT, wl = Math.max(0, w - e), wh = Math.min(1, w + e);
        ws[k] = w; s0[k] = mj(wl); s1[k] = mj(wh); sm[k] = mj(w); dw[k] = wh - wl; base[k] = Vw * (1 - mj(w) ** FADE); }
      // Where the walker is when the turn is `s` of the way in and turned to `t`, and so how fast the couple must turn
      // for her to be walking at pace `sp`.
      let X = 0, Y = 0;
      const at = (s, t) => { const r00 = lerp(g0, h, s), r = (r00 > tuck ? tuck + (r00 - tuck) * Math.cos(t) ** 2 : r00), a = beta + t; X = M.x + r * Math.cos(a); Y = M.y + r * Math.sin(a); };
      const spin = (k, th, sp) => { const t = th0 + sgn * th;
        at(s0[k], t); const px = X, py = Y; at(s1[k], t); const ax = (X - px) / dw[k], ay = (Y - py) / dw[k];
        at(sm[k], t - e); const qx = X, qy = Y; at(sm[k], t + e); const bx = sgn * (X - qx) / (2 * e), by = sgn * (Y - qy) / (2 * e);
        const bb = bx * bx + by * by || 1e-9, ab = ax * bx + ay * by, disc = ab * ab - bb * (ax * ax + ay * ay - sp * sp);
        return Math.max(0, (-ab + Math.sqrt(Math.max(0, disc))) / bb); };
      const speedAt = (k, A) => { const w = ws[k]; return Math.max(0, base[k] + A * 16 * w * w * (1 - w) ** 2); };
      const turnTab = A => { const tab = [0], rate = []; let th = 0;
        for (let k = 0; k <= NT; k++) { const rr = spin(2 * k, th, speedAt(2 * k, A)); rate.push(rr);
          if (k < NT) { th += spin(2 * k + 1, th + rr / NT / 2, speedAt(2 * k + 1, A)) / NT; tab.push(th); } }
        return { tab, rate }; };
      let lo = -Vw, hi = 8; for (let it = 0; it < 30; it++) { const A = (lo + hi) / 2; if (turnTab(A).tab[NT] > span) hi = A; else lo = A; }
      if (turnMemo.size > 2000) turnMemo.clear();
      turnMemo.set(tabKey, known = turnTab((lo + hi) / 2));
    }
    const { tab, rate } = known, scale = span / (tab[NT] || 1);
    const turned = w => { if (w <= 0) return rate[0] * scale * w; const x = Math.min(1, w) * NT, k = Math.min(NT - 1, Math.floor(x)), f = x - k, f2 = f * f, f3 = f2 * f;
      return scale * ((2 * f3 - 3 * f2 + 1) * tab[k] + (f3 - 2 * f2 + f) * rate[k] / NT + (-2 * f3 + 3 * f2) * tab[k + 1] + (f3 - f2) * rate[k + 1] / NT); };
    const turnAt = (role, w) => {
      const th = th0 + sgn * turned(w), r = rOf(mj(w), th), ang = beta + th + (role === W ? 0 : Math.PI);
      return { x: M.x + r * Math.cos(ang), y: M.y + r * Math.sin(ang), a: F0 + th };
    };
    // How the turn starts for each of them (velocity and acceleration, per unit of the crossing), so the way there can
    // run into it seamlessly.
    const e = 1e-3, k = split / (1 - split), into = role => { const [p0, p1, p2] = [0, e, 2 * e].map(w => turnAt(role, w)), o = { v: {}, a: {} };
      for (const c of ['x', 'y']) { o.v[c] = (-3 * p0[c] + 4 * p1[c] - p2[c]) / (2 * e) * k; o.a[c] = (p0[c] - 2 * p1[c] + p2[c]) / (e * e) * k * k; } return o; };
    const inW = into(W);
    // The walker's way across: from standing, through the middle halfway through the crossing (past the other
    // traveller by the named shoulder), at her average pace there and heading between the way in and the way out,
    // and on into the turn. The other's way is worked out below.
    const pos = {};
    const hIn = angleTo(dW, Q), hOut = angleTo(Q, meet[W]), hQ = hIn + wrap(hOut - hIn) / 2, vQ = (dist(dW, Q) + dist(Q, meet[W])) * (P.chainPace ?? 1);
    pos[W] = smoothestVia(dW, Q, 0.5, { x: Math.cos(hQ) * vQ, y: Math.sin(hQ) * vQ }, meet[W], inW.v, inW.a);
    // (Two quick steps, on beats 3 and 4 (Nicole): from `off` to `on`, as shares of the crossing. They stand and look for the
    // dancer coming while the two pull by, step over, and are already backing round the circle of the turn, from `slow` (a
    // share of its pace) up to its pace, by the time they meet.)
    let [off, on, slow] = P.chainSteps ?? [0.22, 0.58, 0.3]; const long = (1 - on) * k;
    const backing = q => turnAt(V, -long * ((1 + slow) / 2 - slow * q - (1 - slow) * (q ** 3 - q ** 4 / 2)));   // (q 0 to 1, from `on` to the meeting)
    const b0 = backing(0), b1 = backing(e), vb = { x: (b1.x - b0.x) / e, y: (b1.y - b0.y) / e };
    // (Two steps cover a place's width. Somebody with further to go, left out of place by the move before, sets off sooner instead of running.)
    const far = dist(dV, b0), near = 0.9; if (far > near) off = Math.max(0, on - (on - off) * far / near);
    const step = on - off, sh = step / (1 - on);
    pos[V] = v => { if (v >= on) return backing((v - on) / (1 - on));
      const q = Math.max(0, (v - off) / step), pull = sh * (-4 * q ** 3 + 7 * q ** 4 - 3 * q ** 5), s = mj(q);
      return { x: lerp(dV.x, b0.x, s) + vb.x * pull, y: lerp(dV.y, b0.y, s) + vb.y * pull }; };
    // (Already where the turn starts, as in a chain from the first long lines of an improper dance, where his own robin is on his left: he
    // has no step to make. He turns in place to watch the dancer coming, and only as they take hands does he ease into the turn, from
    // where he stands (Nicole). `join`: from and to when, as shares of the move.)
    const m0 = turnAt(V, 0), r0 = dist(M, dV), a0 = angleTo(M, dV), phi = wrap(angleTo(M, m0) - a0), ready = r0 > h / 2 && r0 < h * 1.4 && Math.abs(phi) < 0.6, join = P.chainJoin ?? [0.44, 0.7];
    const place = u => { const w = (u - split) / (1 - split), x = mj(clamp01((u - join[0]) / (join[1] - join[0]))), q = turnAt(V, w), a = a0 + x * (phi + sgn * turned(w)), r = lerp(r0, dist(M, q), x);
      return x <= 0 ? { x: dV.x, y: dV.y } : x >= 1 ? { x: q.x, y: q.y } : { x: M.x + r * Math.cos(a), y: M.y + r * Math.sin(a) }; };
    if (ready) pos[V] = v => place(v * split);
    // Facing: everyone comes round to face the way the turn starts and eases into its spin over a little while either
    // side of the meeting, so nobody's turning jumps.
    const win = 0.08, blendIn = u => mj((u - (split - win)) / (2 * win));
    const turnFacing = u => F0 + th0 + sgn * turned((u - split) / (1 - split));
    for (const role of ['L', 'R']) {
      const i = couple[role], d = ps[i], walker = role === W;
      const before = u => {
        const v = Math.min(1, u / split), p = pos[role](v), Fm = F0 + th0;
        // (She sets off toward the middle, then faces the way she goes.)
        if (walker) return { x: p.x, y: p.y, a: settle(d.a, lerpAngle(angleTo(dW, Q), heading(pos[W], Math.min(v, 0.995)), mj(v / 0.3)), v, 0.3) };
        // The one who stays turns to face the dancer coming toward them and gives the left hand; as that dancer
        // passes their left shoulder they keep turning toward them (to the left, in a robins chain), so they end
        // side by side, ready for the courtesy turn. A larks chain is the mirror image.
        const a = settle(d.a, angleTo(p, pos[W](v)), v, 0.3);
        // (Round the way the turn goes, the way they've been turning to watch her: never back the other way.)
        let dd = wrap(Fm - a); if (sgn * dd < -Math.PI / 2) dd += sgn * 2 * Math.PI;
        return { x: p.x, y: p.y, a: v > 0.45 ? a + dd * mj((v - 0.45) / 0.55) : a };
      };
      out[i] = u => {
        const p = u < split ? before(u) : turnAt(role, (u - split) / (1 - split));
        if (ready && role === V && u >= split) Object.assign(p, place(u));
        if (u <= split - win || u >= split + win) return p;
        const f = before(Math.min(u, split)).a;
        return { ...p, a: f + wrap(turnFacing(u) - f) * blendIn(u) };
      };
    }
    return out;
  }
  // Slice and shift: each dancer moves one place along the line toward the named side (relative to facing
  // into the set); a slice steps forward on the diagonal first (`fwd` metres) and falls back.
  function sidestepPlan(ps, call, ctx, fwd) {
    const side = call.side === 'R' ? -1 : 1;
    return ps.map(d => {
      const F = d.x > ctx.cx ? Math.PI : 0, lx = Math.cos(F + side * Math.PI / 2), ly = Math.sin(F + side * Math.PI / 2), g = ctx.p.neighborGap;
      const e = { x: d.x + lx * g, y: d.y + ly * g };
      return u => { const s = mj(u), b = fwd * bump(u);
        return { x: lerp(d.x, e.x, s) + Math.cos(F) * b, y: lerp(d.y, e.y, s) + Math.sin(F) * b, a: settle(d.a, F, u) }; };
    });
  }
  // Hey for four: one closed track with an extra loop. Along the axis it runs -L..L; across it, its two strands
  // cross twice and pass shoulder to shoulder in the middle. Dancers start a quarter of the track apart:
  // the starters (about to pass in the middle) at t = pi/4 and 5pi/4, the others at 3pi/4 and 7pi/4.
  const HEY_SHAPE = [0.349, 0.16, -0.08, -0.04];
  function heyPlan(ps, call, ctx) {
    const keys = ctx.keys, c = centroid(ps);
    let who = call.starter || 'robins';
    // (In a proper set the two robins stand on one side: unless the card says who, the first corners begin, across the diagonal.)
    if (ctx.english && call.anySide && who === 'robins') who = 'neighbors-1'; else if (who === 'firstCorners') who = 'neighbors-1';
    // "Partners (or neighbors) start a hey - rights on ends, lefts in center": they pass first, on the ends. Whoever
    // stands in the middle (say the larks, after a larks' allemande) goes out past them, and the two from the outside
    // come in and pass in the center: they are the ones who make the first center pass.
    if (who === 'partners' || who === 'neighbors') {
      const order = [0, 1, 2, 3].sort((i, j) => dist(ps[i], c) - dist(ps[j], c)), [k1, k2] = order.slice(0, 2).map(i => keys[i] || '');
      // (With everyone at the corners it isn't clear from where they stand; the robins come in first, to be checked with Ryan.)
      who = k1[0] === k2[0] && dist(ps[order[1]], c) + 0.15 < dist(ps[order[2]], c) ? (k1[0] === 'L' ? 'robins' : 'larks') : 'robins';
    }
    const isStarter = k => (who === 'robins' ? k[0] === 'R' : who === 'larks' ? k[0] === 'L' : who === 'partners' || who === 'ones' ? k[1] === '1' : who === 'twos' ? k[1] === '2' : who === 'neighbors-1' ? k === 'L1' || k === 'R2' : who === 'secondCorners' ? k === 'R1' || k === 'L2' : k[0] === 'R');
    const st = [0, 1, 2, 3].filter(i => isStarter(keys[i]));
    const A = ps[st[0]], B = ps[st[1]];
    // On a diagonal the hey's line runs from the middle of one couple to the middle of the other, a couple's width along,
    // and everyone comes out in the places the other couple left.
    const sideA = ps.filter(d => d.x < ctx.cx), sideB = ps.filter(d => d.x >= ctx.cx), slant = call.diag && sideA.length === 2 && sideB.length === 2 && Math.abs(centroid(sideA).y - centroid(sideB).y) > 0.5;
    // (A hey goes across the set, even from a square as narrow as a mad robin leaves; along it only when the starters are one
    // above the other.)
    const across = Math.abs(A.x - B.x) >= 0.45 * Math.abs(A.y - B.y), mA = slant && centroid(sideA), mB = slant && centroid(sideB), mD = slant && dist(mA, mB);
    const e = slant ? { x: (mB.x - mA.x) / mD, y: (mB.y - mA.y) / mD } : across ? { x: 1, y: 0 } : { x: 0, y: 1 };
    const midOf = d => (!slant ? c : d.x < ctx.cx ? mA : mB);
    const along = d => (slant ? (d.x < ctx.cx ? -mD / 2 : mD / 2) : (d.x - c.x) * e.x + (d.y - c.y) * e.y);
    const perp0 = d => { const m = midOf(d); return -(d.x - m.x) * e.y + (d.y - m.y) * e.x; };
    const ha = Math.max(0.3, ...ps.map(d => Math.abs(along(d)))), hp = slant ? 0.5 : Math.max(0.3, ...ps.map(d => Math.abs(perp0(d))));
    // The track's shape, found by trying many, is a skinny one (Nicole: heys are tight, passing close, shoulder to shoulder):
    // everyone passes everyone half a metre apart, in the middle and at the sides, at the steadiest pace. It stays inside the
    // two lines, however far apart people begin.
    const L = 1.39 * ha, W = HEY_SHAPE;
    const sR = call.side === 'L' ? 1 : -1;   // passing right shoulders in the middle
    // Orient the track so the starter on the -axis side sits on its track corner.
    const sA = st.find(i => along(ps[i]) < 0) ?? st[0], fs = Math.sign(perp0(ps[sA])) * sR || 1;
    const f = { x: -e.y * fs, y: e.x * fs };
    // Which shoulder the starters pass by follows from where they stand: from a robin's place on her lark's right it's the
    // right, from a lark's the left. Told the other one, they weave the mirror image of the track, and curl round each
    // other at the start and the end so everyone still begins and finishes in the same places.
    const other = !!call.side && !call.anySide && call.side !== (perp0(ps[sA]) * (along(ps[sA]) < 0 ? 1 : -1) < 0 ? 'R' : 'L');
    const track = (t, m = other ? -1 : 1) => { const a = -L * (Math.cos(t) + W[3] * Math.cos(3 * t)), p = m * sR * (W[0] * Math.sin(3 * t) + W[1] * Math.sin(t) + W[2] * Math.sin(5 * t)); return { x: c.x + e.x * a + f.x * p, y: c.y + e.y * a + f.y * p }; };
    const phase = {}, free = [3 * Math.PI / 4, 7 * Math.PI / 4];
    for (const i of st) phase[i] = along(ps[i]) < 0 && i === sA ? Math.PI / 4 : 5 * Math.PI / 4;
    for (const i of [0, 1, 2, 3].filter(i => !st.includes(i))) {
      const want = along(ps[i]) >= 0 ? 3 * Math.PI / 4 : 7 * Math.PI / 4, got = free.includes(want) ? want : free[0];
      phase[i] = got; free.splice(free.indexOf(got), 1);
    }
    const span = (call.turns || 0.5) * TAU, corners = [-1, 1].flatMap(a => [-1, 1].map(p => ({ x: c.x + e.x * a * ha + f.x * p * hp, y: c.y + e.y * a * ha + f.y * p * hp, at: slant && ps.find(d => Math.sign(along(d)) === a && Math.sign(perp0(d)) * fs === p) })));
    // Those who don't start drift out and round into the place beside them while the others pass. The track curls the other way
    // first, a hand's breadth, and following that they spun most of the way round (Nicole, after the chain in Butter: a lark
    // facing in went three quarters round to his left, on top of the courtesy turn). So to begin with they look to where
    // they'll be half a metre on: a quarter turn to the side.
    const lookTo = (d, at) => { for (let k = 1; k <= 120; k++) if (dist(at(k / 200), d) > 0.5) return k / 200; return 0; };
    // The mirror image: the last two to pass carry on past each other, then curl round into each other's place.
    const mirrored = (d, t0, to, starts) => {
      // How far past the usual end each goes, and how long they take to join the track and to leave it (as parts of a
      // half hey): found by trying many, for the most room between dancers at an easy walk.
      const [past, on, off] = starts ? [0.73, 0.37, 0.12] : [0.6, 0.53, 0.37], all = span + past, w = (call.turns || 0.5) > 0.5 ? 0.65 : 1, path = s => track(t0 + all * s);
      const at = u => {
        const s = trap(u, 0.08); let p = path(s);
        const a = on * w, z = off * w;
        if (u < a) { const k = mj(u / a); p = { x: lerp(d.x, p.x, k), y: lerp(d.y, p.y, k) }; }
        if (u > 1 - z) { const k = mj((u - 1 + z) / z); p = { x: lerp(p.x, to.x, k), y: lerp(p.y, to.y, k) }; }
        return p;
      };
      const first = starts ? 0 : lookTo(d, at);
      // (Until they've joined the track, they face the way they're really going: it's somewhere else.)
      return u => ({ ...at(u), a: settle(d.a, !starts && u < Math.max(on * w, first) ? heading(at, Math.max(u, first)) : heading(path, trap(u, 0.08)), u, 0.1) });
    };
    const fns = ps.map((d, i) => {
      const t0 = phase[i], endPt = track(t0 + span, 1), snap = corners.reduce((b, q) => (dist(q, endPt) < dist(b, endPt) ? q : b));
      if (other) return mirrored(d, t0, snap.at || snap, st.includes(i));
      const path = s => track(t0 + span * s);
      const at = u => {
        const s = trap(u, 0.08);
        let p = path(s);
        if (u < (slant ? 0.2 : 0.12)) { const k = mj(u / (slant ? 0.2 : 0.12)); p = { x: lerp(d.x, p.x, k), y: lerp(d.y, p.y, k) }; }
        const to = snap.at || snap, tail = snap.at ? 0.8 : 0.88;
        if (u > tail) { const k = mj((u - tail) / (1 - tail)); p = { x: lerp(p.x, to.x, k), y: lerp(p.y, to.y, k) }; }
        return p;
      };
      const first = st.includes(i) ? 0 : lookTo(d, at);
      return u => { const p = at(u); return { x: p.x, y: p.y, a: settle(d.a, heading(path, trap(Math.max(u, first), 0.08)), u, 0.1) }; };
    });
    return call.ricochet ? ricochetPaths(fns, keys, call.ricochet, along, 0.25 / (call.turns || 0.5)) : fns;
  }
  // A ricochet in a hey (Ryan): the two dancers who would pass in the middle reach out and meet hands at arm's length instead.
  // Like a quick balance (Nicole): their hands meet on a beat, and for that beat they put their weight in towards each other; on the next they
  // push out and away, still facing; and in a hey that ends there, the last beat is for getting into place (in on 6, away on 7, there on 8).
  // While they're connected they turn about 45 degrees (Nicole: 30 to 60). So whoever came in from the top of the set goes out to the bottom, on the same side of it, and the other way
  // round. Each then carries on along the path the other would have taken, so the hey stays whole for everyone else. "Larks ricochet" in a full
  // hey is once, the last time they meet; "both times" is two.
  // Where they finish (Nicole): on the side of the set they came in from, but on the other side of the dancer there. Coming in,
  // they pass that dancer by one shoulder; off the bounce they come back past them on their other side, and so the two trade places.
  // A half hey that ends with one takes the pair back to where they began it. Two bounces, and everyone ends as in an ordinary hey.
  const RICOCHET = { gap: 0.95, near: 0.68, press: 1, hold: 1.4, room: 0.1 };   // how far apart they are as hands meet, and at the closest; for how many counts they press in, and hold altogether; how much wider the others go round the ends
  function ricochetPaths(fns, keys, rules, along, half) {   // (`along`: how far out from the middle; `half`: half of a half hey, as a share of the move)
    const out = fns.slice(), N = 240, touches = [], count = half / 4, e = 1e-4;
    const cubic = (x, p0, v0, p1, v1) => p0 + x * (v0 + x * (3 * (p1 - p0) - 2 * v0 - v1 + x * (2 * (p0 - p1) + v0 + v1)));   // (from p0 to p1, setting off at pace v0 and arriving at v1)
    for (const rule of rules) {
      const pair = [0, 1, 2, 3].filter(i => (rule.who === 'larks' ? keys[i][0] === 'L' : rule.who === 'robins' ? keys[i][0] === 'R' : rule.who === 'ones' ? keys[i][1] === '1' : rule.who === 'twos' ? keys[i][1] === '2' : false));
      if (pair.length !== 2) continue;
      const [i, j] = pair, fi = out[i], fj = out[j], gap = u => dist(fi(u), fj(u));
      // Each time they pass in the middle: from when they're near enough to reach (a) to when they no longer are (b).
      const passes = [];
      for (let k = 1, a = null; k <= N; k++) {
        const u = k / N, near = gap(u) < RICOCHET.gap && Math.abs(along(fi(u))) < RICOCHET.gap / 2 && along(fi(u)) * along(fj(u)) <= 1e-3 + 0.05;
        if (near && a == null) a = u; else if (!near && a != null) { if (u - a > count / 2 && along(fi(a)) * along(fi(u)) < 0) passes.push({ a, b: u }); a = null; }   // (and they do cross: those who start the hey come near each other again as it ends)
      }
      const chosen = passes.filter((q, k) => rule.time === 'all' || (rule.time ? rule.time === k + 1 : k === passes.length - 1));
      if (!chosen.length) continue;
      for (const q of chosen) q.on = Math.ceil(q.a / count - 0.15) * count;   // (the next beat to start)
      // Who follows whose path: they trade paths at each ricochet, so the hey stays whole for everyone else.
      const make = (mine, other) => {
        const evs = chosen.map((q, n) => {
          const before = n % 2 ? other : mine, after = n % 2 ? mine : other;
          const mid = u => { const p = fi(u), r = fj(u); return { x: (p.x + r.x) / 2, y: (p.y + r.y) / 2 }; }, c = mid((q.a + q.b) / 2);
          const polar = p => ({ r: Math.hypot(p.x - c.x, p.y - c.y), w: Math.atan2(p.y - c.y, p.x - c.x) });
          const slope = (f, u) => { const p = polar(f(u - e)), r = polar(f(u + e)); return { r: (r.r - p.r) / (2 * e), w: wrap(r.w - p.w) / (2 * e) }; };
          // Their hands meet as a beat starts (`on`), so they come in a little slower than they'd pass. They let go (`off`) before the
          // pass would have been over, and ease back into the hey's own time by `back`.
          const on = q.on, off = on + RICOCHET.hold * count, push = on + RICOCHET.press * count, from = Math.min(q.a, on - 2.5 * count), late = q.b + 2 * count > 1, back = late ? 1 : Math.min(1, q.b + 1.5 * count);
          const quick = on - from > 1e-6 ? Math.min(1, 1.5 * (q.a - from) / (on - from)) : 1, slow = late ? 1 : 0.8;
          const A = polar(before(q.a)), B = polar(after(q.b)), va = slope(before, q.a), vb = slope(after, q.b), d = off - on, turn = wrap(B.w - A.w), near = RICOCHET.near / 2;
          const coming = u => (u <= from || u >= on ? Math.min(u, q.a) : cubic((u - from) / (on - from), from, on - from, q.a, quick * (on - from)));
          const clock = u => cubic((u - off) / (back - off), q.b, slow * (back - off), back, late ? 0 : back - off);
          return { ...q, on, off, back, before, after, clock, coming,
            held: u => { const w = A.w + cubic((u - on) / d, 0, va.w * quick * d, turn, vb.w * slow * d);
              const r = u < push ? cubic((u - on) / (push - on), A.r, va.r * quick * (push - on), near, 0) : cubic((u - push) / (off - push), near, 0, B.r, vb.r * slow * (off - push));
              return { x: c.x + r * Math.cos(w), y: c.y + r * Math.sin(w), a: w + Math.PI }; } };
        });
        return u => {
          let n = 0; while (n < evs.length && evs[n].back < 1 && u >= evs[n].back) n++;
          const ev = evs[n]; if (!ev) return (evs.length % 2 ? other : mine)(u);
          // Facing: they turn to each other as they come in, and stay so while they hold and as they back away.
          if (u < ev.on) { const p = ev.before(ev.coming(u)), w = mj((u - ev.on + count) / count); return w > 0 ? { ...p, a: p.a + wrap(ev.held(ev.on).a - p.a) * w } : p; }
          if (u < ev.off) return ev.held(u);
          const p = ev.after(Math.min(1, ev.clock(u))), face = ev.held(ev.off).a;
          return { ...p, a: ev.back >= 1 ? face : face + wrap(ev.after(ev.back).a - face) * mj((u - ev.off) / (ev.back - ev.off)) };
        };
      };
      out[i] = make(fi, fj); out[j] = make(fj, fi);
      for (const q of chosen) {
        touches.push({ i, j, u: q.on - 0.2 * count, v: q.on + RICOCHET.hold * count });   // (hands take a moment to come up)
        // The other two, going round the ends just then, go a little wider: the pair take up more room, turning.
        for (const k of [0, 1, 2, 3]) if (k !== i && k !== j) { const f = out[k], m = q.on + 0.8 * RICOCHET.hold * count, w = 2.5 * count;
          out[k] = u => { const p = f(u), x = (u - m) / w; if (Math.abs(x) >= 1) return p; const y = RICOCHET.room * (1 - x * x) ** 3, h = 0.01, s = along(p), g = { x: along({ ...p, x: p.x + h }) - s, y: along({ ...p, y: p.y + h }) - s }; return { ...p, x: p.x + Math.sign(s) * y * g.x / h, y: p.y + Math.sign(s) * y * g.y / h }; }; }
      }
    }
    out.touches = touches;
    return touches.length % 2 ? tradeEnds(out, fns, touches[touches.length - 1], along, half) : out;
  }
  // After one ricochet, the bounce takes each of the pair to the other side of the dancer they passed on the way in. When it comes late,
  // in the last half of a half hey, that's where the hey ends. When it comes earlier, they've done it with half a hey to spare, so they stop
  // there, and the one coming in from the middle after them takes the other place instead of sending them round the end.
  function tradeEnds(out, fns, last, along, half) {
    const u0 = 1 - half;
    if ((last.u + last.v) / 2 > u0) return out;
    const uc = 1 - half / 2, end = out.map(f => f(1)), far = out.map(f => Math.abs(along(f(uc)))), done = out.slice(); done.touches = out.touches;
    for (const i of [0, 1, 2, 3]) {
      const mate = [0, 1, 2, 3].filter(j => j !== i && along(end[i]) * along(end[j]) > 0)[0]; if (mate == null) return out;
      const f = out[i], to = end[mate], bounced = (i === last.i || i === last.j) && [0, 0.25, 0.5, 0.75, 1].every(x => along(f(lerp(last.v, 1, x))) * along(to) > 0);   // (not if they cross again after it)
      if (bounced) {
        // Off the push, back into their place, still facing in.
        const go = last.v, a = f(go).a;
        done[i] = u => { if (u <= go) return f(u); const p = f(u), w = mj((u - go) / (2.5 * half / 4)); return { x: lerp(p.x, to.x, w), y: lerp(p.y, to.y, w), a }; };
      } else if (far[i] > far[mate]) {
        const a = f(u0).a, turn = Math.sign(wrap(f(uc).a - a)) || 1;
        done[i] = u => { if (u <= u0) return f(u); const x = (u - u0) / (1 - u0), p = f(u), w = mj(x / 0.6); return { x: lerp(p.x, to.x, w), y: lerp(p.y, to.y, w), a: a + turn * Math.PI * mj(x / 0.9) }; };
      } else {
        done[i] = u => { if (u <= uc) return f(u); const p = f(u), w = mj((u - uc) / (1 - uc) / 0.8); return { ...p, x: lerp(p.x, to.x, w), y: lerp(p.y, to.y, w) }; };
      }
    }
    return done;
  }


  // Single file promenade around the whole set (Ryan): one loop up one side of the line, round the end, down the other
  // side and round the other end, everyone walking behind the next, facing the way they go. Counted in places: a place is
  // one couple's spot along a side, and rounding an end (across the set) is one place too, so after whole places
  // everyone stands in a spot of the line again. To the left is clockwise, as in circle left.
  // With `call.inner` ("with robins in the center") that role walks a narrow oval down the middle and the other role
  // one round the outside; `call.dirs` gives each role its own way round ("larks clockwise, robins counter"). Each
  // then keeps its own place along its oval as it stood, rather than snapping to a spot in the line.
  function singleFileSet(pts, cx, P, call, ids) {
    const gap = P.neighborGap, h0 = P.partnerGap / 2, ys = pts.map(q => q.y), rings = !!(call.inner || call.dirs);
    const yBot = Math.min(...ys), N = Math.max(1, Math.round((Math.max(...ys) - yBot) / gap) + 1), yTop = yBot + (N - 1) * gap, M = 2 * N;
    // Place p (counter-clockwise from the bottom of the +x side): up the +x side, round the top, down the -x side, round the bottom.
    const at = (p, h = h0) => {
      p = ((p % M) + M) % M;
      if (p <= N - 1) return { x: cx + h, y: yBot + p * gap, a: Math.PI / 2 };
      if (p < N) { const th = Math.PI * (p - (N - 1)); return { x: cx + h * Math.cos(th), y: yTop + h * Math.sin(th), a: th + Math.PI / 2 }; }
      if (p <= 2 * N - 1) return { x: cx - h, y: yTop - (p - N) * gap, a: -Math.PI / 2 };
      const th = Math.PI + Math.PI * (p - (2 * N - 1)); return { x: cx + h * Math.cos(th), y: yBot + h * Math.sin(th), a: th + Math.PI / 2 };
    };
    // (On the two ovals everyone walks evenly: a place is an equal share of the way round, ends included.)
    const even = (p, h) => {
      const len = 2 * (N - 1) * gap + 2 * Math.PI * h, s = ((((p / M) % 1) + 1) % 1) * len, side = (N - 1) * gap, arc = Math.PI * h;
      return s < side ? s / gap : s < side + arc ? N - 1 + (s - side) / arc : s < 2 * side + arc ? N + (s - side - arc) / gap : 2 * N - 1 + (s - 2 * side - arc) / arc;
    };
    const inv = (q, h) => { const len = 2 * (N - 1) * gap + 2 * Math.PI * h, side = (N - 1) * gap, arc = Math.PI * h;
      const s = q <= N - 1 ? q * gap : q <= N ? side + (q - N + 1) * arc : q <= 2 * N - 1 ? side + arc + (q - N) * gap : 2 * side + arc + (q - 2 * N + 1) * arc;
      return (s / len) * M; };
    const n = call.places || 4, roleOf = i => (ids && ids[i] ? (ids[i].endsWith('L') ? 'larks' : 'robins') : null);
    return pts.map((d, i) => {
      const role = roleOf(i), sgn = ((call.dirs && call.dirs[role]) || call.dir) === 'R' ? 1 : -1;
      const h = !rings ? h0 : call.inner === role ? 0.22 : call.inner ? h0 + 0.05 : h0;
      const row = Math.max(0, Math.min(N - 1, Math.round((d.y - yBot) / gap)));
      const p0 = !rings ? (d.x >= cx ? row : N + (N - 1 - row)) : d.x >= cx ? Math.max(0, Math.min(N - 1, (d.y - yBot) / gap)) : N + Math.max(0, Math.min(N - 1, (yTop - d.y) / gap));
      const e0 = rings ? inv(p0, h) : p0;
      return u => {
        const s = trap(u, 0.15), pe = e0 + sgn * n * s, q = at(rings ? even(pe, h) : pe, h), k = mj(clamp01(u / 0.12)), face = q.a + (sgn < 0 ? Math.PI : 0);
        return { x: lerp(d.x, q.x, k), y: lerp(d.y, q.y, k), a: settle(d.a, face, u, 0.12) };
      };
    });
  }

  // Which side of the set a swing finishes on, unless told: the side the couple is nearer (from straight across the
  // set, the lark's side; from diagonally across the middle, where both have least far to go). `sure` is how clear
  // that is.
  function swingSideOf(lark, robin, call, ctx) {
    const m0 = mid(lark, robin), half0 = ctx.p.partnerGap / 2, gy = ctx.gc && ctx.everyone ? ctx.gc.y : m0.y, hn = ctx.p.neighborGap / 2;
    const cost = r => dist(lark, { x: ctx.cx + (r ? half0 : -half0), y: gy + (r ? -hn : hn) }) + dist(robin, { x: ctx.cx + (r ? half0 : -half0), y: gy + (r ? hn : -hn) });
    if (call.onSide) return { right: (call.onSide === 'L' ? lark : robin).x > ctx.cx, sure: 99 };
    if (Math.abs(m0.x - ctx.cx) > 0.1) return { right: m0.x > ctx.cx, sure: 1 + Math.abs(m0.x - ctx.cx) };
    if (Math.abs(lark.y - robin.y) > 0.3) return { right: cost(true) < cost(false), sure: Math.abs(cost(true) - cost(false)) };
    return { right: lark.x > ctx.cx, sure: 0 };
  }

  // Each figure takes its dancers' starting poses and returns one path function per dancer.
  // A path maps u (0 to 1 through the figure) to a pose { x, y, a }.
  // Rip and snort in a ring of four, as contras borrow it ("1s arch, 2s dive through"): who dives and who arches, each
  // diver paired with the archer beside them in the ring.
  function snorters(ps, call, ctx) {
    const m = /\b(ones|1s|twos|2s|1|2)\b[^,;.]*\barch/i.exec(call.text || ''), up = m ? (/^(ones|1)/i.test(m[1]) ? '1' : '2') : '1', ix = ps.map((d, i) => i);
    const d = ix.filter(i => ctx.keys[i][1] !== up), a = ix.filter(i => ctx.keys[i][1] === up);
    if (d.length === 2 && a.length === 2 && dist(ps[d[0]], ps[a[0]]) > dist(ps[d[0]], ps[a[1]])) a.reverse();
    return [d, a];
  }
  function snortOfFour(ps, call, ctx) {
    const [d, a] = snorters(ps, call, ctx), out = ps.map(q => () => ({ ...q }));
    if (d.length < 2 || a.length < 2) return out;
    const D = mid(ps[d[0]], ps[d[1]]), A = mid(ps[a[0]], ps[a[1]]), th = Math.atan2(A.y - D.y, A.x - D.x), far = dist(D, A), c = centroid(ps), inward = p => Math.atan2(c.y - p.y, c.x - p.x);
    d.forEach((i, n) => {
      const v = { x: ps[i].x - D.x, y: ps[i].y - D.y }, s = Math.sign(-v.x * Math.sin(th) + v.y * Math.cos(th)) || 1, w = Math.hypot(v.x, v.y);
      const at = (u, along, side) => { const q = turned({ x: along, y: side * s }, th); return [u, D.x + q[0], D.y + q[1]]; };
      out[i] = route(ps[i], [at(0.22, far * 0.35, 0.22), at(0.38, far + 0.3, 0.24), at(0.52, far + 0.62, w + 0.05), at(0.68, far + 0.05, w + 0.68), at(0.84, far * 0.4, w + 0.45), at(1, 0, w)], { end: inward });
      // (Whoever makes the arch turns under it, once the other two are round.)
      const j = a[n], q = ps[j], f0 = q.a == null ? inward(q) : q.a, open = turned({ x: 0, y: 0.12 * s }, th);
      out[j] = u => { const b = bump(clamp01(u / 0.9)), t = mj((u - 0.5) / 0.38); return { x: q.x + open[0] * b, y: q.y + open[1] * b, a: settle(f0, inward(q), u, 0.2) - s * TAU * t }; };
    });
    return out;
  }

