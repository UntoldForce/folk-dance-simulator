  // Single file promenade (Ryan): no hands, each walking behind the next, facing the way they go, to the left
  // (clockwise, like circle left) or right, the named number of places. Around the hands-four here; around the whole
  // set ("whole set single file") is planned where the dance is put together (see singleFileSet), as everyone takes part.
  figure('singleFile', {
    name: 'Single file promenade',
    about: 'No hands: the hands-four walks around its ring one behind the other, facing the way they go, to the left (clockwise, as in circle left) or the right, the named number of places.',

    group: 'four',
    anyNumber: true,
    path(dancers, move, around) {
      const dir = move.dir === 'R' ? 1 : -1, r = (1.25 * around.p.ringGap) / (2 * Math.sin(Math.PI / dancers.length));
      return ringPlan(dancers, dir * move.turns * TAU, r, ang => ang + dir * Math.PI / 2, true);
    },
    how: 'Walk one behind the other around the set.',

    beats: { onceRound: 8 },
    difficulty: 0.2,

    choices: { side: 'ring', amount: 'places' },
    usual: { side: 'L', amount: 0.75 },
    editor: { family: 4, say: 'Single file promenade {side} {amount}', recognize: /single[- ]file/ },
    picture: { words: 'follow each other round', side: 'L', mirror: 'x',
      draw(g, { roundRing, fourAt }) { roundRing(fourAt(g, -90)); } },
    lesson: {
      steps: [
        [1, 'Turn to the {S}, so that you’re looking at someone’s back.'],
        [2, 'Walk around the circle of four, one behind the other.'],
        [6, 'Turn to face in.'],
      ],
      end: 'Around the four, as far as called.',
      tip: 'It’s a circle with no hands.',
    },
    pet: 'circle',

    versions: {
      'Single file around the set': {
        about: 'Everyone in the set walks one behind the other along their side, round the corner at the end of the set, and on down the other side: to the left (clockwise) or the right. A place is one couple’s spot along a side; going round an end counts as one place.',
        usual: { side: 'L', amount: 0.5 },
        editor: { family: 4, say: 'Whole set single file promenade {side} {amount}', recognize: /single[- ]file.*\b(whole|entire|the) set|(whole|entire) set.*single[- ]file/ },
        picture: { words: 'follow each other round the set', side: 'L', mirror: 'x',
          draw(g, { roundRing }) { [['r', 34, 34, 0], ['l', 64, 34, 0], ['r', 66, 66, 180], ['l', 36, 66, 180]].forEach(q => g.at(...q, 0.6)); roundRing(g, 43); } },
        lesson: {
          steps: [
            [1, 'Turn to face {S} around the whole set.'],
            [2, 'Walk one behind the other, all the way round the outside track.'],
            [4, 'Turn to face in at the place called.'],
          ],
          end: 'Part of the way around the whole set.',
          tip: 'Keep the gap in front of you the same as the one behind.',
        },
      },
    },
  });
