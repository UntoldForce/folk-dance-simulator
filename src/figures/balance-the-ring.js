  // Balance the ring: hands in a ring, step in toward the center and back.
  figure('balanceRing', {
    name: 'Balance the ring',
    about: 'Hands in a ring: step in toward the middle and back.',

    group: 'four',
    anyNumber: true,
    path(dancers, move, around) {
      const c = centroid(dancers);
      return dancers.map(d => { const f = angleTo(d, c);
        return u => { const s = 0.2 * bump(u); return { x: d.x + s * Math.cos(f), y: d.y + s * Math.sin(f), a: settle(d.a, f, u, 0.25) }; }; });
    },
    hands: dancers => ringHolds(dancers, 0, 1),
    handsNamed: () => ({ R: 'held', L: 'held' }),
    how: 'Hands joined in the ring, elbows bent: step in toward the middle on the right foot, then back out on the left.',

    beats: 4,
    beatsFrom: 'the simulator',
    difficulty: 0.05,
    gathers: 0.65,

    editor: { family: 3, say: 'Balance the ring', recognize: /balance (the )?ring/ },
    picture: { words: 'ring steps in, then out',
      draw(g, { fourAt, square4, PIC }) { fourAt(square4(g, 30), 0, 30, PIC.four).go('n', '31,50 69,50', { both: true }); } },
    lesson: {
      steps: [
        [1, 'Hands joined in a ring of four, step in on the right foot,'],
        [2, 'and touch the left beside it.'],
        [3, 'Step back out on the left,'],
        [4, 'and touch the right beside it.'],
      ],
      end: 'Just where you began, in the ring.',
      tip: 'Bend your elbows, so the ring can shrink and stretch without pulling anyone over.',
    },
    pet: 'balance',
  });
