  // Figure eight: the active couple cross diagonally through the other couple and cast around them;
  // a half figure eight ends on the other side of the set.
  figure('figureEight', {
    name: 'Figure eight',
    about: 'The active couple cross diagonally through the other couple and cast around them. A half figure eight ends on the other side of the set.',

    group: 'four',
    path(dancers, move, around) {
      const keys = around.keys, act = move.who === 'twos' ? '2' : '1', out = [];
      for (let i = 0; i < 4; i++) {
        if (keys[i][1] !== act) { out[i] = u => ({ ...dancers[i], a: settle(dancers[i].a, dancers[i].x > around.cx ? Math.PI : 0, u) }); continue; }
        out[i] = eightPath(dancers, keys, i, around, move.turns >= 1 ? 2 : 1, false);
      }
      return out;
    },
    hands: 'none',
    how: 'Walk a figure of eight around the other two, passing between them.',

    beats: { onceRound: 16 },
    difficulty: 0.45,

    choices: { who: ['ones', 'twos'], amount: 'half' },
    usual: { who: 'ones', amount: 0.5 },
    editor: { family: 7, say: (m, { WHO_WORD }) => `${WHO_WORD[m.who]} ${m.amount === 0.5 ? 'half figure eight' : 'figure eight'}`, recognize: /figure (8|eight)/ },
    picture: { words: 'cross, and round the other two',
      draw(g, { PIC }) { g.at('l', 84, 12, 145, PIC.few).at('r', 16, 12, 35, PIC.few).at('r', 29, 62, 0, 0.6, { faint: true }).at('l', 71, 62, 180, 0.6, { faint: true }).go('l', '68,26 54,46 46,74 30,86 10,74 8,52 18,36').go('r', '32,26 46,46 54,74 70,86 90,74 92,52 82,36', { cut: [[50, 57]] }); } },
    lesson: {
      by: 'active',
      steps: [
        [1, 'Cross with your partner, going between the other two.', 'Stand still, and leave a gap to go through.'],
        [4, 'Loop around the outside of the one standing there.', 'Stay put: you’re a post.'],
        [7, 'Come back into line, in your partner’s place (half), or cross again to go home (full).', 'Smile as they go by.'],
      ],
      end: 'Half puts you on your partner’s side; a full one brings you home.',
      tip: 'The robin usually crosses in front.',
    },
    pet: ['Eight is just a hey that did yoga.'],
  });
