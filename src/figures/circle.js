  figure('circle', {
    name: 'Circle',
    about: 'Hands in a ring, everyone facing the middle. Circle left travels clockwise; the amount counts places around the ring.',

    group: 'four',
    anyNumber: true,
    path(dancers, move, around) {
      const dir = move.dir === 'R' ? 1 : -1;               // circle left travels clockwise seen from above
      // Take hands: the ring draws in until neighbors in it are ringGap apart; everyone faces the center.
      return ringPlan(dancers, dir * move.turns * TAU, around.p.ringGap / (2 * Math.sin(Math.PI / dancers.length)), ang => ang + Math.PI, around.p.ringOpen);
    },
    hands: dancers => ringHolds(dancers, 0.08, 0.92),
    handsNamed: () => ({ R: 'held', L: 'held' }),
    onDiagonal: true,
    how: 'Join hands in a ring, elbows bent, hands at about shoulder height; walk (or slide) sideways in the direction called, everyone facing the middle.',

    beats: { onceRound: 8 },
    difficulty: 0.05,
    gathers: 0.8,

    choices: { side: 'ring', amount: 'places' },
    usual: { side: 'L', amount: 1 },
    editor: { family: 4, say: 'Circle {side} {amount}' },
    picture: { words: 'join hands and go round', side: 'L', mirror: 'x',
      draw(g, { roundRing, fourAt, square4 }) { roundRing(fourAt(square4(g))); } },
    lesson: {
      steps: [
        [1, 'Join hands in a ring of four, elbows bent, hands at shoulder height.'],
        [2, 'Turn a little to the {S} and walk around the ring.'],
        [7, 'Look for your place, and stop on the beat.'],
      ],
      end: 'All the way brings you home; three places is a very common ending in contra.',
      tip: 'Walk forward round the ring, not sideways like a crab, and give a little weight outward.',
    },
    pet: ['Circles are just very friendly lines.', 'Hold hands with your whole neighborhood!', 'If you’re lost, hold hands and keep going left. Works in life, too.', 'If you go all the way round, you get to where you were, but happier.', 'The ring! One circle to dance them all.'],

    versions: {
      'Broken circle': {
        about: 'A circle in which only some hands are held. Shown as a circle.',
        usual: { side: 'L', amount: 0.25 },
        editor: { family: 4, say: 'Broken circle {side} {amount}', recognize: /broken circle/, beats: 4 },
        picture: { words: 'circle with an open side', side: 'L', mirror: 'x',
          draw(g, { roundRing, fourAt, square4 }) { roundRing(fourAt(square4(g, 17, true))); } },
        lesson: {
          steps: [
            [1, 'Take hands in a circle with one gap left open.'],
            [2, 'Move to the {S}, keeping the gap.'],
            [4, 'Stop at the next place.'],
          ],
          end: 'One place around.',
          tip: 'Follow the leader at the open end.',
        },
      },
    },
  });
