  // Lead to the right (or left): the named couples go round the inside of the square to face the next couple. "On to the
  // next" goes on to the one after; "home" is back to their own place, facing in.
  figure('leadOut', {
    name: 'Lead to the right',
    about: 'In a square, the named couples walk round to face the couple on their right, ready to dance with them. “On to the next” goes on to the couple after; “heads go home” brings them back.',

    group: 'four',
    square: true,
    everyone: true,
    path(dancers, move, around) {
      const R = around.sq.R, h = around.p.neighborGap / 2, inner = Math.max(0.4, R - around.p.partnerGap), out = dancers.map(d => () => ({ ...d })), act = around.crew || [1, 3];
      for (const k of act) {
        const i = around.keys.indexOf('L' + k), j = around.keys.indexOf('R' + k); if (i < 0 || j < 0) continue;
        const m = mid(dancers[i], dancers[j]), r0 = Math.hypot(m.x, m.y), a0 = Math.atan2(m.y, m.x), away = r0 < R * 0.75, face0 = angleTo(dancers[i], dancers[j]) + Math.PI / 2;
        const near = Math.round((a0 - slotAngle(1)) / (Math.PI / 2)), step = move.side === 'L' ? -1 : 1;
        let to = move.home ? k - 1 : away ? near : k - 1;
        if (!move.home) do to += step; while (act.includes((((to % 4) + 4) % 4) + 1));
        const a1 = slotAngle(1) + to * Math.PI / 2, sweep = move.home ? wrap(a1 - a0) : step * ((((a1 - a0) * step + 0.5) % TAU + TAU) % TAU - 0.5), r1 = move.home ? R : inner, face1 = move.home ? a1 + Math.PI : a1;
        const far = Math.abs(sweep) > 2;
        const place = u => { const s = trap(u, 0.25), a = a0 + sweep * s, r = lerp(r0, r1, s) + (far ? 0.25 * bump(u) : 0), f = face0 + wrap(face1 - face0 - (far ? sweep : 0)) * s + (far ? sweep * s : 0);
          return { m: { x: r * Math.cos(a), y: r * Math.sin(a) }, f }; };
        for (const [n, side] of [[i, 1], [j, -1]]) {
          const d = dancers[n], w0 = dist(dancers[i], dancers[j]) / 2;
          out[n] = u => { const { m: c, f } = place(u), w = lerp(w0, h, mj(u)) - 0.12 * bump(u); return { x: c.x - side * w * Math.sin(f), y: c.y + side * w * Math.cos(f), a: settle(d.a, f, u, 0.2) }; };
        }
      }
      return out;
    },
    hands: (dancers, move, around) => (around.crew || [1, 3]).map(k => hold(around.keys.indexOf('L' + k), 'near', around.keys.indexOf('R' + k), 'near', 0, 1)),
    how: 'Near hands joined, held at waist height; a walking step.',

    beats: 4,
    difficulty: 0.2,

    choices: { who: ['heads', 'sides'] },
    usual: { who: 'heads' },
    editor: { family: 8, say: '{who} lead to the right', recognize: /lead/, square: 'Square' },
    picture: { words: 'go and face the next couple',
      draw(g, { PIC }) { g.at('l', 10, 46, 0, PIC.four, { faint: true }).at('r', 10, 84, 0, PIC.four, { faint: true }).hands(48, 12, 84, 12).at('r', 48, 12, 90, PIC.four).at('l', 84, 12, 90, PIC.four).go('n', '68,28 66,50 52,62 30,65', { free: true }); } },
    lesson: {
      by: 'active',
      steps: [
        [1, 'Take your partner’s near hand and set off to the right, the robin leading round.', 'Stand still: a couple is coming to visit you.'],
        [3, 'Turn together to face the couple there.', 'Get ready to join hands.'],
      ],
      end: 'Two couples facing each other on each side of the square.',
      tip: 'Lark on the left, robin on the right, when you get there.',
    },
    pet: 'leadAway',
  });
