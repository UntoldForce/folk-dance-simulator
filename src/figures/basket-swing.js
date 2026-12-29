  // Basket swing: the four (or the whole square) close in, arms round each other, and buzz-step round to the left.
  figure('basket', {
    name: 'Basket swing',
    about: 'Four dancers close in with their arms round each other\'s backs and buzz step round to the left, like a swing for four. (Callers also say “swing like thunder”.) In a square with nobody named, all eight do it.',

    group: 'four',
    anyNumber: true,
    path(dancers, move, around) {
      const n = dancers.length, r = Math.max(0.36, 0.24 / Math.sin(Math.PI / n)), turns = Math.max(1, Math.round((move.beats - 2) / (n > 4 ? 6 : 3.2)));
      return ringPlan(dancers, -TAU * turns, r, ang => ang + Math.PI, false, true);
    },
    hands: dancers => ringHolds(dancers, 0.12, 0.88),
    how: 'Arms round each other’s backs (or hands joined behind them), right feet close together in the middle; buzz step round to the left, each holding up their own weight.',

    beats: 8,
    difficulty: 0.25,

    editor: { family: 4, say: 'Basket swing', recognize: /basket|like thunder/ },
    picture: { words: 'arms round, and spin together',
      draw(g, { roundRing, fourAt }) { [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([x, y], i, q) => g.hands(50 + 14 * x, 50 + 14 * y, 50 + 14 * q[(i + 1) % 4][0], 50 + 14 * q[(i + 1) % 4][1], 9)); fourAt(g, 0, 15, 0.6); roundRing(g, 41); } },
    lesson: {
      steps: [
        [1, 'Close in, and put your arms round the backs of the people beside you.'],
        [2, 'Right feet in the middle, buzz step round to the left, all together.'],
        [7, 'Slow down and open out into a ring.'],
      ],
      end: 'In a ring, facing in.',
      tip: 'Hold your own weight. Agree on how fast before you start: nobody’s feet should leave the floor.',
    },
    pet: ['A basket! Is there a picnic?', 'Hold on tight, but be nice about it.'],
  });
