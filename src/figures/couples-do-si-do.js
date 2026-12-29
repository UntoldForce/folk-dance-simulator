  // Couples do-si-do ("as couples do si do", Nicole): each couple, side by side with inside hands joined, dances a
  // do-si-do around the other couple as one: forward passing right shoulders, across back to back, and backing
  // home passing left shoulders, both couples facing the same way throughout. Like a poussette, the couples go
  // round each other, far enough out to pass clear; partners keep side by side.
  figure('coupleDosido', {
    name: 'Couples do-si-do',
    about: 'As couples do-si-do: partners side by side with inside hands joined dance a do-si-do around the other couple together, passing right shoulders, back to back, and back to place. It moves like a poussette, but the couples face the same way throughout.',

    group: 'four',
    path(dancers, move, around) {
      const c = centroid(dancers), pairs = whoSets(move.who === 'neighbors' ? 'neighbors' : 'partners', { L1: 0, R1: 1, L2: 2, R2: 3 }), out = [];
      const mids = pairs.map(([i, j]) => mid(dancers[i], dancers[j])), sweep = -(move.turns || 1) * TAU;
      pairs.forEach(([i, j], n) => {
        const m = mids[n], other = mids[1 - n] || c, F = angleTo(m, other), a0 = angleTo(c, m), r0 = dist(c, m);
        const h0 = dist(dancers[i], dancers[j]) / 2, h1 = Math.min(h0, around.p.handHold / 2), r1 = Math.max(r0, h1 + around.p.bodyGap / 2 + 0.08);
        for (const k of [i, j]) {
          const off = { x: dancers[k].x - m.x, y: dancers[k].y - m.y };
          out[k] = u => { const ang = a0 + sweep * trap(u, 0.15), w = Math.sin(Math.PI * clamp01(u)) ** 0.5, q = h0 ? lerp(h0, h1, w) / h0 : 1, r = lerp(r0, r1, w);
            return { x: c.x + r * Math.cos(ang) + q * off.x, y: c.y + r * Math.sin(ang) + q * off.y, a: settle(dancers[k].a, F, u, 0.2) }; };
        }
      });
      return out;
    },
    hands: (dancers, move) => whoSets(move.who === 'neighbors' ? 'neighbors' : 'partners', { L1: 0, R1: 1, L2: 2, R2: 3 })
      .map(([i, j]) => hold(i, 'near', j, 'near')),
    how: 'Side by side with inside hands joined, each couple does a do-si-do around the other couple as one: forward passing right shoulders, across back to back, then backing home passing left shoulders, facing the same way all the time.',

    beats: { onceRound: 8 },
    difficulty: 0.5,

    choices: { who: ['partners', 'neighbors'] },
    usual: { who: 'partners' },
    editor: { family: 4, say: m => `As couples do-si-do${m.who === 'neighbors' ? ' (with neighbors)' : ''}`, recognize: /couples? (?:do-?si-?do|dosido)/, beats: 8 },
    picture: { words: 'two couples, back to back',
      draw(g, { both2, ring, PIC }) { g.hands(38, 28, 62, 28).hands(38, 72, 62, 72).at('r', 36, 28, 90, PIC.four).at('l', 64, 28, 90, PIC.four).at('l', 36, 72, -90, PIC.four).at('r', 64, 72, -90, PIC.four); both2(g, ['n', 'n'], ring(50, 50, 42, -42, 42)); } },
    lesson: {
      steps: [
        [1, 'Side by side with near hands joined, walk forward with {them}, passing the other couple by the right.'],
        [3, 'Slide across behind them, back to back.'],
        [5, 'Back up, passing them on the other side.'],
        [7, 'Settle into place.'],
      ],
      end: 'Back where you began.',
      tip: 'It’s a do-si-do for two people pretending to be one.',
    },
    pet: ['It’s a do-si-do with a buddy. Double the back.'],
  });
