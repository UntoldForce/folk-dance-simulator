  // Do-si-do: pass right shoulders, back to back, fall back to place, always facing the same way.
  figure('dosido', {
    name: 'Do-si-do',
    about: 'Face someone, walk forward passing right shoulders, slide right back to back, and fall back to place, always facing the same way.',

    group: 'pair',
    path: (dancers, move, around) => dosidoPlan(dancers, -1, move.turns, around),
    hands: 'none',
    onDiagonal: true,
    how: 'Face each other; walk forward passing right shoulders, slide to your right behind them back to back, then walk backward passing left shoulders to place, facing the same way all the time. No hands.',

    beats: { onceRound: 6 },
    difficulty: 0.1,
    gathers: 0.4,

    choices: { who: 'anyPair', amount: 'turns' },
    usual: { who: 'neighbors', amount: 1 },
    editor: { family: 3, say: '{who} do-si-do {amount}', recognize: /do-?s[ia]-?do|dosido|dosado/ },
    picture: { words: 'round each other, back to back',
      draw(g, { pairOf, roundEach }, m) { const [a, b] = pairOf(m); roundEach(g, [a, b], 36, -58).at(a, 50, 16, 90).at(b, 50, 84, -90); } },
    lesson: {
      steps: [
        [1, 'Walk forward and pass {them} by the right shoulder.'],
        [3, 'Slide to your right, back to back.'],
        [5, 'Walk backward, passing left shoulders this time.'],
        [7, 'Settle back into place, facing them.'],
      ],
      end: 'Back where you began, facing the way you always were.',
      tip: 'Your nose points the same way all the time. A twirl on the way round is optional, and nobody will ever agree about it.',
    },
    pet: ['Back to back! Hello! Goodbye! Hello again!', 'Extra spins are free. Take two!', 'I once did a do-si-do with a chair. It was very polite.', 'Mind your backs! I mean it nicely.', 'Dos-à-dos! That’s French for “oops, sorry, hello.”'],

    versions: {
      'Seesaw': {
        code: 'seesaw',
        about: 'A do-si-do by the left shoulder.',
        path: (dancers, move, around) => dosidoPlan(dancers, 1, move.turns, around),
        how: 'A left-shoulder do-si-do: walk forward passing left shoulders, slide left behind them back to back, back up passing right shoulders. No hands.',
        difficulty: 0.2,
        gathers: null,
        usual: { who: 'partners', amount: 1 },
        editor: { family: 3, say: '{who} seesaw {amount}', recognize: /see-?saw/ },
        picture: { words: 'a do-si-do by the left',
          draw(g, { pairOf, roundEach }, m) { const [a, b] = pairOf(m); roundEach(g.flip('x'), [a, b], 36, -58).at(a, 50, 16, 90).at(b, 50, 84, -90); } },
        lesson: {
          steps: [
            [1, 'Walk forward and pass {them} by the left shoulder.'],
            [3, 'Slide to your left, back to back.'],
            [5, 'Walk backward, passing right shoulders.'],
            [7, 'Settle back into place, facing them.'],
          ],
          end: 'Back where you began.',
          tip: 'A do-si-do in a mirror. Say “left shoulder” to yourself on beat 1.',
        },
        pet: 'dosido',
      },
      'Back to back': {
        about: 'The English name for a do-si-do: pass right shoulders, slide behind each other, and back up home, always facing the same way.',
        choices: { who: 'anyPair' },
        usual: { who: 'partners' },
        editor: { family: 3, say: '{who} back to back', recognize: /back to back/, english: true, beats: 8 },
        picture: { words: 'round each other, back to back',
          draw(g, { pairOf, both2, ring, PIC }, m) { const [a, b] = pairOf(m); both2(g, [a, b], ring(50, 50, 38, -148, -32)).at(a, 36, 50, 180, PIC.few).at(b, 64, 50, 0, PIC.few); } },
        lesson: {
          steps: [
            [1, 'Walk forward and pass {them} by the right shoulder.'],
            [3, 'Slide sideways, back to back.'],
            [5, 'Walk backward, passing left shoulders.'],
            [7, 'Fall back into place.'],
          ],
          end: 'Back where you began.',
          tip: 'It’s the English name for a do-si-do. Light, and with no spinning.',
        },
      },
    },
  });
