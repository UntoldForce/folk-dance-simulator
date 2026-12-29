  // Double figure eight (English): both couples dance a full figure eight at once, out of step: one couple
  // crosses through the middle first while the other casts around the outside first (the same track backwards).
  // By default the twos cross and the ones cast; "1s cross" swaps them. Everyone ends at home.
  figure('doubleFigureEight', {
    name: 'Double figure eight',
    about: 'English: both couples dance a full figure eight at once, out of step: the twos cross up through the middle while the ones cast down around the outside (or the other way round), following the same track. Everyone ends at home.',

    group: 'four',
    path(dancers, move, around) {
      const casters = move.castFirst || '1';
      // Everyone is moving, so the loops can be tight; the next hands-four's loops come toward these ones.
      return dancers.map((d, i) => eightPath(dancers, around.keys, i, around, move.turns === 0.5 ? 1 : 2, around.keys[i][1] === casters, 0.28));
    },

    beats: move => (move.turns === 0.5 ? 8 : 16),
    difficulty: 0.75,

    editor: { family: 7, say: 'Double figure eight, 2s cross up as 1s cast down', recognize: /double (full )?figure.?(8|eight)/, english: true },
    picture: { words: 'both couples weave an eight',
      draw(g) { g.at('l', 26, 25, null, 0.6).at('r', 74, 25, null, 0.6).at('l', 26, 75, null, 0.6).at('r', 74, 75, null, 0.6).go('n', '62,42 88,46 93,22 74,8 56,20 44,80 26,92 7,78 12,54 38,42', { free: true }); } },
    lesson: {
      by: 'active',
      who: 'ones',
      steps: [
        [1, 'Cast down around the outside of the others.', 'Cross up through the middle.'],
        [5, 'Cross up through the middle, as the others cast.', 'Cast around the outside, as the others cross.'],
        [9, 'Keep following the same eight.', 'Keep following the same eight.'],
        [15, 'Finish at home.', 'Finish at home.'],
      ],
      end: 'Everyone home.',
      tip: 'One couple in the middle, one outside, always. If you meet your partner, you’re crossing.',
    },
  });
