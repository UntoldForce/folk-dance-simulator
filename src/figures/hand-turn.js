  // Hand turn (English): take the hand at arm's length (a finger clasp) and walk around each other.
  figure('handTurn', {
    name: 'Hand turn',
    about: 'Step in, take the named hand at arm\'s length (a light finger clasp in English dances) and walk around each other, then step back out. Right turns clockwise.',

    group: 'pair',
    path: (ps, call, ctx) => turnPair(ps, (call.side === 'L' ? 1 : -1) * call.turns * TAU, ctx.p.handHold, 0.6, ctx.p),
    hands: (ps, call) => sameHand(call.side, 0.08, 0.92)(ps),
    handsNamed: call => bothGive(call.side),
    handsUp: 1.2,
    eyesOn: true,
    onDiagonal: true,
    how: 'Join the named hands at shoulder height and walk forward around each other.',

    beats: { onceRound: 6 },
    difficulty: 0.1,

    choices: { who: 'anyPair', side: 'hand', amount: 'turns' },
    usual: { who: 'partners', side: 'R', amt: 1 },
    editor: { cat: 1, beats: 8, say: '{who} turn by the {side} hand {amt}', re: /hand turn|turn (by the )?(right|left)/, ecd: true },
    picture: { words: 'hold hands, walk round', side: 'R', mirror: 'x', like: 'Allemande' },
    lesson: {
      s: [
        [1, 'Give your {S} hand to {them}, at about shoulder height.'],
        [2, 'Walk forward around each other, {T}, arms rounded.'],
        [7, 'Let go and settle into place.'],
      ],
      end: 'Back where you began, once around.',
      tip: 'It’s lighter than an allemande: hands meet, and hardly pull.',
    },
    pet: 'allemande',
  });
