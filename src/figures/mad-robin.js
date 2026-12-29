  // Mad robin: the pair beside each other travel an oval around each other while both keep facing across.
  figure('madRobin', {
    name: 'Mad robin',
    about: 'Facing across the set, travel an oval around the person beside you, a sideways do-si-do, keeping eye contact with the person across.',

    group: 'pair',
    path([p, q], move, around) {
      // (The one named "in front" passes nearer the middle of the set at the quarter turn: that picks the direction.)
      const c = mid(p, q), r0 = dist(p, q) / 2, keys = around.keys || [], turns = move.turns || 1;
      let dir = move.side === 'L' ? 1 : -1;
      const fi = move.side ? -1 : move.front ? keys.findIndex(k => k && (/[12]/.test(move.front) ? k[1] === move.front : k[0] === move.front)) : -1;
      if (fi >= 0) { const d = [p, q][fi], a0 = angleTo(c, d), xAt = s => c.x + r0 * Math.cos(a0 + s * Math.PI / 2);
        dir = Math.abs(xAt(1) - around.cx) < Math.abs(xAt(-1) - around.cx) ? 1 : -1; }
      const sweep = dir * TAU * turns;
      return [p, q].map(d => {
        const a0 = angleTo(c, d), face = d.x > around.cx ? Math.PI : 0;
        return u => { const ang = a0 + sweep * trap(u, 0.2), r = r0 * (1 - 0.25 * Math.sin(Math.PI * u));
          return { x: c.x + r * Math.cos(ang), y: c.y + r * Math.sin(ang), a: settle(d.a, face, u) }; };
      });
    },
    hands: 'none',
    how: 'A do-si-do with the person across the set, sliding so that you keep facing your partner (or neighbor) all the way round.',

    beats: { onceRound: 6 },
    difficulty: 0.5,

    choices: { who: ['neighbors', 'partners'], side: 'rot' },
    usual: { who: 'neighbors', side: 'R' },
    editor: { family: 3, say: 'Mad robin {side} around {who_l}', recognize: /mad robin/, beats: 8 },
    picture: { words: 'round each other, facing across', side: 'R', mirror: 'y',
      draw(g, { pairOf, roundEach }, m) { const [a, b] = pairOf(m); roundEach(g, [a, b], 38, -50).at(a, 52, 24, 180).at(b, 52, 76, 180); } },
    lesson: {
      steps: [
        [1, 'Look straight at the one across from you, and hold that look all the way.'],
        [2, 'Slide sideways around the one beside you: in front of them first, if you’re the one going forward.'],
        [5, 'Then behind them, and back to your place.'],
      ],
      end: 'Back where you began.',
      tip: 'It’s a sideways do-si-do around your neighbor, danced to somebody else. The one across mirrors you.',
    },
    pet: ['Eyes on the person across. Feet: doing something else entirely.', 'Nobody’s mad, though. I asked.', 'It’s a do-si-do with a secret admirer.'],
  });
