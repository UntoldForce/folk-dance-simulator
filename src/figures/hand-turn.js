  // Hand turn (English): take the hand at arm's length (a finger clasp) and walk around each other.
  figure('handTurn', {
    name: 'Hand turn',
    about: 'Step in, take the named hand at arm\'s length (a light finger clasp in English dances) and walk around each other, then step back out. Right turns clockwise.',

    group: 'pair',
    path: (dancers, move, around) => turnPair(dancers, (move.side === 'L' ? 1 : -1) * move.turns * TAU, around.p.handHold, 0.6, around.p),
    hands: (dancers, move) => sameHand(move.side, 0.08, 0.92)(dancers),
    handsNamed: move => bothGive(move.side),
    handsUp: 1.2,
    eyesOn: true,
    onDiagonal: true,
    how: 'Join the named hands at shoulder height and walk forward around each other.',

    beats: { onceRound: 6 },
    difficulty: 0.1,

    choices: { who: 'anyPair', side: 'hand', amount: 'turns' },
    usual: { who: 'partners', side: 'R', amount: 1 },
    editor: { family: 1, say: '{who} turn by the {side} hand {amount}', recognize: /hand turn|turn (by the )?(right|left)/, english: true },
    picture: { words: 'hold hands, walk round', side: 'R', mirror: 'x', like: 'Allemande' },
    lesson: {
      steps: [
        [1, 'Give your {S} hand to {them}, at about shoulder height.'],
        [2, 'Walk forward around each other, {T}, arms rounded.'],
        [7, 'Let go and settle into place.'],
      ],
      end: 'Back where you began, once around.',
      tip: 'It’s lighter than an allemande: hands meet, and hardly pull.',
    },
    pet: 'allemande',
  });
