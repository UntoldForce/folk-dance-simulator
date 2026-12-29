  // These are for the visiting couple (keys 1) and the couple they visit (keys 2), planned with the visitors on the +x side
  // facing them. Take a little peek: the visitors separate, look at each other behind the others, and come back.
  figure('peek', {
    name: 'Take a little peek',
    about: 'In a square, a couple facing another separates, and the two of them lean round behind the others to look at each other. Then they come back to the middle. Usually a swing follows.',

    group: 'four',
    visit: true,
    path(dancers, move, around) {
      const v = visitSpots(dancers, around), out = v.still();
      for (const [i, s] of v.act) out[i] = route(dancers[i], [[0.24, 0.05, 1.05 * s], [0.44, -1.0, 0.8 * s], [0.54, -1.0, 0.8 * s], [0.76, 0.05, 1.05 * s], [0.97, v.g, v.h * s]], { end: Math.PI, look: [0.4, 0.6, u => -s * Math.PI / 2] });
      return out;
    },
    hands: 'none',
    how: 'No hands. Lean round behind the other couple rather than walking all the way.',

    beats: 8,
    difficulty: 0.2,

    choices: { who: ['heads', 'sides'] },
    usual: { who: 'heads' },
    editor: { family: 3, say: '{who} take a little peek', recognize: /peek/, square: 'Square', setup: m => `(4) ${m.who === 'sides' ? 'Sides' : 'Heads'} lead to the right` },
    picture: { words: 'look round behind them, and back',
      draw(g, { PIC }) { g.at('l', 62, 36, 90, 0.6, { faint: true }).at('r', 38, 36, 90, 0.6, { faint: true }).at('l', 30, 86, -90, PIC.four).at('r', 70, 86, -90, PIC.four).go('l', '22,66 14,40 26,14', { both: true }).go('r', '78,66 86,40 74,14', { both: true }); } },
    lesson: {
      by: 'active',
      steps: [
        [1, 'Let go of your partner. Lark go to the left of the couple in front of you, robin to the right.', 'Stand close together and keep still.'],
        [4, 'Lean round behind them and find your partner looking back at you.', 'Try not to laugh.'],
        [5, 'Walk back the way you came.', 'Get ready to dance again.'],
      ],
      end: 'Back facing the other couple.',
      tip: 'The caller usually adds “back to the center and swing when you meet”.',
    },
    pet: ['Peekaboo! I saw you.'],
  });
