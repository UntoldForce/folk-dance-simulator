  // High fives (Ryan: "as real dancers do", and it's traditional). When two lines go forward and back, the dancers at the
  // ends of the lines have a hand free on the outside, and high five the person they meet there: at the ends of long
  // lines, and of short lines that face each other (four facing four, a Tempest). Found from where the plan has everyone
  // when the lines are closest: two dancers face to face and near enough, each with that hand free and nobody beside
  // them on that side. It's for the drawing only: the checks and the ratings don't count it. Worked out for a move when
  // it's first drawn.
  const FIVE_UP = 1.1, FIVE_DOWN = 0.8, FIVE_NEAR = 1.1, GOES_FORWARD = new Set(['longLines', 'shortLines', 'forwardBack']);
  function highFives(c, i) {
    if (c.one) return c.copyMoves.flatMap(l => l.move(highFives(c.one, i)));
    const k = c.calls[i]; if (!k || !GOES_FORWARD.has(k.fig) || k.t1 - k.t0 < 2) return [];
    if (k.fives) return k.fives;
    const ids = c.dancers.map(d => d.id), start = Object.fromEntries(ids.map(id => [id, planAt(c, id, k.t0 + 1e-6)])), out = [], met = new Set();
    const times = []; for (let t = k.t0 + 1; t <= k.t1 - 0.5 + 1e-9; t += 0.25) times.push(t);
    const at = times.map(t => Object.fromEntries(ids.map(id => [id, planAt(c, id, t)])));
    const mt = at[at.length >> 1], busy = new Set((k.holds || []).filter(h => h.b != null && !h.center).flatMap(h => [h.a + (h.ah === 'near' ? nearHand(mt[h.a], mt[h.b]) : h.ah), h.b + (h.bh === 'near' ? nearHand(mt[h.b], mt[h.a]) : h.bh)]));
    const pairs = [];
    for (let m = 0; m < ids.length; m++) for (let n = m + 1; n < ids.length; n++) {
      const a = ids[m], b = ids[n]; if (dist(start[a], start[b]) > 3) continue;
      let best = 0; for (let j = 1; j < at.length; j++) if (dist(at[j][a], at[j][b]) < dist(at[best][a], at[best][b]) - 1e-6) best = j;
      const P = at[best][a], Q = at[best][b], d = dist(P, Q);
      if (d > FIVE_NEAR || dist(start[a], start[b]) - d < 0.3 || Math.cos(P.a - Q.a) > -0.8) continue;   // (they have to have come together, face to face)
      if ((Math.cos(P.a) * (Q.x - P.x) + Math.sin(P.a) * (Q.y - P.y)) / Math.max(d, 1e-6) < 0.85) continue;
      pairs.push({ a, b, d, j: best });
    }
    for (const q of pairs.sort((x, y) => x.d - y.d)) {
      if (met.has(q.a) || met.has(q.b)) continue;
      const P = at[q.j][q.a], Q = at[q.j][q.b];
      for (const h of ['R', 'L']) {
        const bh = h === 'R' ? 'L' : 'R', side = P.a + (h === 'L' ? Math.PI / 2 : -Math.PI / 2), ox = Math.cos(side), oy = Math.sin(side);
        // (The end of the line: nobody next to either of them on that side who's going forward too.)
        const beside = [[q.a, P], [q.b, Q]].some(([id, me]) => ids.some(o => { if (o === q.a || o === q.b) return false; const w = at[q.j][o], along = (w.x - me.x) * ox + (w.y - me.y) * oy, off = Math.abs(-(w.x - me.x) * oy + (w.y - me.y) * ox);
          return along > 0.2 && along < 1.7 && off < 0.35; }));
        if (busy.has(q.a + h) || busy.has(q.b + bh) || beside) continue;
        out.push({ a: q.a, ah: h, b: q.b, bh, t: times[q.j], out: { x: ox, y: oy } }); met.add(q.a); met.add(q.b); break;
      }
    }
    Object.defineProperty(k, 'fives', { value: out, configurable: true });
    return out;
  }

