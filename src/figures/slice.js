  // Slice: as couples, four steps forward on the named diagonal, then fall straight back, one place along.
  figure('slice', {
    name: 'Slice',
    about: 'As couples, four steps forward on the named diagonal, then fall straight back, one place along.',

    group: 'four',
    path: (dancers, move, around) => sidestepPlan(dancers, move, around, 0.35),
    // Slice: hands along each side, as in long lines.
    hands: (dancers, move, around) => HOLDS.longLines(dancers, move, around),
    how: 'Hands along your side: step forward on the diagonal toward the couple named, then straight back.',

    difficulty: 0.35,

    choices: { side: 'way' },
    usual: { side: 'L' },
    editor: { family: 8, say: 'Slice {side}', recognize: /\bslice\b/, beats: 8 },
    picture: { words: 'slant in to new neighbors, back out', side: 'L', mirror: 'y',
      draw(g, { both2, PIC }) { g.hands(12, 64, 12, 88).hands(88, 36, 88, 12).at('l', 12, 64, 0, PIC.four).at('r', 12, 89, 0, PIC.four).at('l', 88, 36, 180, PIC.four).at('r', 88, 11, 180, PIC.four); both2(g, ['n', 'n'], '30,70 45,54 42,34 14,26', {}); } },
    lesson: {
      steps: [
        [1, 'Hands joined with the one beside you, walk forward on a diagonal to the {S}, toward the next couple.'],
        [5, 'Back straight up.'],
      ],
      end: 'One place along the set, with new people across from you.',
      tip: 'Go in on the diagonal, come out straight. That’s the slice.',
    },
    pet: ['Slice left, like a tiny pizza.'],
  });
