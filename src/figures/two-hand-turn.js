  // Two-hand turn: both hands joined at arm's length, facing each other.
  figure('twoHandTurn', {
    name: 'Two-hand turn',
    about: 'Take both hands at arm\'s length and walk around each other.',

    group: 'pair',
    path: (dancers, move, around) => turnPair(dancers, (move.side === 'L' ? 1 : -1) * move.turns * TAU, around.p.handHold, 0, around.p),
    hands: () => [hold(0, 'R', 1, 'L', 0.08, 0.92), hold(0, 'L', 1, 'R', 0.08, 0.92)],
    handsNamed: () => ({ R: { kind: 'hand', theirs: 'L' }, L: { kind: 'hand', theirs: 'R' } }),
    handsUp: 1.02,
    handsCross: true,
    eyesOn: true,
    how: 'Face each other, both hands joined (right in left, left in right), and walk around each other clockwise.',

    beats: { onceRound: 6 },
    difficulty: 0.05,

    choices: { who: 'anyPair', side: 'rot', amount: 'turns' },
    usual: { who: 'partners', side: 'R', amount: 1 },
    editor: { family: 1, say: '{who} two-hand turn {side} {amount}', recognize: /two-hand turn/ },
    picture: { words: 'both hands, walk round', side: 'R', mirror: 'x',
      draw(g, { pairOf, roundEach }, m) { const [a, b] = pairOf(m); roundEach(g.hands(39, 16, 39, 84).hands(61, 16, 61, 84), [a, b], 40, -45, 48).at(a, 50, 16, 90).at(b, 50, 84, -90); } },
    lesson: {
      steps: [
        [1, 'Give both hands to {them}: right in left, left in right.'],
        [2, 'Walk around each other {T}, arms gently rounded, a light pull between you.'],
        [7, 'Let go and settle back into your line.'],
      ],
      end: 'Back where you began, once around.',
      tip: 'Look at each other, and use all the music: this one is never in a hurry.',
    },
    pet: 'allemande',
  });
