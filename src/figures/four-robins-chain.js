  // Four ladies chain: all four robins (larks) star by the right (left) in the middle, halfway to their opposites or three
  // quarters to the ones on their other side, and are courtesy turned there.
  figure('grandChain', {
    name: 'Four robins chain',
    about: 'In a square, all four robins star by the right in the middle, half way round to the lark opposite (or three quarters, to the one after), who turns them with a courtesy turn.',

    group: 'four',
    square: true,
    everyone: true,
    path(dancers, move, around) {
      const mover = move.who === 'larks' ? 'L' : 'R', way = mover === 'R' ? -1 : 1, q = Math.round((move.turns || 0.5) * 4), R = around.sq.R, h = around.p.neighborGap / 2, out = [];
      dancers.forEach((d, i) => {
        const role = around.keys[i][0], goes = role === mover, k = ((Math.round((Math.atan2(d.y, d.x) - slotAngle(1)) / (Math.PI / 2)) % 4) + 4) % 4 + 1, slot = goes ? (((k - 1 + way * q) % 4) + 4) % 4 + 1 : k;
        const phi = slotAngle(slot), M = { x: R * Math.cos(phi), y: R * Math.sin(phi) }, inn = phi + Math.PI;
        // The two turn once half round beside each other, close together, and open out at the end.
        const turn = u => { const s = trap(clamp01((u - 0.5) / 0.5), 0.3), o = phi + Math.PI / 2 * (role === 'R' ? 1 : -1) + way * Math.PI * (1 - s), r = lerp(h, around.p.coupleTuck, bump(clamp01((u - 0.32) / 0.68)) ** 0.5);
          return { x: M.x + r * Math.cos(o), y: M.y + r * Math.sin(o), a: inn + way * Math.PI * (1 - s) }; };
        const a0 = Math.atan2(d.y, d.x), r0 = Math.hypot(d.x, d.y), sweep = way * (((phi - a0) * way % TAU + TAU) % TAU);
        const star = u => { const s = trap(clamp01(u / 0.58), 0.25), ang = a0 + sweep * s, r = lerp(r0, 0.5, mj(u / 0.32)); return { x: r * Math.cos(ang), y: r * Math.sin(ang), a: ang + way * Math.PI / 2 }; };
        out[i] = u => {
          const t = turn(u);
          if (!goes) { const s = mj((u - 0.16) / 0.34); return { x: lerp(d.x, t.x, s), y: lerp(d.y, t.y, s), a: u < 0.5 ? lerpAngle(d.a == null ? inn : d.a, t.a, mj((u - 0.3) / 0.25)) : t.a }; }
          const g = star(u), s = mj((u - 0.32) / 0.3); return { x: lerp(g.x, t.x, s), y: lerp(g.y, t.y, s), a: settle(d.a, lerpAngle(g.a, t.a, s), u, 0.12) };
        };
      });
      return out;
    },
    hands: (dancers, move, around) => { const mover = move.who === 'larks' ? 'L' : 'R', h = mover === 'R' ? 'R' : 'L', o = h === 'R' ? 'L' : 'R', fns = FIGURES.grandChain.plan(dancers, move, around), of = r => dancers.map((d, i) => i).filter(i => around.keys[i][0] === r);
      return of(mover).flatMap(i => { const j = nearestAt(fns, i, 1, j => around.keys[j][0] !== mover); return [{ a: i, ah: h, center: true, u0: 0.12, u1: 0.42 }, hold(j, o, i, o, 0.5, 1), hold(j, h, i, 'back', 0.5, 1)]; }); },
    handsUp: 1.12,
    how: 'Right hands together in the middle, a star of four; then the courtesy turn: left hand in left in front, the lark’s right hand on the robin’s back.',

    beats: move => (move.turns > 0.5 ? 10 : 8),
    difficulty: 0.4,

    choices: { who: ['robins', 'larks'], amount: 'chain4' },
    usual: { who: 'robins', amount: 0.5 },
    editor: { family: 6, say: m => `Four ${m.who === 'larks' ? 'larks' : 'robins'} chain${m.amount === 0.75 ? ' 3/4' : ''}`, recognize: /chain/, square: 'Square' },
    picture: { words: 'four star half way, then a courtesy turn',
      draw(g, { both2, fourAt, cross4, ring, PIC }, m) { const k = m.who === 'larks' ? 'l' : 'r'; if (k === 'l') g.flip('x'); fourAt(cross4(g, 18), -90, 18, PIC.four, k.repeat(4)); both2(g, [k, k], ring(50, 50, 41.5, -155, -28), { free: true }); } },
    lesson: {
      by: 'active',
      steps: [
        [1, 'Walk into the middle and make a star by the right with the other three.', 'Step toward your partner’s place and turn, ready for the one coming to you.'],
        [4, 'Leave the star at the lark opposite you. Give your left hand.', 'Take the robin’s left hand in your left, and put your right hand on their back.'],
        [5, 'Walk forward round with them, a courtesy turn, to face in.', 'Back up, turning together to face in.'],
      ],
      end: 'The robins are half way round the square; the larks are at home.',
      tip: 'Don’t rush into the star. Four people need a little room.',
    },
    pet: 'chain',
  });
