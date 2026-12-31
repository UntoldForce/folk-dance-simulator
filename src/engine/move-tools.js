  // ---------- Tools for changing a made move (the move editor; December 2026, Ryan) ----------
  // Each is handed a move and gives back a new one, tidy; the one it was handed stays as it was.
  const wayGoing = (P, t) => { const p = P.pos(t - 0.15), q = P.pos(t + 0.15); return Math.hypot(q.x - p.x, q.y - p.y) < 0.02 ? null : Math.atan2(q.y - p.y, q.x - p.x); };
  // People who face the way they're going still do, when the path under them has been moved.
  function faceAlong(m, was, who) {
    const A = solveMove(was), B = solveMove(m), out = structuredClone(m);
    for (const i of who) out.people[i].path.forEach((q, n) => { if (q.a == null || was.people[i].path.length !== out.people[i].path.length) return; const t = A.people[i].T[n], g = wayGoing(A.people[i], t), h = wayGoing(B.people[i], B.people[i].T[n]); if (g != null && h != null && Math.abs(wrap(q.a - g)) < 0.5) q.a += wrap(h - g); });
    return tidyMove(out);
  }
  // Somebody pulled aside by (dx, dy) at beat t, and the path either side goes with them, less the further off it is: `reach` beats each way (0: that node
  // alone; Infinity: the whole path as it is). The start and the end stay where they are, unless it's one of them that's pulled.
  function pullMove(m, i, t, dx, dy, reach = 2) {
    const T = solveMove(m).people[i].T, next = structuredClone(m), P = next.people[i].path, last = P.length - 1, B = m.beats, end = t < 0.03 ? 0 : t > B - 0.03 ? last : -1;
    P.forEach((q, n) => { const far = Math.abs(T[n] - t), k = reach === Infinity ? 1 : far < 0.06 ? 1 : (n === 0 || n === last) && n !== end || !(far < reach) ? 0 : 1 - mj(far / reach); q.x += dx * k; q.y += dy * k; if (q.vx != null && reach > 0 && reach < Infinity) { const w = z => 1 - mj(Math.min(1, Math.abs(z - t) / reach)), v = (w(T[n] + 0.05) - w(T[n] - 0.05)) / 0.1; q.vx += dx * v; q.vy += dy * v; } });
    return faceAlong(tidyMove(next), m, [i]);
  }

  // --- Two people as one ---
  // `ties`: { a, b, how, gap, t0, t1 }: from beat t0 to t1, person a goes with person b: right behind them (walking where they walked), at their left or
  // right side, or facing them. The nodes are really there, so a move dances the same for somebody who's never heard of ties; a tie only says to lay them out again
  // when the one they go with is changed.
  const TIES = ['behind', 'left', 'right', 'facing'], TIE_GAP = { behind: 0.58, left: 0.5, right: 0.5, facing: 0.8 };
  function besideOf(P, B, tie) {
    const N = Math.ceil(B * 20), S = [0]; let p = P.pos(0); const at = [p]; for (let k = 1; k <= N; k++) { const q = P.pos(B * k / N); S.push(S[k - 1] + dist(p, q)); at.push(q); p = q; }
    const first = at.find(q => dist(q, at[0]) > 0.05), out = first ? angleTo(at[0], first) : P.a(0), gap = tie.gap;
    if (tie.how !== 'behind') return t => { const q = P.at(t), a = tie.how === 'left' ? q.a + Math.PI / 2 : tie.how === 'right' ? q.a - Math.PI / 2 : q.a; return { x: q.x + gap * Math.cos(a), y: q.y + gap * Math.sin(a), a: tie.how === 'facing' ? q.a + Math.PI : q.a }; };
    const trail = t => {
      const k = Math.min(N, Math.max(0, t / B * N)), j = Math.min(N - 1, Math.floor(k)), want = lerp(S[j], S[j + 1], k - j) - gap; if (want <= 0) return { x: at[0].x + want * Math.cos(out), y: at[0].y + want * Math.sin(out), a: out };
      let lo = 0, hi = N; while (hi - lo > 1) { const z = (lo + hi) >> 1; if (S[z] < want) lo = z; else hi = z; } const u = (lo + (want - S[lo]) / Math.max(1e-6, S[hi] - S[lo])) / N * B, g = wayGoing(P, u); return { ...P.pos(u), a: g == null ? P.a(u) : g };
    };
    // Where a path doubles back on itself, where they walked is right where they are now: the one behind keeps their distance, and steps round the turn.
    const least = gap * 0.85, walk = []; let w = trail(0);
    for (let k = 0; k <= N; k++) {
      const q = trail(B * k / N), l = at[k], far = dist(w, q), most = Math.max(0.09, k ? 1.6 * dist(at[k], at[k - 1]) : 0), go = far > most ? most / far : 1; w = { x: lerp(w.x, q.x, go), y: lerp(w.y, q.y, go), a: q.a };
      const d = dist(w, l); if (d < least) { const a = d > 0.01 ? angleTo(l, w) : P.a(B * k / N) + Math.PI; w.x = l.x + least * Math.cos(a); w.y = l.y + least * Math.sin(a); } walk.push(w);
    }
    return t => { const k = Math.min(N, Math.max(0, t / B * N)), j = Math.min(N - 1, Math.floor(k)); return { x: lerp(walk[j].x, walk[j + 1].x, k - j), y: lerp(walk[j].y, walk[j + 1].y, k - j), a: walk[Math.round(k)].a }; };
  }
  function keepTogether(m) {
    for (const tie of m.ties || []) {
      const S = solveMove(m), B = m.beats, W = S.people[tie.a], f = besideOf(S.people[tie.b], B, tie), next = structuredClone(m), P = next.people[tie.a].path, t0 = tie.t0 < 0.3 ? 0 : tie.t0, t1 = tie.t1 > B - 0.3 ? B : tie.t1;
      const times = [t0]; for (let t = Math.floor(t0) + 1; t < t1 - 0.3; t++) if (t > t0 + 0.6 && t < t1 - 0.6 || t0 === 0 && t < t1 - 0.6 || t1 === B && t > t0 + 0.6) times.push(t); times.push(t1);
      // (Where they part, or come together, half a beat of it is written down as well, or getting there would pull at the path.)
      if (t0 > 0) times.splice(1, 0, t0 + 0.4); if (t1 < B) times.splice(-1, 0, t1 - 0.4);
      const lay = times => { let was = W.a(t0); const nodes = times.map(t => { const q = f(t), e = 0.05, p = f(Math.max(0, t - e)), r = f(Math.min(B, t + e)), w = Math.min(B, t + e) - Math.max(0, t - e); was += wrap(q.a - was); return { t, x: q.x, y: q.y, a: was, pin: true, vx: (r.x - p.x) / w, vy: (r.y - p.y) / w }; }); return { nodes, was }; };
      // (A point a beat, and more where that isn't enough to keep to it.)
      let { nodes, was } = lay(times);
      for (let k = 0; k < 3; k++) { const Q = solveMove(tidyMove({ size: 1, beats: B, people: [{ path: [...(t0 > 0 ? [P[0]] : []), ...nodes, ...(t1 < B ? [P[P.length - 1]] : [])] }] })).people[0], more = times.slice(1).map((t, n) => (t + times[n]) / 2).filter((t, n) => times[n + 1] - times[n] > 0.45 && [-0.25, 0, 0.25].some(e => dist(Q.pos(t + e * (times[n + 1] - times[n])), f(t + e * (times[n + 1] - times[n]))) > 0.04)); if (!more.length || times.length + more.length > MOVE_MAX.nodes - 8) break; times.push(...more); times.sort((x, y) => x - y); ({ nodes, was } = lay(times)); }
      // What they did before and after stays, but for a moment either side, to get there. Facings after it are counted on from how far they've turned.
      const before = P.filter((q, n) => W.T[n] < t0 - 0.6 || n === 0 && t0 > 0), after = P.filter((q, n) => W.T[n] > t1 + 0.6 || n === P.length - 1 && t1 < B), on = after.find(q => q.a != null);
      if (on) { const by = Math.round((was - on.a) / TAU) * TAU; for (const q of after) if (q.a != null) q.a += by; }
      P.splice(0, P.length, ...before, ...nodes, ...after); if (P.length > MOVE_MAX.nodes) continue; m = tidyMove(next) || m;
    }
    return m;
  }

  // --- A path drawn by hand ---
  // Points on the floor, in the order they were drawn, as somebody's path from beat t0 on: as few nodes as keep to the line, walked at an even pace, facing the way they go.
  // It begins where they are. It ends where the line does, or in the place they ended before, if the line comes near it.
  function drawMove(m, i, points, t0 = 0) {
    const S = solveMove(m).people[i], B = m.beats, path = m.people[i].path, end = path[path.length - 1], from = S.at(t0 = t0 < 0.3 ? 0 : t0), L = [{ x: from.x, y: from.y }];
    for (const p of points) if (dist(p, L[L.length - 1]) > 0.04) L.push({ x: p.x, y: p.y }); if (L.length < 2) return null;
    // (A hand shakes: each point is moved halfway to the middle of its neighbors, a few times.)
    let P = L; for (let k = 0; k < 4; k++) P = P.map((p, n) => (n === 0 || n === P.length - 1 ? p : { x: p.x / 2 + (P[n - 1].x + P[n + 1].x) / 4, y: p.y / 2 + (P[n - 1].y + P[n + 1].y) / 4 }));
    const home = dist(P[P.length - 1], end) < 0.3; if (home) P[P.length - 1] = { x: end.x, y: end.y };
    const off = (p, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy, u = l ? clamp01(((p.x - a.x) * dx + (p.y - a.y) * dy) / l) : 0; return Math.hypot(p.x - a.x - u * dx, p.y - a.y - u * dy); };
    const thin = (a, b, by) => { let w = 0, n = -1; for (let k = a + 1; k < b; k++) { const d = off(P[k], P[a], P[b]); if (d > w) { w = d; n = k; } } return w > by ? [...thin(a, n, by), ...thin(n, b, by)] : [b]; };
    let keep = []; for (let by = 0.05; ; by *= 1.4) { keep = [0, ...thin(0, P.length - 1, by)]; if (keep.length < 24) break; }
    const last = keep.length - 1, way = (p, q) => angleTo(P[p], P[q]), before = t0 ? path.filter((q, n) => S.T[n] < t0 - 0.2 || n === 0) : [], next = structuredClone(m); let a = from.a;
    const nodes = keep.map((k, n) => { const z = { t: t0 + (B - t0) * n / last, x: P[k].x, y: P[k].y }; if (n === 0) return { ...z, a, ...(t0 ? { pin: true } : {}) }; if (n < last) { a += wrap(way(keep[n - 1], keep[n + 1]) - a); return { ...z, look: 'way' }; } const e = home && end.a != null ? end.a : home ? S.end.a : way(keep[n - 1], k); return { ...z, a: a + wrap(e - a) }; });
    next.people[i].path = [...before, ...nodes]; return tidyMove(next);
  }

  // --- Fewer nodes ---
  // Leaves out the nodes that matter least while the path stays within `by` metres, and the facing within about 20°, of what it was. Somebody who faces the way they go
  // most of the time is told just that, instead of an angle at every node: it takes fewer nodes, and they still do when the path is changed.
  function fewerNodes(m, i, by = 0.08) {
    const was = solveMove(m).people[i], B = m.beats, N = Math.max(24, Math.round(B * 6)), at = Array.from({ length: N + 1 }, (_, k) => was.at(B * k / N)), last = m.people[i].path.length - 1;
    const alone = !m.people[i].path.some(q => typeof q.look === 'number'); let where = 0;   // (nobody else matters, unless they look at somebody)
    const worst = q => { const S = alone ? solveMove({ beats: B, people: [q.people[i]] }).people[0] : solveMove(q).people[i]; let e = 0; for (let k = 0; k <= N && e <= 1; k++) { const z = S.at(B * k / N), d = Math.max(dist(at[k], z) / by, Math.abs(at[k].a - z.a) / 0.35); if (d > e) { e = d; where = B * k / N; } } return e; };
    const thin = (way, curve) => {
      const pins = structuredClone(m), P = pins.people[i].path; P.forEach((q, n) => { q.t = was.T[n]; if (n && n < last) { q.pin = true; const g = way ? wayGoing(was, was.T[n]) : null; if (g != null && q.a != null && Math.abs(wrap(q.a - g)) < 0.35) { delete q.a; q.look = 'way'; } if (curve && !q.stop && q.vx == null) { const e = 0.04, t = was.T[n], a = was.pos(t - e), b = was.pos(t + e); q.vx = (b.x - a.x) / 2 / e; q.vy = (b.y - a.y) / 2 / e; } } });
      // (Where they were turning from one thing to another, the angles stay.)
      for (let k = 0; k < 12 && worst(tidyMove(pins)) > 1; k++) { const near = P.map((q, n) => ({ q, n })).filter(z => z.q.look === 'way' && m.people[i].path[z.n].a != null).sort((x, y) => Math.abs(x.q.t - where) - Math.abs(y.q.t - where))[0]; if (!near) break; delete near.q.look; near.q.a = m.people[i].path[near.n].a; }
      let best = tidyMove(pins); if (worst(best) > 1) return null;
      const less = (q, z) => ({ ...q, people: q.people.map((w, k) => (k === i ? { ...w, path: w.path.filter(y => y !== z) } : w)) });
      // (The one that matters least first; and in the same go, any others further along that still don't matter once it's gone.)
      for (;;) { const P = best.people[i].path, can = P.slice(1, -1).map((z, n) => ({ z, n, e: worst(less(best, z)) })).filter(c => c.e <= 1).sort((x, y) => x.e - y.e); if (!can.length) return tidyMove(best); const gone = []; for (const c of can) { if (gone.some(n => Math.abs(n - c.n) < 3)) continue; const q = less(best, c.z); if (gone.length && worst(q) > 1) continue; best = q; gone.push(c.n); } }
    };
    return [m, thin(false, false), thin(false, true), thin(true, true)].filter(Boolean).reduce((a, b) => (b.people[i].path.length < a.people[i].path.length ? b : a));
  }

  // --- Hands ---
  // Takes hands as `list` says ({ a, ah, b, bh }) at beat t, in place of whatever those hands were holding then, and for as long. `pairs`: people who let go of each other
  // altogether first (so an empty list with a pair lets go). Where nothing was held it's from beat t until the hands are wanted elsewhere, the two are too far apart, or the end.
  function takeHands(m, list, t, pairs = []) {
    const S = solveMove(m), B = m.beats, uses = h => [[h.a, h.ah], ...(h.b == null || BODY_SPOTS.has(h.bh) ? [] : [[h.b, h.bh]])], two = q => [...q].sort().join(), apart = new Set(pairs.map(two));
    const same = h => (h.b != null && apart.has(two([h.a, h.b]))) || list.some(k => uses(h).some(([p, x]) => uses(k).some(([q, y]) => p === q && (x === y || x === 'near' || y === 'near')))), on = h => h.t0 <= t + 0.02 && h.t1 > t + 0.02;
    const old = m.holds.filter(h => same(h) && on(h)), left = m.holds.filter(h => !old.includes(h)); let t0, t1;
    if (old.length) { t0 = Math.min(...old.map(h => h.t0)); t1 = Math.max(...old.map(h => h.t1)); }
    else { t0 = t > B - 0.75 ? 0 : Math.max(0, t - 0.5); t1 = B;   // (hands take half a beat to meet, so that at beat t they have)
      const far = z => list.some(h => h.b != null && dist(S.people[h.a].pos(z), S.people[h.b].pos(z)) > 1.3); if (!far(t0)) for (let z = t0; z <= B; z += 0.25) if (far(z)) { t1 = z; break; } }
    for (const h of left) if (same(h)) { if (h.t0 >= t0 && h.t0 < t1) t1 = Math.max(t0 + 0.25, h.t0); }
    return tidyMove({ ...m, holds: [...left, ...list.map(h => ({ ...h, t0, t1 }))] });
  }

