  // In a proper set, two couples promenade round each other: partners meet in the middle, and both couples go counter-clockwise,
  // lark on the inside. Half changes places. As a dance-round (`spin`) they go round the same way in a ballroom hold,
  // each couple turning clockwise as they go.
  figure('coupleRound', {
    name: 'Dance-round',
    about: 'English: partners take a ballroom hold and waltz (or skip) round the other couple, each couple turning clockwise as they travel counter-clockwise.',

    group: 'four',
    path(dancers, move, around) {
      const c = centroid(dancers), out = [], sweep = TAU * (move.turns || 0.5);
      for (const [i, j] of whoSets(move.who === 'neighbors' ? 'neighbors' : 'partners', { L1: 0, R1: 1, L2: 2, R2: 3 })) {
        const [l, r] = (around.keys[i] || 'L')[0] === 'L' ? [i, j] : [j, i], m = mid(dancers[l], dancers[r]), a0 = angleTo(c, m), r0 = dist(c, m), w0 = dist(dancers[l], dancers[r]) / 2, psi0 = angleTo(dancers[l], dancers[r]);
        // The line from lark to robin: at the start as they stand; on the way, robin on the outside; at the end opened out again.
        const inn = wrap(a0 - psi0), spins = Math.max(1, Math.round((move.turns || 0.5) * 3));
        const end = psi0 + (Math.abs(wrap(2 * psi0)) < 0.5 || Math.abs(Math.abs(wrap(2 * psi0))) < 0.5 ? 0 : sweep);
        const at = u => {
          const s = trap(u, 0.2), th = a0 + sweep * s, k0 = mj(u / 0.18), k1 = mj((u - 0.82) / 0.18), rr = lerp(lerp(r0, 0.72, k0), r0, k1), w = lerp(lerp(w0, move.spin ? 0.22 : 0.25, k0), w0, k1);
          const psi = move.spin ? psi0 - (TAU * spins) * trap(u, 0.15) : lerp(psi0 + inn * k0 + sweep * s * k0, end + Math.round((a0 + sweep - end) / TAU) * TAU, k1);
          const M = { x: c.x + rr * Math.cos(th), y: c.y + rr * Math.sin(th) };
          return { L: { x: M.x - w * Math.cos(psi), y: M.y - w * Math.sin(psi), a: move.spin ? psi : psi + Math.PI / 2 }, R: { x: M.x + w * Math.cos(psi), y: M.y + w * Math.sin(psi), a: move.spin ? psi + Math.PI : psi + Math.PI / 2 } };
        };
        for (const [n, role] of [[l, 'L'], [r, 'R']]) { const d = dancers[n], across = d.x > around.cx ? Math.PI : 0;
          out[n] = u => { const p = at(u)[role]; return { ...p, a: settle(d.a, move.spin ? p.a : lerpAngle(p.a, end % TAU === 0 || true ? angleTo(at(1)[role], at(1)[role === 'L' ? 'R' : 'L']) : across, mj((u - 0.85) / 0.15)), u, 0.15) }; }; }
      }
      return out;
    },
    hands: (dancers, move, around) => whoSets(move.who === 'neighbors' ? 'neighbors' : 'partners', { L1: 0, R1: 1, L2: 2, R2: 3 }).flatMap(([i, j]) => { const [l, r] = (around.keys[i] || 'L')[0] === 'L' ? [i, j] : [j, i];
      return move.spin ? ballroom(l, r) : [hold(l, 'R', r, 'R', 0.15, 0.85), hold(l, 'L', r, 'L', 0.15, 0.85)]; }),
    handsUp: 1.12,
    eyesOn: true,
    how: 'As a promenade: right hand in right and left in left, side by side. As a dance-round: a ballroom hold, turning clockwise.',

    beats: { onceRound: 12 },
    difficulty: 0.4,

    editor: { family: 4, say: 'Partners waltz around', recognize: /(waltz|polka|dance) (a)?round|dance-?round/, english: true, beats: 16 },
    picture: { words: 'couples turn as they go round',
      draw(g, { both2, ring }) { [26, 74].forEach((y, i) => g.hands(38, y, 62, y, 9).at(i ? 'l' : 'r', 36, y, 0, 0.6).at(i ? 'r' : 'l', 64, y, 180, 0.6)); both2(g, ['n', 'n'], ring(50, 50, 43, 46, -34), { free: true }); } },
    lesson: {
      steps: [
        [1, 'Take a ballroom hold with your partner.'],
        [3, 'Turn together clockwise, moving round the other couple counter-clockwise.'],
        [9, 'You’re in the other couple’s place: keep turning.'],
        [14, 'Open out into your own places.'],
      ],
      end: 'Back where you began, once round.',
      tip: 'Small steps, and look out for the other couple as you turn.',
    },
    pet: 'promenade',
  });
