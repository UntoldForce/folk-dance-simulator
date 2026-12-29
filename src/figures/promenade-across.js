  // Promenade across the set (contra): each couple, side by side in promenade hold, walks straight across to the
  // other side (couples level with each other bowing apart to pass by the left), then courtesy turns to face back
  // in, ending directly across from where they started.
  // On a diagonal ("partners promenade left diagonal and face new neighbors", Carrot Cake and Candles) each couple
  // also goes one place along, toward that side as they face across, to the new neighbors there.
  figure('promenadeAcross', {
    name: 'Promenade across',
    about: 'Couples side by side in promenade hold (right hands and left hands joined) walk straight across the set, then courtesy turn to face back in, ending directly across from where they started. The usual contra promenade.',

    group: 'four',
    path(dancers, move, around) {
      const c = centroid(dancers), out = dancers.map(d => () => d), plans = [], G = around.p.bodyGap, pad = (G + 0.04) / 2;
      // The room this hands-four has along the set: up to half way to the next dancers above and below (who are
      // crossing too, or standing out).
      const ys = dancers.map(p => p.y), lo0 = Math.min(...ys), hi0 = Math.max(...ys), line = (around.near || []).filter(o => Math.abs(o.x - around.cx) < 2);
      const below = line.filter(o => o.y < lo0 - 0.05).map(o => o.y), above = line.filter(o => o.y > hi0 + 0.05).map(o => o.y);
      const lo = below.length ? (lo0 + Math.max(...below)) / 2 : -Infinity, hi = above.length ? (hi0 + Math.min(...above)) / 2 : Infinity;
      for (const [i, j] of promenadePairs(dancers, around, move.who)) {
        const m00 = mid(dancers[i], dancers[j]), along = move.diag ? (move.diag === 'L' ? 1 : -1) * Math.sign(around.cx - m00.x) * around.p.neighborGap : 0;
        const m0 = m00, m1 = { x: 2 * around.cx - m0.x, y: m0.y + along }, F = angleTo(m0, m1);
        // Partners come in close, shoulder to shoulder in promenade hold, for the walk (Ryan: nobody may pass between
        // them, their hands are joined), and open out again as they courtesy turn. The two couples pass each other by
        // the left, each bending out to its right (or away from the middle, if already apart) far enough that the
        // couples clear each other completely. (Where the hands-fours stand close, partners squeeze in closer still.)
        const w0 = dist(dancers[i], dancers[j]), close = Math.min(w0, PROMENADE_WIDTH, Math.max(0.36, (hi - lo - 2 * G - 0.08) / 2)), mid0 = m0.y + along / 2 - c.y, e = Math.abs(mid0);
        const clear = close + G + 0.04, bow = (e > 0.05 ? Math.sign(mid0) : Math.sign(-Math.cos(F)) || 1) * Math.max(0, clear / 2 - e);
        plans.push({ i, j, m0, m1, F, close, w0, at: m0.y + along / 2, bow, clear });
      }
      // (They mustn't bend into the next hands-four, who are crossing too: each group keeps to its own half of the
      // room between them, and if one couple can't bend as far as it would like, the other bends further.)
      if (plans.length === 2) {
        const [a, b] = plans.slice().sort((p, q) => p.at + p.bow - (q.at + q.bow));
        let ya = a.at + a.bow, yb = b.at + b.bow;
        const min = lo + pad + a.close / 2, max = hi - pad - b.close / 2;
        if (ya < min) { ya = min; yb = Math.max(yb, ya + a.clear); }
        if (yb > max) { yb = max; ya = Math.min(ya, yb - b.clear); }
        a.bow = ya - a.at; b.bow = yb - b.at;
      }
      for (const { i, j, m0, m1, F, close, w0, bow } of plans) {
        const still = dist(m0, m1) < 0.3;
        for (const k of [i, j]) {
          const d = dancers[k], off = { x: d.x - m0.x, y: d.y - m0.y }, k1 = w0 ? close / w0 : 1;
          out[k] = u => {
            if (u < 0.6) { const s = mj(u / 0.6), b = bow * mj(Math.min(1, s / 0.3)) * mj(Math.min(1, (1 - s) / 0.3)), q = lerp(1, k1, mj(Math.min(1, u / 0.15)));
              return { x: lerp(m0.x, m1.x, s) + q * off.x, y: lerp(m0.y, m1.y, s) + q * off.y + b, a: settle(d.a, F, u / 0.6, 0.2) }; }
            // Courtesy turn: counter-clockwise, half way round. (A pair that met in the middle and walks nowhere, as
            // neighbors facing across do, turns close together and opens out only at the end, clear of the next pair.)
            const v = (u - 0.6) / 0.4, th = Math.PI * mj(v), q = lerp(k1, 1, mj(still ? Math.max(0, (v - 0.6) / 0.4) : v));
            return { x: m1.x + q * (off.x * Math.cos(th) - off.y * Math.sin(th)), y: m1.y + q * (off.x * Math.sin(th) + off.y * Math.cos(th)), a: F + th };
          };
        }
      }
      return out;
    },
    hands: (dancers, move, around) => promenadePairs(dancers, around, move.who).flatMap(([l, r]) => [hold(l, 'R', r, 'R', 0.05, 1), hold(l, 'L', r, 'L', 0.05, 1)]),
    handsCross: true,
    onDiagonal: true,
    how: 'Skaters’ hold (right hands joined, left hands joined), side by side: walk across the set, passing the other couple (larks pass left shoulders), and turn as a couple to face in.',

    beats: 8,
    difficulty: 0.25,

    choices: { who: ['partners', 'neighbors'] },
    usual: { who: 'partners' },
    editor: { family: 8, say: '{who} promenade across the set', recognize: /promenade across/, setup: 'pair' },
    picture: { words: 'couples walk across and turn',
      draw(g, { both2, couples, PIC }) { couples(g, 13, 17, PIC.four, true); both2(g, ['n', 'n'], '32,60 66,60'); } },
    lesson: {
      steps: [
        [1, 'Take {them} on your right: right hand in right, left in left (or your right hand on their back).', 'On the lark’s right, take hands: right in right, left in left.'],
        [2, 'Walk across the set. Pass the other couple with your left shoulder to them.', 'Walk across the set, on the outside.'],
        [5, 'Back up, turning the two of you to face in.', 'Walk forward around, turning to face in.'],
        [8, 'Finish side by side.'],
      ],
      end: 'Across the set, facing in, still on the same side of each other.',
      tip: 'Larks pass each other by the left shoulder, close: keep left.',
    },
    pet: 'promenade',
  });
