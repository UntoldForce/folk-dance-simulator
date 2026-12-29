  // Spin the top (a wave of four): each end and the center beside them turn 1/2 by the hand they hold; then the new
  // centers turn 3/4 by the other hand while the new ends move forward a quarter round the outside. The wave ends
  // turned a quarter, centers and ends swapped.
  figure('spinTop', {
    name: 'Spin the top',
    about: 'From a wave of four: each end and the center beside them turn half by the hand they hold; then the new centers turn three quarters by the other hand while the new ends walk a quarter round the outside. The wave ends turned a quarter.',

    group: 'four',
    keepsFacing: true,
    path(dancers, move, around) {
      const c = centroid(dancers), along = d => d.x - c.x, order = [0, 1, 2, 3].sort((a, b) => along(dancers[a]) - along(dancers[b]));
      const rightHanded = Math.abs(wrap((dancers[order[0]].a || 0) - Math.PI / 2)) < 1.0;
      const h1 = rightHanded ? 'R' : 'L', h2 = rightHanded ? 'L' : 'R', cur = dancers.slice(), segs = [];
      const run = (u0, u1, fns) => { for (const k in fns) cur[k] = fns[k](1); segs.push({ u0, u1, fns }); };
      const half = {};
      for (const [a, b] of [[order[0], order[1]], [order[2], order[3]]]) { const fs = FIGURES.allemande.plan([cur[a], cur[b]], { hand: h1, turns: 0.5 }, around); half[a] = fs[0]; half[b] = fs[1]; }
      run(0, 0.4, half);
      const byX = [0, 1, 2, 3].sort((a, b) => along(cur[a]) - along(cur[b])), ctr = [byX[1], byX[2]], ends = [byX[0], byX[3]], second = {};
      const fs = FIGURES.allemande.plan([cur[ctr[0]], cur[ctr[1]]], { hand: h2, turns: 0.75 }, around); second[ctr[0]] = fs[0]; second[ctr[1]] = fs[1];
      // The ends move up a quarter round the outside; turned along the line, the wave closes up to fit its hands-four.
      const fit = around.p.neighborGap - around.p.bodyGap / 2;
      for (const i of ends) { const d = cur[i], a0 = angleTo(c, d), r = dist(c, d), sw = (rightHanded ? -1 : 1) * Math.PI / 2;
        second[i] = u => { const ang = a0 + sw * mj(u), rr = lerp(r, Math.min(r, fit), mj(u)); return { x: c.x + rr * Math.cos(ang), y: c.y + rr * Math.sin(ang), a: (d.a || 0) + sw * mj(u) }; }; }
      run(0.4, 1, second);
      // Everyone squares up to the new wave at the end: facing straight across it, alternately, so it balances true.
      const axis = angleTo(cur[ends[0]], cur[ends[1]]), square = cur.map(q => { const a1 = axis + Math.PI / 2, a2 = axis - Math.PI / 2;
        return Math.abs(wrap((q.a || 0) - a1)) < Math.abs(wrap((q.a || 0) - a2)) ? a1 : a2; });
      const stAt = (d, i, u) => { let st = d;
        for (const sg of segs) { if (!sg.fns[i]) continue; if (u < sg.u0) return st; if (u <= sg.u1) { st = sg.fns[i]((u - sg.u0) / (sg.u1 - sg.u0)); break; } st = sg.fns[i](1); }
        return st; };
      return dancers.map((d, i) => { const aEnd = stAt(d, i, 1).a || 0;
        return u => { const st = stAt(d, i, u); return u > 0.85 ? { ...st, a: blendInto(st.a || 0, aEnd, square[i], mj((u - 0.85) / 0.15)) } : st; }; });
    },
    hands: waveTurnHolds('spinTop', 0.4, 0.88),
    handsUp: 1.24,

    beats: 8,
    difficulty: 0.8,

    editor: { family: 9, say: 'Spin the top', recognize: /spin the top/, setup: '(4) Form a wave of four (NR, WL)' },
    picture: { words: 'turn, then the middle keeps turning',
      draw(g, { both2, ring }) { g.hands(50, 38, 50, 62).at('l', 50, 36, 180, 0.6).at('l', 50, 64, 0, 0.6).at('r', 10, 50, -90, 0.6).at('r', 90, 50, 90, 0.6); both2(g, ['l', 'l'], ring(50, 50, 24, 45, -45)); both2(g, ['r', 'r'], ring(50, 50, 40, 205, 262)); } },
    lesson: {
      steps: [
        [1, 'With the one in your outside hand, turn half way around.'],
        [4, 'In the middle: turn three quarters by the other hand. At the ends: walk forward a quarter around the outside.'],
        [8, 'Take hands in a new wave.'],
      ],
      end: 'In a wave going the other way from the first.',
      tip: 'If you’re on the outside, you walk further and have no hand to help: get going early.',
    },
  });
