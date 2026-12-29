  figure('boxTheGnat', {
    name: 'Box the gnat',
    about: 'Right hands joined: pull in close, push back out, then circle around each other to trade places. The lark turns right and the robin turns left under the arch; you end face to face.',

    group: 'pair',
    path: (dancers, move, around) => gnatPlan(dancers, around, 1, move.rocked),
    hands: sameHand('R', 0, 1),
    handsNamed: () => bothGive('R'),
    handsUp: 'overhead',
    handsCross: true,
    onDiagonal: true,
    how: 'Right hands joined (as after a balance): on beat 1 both draw in a little, on beat 2 ease back out; on beats 3–4 the lark raises the joined hands, the robin turns counterclockwise under them while the lark walks around clockwise; they change places and face each other, and the lark lets go at the end. Left hands free.',

    beats: 4,
    difficulty: 0.35,

    choices: { who: 'anyPair' },
    usual: { who: 'neighbors' },
    editor: { family: 2, say: '{who} box the gnat' },
    picture: { words: 'swap under joined right hands',
      draw: (g, { pairOf, swapPic }, m) => swapPic(g, pairOf(m).reverse(), { hold: true }) },
    lesson: {
      steps: [
        [1, 'Join right hands with {them} and draw in a little.'],
        [2, 'Ease back out, arms long.'],
        [3, 'Raise the joined hands and walk forward around the outside, turning clockwise.', 'Walk forward and turn counter-clockwise under the raised hands.'],
        [4, 'Finish facing them, in the place they left, still holding right hands.'],
      ],
      end: 'In each other’s places, face to face.',
      tip: 'Keep the hold loose over the robin’s head, so that the hands can turn around each other.',
    },
    pet: ['The gnat is fine. No gnats were boxed.', 'Swap places, keep the hand. Sneaky!', 'Somewhere there’s a very small gift-wrapped gnat.', 'No gnats were available for comment.'],

    versions: {
      // Swat the flea: the mirror image of box the gnat (left hands, around each other counter-clockwise).
      'Swat the flea': {
        code: 'swatTheFlea',
        about: 'The mirror image of box the gnat: left hands, trading places counter-clockwise.',
        path: (dancers, move, around) => gnatPlan(dancers, around, -1, move.rocked),
        hands: sameHand('L', 0, 1),
        handsNamed: () => bothGive('L'),
        onDiagonal: false,
        how: 'Left hands joined: the mirror image of box the gnat. Draw in a little and ease back out, then the lark raises the joined hands, the robin turns clockwise under them while the lark walks around counterclockwise; they change places and face each other. Right hands free.',
        difficulty: 0.45,
        editor: { family: 2, say: '{who} swat the flea', recognize: /swat the flea/ },
        picture: { words: 'swap under joined left hands',
          draw: (g, { pairOf, swapPic }, m) => swapPic(g.flip('y'), pairOf(m).reverse(), { hold: true }) },
        lesson: {
          steps: [
            [1, 'Join left hands with {them} and draw in a little.'],
            [2, 'Ease back out, arms long.'],
            [3, 'Raise the joined hands and walk forward around the outside, turning counter-clockwise.', 'Walk forward and turn clockwise under the raised hands.'],
            [4, 'Finish facing them, in the place they left, still holding left hands.'],
          ],
          end: 'In each other’s places, face to face.',
          tip: 'It’s box the gnat in a mirror. If the hand feels wrong, it’s probably right.',
        },
        pet: 'boxTheGnat',
      },
    },
  });
