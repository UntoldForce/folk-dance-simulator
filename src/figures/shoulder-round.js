  // Shoulder round (formerly "gypsy"): walk around each other without touching, looking at each other.
  figure('shoulderRound', {
    name: 'Shoulder round',
    about: 'Walk around each other without touching, keeping eye contact. A right shoulder round turns clockwise. Older dances call this a "gypsy".',

    group: 'pair',
    path: (dancers, move, around) => turnPair(dancers, (move.side === 'L' ? 1 : -1) * move.turns * TAU, around.p.shoulderGap, 0, around.p),
    hands: 'none',
    onDiagonal: true,
    how: 'Face each other and walk around each other, the named shoulders together, keeping eye contact all the way round. No hands.',

    beats: { onceRound: 6 },
    difficulty: 0.15,
    gathers: 0.3,

    choices: { who: 'anyPair', side: 'shoulder', amount: 'turns' },
    usual: { who: 'partners', side: 'R', amount: 1 },
    editor: { family: 1, say: '{who} {side} shoulder round {amount}', recognize: /shoulder a?round|gyps/ },
    picture: { words: 'circle each other, eye to eye', side: 'R', mirror: 'x',
      draw(g, { pairOf, roundEach }, m) { const [a, b] = pairOf(m); roundEach(g, [a, b], 40, -62).at(a, 50, 27, 90).at(b, 50, 73, -90); } },
    lesson: {
      steps: [
        [1, 'Walk toward {them} until your {S} shoulders are nearly side by side.'],
        [2, 'Keep walking forward around each other, {T}, looking at each other all the way.'],
        [7, 'Drift back out to your place.'],
      ],
      end: 'Back where you began, if you go once around.',
      tip: 'No hands. Some people like less eye contact: a shoulder or an ear is a friendly place to look.',
    },
    pet: ['Ooh, eye contact. I’m blushing. Can you tell? I’m always this color.', 'Round you go, eyes locked. Don’t laugh first!', 'It’s like a do-si-do, but you’re not allowed to look at your shoes.'],
  });
