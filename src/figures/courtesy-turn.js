  // Courtesy turn: side by side, the couple turns counter-clockwise around the point between them
  // (lark backs up, robin walks forward) by half a turn.
  figure('courtesyTurn', {
    name: 'Courtesy turn',
    about: 'Side by side, turn counter-clockwise around the point between you: the lark backs up while the robin walks forward.',

    group: 'pair',
    path: (dancers, move, around) => pivotPair(dancers, around, Math.PI),
    // Courtesy turn: left hands joined in front, the lark's right hand at the small of her back.
    hands: (dancers, move, around) => { const [l, r] = larkFirst(around); return [hold(l, 'L', r, 'L'), hold(l, 'R', r, 'back')]; },
    handsNamed: (move, lark) => (lark ? { R: { kind: 'body' }, L: { kind: 'hand', theirs: 'L' } } : { L: { kind: 'hand', theirs: 'L' } }),
    handsCross: true,
    eyesOn: true,
    leadIn: 'pair',
    how: 'Left hands joined in front, the lark’s right hand at the small of the robin’s back: the lark backs up while the robin walks forward, and the pair turns counterclockwise as one, to face in.',

    beats: 4,
    difficulty: 0.3,
    gathers: 0.4,

    choices: { who: ['partners', 'neighbors'] },
    usual: { who: 'partners' },
    editor: { family: 5, say: '{who} courtesy turn', recognize: /courtesy turn/ },
    picture: { words: 'turn as a couple, side by side',
      draw: (g, { couplePic }) => couplePic(g) },
    lesson: {
      steps: [
        [1, 'Take {them} by the left hand in front of you, and put your right hand on the small of their back.', 'Give {them} your left hand, and put your right hand on your hip if you like, where theirs will meet it.'],
        [2, 'Back up, turning together counter-clockwise.', 'Walk forward around them, turning together counter-clockwise.'],
        [4, 'Finish side by side, facing in.'],
      ],
      end: 'Facing in as a couple, the robin on the lark’s right.',
      tip: 'Turn around the point between you, not around the lark. Many robins like a twirl here; it’s always up to the one twirling.',
    },
    pet: ['An arm round the back, and round you go. So courteous.', 'Left hands in front, manners all over.'],
  });
