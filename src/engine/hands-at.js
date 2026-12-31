  // The beat within the part, as a caller counts it, for a moment of a move.
  function beatIn(c, k, t) { const part = c.parts.find(q => q.name === k.part) || { t0: 0 }; return Math.floor(t - k.pass * c.perPass - part.t0 + 1e-6) + 1; }
  // A dancer in the middle of the set (not in its top or bottom hands-four, and not waiting out), where every
  // neighbor and shadow is there to dance with.
  function inMiddle(c, id, t) {
    const d = c.dancers.find(q => q.id === id), marks = [];
    c.passes.forEach(ps => [ps, ...(ps.stages || [])].forEach((st, s) => marks.push({ T: s ? st.t0 : ps.t0, groups: st.groups || [] })));
    const m = marks.filter(x => x.T <= t + 1e-6).pop() || marks[0]; if (!m) return false;
    const mine = m.groups.filter(g => g.line === d.line && g.ones != null).sort((x, y) => y.cy - x.cy), i = mine.findIndex(g => g.ones === d.couple || g.twos === d.couple);
    if (i >= 0) return i > 0 && i < mine.length - 1;
    // (Not in a hands-four of ones and twos: by where they stand.)
    const p = planAt(c, id, t), same = c.dancers.filter(q => q.line === d.line).map(q => planAt(c, q.id, t).y);
    return p.y < Math.max(...same) - 1.5 * c.P.neighborGap && p.y > Math.min(...same) + 1.5 * c.P.neighborGap;
  }

  // Every dancer's hands at time t (see handGeometry).
  function handsAt(c, t, o) {
    if (c.one) return copyHands(c, t, o);
    if (!c.calls.length) return handGeometry(c.dancers.map(d => d.id), [], id => c.start[id], t);
    const i = callIndexAt(c, Math.max(0, Math.min(c.total, t))), k = c.calls[i];
    // (A ricochet's hands meet when the dancers do: the hey is drawn a little early or late to carry through from the move before, and they go with it.)
    const ht = k.fig === 'hey' && k.ricochet ? k.t0 + clockOf(flowOf(c), c.segs[c.dancers[0].id][i], i, t) * (k.t1 - k.t0) : t;
    const out = handGeometry(c.dancers.map(d => d.id), k.holds || [], id => poseAt(c, id, t), ht);
    // (Hands a made move sends somewhere of their own: `free`, where to and how far the hand has gone out to it. A hand that's holding somebody's holds it.)
    if (k.acts) for (const id in k.acts) {
      const z = actAt(k, id, t), H = z && solveMove(z.m).people[z.who].hands; if (!H || !out[id]) continue; const p = poseAt(c, id, t), ca = Math.cos(p.a), sa = Math.sin(p.a);
      for (const h of ['L', 'R']) { const q = H[h] && H[h](z.t), was = out[id][h]; if (!q) continue; const s = h === 'L' ? q.s : -q.s, x = p.x + q.f * ca - s * sa, y = p.y + q.f * sa + s * ca, w = q.w * (1 - (was.reach || 0));
        out[id][h] = { ...was, x: lerp(was.x, x, w), y: lerp(was.y, y, w), free: { x, y, z: q.z, w: q.w } }; }
    }
    if (!o || o.fives !== false) for (const f of highFives(c, i)) {
      const x = f.t - t, w = Math.max(0, Math.min(1, 1 - (x > 0 ? x / FIVE_UP : -x / FIVE_DOWN))); if (w <= 0) continue;
      // The hand comes up from the side to meet the other one: between the two shoulders, and a little way out from the line.
      const go = mj(w), a = out[f.a][f.ah], b = out[f.b][f.bh]; if (a.held || b.held) continue;
      const m = mid(a.sh, b.sh); m.x += f.out.x * 0.14; m.y += f.out.y * 0.14;
      for (const [id, h, was, other] of [[f.a, f.ah, a, f.b], [f.b, f.bh, b, f.a]]) out[id][h] = { sh: was.sh, x: lerp(was.x, m.x, go), y: lerp(was.y, m.y, go), held: w > 0.85, reach: go, with: other, stretch: 0, to: m, five: w };
    }
    return out;
  }
