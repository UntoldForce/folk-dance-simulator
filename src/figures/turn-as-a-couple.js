  figure('turnAsCouple', {
    name: 'Turn as a couple',
    about: 'Side by side, turn together to face the other way. Shown as half a courtesy turn.',

    group: 'pair',
    path: (dancers, move, around) => pivotPair(dancers, around, Math.PI),
    hands: () => [hold(0, 'near', 1, 'near')],
    leadIn: 'pair',
    how: 'Side by side with near hands (or arms round waists): the pair turns as one, the inside dancer backing up and the outside one walking forward.',

    beats: 4,
    difficulty: 0.2,

    choices: { who: ['partners', 'neighbors'] },
    usual: { who: 'partners' },
    editor: { family: 5, say: '{who} turn as a couple', recognize: /turn as (a )?couples?|wheel around/ },
    picture: { words: 'turn round, side by side',
      draw: (g, { couplePic }) => couplePic(g) },
    lesson: {
      steps: [
        [1, 'Hold near hands with {them}, or an arm around each other’s waist.'],
        [2, 'Back up in small steps as the couple turns.', 'Walk forward around, as the couple turns.'],
        [4, 'Finish facing the other way.'],
      ],
      end: 'Facing the other way, still on the same side of each other.',
      tip: 'Turn as one door, not as two people.',
    },
    pet: ['Two people, one turn. Like a very polite door.'],
  });
