  // ---------- Moves people make (the move editor; December 2026, Ryan) ----------
  // A made move is plain facts: people, each with a path of nodes, and if anybody asked for them, holds, free hands and steps.
  //   { id, name, about, beats, size (1, 2, 3, 4 or 8 people), who (who usually dances it), any (either role can dance either part),
  //     sym (the editor's: change one, and the ones opposite change to match), from (the basic move it came from), people, holds }
  //   people: { key: 'L1', path: [node], L: [hand], R: [hand], feet: [step] }
  //   node:   { t (beats), x, y (metres from the middle), pin (its time is fixed), stop (they stop there), vx, vy (which way and how fast, if
  //           set by hand), a (the way they face, radians, counted on past whole turns) or look: 'way', 'back', 'mid', or a person's number }
  //   hand:   { t, f, s, z }: metres in front of the body's middle, out to that hand's own side, and up from the floor
  //   step:   { t (the beat it lands), h: 'L' or 'R', f, s, a, kind: 'step', 'touch' or 'kick' }: where, from the body's middle, as they face
  //   hold:   { a, ah, b, bh, t0, t1, z }: people's numbers and hands; b null: hands together in the middle
  //   ties:   the editor's: who goes with whom, and when (move-tools.js)
  // Moves are never changed in place: change one by making a new one. What's worked out from a move is kept with it.
  // Everybody goes from node to node along the smoothest path there is: the one with the least jerk (Flash and Hogan, 1985), which
  // is how people move of their own accord. Between nodes that's a curve of the fifth degree; at a node, nothing jumps but the jerk's own slope.
  const MOVE_MAX = { nodes: 48, hands: 32, steps: 96, holds: 40, beats: 64, name: 40, about: 400, far: 12 };
  const MOVE_KEYS = { 1: ['L1'], 2: ['L1', 'R1'], 3: ['L1', 'R1', 'L2'], 4: ['L1', 'R1', 'L2', 'R2'], 8: ['L1', 'R1', 'L2', 'R2', 'L3', 'R3', 'L4', 'R4'] };
  const MOVE_WHO = { 1: ['all', 'larks', 'robins', 'ones', 'twos', 'heads', 'sides'], 2: ['partners', 'neighbors', 'shadows', 'corners', 'firstCorners', 'secondCorners', 'larks', 'robins', 'ones', 'twos', 'opposites', 'along', 'across'], 3: ['four', 'lines'], 4: ['four', 'heads', 'sides'], 8: ['all'] };
  const MOVE_WORD = { all: 'Everyone', partners: 'Partner', neighbors: 'Neighbor', shadows: 'Shadow', corners: 'Corner', firstCorners: 'First corners', secondCorners: 'Second corners', larks: 'Larks', robins: 'Robins', ones: 'Ones', twos: 'Twos', heads: 'Heads', sides: 'Sides', opposites: 'Opposite', lines: 'In lines of three,' };

  // --- What a body can do ---
  // Metres, for somebody 1.76 m tall (the same bones as the 3D dancers), and how far joints go for most adults: a shoulder 180° up in front
  // and to the side, about 50-60° behind; an arm across the chest about 50° past straight ahead; a hip 120° forward, 20° back, 35-40° out,
  // 15-20° across, and 45° of turning out (tables of average ranges: Australia's Department of Veterans' Affairs, table 3.5.1, and the CDC's study of joints).
  const LIMBS = { shoulderUp: 1.33, shoulderSide: 0.165, arm: 0.59, hipSide: 0.085, leg: 0.82, headUp: 1.63, forward: 0.46, back: 0.34, out: 0.5, across: 0.2, toeOut: 1.05, toeIn: 0.35, kickUp: 0.5 };
  // The nearest place to { f, s, z } that a hand can be.
  function handLimit(q) {
    const S = LIMBS; let f = +q.f || 0, s = +q.s || 0, z = Math.max(0.35, Math.min(S.shoulderUp + S.arm, +q.z || 0));
    for (let n = 0; n < 40; n++) {
      const f0 = f, s0 = s, z0 = z; let x = f, y = s - S.shoulderSide, w = z - S.shoulderUp, r = Math.hypot(x, y, w) || 1e-6;
      // How far behind: less, the higher the arm is.
      const e = w / r, least = e < -0.5 ? -0.87 : e < 0 ? lerp(-0.42, -0.87, -e / 0.5) : lerp(-0.42, -0.08, e);
      if (x / r < least) { const side = Math.hypot(y, w) || 1e-6, k = Math.sqrt(Math.max(0, 1 - least * least)) * r / side; x = least * r; y *= k; w *= k; }
      // How far across: in front, to about 50° past straight ahead; behind, hardly.
      const most = x > 0 ? -0.77 : -0.35; if (y / r < most) { const rest = Math.hypot(x, w) || 1e-6, k = Math.sqrt(1 - most * most) * r / rest; y = most * r; x *= k; w *= k; }
      r = Math.hypot(x, y, w); if (r > S.arm) { x *= S.arm / r; y *= S.arm / r; w *= S.arm / r; }
      f = x; s = y + S.shoulderSide; z = w + S.shoulderUp;
      // Not inside the body or the head.
      if (z > 0.8 && z < 1.42) { const d = Math.hypot(f / 0.14, s / 0.2); if (d < 1) { if (d < 1e-3) f = 0.14; else { f /= d; s /= d; } } }
      const hx = f - 0.02, hz = z - S.headUp, hd = Math.hypot(hx, s, hz); if (hd < 0.14) { if (hd < 1e-3) f = 0.16; else { f = 0.02 + hx * 0.14 / hd; s *= 0.14 / hd; z = S.headUp + hz * 0.14 / hd; } }
      if (Math.abs(f - f0) + Math.abs(s - s0) + Math.abs(z - z0) < 1e-4) break;
    }
    return { f, s, z };
  }
  // The nearest place a foot can be: { f, s } from the body's middle, `s` out to its own side, and `a`, how far the toes turn out.
  function footLimit(q) {
    const S = LIMBS; let f = +q.f || 0, s = +q.s || 0; const kick = q.kind === 'kick' ? 1.3 : 1, F = (f > 0 ? S.forward : S.back) * kick, y = s - S.hipSide, O = (y > 0 ? S.out - S.hipSide : S.across + S.hipSide) * kick, d = Math.hypot(f / F, y / O);
    if (d > 1) { f /= d; s = y / d + S.hipSide; }
    return { f, s, a: Math.max(-S.toeIn, Math.min(S.toeOut, +q.a || 0)) };
  }

  // --- The smoothest path ---
  // Through values p at times T: how fast (v) and how that's changing (a) at each, so that the whole has the least jerk. `fixed[i]` may say
  // either of them for a place. The answer is the bottom of a bowl (a quadratic), found in one go.
  function leastJerk(T, p, fixed) {
    const n = T.length, N = 2 * n, W = 4, A = Array.from({ length: N }, () => new Float64Array(2 * W + 1)), b = new Float64Array(N), at = (i, j) => j - i + W;
    const V = i => 2 * i, C = i => 2 * i + 1;
    for (let i = 0; i + 1 < n; i++) {
      const h = Math.max(1e-6, T[i + 1] - T[i]), D = p[i + 1] - p[i], h2 = h * h, h3 = h2 * h, h4 = h3 * h;
      // The curve over this stretch: its third and fourth slopes at each end, as sums of [v0, a0, v1, a1] and D.
      const c3 = [-6 / h2, -1.5 / h, -4 / h2, 0.5 / h, 10 / h3], c4 = [8 / h3, 1.5 / h2, 7 / h3, -1 / h2, -15 / h4], c5 = [-3 / h4, -0.5 / h3, -3 / h4, 0.5 / h3, 6 / (h4 * h)];
      const j0 = c3.map(q => 6 * q), s0 = c4.map(q => 24 * q), j1 = c3.map((q, k) => 6 * q + 24 * c4[k] * h + 60 * c5[k] * h2), s1 = c4.map((q, k) => 24 * q + 120 * c5[k] * h), ix = [V(i), C(i), V(i + 1), C(i + 1)];
      for (const [row, e, sg] of [[V(i), s0, 1], [C(i), j0, -1], [V(i + 1), s1, -1], [C(i + 1), j1, 1]]) { for (let k = 0; k < 4; k++) A[row][at(row, ix[k])] += sg * e[k]; b[row] -= sg * e[4] * D; }
    }
    for (let i = 0; i < n; i++) for (const [k, val] of [[V(i), fixed[i] && fixed[i].v], [C(i), fixed[i] && fixed[i].a]]) if (val != null) {
      for (let r = Math.max(0, k - W); r <= Math.min(N - 1, k + W); r++) if (r !== k) { b[r] -= A[r][at(r, k)] * val; A[r][at(r, k)] = 0; A[k][at(k, r)] = 0; }
      A[k][W] = 1; b[k] = val;
    }
    for (let i = 0; i < N; i++) { const d = A[i][W] || 1e-12; for (let r = i + 1; r <= Math.min(N - 1, i + W); r++) { const m = A[r][at(r, i)] / d; if (!m) continue; for (let c = i; c <= Math.min(N - 1, i + W); c++) A[r][at(r, c)] -= m * A[i][at(i, c)]; b[r] -= m * b[i]; } }
    const x = new Float64Array(N); for (let i = N - 1; i >= 0; i--) { let s = b[i]; for (let c = i + 1; c <= Math.min(N - 1, i + W); c++) s -= A[i][at(i, c)] * x[c]; x[i] = s / (A[i][W] || 1e-12); }
    const v = [], a = []; for (let i = 0; i < n; i++) { v.push(x[2 * i]); a.push(x[2 * i + 1]); }
    return { T, p, v, a };
  }
  const stretchOf = (T, t) => { let lo = 0, hi = T.length - 2; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (T[m] <= t) lo = m; else hi = m - 1; } return Math.max(0, lo); };
  function along5(S, t, i = stretchOf(S.T, t)) {
    const { T, p, v, a } = S; if (T.length < 2) return p[0];
    const h = Math.max(1e-6, T[i + 1] - T[i]), s = Math.max(0, Math.min(h, t - T[i])), D = p[i + 1] - p[i], h2 = h * h;
    const c3 = (20 * D - (8 * v[i + 1] + 12 * v[i]) * h - (3 * a[i] - a[i + 1]) * h2) / (2 * h2 * h), c4 = (-30 * D + (14 * v[i + 1] + 16 * v[i]) * h + (3 * a[i] - 2 * a[i + 1]) * h2) / (2 * h2 * h2), c5 = (12 * D - 6 * (v[i + 1] + v[i]) * h + (a[i + 1] - a[i]) * h2) / (2 * h2 * h2 * h);
    return p[i] + s * (v[i] + s * (a[i] / 2 + s * (c3 + s * (c4 + s * c5))));
  }

  // --- When each node is reached ---
  // Nodes with a time of their own keep it. The rest are spread out between those by how far apart they are, at a steady walk, with about a beat to get
  // going from a stop and a beat to come to one.
  function nodeTimes(path, beats) {
    const n = path.length, T = new Array(n).fill(null); T[0] = 0; T[n - 1] = beats;
    path.forEach((q, i) => { if (i && i < n - 1 && q.pin) T[i] = q.t; });
    const far = (i, j) => Math.hypot(path[i].x - path[j].x, path[i].y - path[j].y), rest = i => i === 0 || i === n - 1 || !!path[i].stop;
    for (let i = 0; i < n - 1;) {
      let j = i + 1; while (T[j] == null) j++;
      if (j > i + 1) {
        const total = Math.max(1e-6, T[j] - T[i]), S = [0]; for (let k = i + 1; k <= j; k++) S.push(S[S.length - 1] + Math.max(0.02, far(k - 1, k)));
        const stops = []; for (let k = i; k <= j; k++) if (rest(k)) stops.push(k);
        const ends = stops.reduce((m, k) => m + (k === i || k === j ? 1 : 2), 0), R = Math.min(1, ends ? 0.8 * total / ends : 1), speed = S[S.length - 1] / (total - 0.5 * R * ends);
        // How far somebody has got, some time into a stretch between stops: getting going over R beats, a steady walk, and slowing down.
        const ramp = x => x * x * x - x * x * x * x / 2, got = (t, len, a, b) => { let d = a ? (t < R ? R * ramp(t / R) : t - R / 2) : t; if (b && t > len - R) d = (len - (a ? R / 2 : 0) - R / 2) - R * ramp((len - t) / R); return d * speed; };
        let t0 = T[i], k0 = i;
        while (k0 < j) {
          let k1 = k0 + 1; while (k1 < j && !rest(k1)) k1++;
          const a = rest(k0), b = rest(k1), d = S[k1 - i] - S[k0 - i], len = k1 === j ? T[j] - t0 : d / speed + (a ? R / 2 : 0) + (b ? R / 2 : 0);
          for (let k = k0 + 1; k < k1; k++) { const want = S[k - i] - S[k0 - i]; let lo = 0, hi = len; for (let q = 0; q < 40; q++) { const m = (lo + hi) / 2; if (got(m, len, a, b) < want) lo = m; else hi = m; } T[k] = t0 + (lo + hi) / 2; }
          t0 += len; if (k1 < j) T[k1] = t0; k0 = k1;
        }
      }
      i = j;
    }
    // (In order, whatever happens, and never two at once.)
    for (let i = 1; i < n; i++) if (!(T[i] > T[i - 1] + 0.05)) T[i] = Math.min(beats, T[i - 1] + 0.05);
    for (let i = n - 2; i >= 0; i--) if (T[i] > T[i + 1] - 0.05) T[i] = Math.max(0, T[i + 1] - 0.05);
    return T;
  }

  // --- A move, worked out ---
  // For each person: `T` (when they reach each node), `at(t)` (where they are and which way they face, at a beat).
  const solved = new WeakMap();
  function solveMove(m) {
    let S = solved.get(m); if (S) return S;
    const B = m.beats, people = m.people.map(w => {
      const path = w.path, n = path.length, T = nodeTimes(path, B);
      const still = i => i === 0 || i === n - 1 || path[i].stop || (i > 0 && Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y) < 0.015) || (i < n - 1 && Math.hypot(path[i].x - path[i + 1].x, path[i].y - path[i + 1].y) < 0.015);
      const X = leastJerk(T, path.map(q => q.x), path.map((q, i) => (still(i) ? { v: 0, a: 0 } : q.vx != null ? { v: q.vx } : null))), Y = leastJerk(T, path.map(q => q.y), path.map((q, i) => (still(i) ? { v: 0, a: 0 } : q.vy != null ? { v: q.vy } : null)));
      const pos = t => { t = Math.max(0, Math.min(B, t)); const i = stretchOf(T, t); return { x: along5(X, t, i), y: along5(Y, t, i) }; };
      return { T, X, Y, pos };
    });
    // The way somebody is going: from where they'll be, less where they were, mostly over the moments close by.
    const going = (i, t) => { let x = 0, y = 0; for (const w of [0.2, 0.45, 0.9, 1.8]) { const p = people[i].pos(t - w), q = people[i].pos(t + w), k = Math.exp(-4 * w); x += (q.x - p.x) * k; y += (q.y - p.y) * k; } return Math.hypot(x, y) < 1e-7 ? null : Math.atan2(y, x); };
    const toward = (i, look, t) => {
      if (look === 'way' || look === 'back') { const g = going(i, t); return g == null ? null : look === 'back' ? g + Math.PI : g; }
      const p = people[i].pos(t), q = look === 'mid' ? { x: 0, y: 0 } : people[look] && look !== i ? people[look].pos(t) : null;
      return !q || dist(p, q) < 0.04 ? null : angleTo(p, q);
    };
    m.people.forEach((w, i) => {
      const me = people[i], path = w.path, keys = path.map((q, k) => ({ q, t: me.T[k] })).filter((z, k) => k === 0 || k === path.length - 1 || z.q.a != null || z.q.look != null);
      const same = (p, q) => p.look != null && p.look === q.look && p.a == null && q.a == null;
      // Which way they face at each: an angle, or, looking at something, the way it is, the short way round from the last.
      let was = null; const A = keys.map(({ q, t }) => { let a = q.a != null ? q.a : toward(i, q.look != null ? q.look : 'way', t); if (a == null) a = was == null ? Math.PI / 2 : was; if (q.a == null && was != null) a = was + wrap(a - was); was = a; return a; });
      const runs = [];   // stretches of looking at one thing, and stretches of turning from one to the next
      for (let k = 0; k + 1 < keys.length; k++) {
        if (same(keys[k].q, keys[k + 1].q)) {
          const t0 = keys[k].t, t1 = keys[k + 1].t, N = Math.max(4, Math.ceil((t1 - t0) * 16)), g = []; let a = A[k];
          for (let j = 0; j <= N; j++) { const z = toward(i, keys[k].q.look, t0 + (t1 - t0) * j / N); if (z != null) a += wrap(z - a); g.push(a); }
          // (Turned further than the short way: everything after it is counted on from there.)
          const turns = Math.round((g[N] - A[k + 1]) / TAU) * TAU; for (let j = k + 1; j < A.length; j++) if (j === k + 1 || keys[j].q.a == null) A[j] += turns; else break;
          for (let j = k + 2; j < A.length; j++) if (keys[j].q.a != null && turns) { const by = Math.round((A[j - 1] - A[j]) / TAU) * TAU; if (Math.abs(by) > 1) A[j] += by; }
          runs.push({ k0: k, k1: k + 1, t0, t1, g, look: keys[k].q.look });
        } else if (runs.length && !runs[runs.length - 1].g) { runs[runs.length - 1].k1 = k + 1; runs[runs.length - 1].t1 = keys[k + 1].t; } else runs.push({ k0: k, k1: k + 1, t0: keys[k].t, t1: keys[k + 1].t });
      }
      runs.forEach((r, n) => {
        if (r.g) return;
        const T = [], P = [], fix = [], before = runs[n - 1], after = runs[n + 1], pace = (g, e) => { const N = g.g.length - 1, h = (g.t1 - g.t0) / N; return e ? (g.g[N] - g.g[N - 1]) / h : (g.g[1] - g.g[0]) / h; };
        for (let k = r.k0; k <= r.k1; k++) { T.push(keys[k].t); P.push(A[k]); }
        for (let k = 0; k < T.length; k++) fix.push(k === 0 ? { v: before ? pace(before, 1) : 0, a: 0 } : k === T.length - 1 ? { v: after ? pace(after, 0) : 0, a: 0 } : (P[k] - P[k - 1]) * (P[k + 1] - P[k]) <= 1e-9 ? { v: 0 } : null);
        r.S = leastJerk(T, P, fix);
      });
      me.a = t => { t = Math.max(0, Math.min(B, t)); const r = runs.find(q => t <= q.t1 + 1e-9) || runs[runs.length - 1]; if (!r) return A[0]; if (!r.g) return along5(r.S, t); const N = r.g.length - 1, k = Math.max(0, Math.min(N, (t - r.t0) / (r.t1 - r.t0) * N)), j = Math.min(N - 1, Math.floor(k)), g = lerp(r.g[j], r.g[j + 1], k - j), z = toward(i, r.look, t); return z == null ? g : g + wrap(z - g); };
      me.faces = keys.map((z, k) => ({ t: z.t, a: A[k] }));
      me.at = t => ({ ...me.pos(t), a: me.a(t) });
      me.long = 0; { let p = me.pos(0); for (let k = 1; k <= 32; k++) { const q = me.pos(B * k / 32); me.long += dist(p, q); p = q; } }
      me.start = me.at(0); me.end = me.at(B);
    });
    // Free hands, each its own path in front of the body.
    m.people.forEach((w, i) => { people[i].hands = {}; for (const h of ['L', 'R']) { const H = w[h]; if (!H || !H.length) continue; const T = H.map(q => q.t), ax = k => leastJerk(T, H.map(q => q[k]), H.map((q, j) => (j === 0 || j === H.length - 1 || Math.hypot(q.f - H[j - 1].f, q.s - H[j - 1].s, q.z - H[j - 1].z) < 0.01 || Math.hypot(q.f - H[j + 1].f, q.s - H[j + 1].s, q.z - H[j + 1].z) < 0.01 ? { v: 0, a: 0 } : null)));
      const F = ax('f'), S = ax('s'), Z = ax('z'), a = T[0], b = T[T.length - 1], in0 = Math.max(0, a - 0.75), in1 = Math.max(a, Math.min(B, 0.5)), out1 = Math.min(B, b + 0.75), out0 = Math.min(b, Math.max(0, B - 0.5));
      people[i].hands[h] = t => { const w = Math.min(in1 > in0 ? mj((t - in0) / (in1 - in0)) : 1, out1 > out0 ? mj((out1 - t) / (out1 - out0)) : 1); if (!(w > 0)) return null; const u = Math.max(a, Math.min(b, t)), q = H.length > 1 ? { f: along5(F, u), s: along5(S, u), z: along5(Z, u) } : H[0]; return { ...handLimit(q), w }; }; } });
    S = { people }; solved.set(m, S); return S;
  }

  // --- Dancing it from where people are ---
  // Which way round, and where, to set a move down so that everybody's start is as near as it can be to where they really stand (`pose`), with everybody in
  // one of the parts. Any part may be danced by anybody of its role (or by anybody, `any`); among ways that are as good, the plain one.
  function fitMove(m, ps, keys) {
    const S = solveMove(m), n = m.people.length, st = S.people.map(q => q.start), role = k => (k || 'L')[0], out = [];
    const tries = [], mix = (left, got) => { if (!left.length) return tries.push(got); left.forEach((x, i) => mix([...left.slice(0, i), ...left.slice(i + 1)], [...got, x])); }, all = ps.map((p, i) => i);
    if (n === 8) for (let r = 0; r < 4; r++) tries.push(m.people.map(w => keys.indexOf(w.key[0] + ((+w.key.slice(1) - 1 + r) % 4 + 1)))); else if (n <= ps.length && n <= 4) mix(all, []);
    const has = tries.filter(T => T.length === n && T.every((j, i) => j >= 0 && (n === 8 || m.any || n === 3 || role(keys[j]) === role(m.people[i].key))));
    for (const T of (has.length ? has : tries)) {
      let ax = 0, ay = 0, bx = 0, by = 0; for (let i = 0; i < n; i++) { ax += st[i].x / n; ay += st[i].y / n; bx += ps[T[i]].x / n; by += ps[T[i]].y / n; }
      let c = 0, s = 0; for (let i = 0; i < n; i++) { const x = st[i].x - ax, y = st[i].y - ay, X = ps[T[i]].x - bx, Y = ps[T[i]].y - by; c += x * X + y * Y; s += x * Y - y * X; if (ps[T[i]].a != null) { const d = ps[T[i]].a - st[i].a, k = n === 1 ? 1 : 0.02; c += k * Math.cos(d); s += k * Math.sin(d); } }
      const th = Math.hypot(c, s) < 1e-9 ? 0 : Math.atan2(s, c), C = Math.cos(th), D = Math.sin(th), place = p => ({ x: bx + (p.x - ax) * C - (p.y - ay) * D, y: by + (p.x - ax) * D + (p.y - ay) * C });
      let cost = 0, off = 0; for (let i = 0; i < n; i++) { const q = place(st[i]), p = ps[T[i]], d = Math.hypot(q.x - p.x, q.y - p.y); off = Math.max(off, d); cost += Math.min(d, 2) ** 2 + (p.a == null ? 0 : 0.15 * (1 - Math.cos(p.a - st[i].a - th))) + (keys[T[i]] === m.people[i].key ? 0 : 0.004); }
      out.push({ T, th, place, cost, off });
    }
    return out.sort((p, q) => p.cost - q.cost)[0] || null;
  }
  // The people of a hands-four (or a side of three, or a square) who dance a move, as lists of their places in `keys`.
  function partsFor(m, ps, keys, who, ctx) {
    const all = ps.map((p, i) => i), num = i => +((keys[i] || '').match(/\d/) || [1])[0];
    if (m.size === 1) return all.filter(i => (who === 'larks' ? keys[i][0] === 'L' : who === 'robins' ? keys[i][0] === 'R' : who === 'ones' ? num(i) === 1 : who === 'twos' ? num(i) === 2 : who === 'heads' ? num(i) % 2 === 1 : who === 'sides' ? num(i) % 2 === 0 : true)).map(i => [i]);
    if (m.size === 3) { if (who === 'lines' && ps.length === 6) return [-1, 1].map(s => all.filter(i => Math.sign(ps[i].x - ctx.cx) === s)).filter(q => q.length === 3); const q = m.people.map(w => keys.indexOf(w.key)); return q.every(i => i >= 0) ? [q] : []; }
    return all.length === m.size ? [all] : [];
  }
  function planMade(m, ps, call, ctx) {
    const keys = ctx.keys || MOVE_KEYS[m.size], S = solveMove(m), fns = ps.map(p => standStill(p)), acts = [], jobs = [];
    for (const idx of partsFor(m, ps, keys, call.who, ctx)) {
      const here = idx.map(i => ps[i]), fit = fitMove(m, here, m.size === 2 && !/^[LR]/.test(keys[idx[0]] || '') ? MOVE_KEYS[2] : idx.map(i => keys[i])); if (!fit) continue;
      jobs.push({ at: fit.T.map(j => idx[j]) });
      const st = S.people.map(q => q.start), rest = S.people.map((q, i) => { const a = fit.place(st[i]), b = here[fit.T[i]]; return { x: b.x - a.x, y: b.y - a.y }; });
      if (fit.off > 0.45 && ctx.note) ctx.note(`it begins with dancers up to ${fit.off.toFixed(1)} m from where they are now, so they hurry into place`);
      S.people.forEach((q, i) => {
        // Somebody who ends in a place somebody began in ends in that person's real place.
        const near = st.map((p, j) => ({ j, d: dist(p, q.end) })).sort((x, y) => x.d - y.d)[0], r0 = rest[i], r1 = near.d < 0.15 ? rest[near.j] : { x: 0, y: 0 };
        // On the way, somebody who goes far dances the move as it was made; somebody who hardly moves stays about where they are.
        const k = mj(q.long / 2.5), B = m.beats, w = Math.min(2, B * 0.35), from = here[fit.T[i]], turn = from.a == null ? 0 : wrap(from.a - st[i].a - fit.th), over = Math.min(1.5, B * 0.4);
        fns[idx[fit.T[i]]] = u => { const t = u * B, p = q.pos(t), g = fit.place(p), e = mj(u), a = k * mj(t / w) * mj((B - t) / w), rx = lerp(r0.x, r1.x, e) * (1 - a), ry = lerp(r0.y, r1.y, e) * (1 - a), z = turn ? turn * (1 - mj(t / over)) : 0; return { x: g.x + rx, y: g.y + ry, a: q.a(t) + fit.th + z }; };
        const wm = m.people[i]; if ((wm.L && wm.L.length) || (wm.R && wm.R.length) || (wm.feet && wm.feet.length)) acts.push({ i: idx[fit.T[i]], act: { m, who: i } });
      });
    }
    ctx.made = { jobs, acts }; return fns;
  }
  const madeHolds = (ps, call, ctx) => (ctx.made ? ctx.made.jobs.flatMap(j => (call.made.holds || []).map(h => ({ a: j.at[h.a], ah: h.ah, b: h.b == null ? null : j.at[h.b], bh: h.b == null ? undefined : h.bh, u0: h.t0 / call.made.beats, u1: h.t1 / call.made.beats, ...(h.z ? { z: h.z } : {}), ...(h.b == null ? { center: true } : {}) }))) : []);
  const madeFigs = new WeakMap();
  // The figure for a made move, for the engine to dance like any other.
  const figOf = call => { if (call.fig !== 'made') return FIGURES[call.fig]; const m = call.made; if (!m) return undefined; let f = madeFigs.get(m); if (!f) madeFigs.set(m, f = { made: m, group: m.size === 2 ? 'pair' : 'four', any: m.size === 1 || m.size === 3, whole: m.size === 1, square: m.size === 8, everyone: m.size === 8, plan: (ps, k, ctx) => planMade(m, ps, k, ctx) }); return f; };

  // --- Putting one right, whatever it came from ---
  // (Everything about a move is rounded to what's kept in a link, so a move is the same move wherever it's been.)
  const round = (x, k) => Math.round(x * k) / k || 0, fin = (x, d = 0) => (Number.isFinite(+x) && x !== null && x !== '' ? +x : d), within = (x, a, b) => Math.max(a, Math.min(b, x)), T48 = x => round(x, 48), CM = x => round(x, 100), DEG = a => Math.round(a * 360 / Math.PI) * Math.PI / 360;
  const moveName = s => String(s == null ? '' : s).normalize('NFC').replace(/[^\p{L}\p{N} '’&!?+/-]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, MOVE_MAX.name).trim();
  function tidyMove(o) {
    if (!o || typeof o !== 'object') return null;
    const size = [1, 2, 3, 4, 8].includes(+o.size) ? +o.size : null; if (!size || !Array.isArray(o.people) || o.people.length !== size) return null;
    const beats = within(round(fin(o.beats, 8), 2), 1, MOVE_MAX.beats), far = MOVE_MAX.far, keys = new Set(), want = MOVE_KEYS[8];
    const people = [];
    for (const [i, w] of o.people.entries()) {
      const key = w && want.includes(w.key) && !keys.has(w.key) ? w.key : MOVE_KEYS[size][i]; if (keys.has(key)) return null; keys.add(key);
      const raw = (w && Array.isArray(w.path) ? w.path : []).filter(q => q && typeof q === 'object').slice(0, MOVE_MAX.nodes); if (raw.length < 1) return null; if (raw.length === 1) raw.push({ ...raw[0], t: beats });
      const last = raw.length - 1, path = raw.map((q, k) => {
        const z = { t: k === 0 ? 0 : k === last ? beats : T48(within(fin(q.t, beats * k / last), 0, beats)), x: CM(within(fin(q.x), -far, far)), y: CM(within(fin(q.y), -far, far)) };
        if (k && k < last) { if (q.pin) z.pin = true; if (q.stop) z.stop = true; else if (q.vx != null && q.vy != null) { z.vx = CM(within(fin(q.vx), -4, 4)); z.vy = CM(within(fin(q.vy), -4, 4)); } }
        if (q.a != null && Number.isFinite(+q.a)) z.a = DEG(within(+q.a, -80, 80)); else if (['way', 'back', 'mid'].includes(q.look) || Number.isInteger(q.look) && q.look >= 0 && q.look < size && q.look !== i) z.look = q.look;
        return z;
      });
      // (In order: a node put before the one it follows is given a time after it.)
      for (let k = 1; k < last; k++) if (path[k].t < path[k - 1].t + 0.05) path[k].t = T48(Math.min(beats, path[k - 1].t + 0.0625));
      for (let k = last - 1; k > 0; k--) if (path[k].t > path[k + 1].t - 0.05) path[k].t = T48(Math.max(0, path[k + 1].t - 0.0625));
      const p = { key, path };
      for (const h of ['L', 'R']) { const H = (w && Array.isArray(w[h]) ? w[h] : []).filter(q => q && typeof q === 'object').slice(0, MOVE_MAX.hands).map(q => { const z = handLimit({ f: fin(q.f), s: fin(q.s, 0.25), z: fin(q.z, 1) }); return { t: T48(within(fin(q.t), 0, beats)), f: CM(z.f), s: CM(z.s), z: CM(z.z) }; }).sort((x, y) => x.t - y.t).filter((q, k, A) => !k || q.t > A[k - 1].t + 0.05); if (H.length) p[h] = H; }
      const feet = (w && Array.isArray(w.feet) ? w.feet : []).filter(q => q && (q.h === 'L' || q.h === 'R')).slice(0, MOVE_MAX.steps).map(q => { const kind = ['touch', 'kick'].includes(q.kind) ? q.kind : 'step', z = footLimit({ f: fin(q.f), s: fin(q.s, 0.1), a: fin(q.a, 0.12), kind }); return { t: T48(within(fin(q.t), 0, beats)), h: q.h, f: CM(z.f), s: CM(z.s), a: DEG(z.a), ...(kind === 'step' ? {} : { kind }) }; }).sort((x, y) => x.t - y.t);
      if (feet.length) p.feet = feet;
      people.push(p);
    }
    const hand = h => (h === 'L' || h === 'R' ? h : 'near'), holds = (Array.isArray(o.holds) ? o.holds : []).filter(h => h && Number.isInteger(h.a) && h.a >= 0 && h.a < size && (h.b == null || Number.isInteger(h.b) && h.b >= 0 && h.b < size && h.b !== h.a)).slice(0, MOVE_MAX.holds)
      .map(h => { const t0 = T48(within(fin(h.t0), 0, beats - 0.25)), t1 = T48(within(fin(h.t1, beats), t0 + 0.25, beats)), z = h.z != null ? CM(within(fin(h.z, 1), 0.6, 1.9)) : null; return { a: h.a, ah: hand(h.ah), b: h.b == null ? null : h.b, ...(h.b == null ? {} : { bh: BODY_SPOTS.has(h.bh) ? h.bh : hand(h.bh) }), t0, t1, ...(z ? { z } : {}) }; }).sort((x, y) => x.t0 - y.t0 || x.a - y.a);
    const id = /^[a-z0-9]{4,16}$/.test(o.id || '') ? o.id : 'm' + Math.abs([...JSON.stringify([o.name, people])].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) | 0, 7)).toString(36).padStart(7, '0'), who = MOVE_WHO[size].includes(o.who) ? o.who : MOVE_WHO[size][0];
    const out = { id, name: moveName(o.name) || 'My move', about: String(o.about == null ? '' : o.about).replace(/\s+/g, ' ').trim().slice(0, MOVE_MAX.about), beats, size, who, people, holds };
    if (o.any) out.any = true; if (o.sym) out.sym = true;
    const ties = (Array.isArray(o.ties) ? o.ties : []).filter(q => q && Number.isInteger(q.a) && Number.isInteger(q.b) && q.a >= 0 && q.b >= 0 && q.a < size && q.b < size && q.a !== q.b && TIES.includes(q.how)).slice(0, 12).map(q => { const t0 = T48(within(fin(q.t0), 0, beats - 0.5)); return { a: q.a, b: q.b, how: q.how, gap: CM(within(fin(q.gap, TIE_GAP[q.how]), 0.35, 2)), t0, t1: T48(within(fin(q.t1, beats), t0 + 0.5, beats)) }; }).sort((x, y) => x.t0 - y.t0 || x.a - y.a); if (ties.length) out.ties = ties;
    if (o.from && typeof o.from === 'object' && typeof o.from.label === 'string') { const m = {}; for (const [k, v] of Object.entries(o.from.m && typeof o.from.m === 'object' ? o.from.m : {}).slice(0, 12)) if (/^[a-z]{1,10}$/i.test(k) && (typeof v === 'string' ? v.length <= 40 : typeof v === 'number' && Number.isFinite(v) || typeof v === 'boolean')) m[k] = v; out.from = { label: o.from.label.slice(0, 40), m }; }
    return out;
  }

  // --- In a dance's words ---
  // A dance keeps its made moves with it, each packed small on a line of its own at the end ("Move: 1x8Fq…"), so that wherever the dance goes, they go
  // too. Its lines name them: "(8) Partner butterfly sweep". Moves kept on the device are known as well (`useMoves`), and join a dance as they're used.
  let shelf = [], inHand = [];
  const useMoves = list => { shelf = (list || []).filter(Boolean); };
  const withMoves = (list, f) => { const was = inHand; if (list && list.length) inHand = list; try { return f(); } finally { inHand = was; } };
  const WHO_BEFORE = /^(?:(?:the|your|all|both|everyone|everybody|each|in|lines?|of|three|n[1-9]|srn[1-9]?|same|role|first|second|1st|2nd|3rd|third|next|new|head|side|couples?|ones|twos|threes|1s|2s|3s|partners?|neighbou?rs?|shadows?|corners?|opposites?|larks?|robins?|men|women|gents|ladies|gentlespoons?|ladles?|heads|sides|p|n|and|while|as|along|across)[\s,-]*)*$/i;
  // A line that names a made move: which one, who dances it, and whether that's the whole line. null if it doesn't.
  function madeIn(text) {
    if (!inHand.length && !shelf.length) return null;
    const low = String(text).toLowerCase().replace(/’/g, "'"); let best = null;
    for (const m of [...inHand, ...shelf]) {
      const name = m.name.toLowerCase().replace(/’/g, "'"), i = low.indexOf(name); if (i < 0 || (best && name.length <= best.name.length)) continue;
      if (/[\p{L}\p{N}]/u.test(low[i + name.length] || ' ') || !WHO_BEFORE.test(low.slice(0, i))) continue;
      best = { m, name, before: low.slice(0, i), rest: low.slice(i + name.length) };
    }
    if (!best) return null;
    const { m, before } = best; let who = null, at = Infinity;
    for (const [re, name] of WHO) { const k = re.exec(before); if (k && k.index < at) { who = name; at = k.index; } }
    if (/\blines? of three\b/.test(before)) who = 'lines'; else if (!who && /\b(everyone|everybody|all)\b/.test(before)) who = 'all'; else if (!who && m.size === 2) who = /\bn[1-9]?\b/.test(before) ? 'neighbors' : /\bp\b/.test(before) ? 'partners' : /\balong\b/.test(before) ? 'along' : /\bacross\b/.test(before) ? 'across' : null;
    if (m.size === 2 && /\bsame[ -]role\b|\bsrn/.test(before)) who = 'sameRole';
    return { read: { fig: 'made', made: m, who: who || m.who }, whole: /^[\s⁋+*.!]*(?:[(,;–—-].*)?$/.test(best.rest) };
  }
  const sayMade = (m, who = m.who) => { const w = who === 'four' || m.size === 8 || (m.size === 1 && who === 'all') ? '' : MOVE_WORD[who] || ''; return (w ? w + ' ' : '') + m.name; };
  // The made moves a dance's lines use.
  function madeOf(d) {
    const known = new Map(); for (const m of d.made || []) known.set(m.name.toLowerCase(), m); for (const p of d.parts) for (const k of p.calls) for (const q of [k, ...(k.with || [])]) if (q.made) known.set(q.made.name.toLowerCase(), q.made);
    for (const m of shelf) if (!known.has(m.name.toLowerCase())) known.set(m.name.toLowerCase(), m);
    const used = new Set(); if (known.size) { const list = [...known.values()]; for (const p of d.parts) for (const k of p.calls) for (const t of [k.text, ...(k.subs || []).map(q => q.text)]) for (const x of [t, ...String(t).split(/\s*(?:\|\||&|\band\b|;|\bwhile\b|\bmeanwhile\b)\s*/i)]) { const r = withMoves(list, () => madeIn(x)); if (r) used.add(r.read.made); } }
    return [...used];
  }

  // --- Packed small ---
  // Bytes, then the 64 letters a web address can hold. THE ORDER IS FROZEN: dances and links people have sent depend on it. Something new goes in a new kind (the first byte).
  const LOOKS_AT = ['way', 'back', 'mid'], SPOTS = ['near', 'L', 'R', 'back', 'shoulderR', 'shoulderL'], STEPS = ['step', 'touch', 'kick'];
  function packMove(o) {
    const m = tidyMove(o); if (!m) return null; const b = [], u = n => { n = Math.max(0, Math.round(n)); while (n > 127) { b.push(n % 128 + 128); n = Math.floor(n / 128); } b.push(n); }, z = n => { n = Math.round(n); u(n < 0 ? -2 * n - 1 : 2 * n); }, str = s => { const q = unescape(encodeURIComponent(s)); u(q.length); for (const c of q) b.push(c.charCodeAt(0)); };
    b.push(1); u((m.any ? 1 : 0) + (m.sym ? 2 : 0) + (m.from ? 4 : 0) + (m.ties ? 8 : 0)); u(m.size); u(m.beats * 2); str(m.id); str(m.name); str(m.about); u(MOVE_WHO[m.size].indexOf(m.who)); if (m.from) { str(m.from.label); str(JSON.stringify(m.from.m)); }
    for (const w of m.people) {
      u(MOVE_KEYS[8].indexOf(w.key)); u(w.path.length); let t = 0, x = 0, y = 0, a = 0;
      w.path.forEach((q, k) => { u((q.pin ? 1 : 0) + (q.stop ? 2 : 0) + (q.vx != null ? 4 : 0) + (q.a != null ? 8 : q.look != null ? 16 : 0)); if (k && k < w.path.length - 1) u((q.t - t) * 48); z((q.x - x) * 100); z((q.y - y) * 100); if (q.vx != null) { z(q.vx * 100); z(q.vy * 100); } if (q.a != null) { const d = Math.round(q.a * 360 / Math.PI); z(d - a); a = d; } else if (q.look != null) u(typeof q.look === 'number' ? q.look + 3 : LOOKS_AT.indexOf(q.look)); ({ t, x, y } = q); });
      for (const h of ['L', 'R']) { const H = w[h] || []; u(H.length); let p = { t: 0, f: 0, s: 0, z: 1 }; for (const q of H) { u((q.t - p.t) * 48); z((q.f - p.f) * 100); z((q.s - p.s) * 100); z((q.z - p.z) * 100); p = q; } }
      const F = w.feet || []; u(F.length); let ft = 0; for (const q of F) { u(STEPS.indexOf(q.kind || 'step') * 2 + (q.h === 'R' ? 1 : 0)); u((q.t - ft) * 48); z(q.f * 100); z(q.s * 100); z(q.a * 360 / Math.PI); ft = q.t; }
    }
    u(m.holds.length); for (const h of m.holds) { u(h.a); u(h.b == null ? 0 : h.b + 1); u(SPOTS.indexOf(h.ah) * 8 + (h.b == null ? 0 : SPOTS.indexOf(h.bh))); u(h.t0 * 48); u((h.t1 - h.t0) * 48); u(h.z ? h.z * 100 : 0); }
    if (m.ties) { u(m.ties.length); for (const q of m.ties) { u(q.a); u(q.b); u(TIES.indexOf(q.how)); u(q.gap * 100); u(q.t0 * 48); u((q.t1 - q.t0) * 48); } }   // (after everything else: a version from before there were any never gets this far, and dances the move the same)
    let s = ''; for (let i = 0; i < b.length; i += 3) { const n = b[i] * 65536 + (b[i + 1] || 0) * 256 + (b[i + 2] || 0); s += SHARE_AZ[n >> 18] + SHARE_AZ[(n >> 12) & 63] + (i + 1 < b.length ? SHARE_AZ[(n >> 6) & 63] : '') + (i + 2 < b.length ? SHARE_AZ[n & 63] : ''); }
    return s + shareSum(s);
  }
  function unpackMove(s) {
    s = String(s || '').trim(); if (s.length < 12 || s.length > 24000 || /[^A-Za-z0-9_-]/.test(s) || shareSum(s.slice(0, -2)) !== s.slice(-2)) return null; s = s.slice(0, -2);
    const v = [...s].map(c => SHARE_AZ.indexOf(c)), b = []; for (let i = 0; i < v.length; i += 4) { const n = v[i] * 262144 + (v[i + 1] || 0) * 4096 + (v[i + 2] || 0) * 64 + (v[i + 3] || 0); b.push(n >> 16); if (i + 2 < v.length) b.push((n >> 8) & 255); if (i + 3 < v.length) b.push(n & 255); }
    let at = 0; const u = () => { let n = 0, k = 1; for (;;) { if (at >= b.length || k > 1e12) throw 0; const c = b[at++]; n += (c & 127) * k; if (c < 128) return n; k *= 128; } }, z = () => { const n = u(); return n % 2 ? -(n + 1) / 2 : n / 2; }, few = most => { const n = u(); if (n > most) throw 0; return n; }, str = most => { const n = few(most * 4), q = b.slice(at, at += n); if (q.length < n) throw 0; return decodeURIComponent(escape(String.fromCharCode(...q))); };
    try {
      if (b[at++] !== 1) return null; const flags = u(), size = u(), beats = u() / 2, id = str(16), name = str(MOVE_MAX.name), about = str(MOVE_MAX.about), who = (MOVE_WHO[size] || [])[u()], from = flags & 4 ? { label: str(40), m: JSON.parse(str(800)) } : null; if (!MOVE_KEYS[size]) return null;
      const people = []; for (let i = 0; i < size; i++) {
        const w = { key: MOVE_KEYS[8][u()], path: [] }, n = few(MOVE_MAX.nodes); let t = 0, x = 0, y = 0, a = 0;
        for (let k = 0; k < n; k++) { const fl = u(), q = {}; if (k && k < n - 1) t += u() / 48; q.t = k === n - 1 ? beats : t; x += z() / 100; y += z() / 100; q.x = x; q.y = y; if (fl & 1) q.pin = true; if (fl & 2) q.stop = true; if (fl & 4) { q.vx = z() / 100; q.vy = z() / 100; } if (fl & 8) { a += z(); q.a = a * Math.PI / 360; } else if (fl & 16) { const l = u(); q.look = l < 3 ? LOOKS_AT[l] : l - 3; } w.path.push(q); }
        for (const h of ['L', 'R']) { const c = few(MOVE_MAX.hands), H = []; let p = { t: 0, f: 0, s: 0, z: 1 }; for (let k = 0; k < c; k++) { p = { t: p.t + u() / 48, f: p.f + z() / 100, s: p.s + z() / 100, z: p.z + z() / 100 }; H.push(p); } if (c) w[h] = H; }
        const c = few(MOVE_MAX.steps), F = []; let ft = 0; for (let k = 0; k < c; k++) { const q = u(); ft += u() / 48; F.push({ kind: STEPS[q >> 1], h: q % 2 ? 'R' : 'L', t: ft, f: z() / 100, s: z() / 100, a: z() * Math.PI / 360 }); } if (c) w.feet = F; people.push(w);
      }
      const holds = [], c = few(MOVE_MAX.holds); for (let k = 0; k < c; k++) { const a = u(), bb = u(), q = u(), t0 = u() / 48, t1 = t0 + u() / 48, zz = u() / 100; holds.push({ a, ah: SPOTS[q >> 3], b: bb ? bb - 1 : null, bh: SPOTS[q & 7], t0, t1, ...(zz ? { z: zz } : {}) }); }
      const ties = []; if (flags & 8) for (let k = few(12); k > 0; k--) { const a = u(), b = u(), how = TIES[u()], gap = u() / 100, t0 = u() / 48; ties.push({ a, b, how, gap, t0, t1: t0 + u() / 48 }); }
      return tidyMove({ id, name, about, beats, size, who, any: !!(flags & 1), sym: !!(flags & 2), from, people, holds, ties });
    } catch (e) { return null; }
  }

  // --- On a floor of its own ---
  // Just the people in a move, dancing it once from where it begins, in the shape everything that draws a dance expects.
  function stageMove(m) {
    const S = solveMove(m), P = { ...DEFAULTS }, total = m.beats, ids = m.people.map(w => `0.${w.key.slice(1)}${w.key[0]}`), dancers = m.people.map((w, i) => ({ id: ids[i], role: w.key[0] === 'L' ? 'lark' : 'robin', line: 0, couple: '0.' + w.key.slice(1), num: +w.key.slice(1), ones: +w.key.slice(1) % 2 === 1 })), nums = [...new Set(dancers.map(d => d.num))];
    const segs = {}, start = {}, final = {}, acts = {}; S.people.forEach((q, i) => { segs[ids[i]] = [{ t0: 0, t1: total, f: u => q.at(u * total) }]; start[ids[i]] = q.start; final[ids[i]] = q.end; if (m.people[i].L || m.people[i].R || m.people[i].feet) acts[ids[i]] = { m, who: i }; });
    const holds = madeHolds(null, { made: m }, { made: { jobs: [{ at: m.people.map((w, i) => i) }] } }).map(h => ({ fig: 'made', a: ids[h.a], ah: h.ah, b: h.b == null ? null : ids[h.b], bh: h.bh, center: h.center ? (m.holds.filter(q => q.b == null).map(q => ids[q.a])) : null, t0: h.u0 * total, t1: h.u1 * total, ...(h.z ? { z: h.z } : {}) }));
    const call = { fig: 'made', made: m, text: m.name, beats: total, who: m.who, part: 'A1', pass: 0, src: 0, t0: 0, t1: total, holds, together: [ids], fours: [ids], acts };
    let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity; for (const q of S.people) for (let k = 0; k <= 24; k++) { const p = q.pos(total * k / 24); a = Math.min(a, p.x); b = Math.max(b, p.x); c = Math.min(c, p.y); d = Math.max(d, p.y); }
    return { P, kind: 'made', dancers, couples: nums.map(n => ({ id: '0.' + n, line: 0, num: n, lark: `0.${n}L`, robin: `0.${n}R` })), start, segs, calls: [call], flatCalls: [call], parts: [{ name: 'A1', t0: 0, t1: total }], passes: [], perPass: total, total, warnings: [], final, puzzled: [], progression: { firstBad: -1, passes: [] }, changeAfter: [], bounds: { minX: a, maxX: b, minY: c, maxY: d }, acts };
  }
  // What a made move's hands and feet do for a dancer at a time: which move, which part, and its beat.
  const actAt = (k, id, t) => { const z = k && k.acts && k.acts[id]; return z ? { ...z, t: (t - k.t0) / Math.max(1e-6, k.t1 - k.t0) * z.m.beats } : null; };

  // --- A basic move, as nodes ---
  // The steps the engine works out for somebody between two times, written from the body: ready to be changed by hand.
  function writtenSteps(c, id, t0, t1) {
    const S = stepsOf(c, id, Math.min(c.total, t1 + 1)), out = [];
    for (const h of ['L', 'R']) for (const q of S[h]) if (q.t1 >= t0 - 1e-6 && q.t1 < t1 - 0.02) {
      const to = q.kick || q.b, T = q.kick ? q.t0 + q.top * (q.t1 - q.t0) : q.t1, p = poseAt(c, id, T), x = to.x - p.x, y = to.y - p.y, f = x * Math.cos(p.a) + y * Math.sin(p.a), left = y * Math.cos(p.a) - x * Math.sin(p.a), a = wrap(to.a - p.a);
      out.push({ t: T - t0, h, f, s: h === 'L' ? left : -left, a: h === 'L' ? a : -a, kind: q.kick ? 'kick' : q.touch ? 'touch' : 'step' });
    }
    return out.sort((p, q) => p.t - q.t);
  }
  // Call `k` of a compiled dance, danced by `ids`, as a move with as few nodes as follow it to within about 5 cm and 8°. The page can ask for the steps as well.
  function traceMove(c, k, ids, o = {}) {
    const beats = k.t1 - k.t0, who = ids.map(id => c.dancers.find(d => d.id === id)), n = ids.length, taken = new Set(), N = Math.max(16, Math.round(beats * 8)), at = (id, t) => planAt(c, id, Math.min(k.t1 - 1e-6, Math.max(k.t0 + 1e-9, k.t0 + t)));
    const nums = [...new Set(who.map(d => d.num))].sort((a, b) => a - b), key = d => { const r = d.role === 'lark' ? 'L' : 'R', most = n === 8 || who.every(q => q.role === who[0].role) ? 4 : 2, first = n === 8 || most === 4 && n === 4 ? d.num : nums.indexOf(d.num) % 2 + 1; for (const i of [first, 1, 2, 3, 4]) if (i <= most && !taken.has(r + i)) { taken.add(r + i); return r + i; } return null; };
    const keys = who.map(key); if (keys.includes(null) || !MOVE_KEYS[n]) return null;
    const mid0 = centroid(ids.map(id => at(id, 0))), tr = ids.map(id => { let a = null; return [...Array(N + 1).keys()].map(i => { const p = at(id, beats * i / N); a = a == null ? wrap(p.a) : a + wrap(p.a - a); return { x: p.x - mid0.x, y: p.y - mid0.y, a }; }); });
    // Do they look at one thing all the way through? (Then that's said once, instead of node by node.)
    const looks = tr.map((q, i) => { const still = q.every(p => dist(p, q[0]) < 0.05) && q.every(p => Math.abs(p.a - q[0].a) < 0.05); if (still) return null;
      const to = [...ids.keys()].filter(j => j !== i).map(j => [j, m => tr[j][m]]).concat([['mid', () => ({ x: 0, y: 0 })]]);
      for (const [name, f] of to) if (q.every((p, m) => { const z = f(m); return dist(p, z) > 0.08 && Math.abs(wrap(angleTo(p, z) - p.a)) < 0.12; })) return name;
      return null; });
    const step = beats <= 2 ? 0.125 : 0.25, snap = i => Math.round(beats * i / N / step), node = (i, s, look) => { const p = tr[i][Math.round(s * step / beats * N)] || tr[i][N]; return { t: s * step, s, x: p.x, y: p.y, pin: true, ...(look != null ? { look } : { a: p.a }) }; }, last = Math.round(beats / step);
    const paths = tr.map((q, i) => [node(i, 0, looks[i]), node(i, last, looks[i])]), whole = () => ({ beats, size: n, people: paths.map((p, i) => ({ key: keys[i], path: p })) });
    const worst = (S, i) => { let e = 0, w = 0; for (let m = 1; m < N; m++) { const p = S.people[i].at(beats * m / N), q = tr[i][m], d = Math.max(dist(p, q) / 0.05, looks[i] != null ? 0 : Math.abs(p.a - q.a) / 0.14); if (d > e) { e = d; w = m; } } return { e, w }; };
    // On the beats first, as few as will do: every four, two or one; then more between them, only where they're needed.
    const every = n => { const s = n / step, q = i => [...Array(last + 1).keys()].filter(j => j % s === 0 || j === last).map(j => node(i, j, looks[i])); return q; }, spare = beats % 1 ? [] : [4, 2, 1].filter(n => n < beats);
    for (const i of paths.keys()) for (const n of spare) { paths[i] = every(n)(i); if (worst(solveMove(whole()), i).e <= 1) break; }
    for (let round = 0; round < 26; round++) { const S = solveMove(whole()); let more = false; for (const i of paths.keys()) { const { e, w } = worst(S, i); if (e <= 1) continue; const s = [snap(w), snap(w) + 1, snap(w) - 1].find(s => s > 0 && s < last && !paths[i].some(q => q.s === s)); if (s == null) continue; paths[i] = [...paths[i], node(i, s, looks[i])].sort((a, b) => a.s - b.s); more = true; } if (!more) break; }
    // (Nodes that turned out not to be needed go again.)
    for (const i of paths.keys()) { let e0 = Math.max(1, worst(solveMove(whole()), i).e); for (let j = paths[i].length - 2; j > 0; j--) { const was = paths[i]; paths[i] = was.filter((q, m) => m !== j); if (worst(solveMove(whole()), i).e > e0) paths[i] = was; } }
    const holds = (k.holds || []).filter(h => ids.includes(h.a) && (h.b == null || ids.includes(h.b))).map(h => ({ a: ids.indexOf(h.a), ah: h.ah, b: h.b == null ? null : ids.indexOf(h.b), bh: h.bh, t0: Math.max(0, Math.round((h.t0 - k.t0) * 4) / 4), t1: Math.min(beats, Math.round((h.t1 - k.t0) * 4) / 4), ...(o.height || h.z ? { z: h.z || o.height(k, h) } : {}) }));
    const people = paths.map((p, i) => ({ key: keys[i], path: p, ...(o.feet && o.feet(k) ? { feet: writtenSteps(c, ids[i], k.t0, k.t1) } : {}) }));
    const half = j => tr[j], twin = i => { for (const j of ids.keys()) if (j !== i && who[i].role === who[j].role || n === 2 && j !== i) if (half(i).every((p, m) => { const q = half(j)[m]; return Math.hypot(p.x + q.x, p.y + q.y) < 0.03; })) return j; return -1; };
    return tidyMove({ name: o.name || k.text, about: o.about, beats, size: n, who: MOVE_WHO[n].includes(k.who) ? k.who : MOVE_WHO[n][0], people, holds, any: n === 2 && who[0].role === who[1].role, sym: (n === 2 || n === 4) && ids.every((id, i) => twin(i) >= 0), from: o.from });
  }
  // The people to trace a call by: one pair, one hands-four, or a whole square.
  function tracers(c, k) {
    const far = ids => { let m = 0; for (const id of ids) for (let u = 0; u <= 1; u += 0.125) { const p = planAt(c, id, k.t0 + 1e-6), q = planAt(c, id, k.t0 + u * (k.t1 - k.t0) - 1e-6 * u); m = Math.max(m, dist(p, q), Math.abs(wrap(p.a - q.a)) / 3); } return m; };
    const lists = [...(k.together || []), ...(k.fours || []), ...(c.dancers.length <= 8 ? [c.dancers.map(d => d.id)] : [])].filter(q => MOVE_KEYS[q.length] && q.length > 1), going = lists.filter(q => far(q) > 0.05);
    return going[0] || lists[0] || null;
  }

  // --- My version of a basic move ---
  // A made move that takes a basic one's place wherever it comes up as it was drawn: danced by people standing the same way round. What the move is
  // called, how it's read and how it's checked stay as they were; only the way it's danced changes.
  let mine = [];
  const NOT_SAID = new Set(['text', 'beats', 'part', 'pass', 'src', 'flagged', 'shared', 't0', 't1', 'line', 'upTo', 'note']);
  const sayOf = k => { const pair = FIGURES[k.fig] && FIGURES[k.fig].group === 'pair', o = Object.keys(k).filter(q => !NOT_SAID.has(q) && ['string', 'number', 'boolean'].includes(typeof k[q]) && !(q === 'who' && pair && k.who !== 'larks' && k.who !== 'robins')).sort().map(q => q + '=' + k[q]); return o.join('|'); };
  const useMine = list => { mine = (list || []).map(m => ({ sig: m.sig, move: tidyMove(m.move) })).filter(m => m.move && typeof m.sig === 'string'); };
  // Does everybody end where somebody began, facing the way they did? Then it can be danced any way round: across the set, along it.
  const homes = new WeakMap(), comesHome = m => { let h = homes.get(m); if (h == null) { const P = solveMove(m).people; homes.set(m, h = P.every(p => P.some(q => dist(p.end, q.start) < 0.15 && Math.cos(p.end.a - q.start.a) > 0.95))); } return h; };
  // Basic moves put right in the move editor and then built in for everybody: { sig, move } as "Copy it as text" gives them, the move
  // still packed. Somebody's own way of a move comes before these. (Run tests/figures.js and tests/run.js after adding one.)
  const TUNED = [
  ]; let tuned = null;
  function mineFor(call, ps, keys) {
    if (!mine.length && !TUNED.length) return null; tuned = tuned || TUNED.map(q => ({ sig: q.sig, move: unpackMove(q.move) })).filter(q => q.move);
    const sig = sayOf(call), own = mine.some(m => m.sig === sig); let best = null;
    for (const m of own ? mine : tuned) if (m.sig === sig && m.move.size === ps.length) { const f = fitMove(m.move, ps, keys); if (f && f.off < 0.3 && (Math.abs(Math.sin(f.th)) < 0.35 || comesHome(m.move)) && f.cost < 0.5 && (!best || f.cost < best.f.cost)) best = { f, move: m.move }; }
    return best && best.move;
  }

  // --- Can it be danced? ---
  // What to look at again: { level: 'bad' or 'warn', kind, who (people's numbers), t (the beat), text }. One of each kind for each person or pair.
  function moveProblems(m) {
    const S = solveMove(m), out = [], seen = new Set(), name = i => (m.size === 2 && !m.any || m.size === 1 ? (m.people[i].key[0] === 'L' ? 'The lark' : 'The robin') : `${m.people[i].key[0] === 'L' ? 'Lark' : 'Robin'} ${m.people[i].key.slice(1)}`), low = s => s.replace(/^The /, 'the '), beat = t => Math.min(m.beats, Math.floor(t + 1e-6) + 1);
    const say = (level, kind, who, t, text) => { const key = kind + who.join(); if (!seen.has(key)) { seen.add(key); out.push({ level, kind, who, t, text }); } }, d = 0.125;
    for (let t = 0; t <= m.beats + 1e-9; t += d) {
      const now = S.people.map(q => q.at(t));
      now.forEach((p, i) => { if (t + d <= m.beats + 1e-9) { const q = S.people[i].at(t + d), v = dist(p, q) / d, w = Math.abs(q.a - p.a) / d / TAU;
        if (v > 1.8) say('bad', 'fast', [i], t, `${name(i)} would have to run: ${v.toFixed(1)} metres a beat, at beat ${beat(t)}. A brisk walk is about 1. Give it more beats, or a shorter way.`); else if (v > 1.3) say('warn', 'quick', [i], t, `${name(i)} has to hurry at beat ${beat(t)} (${v.toFixed(1)} metres a beat).`);
        if (w > 1.5) say('bad', 'spin', [i], t, `${name(i)} would have to spin ${w.toFixed(1)} times round in a beat, at beat ${beat(t)}.`); } });
      for (let i = 0; i < now.length; i++) for (let j = i + 1; j < now.length; j++) { const r = dist(now[i], now[j]); if (r < 0.33) say('bad', 'bump', [i, j], t, `${name(i)} and ${low(name(j))} bump into each other at beat ${beat(t)}: their middles are ${Math.round(r * 100)} cm apart, and people need about 40.`); }
    }
    for (const h of m.holds) for (let t = h.t0 + 0.3; t <= h.t1 - 0.3 + 1e-9; t += 0.25) {
      if (h.b == null) continue; const a = S.people[h.a].at(t), b = S.people[h.b].at(t), ah = h.ah === 'near' ? nearHand(a, b) : h.ah, sa = shoulder(a, ah), spot = BODY_SPOTS.has(h.bh), sb = spot ? (h.bh === 'back' ? { x: b.x - 0.1 * Math.cos(b.a), y: b.y - 0.1 * Math.sin(b.a) } : shoulder(b, h.bh === 'shoulderR' ? 'R' : 'L')) : shoulder(b, h.bh === 'near' ? nearHand(b, a) : h.bh), z = h.z ? Math.abs(h.z - LIMBS.shoulderUp) : 0.3, most = (spot ? 1 : 2) * Math.sqrt(Math.max(0.01, 0.62 ** 2 - z * z)), r = dist(sa, sb);
      if (r > most + 0.25) say('bad', 'stretch', [h.a, h.b], t, `${name(h.a)} and ${low(name(h.b))} are too far apart to hold hands at beat ${beat(t)}: about ${Math.round((r - most) * 100)} cm too far.`);
    }
    m.holds.forEach((h, i) => m.holds.slice(i + 1).forEach(k => { if (Math.min(h.t1, k.t1) - Math.max(h.t0, k.t0) < 0.2) return; const uses = q => [[q.a, q.ah], ...(q.b == null || BODY_SPOTS.has(q.bh) ? [] : [[q.b, q.bh]])]; for (const [p, x] of uses(h)) for (const [q, y] of uses(k)) if (p === q && x === y && x !== 'near') say('bad', 'hand', [p], Math.max(h.t0, k.t0), `${name(p)}’s ${x === 'L' ? 'left' : 'right'} hand has two things to hold at beat ${beat(Math.max(h.t0, k.t0))}.`); }));
    m.people.forEach((w, i) => { const F = w.feet || []; F.forEach((q, k) => { const p = F[k - 1]; if (p && p.h === q.h && (p.kind || 'step') === 'step' && (q.kind || 'step') === 'step' && q.t - p.t < 0.9) say('warn', 'foot', [i], q.t, `${name(i)} steps on the ${q.h === 'L' ? 'left' : 'right'} foot twice running, at beat ${beat(q.t)}, with no time to hop.`); if (p && q.t - p.t < 0.2 && p.h !== q.h && (q.kind || 'step') === 'step' && (p.kind || 'step') === 'step') say('bad', 'air', [i], q.t, `${name(i)} has both feet off the floor at beat ${beat(q.t)}.`); }); });
    return out;
  }
  // (End of the moves people make.)

