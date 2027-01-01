  // ---------- At a human pace: nobody turns faster than a person can, and nobody is thrown about ----------
  // Ryan (January 2027): nobody should turn more than half a turn in a beat. Each move, as planned, turns people at a pace a person can manage. But
  // where one move runs into the next their turns pile up: a swing's last bit of spin, opening out of it, and turning to face whatever comes next came to
  // over a whole turn in a beat. So the drawn motion is looked over, dancer by dancer. Wherever somebody would turn faster than TURNING.beat in any one beat
  // (or faster than TURNING.pace at any moment), that turn is spread evenly over the moments around it: no longer than it needs, and keeping as near as
  // it can to the way they'd have faced. And where that would still be a whirl, they don't go the whole way round for nothing: a full turn is left out.
  // Only which way they face changes there, and nothing in the plan (planAt: what the checks and the ratings read).
  // (A move somebody made themselves is danced as they made it, however fast.)
  const TURNING = { beat: 172 * Math.PI / 180, pace: 205 * Math.PI / 180, step: 0.1, most: 2.5, block: 8, reach: 6 };
  // And nobody is thrown about. Where somebody would change speed or direction faster than STEADY.push (metres a beat, each beat: about as hard as people push
  // off from the floor in a lively balance), everyone in their line is drawn at the middle of where they are over a slightly longer moment, up to
  // STEADY.most beats either way. The same for everyone, so couples, rings and held hands keep their shape; and most of the time nobody is touched.
  const STEADY = { push: 2.8, most: 0.5, ease: 0.7, near: 0.41 };
  function pacedOf(c) {
    if (c.paced) return c.paced;
    // (Someone who's set the swing going faster than usual gets the swing they asked for.)
    const fast = Math.max(1, 1.4 * TAU / ((c.P && c.P.swingBeatsPerTurn) || 4) / TURNING.beat), lines = {}; for (const d of c.dancers) (lines[d.line] || (lines[d.line] = [])).push(d.id);
    return (c.paced = { beat: TURNING.beat * fast, pace: TURNING.pace * fast, push: STEADY.push * fast, line: Object.fromEntries(c.dancers.map(d => [d.id, d.line])), lines, raw: {}, turns: {}, jolts: {} });
  }
  // Where they'd be, and which way they'd face, every tenth of a beat.
  const rawAt = (c, id, n) => { const R = c.paced.raw[id] || (c.paced.raw[id] = []); return R[n] || (R[n] = poseDrawn(c, id, Math.min(c.total, n * TURNING.step))); };
  // The jolts in this block of beats, for one line: [[when, how long to take over it]].
  function joltsIn(c, line, k) {
    const all = c.paced.jolts[line] || (c.paced.jolts[line] = []); if (all[k]) return all[k];
    const h = TURNING.step, N = Math.floor(c.total / h + 1e-6), out = (all[k] = []), n0 = Math.round(k * TURNING.block / h), n1 = Math.round((k + 1) * TURNING.block / h);
    for (let n = Math.max(1, n0); n < Math.min(N, n1); n++) {
      let most = 0; for (const id of c.paced.lines[line]) { const p = rawAt(c, id, n - 1), q = rawAt(c, id, n), r = rawAt(c, id, n + 1); most = Math.max(most, Math.hypot(p.x - 2 * q.x + r.x, p.y - 2 * q.y + r.y)); }
      if (most / h / h <= c.paced.push) continue;
      // (Not where it would bring two people closer than they'd have been, and closer than people go: then over less, or not at all. The worse the jolt, the nearer they may brush by.)
      const near = 0.05 * Math.max(0, Math.min(4, most / h / h / c.paced.push - 1.4)); let w = Math.min(STEADY.most, most / h / c.paced.push); while (w > 0.1 && squeezed(c, line, n, w, near)) w = w > 0.2 ? w * 0.7 : 0;
      if (w) out.push([n * h, w]);
    }
    return out;
  }
  function squeezed(c, line, n, w, near) {
    const h = TURNING.step, ids = c.paced.lines[line], N = Math.floor(c.total / h + 1e-6), r = Math.round(w / h), gap = Math.max(STEADY.near, (c.P || DEFAULTS).bodyGap - near);
    for (let m = Math.max(r, n - r - 2); m <= Math.min(N - r, n + r + 2); m++) {
      const at = ids.map(id => { let x = 0, y = 0; for (let j = m - r; j <= m + r; j++) { const p = rawAt(c, id, j), g = j === m - r || j === m + r ? 0.5 : 1; x += p.x * g; y += p.y * g; } return { x: x / (2 * r), y: y / (2 * r) }; });
      for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) { const d = dist(at[i], at[j]); if (d < gap && d < dist(rawAt(c, ids[i], m), rawAt(c, ids[j], m)) - 0.01) return true; }
    }
    return false;
  }
  // How long a moment to take the middle of, at beat t: 0 nearly always.
  function steadyFor(c, id, t) {
    const k = Math.floor(t / TURNING.block), line = c.paced.line[id]; let sum = 0;
    for (let j = Math.max(0, k - 1); j <= k + 1; j++) for (const [at, w] of joltsIn(c, line, j)) { const far = Math.abs(t - at) - w; if (far < STEADY.ease) sum += (w * (far <= 0 ? 1 : 1 - mj(far / STEADY.ease))) ** 8; }
    return sum ? Math.min(sum ** 0.125, STEADY.most, t, c.total - t) : 0;
  }
  const FIVE = [[0, 128 / 225], [0.5384693101, 0.4786286705], [0.9061798459, 0.2369268851]];   // (Gauss's five points: the middle of a smooth path, from five places on it)
  function steadied(c, id, t, p) {
    const w = steadyFor(c, id, t); if (w < 0.01) return p; let x = 0, y = 0;
    for (const side of [-1, 1]) for (const [u, g] of FIVE) { const h = w / 2, q = poseDrawn(c, id, t + side * h + u * h), r = u ? poseDrawn(c, id, t + side * h - u * h) : null; x += g / 4 * (q.x + (r ? r.x : 0)); y += g / 4 * (q.y + (r ? r.y : 0)); }
    return { ...p, x, y };
  }
  // The turns that are too fast, starting in this block of beats: [{ a, b (from and to, in beats), from, v0, by, v1 }], each an even turn in place of what was there.
  function turnsIn(c, id, k) {
    const T = c.paced, blocks = T.turns[id] || (T.turns[id] = []); if (blocks[k]) return blocks[k];
    const h = TURNING.step, N = Math.round(c.total / h), half = Math.round(0.5 / h), n0 = Math.max(0, Math.round((k * TURNING.block - TURNING.reach) / h)), n1 = Math.min(N, Math.round(((k + 1) * TURNING.block + TURNING.reach) / h)), M = n1 - n0;
    const out = (blocks[k] = []); if (M < 2 * half) return out;
    const raw = n => rawAt(c, id, n).a, A = new Float64Array(M + 1); A[0] = raw(n0) || 0;
    for (let n = 1; n <= M; n++) A[n] = A[n - 1] + wrap((raw(n0 + n) || 0) - (raw(n0 + n - 1) || 0));
    // Where it's too fast: the middle of any beat with too much turning in it, and any moment that's too quick. Close together, it's one turn.
    const runs = [];
    for (let n = 0; n <= M; n++) {
      const p = Math.max(0, n - half), q = Math.min(M, n + half), w = Math.abs(A[q] - A[p]) > T.beat, v = n > 0 && Math.abs(A[n] - A[n - 1]) > T.pace * h; if (!w && !v) continue;
      const s = v && !w ? n - 1 : n, r = runs[runs.length - 1]; if (r && s - r.e <= 6) r.e = Math.max(r.e, n); else runs.push({ s, e: n });
    }
    runs.forEach((r, i) => {
      const at = (n0 + r.s) * h; if (at < k * TURNING.block - 1e-9 || at >= (k + 1) * TURNING.block - 1e-9) return;
      const call = c.calls[callIndexAt(c, at)]; if (call && call.fig === 'made') return;
      // (Each has the time up to halfway to the next one.)
      const lo = Math.max(0, i ? Math.ceil((runs[i - 1].e + r.s) / 2) : 0), hi = Math.min(M, i + 1 < runs.length ? Math.floor((r.e + runs[i + 1].s) / 2) : M), most = Math.round(TURNING.most / h);
      let best = null;
      for (let a = r.s; a >= Math.max(lo, r.s - most); a -= 2) for (let b = r.e; b <= Math.min(hi, r.e + most); b += 2) {
        const L = (b - a) * h; if (L < 0.4) continue;
        const v0 = a > 0 ? (A[a] - A[a - 1]) / h : 0, v1 = b < M ? (A[b + 1] - A[b]) / h : 0, by = A[b] - A[a];
        for (const less of [0, -1, 1]) {
          if (less && (Math.sign(by) !== -less || Math.abs(by) < Math.PI)) continue;
          const D = by + less * TAU, g = x => glide(x, 0, v0 * L, D, v1 * L);
          // How fast it is, in the quickest beat and at the quickest moment, and how far from the way they'd have faced.
          let quick = 0, whirl = 0, off = 0; const G = n => (n <= a ? A[n < 0 ? 0 : n] : n >= b ? A[n > M ? M : n] + less * TAU : A[a] + g((n - a) / (b - a)));
          for (let n = a - half; n <= b + half; n++) { quick = Math.max(quick, Math.abs(G(n + 1) - G(n)) / h); whirl = Math.max(whirl, Math.abs(G(n + half) - G(n - half))); if (n > a && n < b) off += wrap(G(n) - A[n]) ** 2; }
          const over = Math.max(0, quick / T.pace - 1) + Math.max(0, whirl / T.beat - 1), cost = over * 40 + Math.sqrt(off * h) + 0.15 * L + (less ? 0.8 : 0);
          if (!best || cost < best.cost) best = { cost, a: (n0 + a) * h, b: (n0 + b) * h, from: A[a], v0: v0 * L, by: D, v1: v1 * L };
        }
      }
      if (best) out.push(best);
    });
    return out;
  }
  function atHumanPace(c, id, t) {
    const p = poseDrawn(c, id, t); if (!(c.total > 1) || c.P && c.P.flow === 0) return p;
    pacedOf(c); const out = steadied(c, id, t, p), k = Math.floor(t / TURNING.block); if (p.a == null) return out;
    for (let j = Math.max(0, k - 1); j <= k + 1; j++) for (const q of turnsIn(c, id, j)) if (t > q.a && t < q.b) return { ...out, a: q.from + glide((t - q.a) / (q.b - q.a), 0, q.v0, q.by, q.v1) };
    return out;
  }
