  // Star: named hand in the middle, walk forward around. A right-hand star turns clockwise.
  figure('star', {
    name: 'Star',
    about: 'Named hand in the middle, walk forward around. A right-hand star turns clockwise; the amount counts places.',

    group: 'four',
    anyNumber: true,
    path(dancers, move, around) {
      const spin = move.side === 'L' ? 1 : -1;
      return ringPlan(dancers, spin * move.turns * TAU, around.p.starRadius, ang => ang + spin * Math.PI / 2);
    },
    hands: (dancers, move) => dancers.map((d, i) => ({ a: i, ah: move.side === 'L' ? 'L' : 'R', center: true, u0: 0.1, u1: 0.9 })),
    handsNamed: move => ({ [move.side === 'L' ? 'L' : 'R']: { kind: 'center' } }),
    handsUp: 1.18,
    onDiagonal: true,
    how: 'Put the named hand into the middle (a wrist grip, or hands across with the one opposite) and walk forward around the middle.',

    beats: { onceRound: 8 },
    difficulty: 0.05,
    gathers: 0.5,

    choices: { side: 'hand', amount: 'places' },
    usual: { side: 'R', amount: 1 },
    editor: { family: 4, say: 'Star {side} {amount}', recognize: /^star (right|left)|hands across/ },
    picture: { words: 'hands in the middle, go round', side: 'R', mirror: 'x',
      draw(g, { roundRing, fourAt, cross4 }) { roundRing(fourAt(cross4(g, 18), -90, 18)); } },
    lesson: {
      steps: [
        [1, 'Put your {S} hand in the middle: take the wrist of the one in front (a wrist grip), or the hand of the one opposite (hands across).'],
        [2, 'Walk forward around the middle, {T}.'],
        [7, 'Let go, and look for your place.'],
      ],
      end: 'All the way brings you home.',
      tip: 'Contra dancers mostly use the wrist grip: rest your hand on the wrist, don’t grab it.',
    },
    pet: ['Twinkle twinkle, little hands-four.', 'Wrist grip or hands across? I’ll allow both.', 'You’re all stars. I checked.', 'Star light, star bright, first star I’ve seen turn right.', 'I wished on it. It turned left. Close enough.'],
  });
