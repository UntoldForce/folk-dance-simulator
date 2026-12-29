  // Roll away with a half sashay: side by side; the robin rolls across in front of the lark, turning a full
  // circle without turning her back on him, while he sidesteps behind into her place.
  // (The larks roll the robins across in front of them, unless the robins are rolling the larks.)
  // A roll away "to new lark" (Winter Slide: "robins roll away partners right to left to new lark"): the roller stays
  // and rolls their partner across in front of them, on past to the far side, where the roller has someone new beside
  // them (the one rolled to them from the next couple along).
  figure('rollAway', {
    name: 'Roll away',
    about: 'Side by side: the robin rolls across in front of the lark, turning a full circle without turning their back, while the lark sidesteps behind into their place.',

    group: 'pair',
    path: ([lark, robin], move, around) => move.onward ? rollOnPlan(move.roller === 'robins' ? robin : lark, move.roller === 'robins' ? lark : robin, around, move.roller === 'robins')
      : move.roller === 'robins' ? sashayPlan(robin, lark, around, true).reverse() : sashayPlan(lark, robin, around, true),
    hands: () => [hold(0, 'near', 1, 'near', 0, 0.9)],
    handsUp: 'overhead',
    leadIn: 'pair',
    how: 'The roller guides the other with joined near hands; the one rolled crosses in front of the roller, turning once around, to the other side.',

    beats: 4,
    difficulty: 0.3,

    choices: { who: 'anyPair' },
    usual: { who: 'partners' },
    editor: { family: 2, say: '{who} roll away with a half sashay', recognize: /roll ?away/ },
    picture: { words: 'one rolls across the other',
      draw: (g, { pairOf, swapPic }, m) => swapPic(g.flip('y'), pairOf(m), { hold: true, fa: 90, fb: 90 }) },
    lesson: {
      steps: [
        [1, 'Give your right hand to {them}, beside you, and guide them across in front of you.', 'Take the hand offered, and begin to roll across in front of {them}, face to face.'],
        [2, 'Slide to your right, behind them, into the place they left.', 'Keep turning, a full turn in all, into the place they left.'],
        [4, 'Take hands again on the other side.'],
      ],
      end: 'You’ve traded places, both facing the way you started.',
      tip: 'The one who guides leads with a gentle pull, then lets go.',
    },
    pet: ['Roll away! Whoosh. Come back soon!'],

    versions: {
      'Half sashay': {
        code: 'halfSashay',
        about: 'Side by side, trade places by sidestepping, the robin passing in front. You keep facing the same way.',
        path: ([lark, robin], move, around) => sashayPlan(lark, robin, around, false),
        how: 'Facing the same way, both slide sideways past each other, one passing in front of the other, so they change places.',
        difficulty: 0.25,
        editor: { family: 2, say: '{who} half sashay', recognize: /half sashay/ },
        picture: { words: 'swap places side by side',
          draw: (g, { pairOf, swapPic }, m) => swapPic(g.flip('y'), pairOf(m), { fa: 90, fb: 90 }) },
        lesson: {
          steps: [
            [1, 'Side by side with {them}: slide to your right, behind them.', 'Side by side with {them}: slide to your left, in front of them.'],
            [3, 'Close your feet in the other’s place.'],
          ],
          end: 'You’ve traded places, facing the same way as before.',
          tip: 'Small sideways steps. Your nose points the same way all the time.',
        },
        pet: 'rollAway',
      },
    },
  });
