  // Butterfly whirl: the couple turns as one (lark backing up, robin walking forward) until they face into the set,
  // usually half a turn; already facing in (after a star promenade that opened out), once round. (Whirl-A-Way.)
  figure('butterflyWhirl', {
    name: 'Butterfly whirl',
    about: 'Side by side with arms around each other, spin as a pair, one going backward. Shown as half a turn.',

    group: 'pair',
    keepsFacing: true,
    path(dancers, move, around) {
      const c = mid(dancers[0], dancers[1]);
      if (move.turns != null || around.sq || Math.abs(c.x - around.cx) < 0.3) return pivotPair(dancers, around, move.turns != null ? move.turns * TAU : Math.PI, true);
      const F0 = facingOf(dancers[0], dancers[1], around), T = c.x > around.cx ? Math.PI : 0;
      let th = ((T - F0) % TAU + TAU) % TAU;
      if (th < 0.5) th += TAU;
      return pivotPair(dancers, around, th, true);
    },
    hands: () => [hold(0, 'near', 1, 'near')],
    eyesOn: true,
    leadIn: 'pair',
    how: 'Close side by side, arms around each other’s waists: the couple turns as one in place, the lark backing up and the robin walking forward, until they face into the set, then open out to their places.',

    difficulty: 0.45,

    choices: { who: ['partners', 'neighbors'] },
    usual: { who: 'partners' },
    editor: { family: 5, say: '{who} butterfly whirl', recognize: /butterfly whirl/, beats: 4 },
    picture: { words: 'arms round, whirl forward',
      draw: (g, { couplePic }) => couplePic(g, 9) },
    lesson: {
      steps: [
        [1, 'With your arm around {them}, turn together counter-clockwise on the spot.'],
        [2, 'Back up, in small steps.', 'Walk forward, around.'],
        [4, 'Open out, facing into the set.'],
      ],
      end: 'Back in your line, facing in, the robin on the lark’s right.',
      tip: 'Tuck in close: it whirls faster when it’s small.',
    },
    pet: ['I’d like to be a butterfly. I’d settle for the whirl.', 'Whirl! No nets, please.'],
  });
