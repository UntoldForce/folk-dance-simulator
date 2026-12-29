  // Lady round the lady (and the gent also; lady round the gent, and the gent don't go), and chase the rabbit: between the
  // couple and round one of them, first the robin leading round the robin, then round the lark: alone, or chased back.
  figure('roundTwo', {
    name: 'Lady round the lady',
    about: 'In a square, a couple facing another goes between them and round the robin, the visiting robin leading. The robin then goes on round the lark alone, while the visiting lark waits: “lady round the lady, and the gent also; lady round the gent, and the gent don\'t go”.',

    group: 'four',
    visit: true,
    path(dancers, move, around) {
      const v = visitSpots(dancers, around), out = v.still(0.62), [lead, tail] = [v.act.find(q => q[1] > 0), v.act.find(q => q[1] < 0)];
      if (!lead || !tail) return out;
      // Round the one at y = side * h: in through the middle, out behind them, and back along the outside to (x, y).
      const loop = (t0, side, own) => [[1.6, -0.05, 0.12 * side], [2.6, -v.g, 0.02 * side], [3.6, -1.08, 0.38 * side], [4.5, -0.95, 0.98 * side], [5.4, -0.25, 1.12 * side], [6.9, v.g, own]].map(([t, x, y]) => [(t0 + t) / 16, x, y]);
      const chase = !!move.chase, R = lead[0], L = tail[0], lag = 1.1;
      out[R] = route(dancers[R], [...loop(0, -1, v.h), ...loop(chase ? 8 + lag : 8, 1, v.h)], { end: Math.PI });
      out[L] = route(dancers[L], [...loop(lag, -1, -v.h), ...(chase ? loop(8, 1, -v.h) : [])], { end: Math.PI });
      return out;
    },
    hands: 'none',
    how: 'No hands: in single file, one close behind the other.',

    beats: 16,
    difficulty: 0.5,

    choices: { who: ['heads', 'sides'] },
    usual: { who: 'heads' },
    editor: { family: 7, say: '{who} lady round the lady', recognize: /round/, square: 'Square', setup: m => `(4) ${m.who === 'sides' ? 'Sides' : 'Heads'} lead to the right` },
    picture: { words: 'between them, and round each',
      draw(g, { PIC }) { g.at('l', 74, 42, 90, 0.6, { faint: true }).at('r', 28, 42, 90, 0.6, { faint: true }).at('l', 28, 88, -90, PIC.four).at('r', 72, 88, -90, PIC.four).go('r', '64,74 52,52 46,26 28,14 8,30 10,56 28,66 46,64', { free: true }); } },
    lesson: {
      by: 'active',
      steps: [
        [1, 'Robin first and lark right behind: go between the other couple.', 'Leave a gap to walk through.'],
        [3, 'Turn round behind the robin, and come back to the middle.', 'Keep still while they go round you.'],
        [9, 'Robin: go between again, and this time round the lark. Lark: stay where you are.', 'Once more, for the robin alone.'],
        [15, 'Finish side by side.', 'Close up again.'],
      ],
      end: 'Back facing the other couple.',
      tip: 'The rhyme tells you all of it: “and the gent don’t go”.',
    },
    pet: ['The rabbit is fine. The rabbit is having a lovely time.', 'Round and round the neighbors. So polite of them to stand still.'],

    versions: {
      'Chase the rabbit': {
        about: 'In a square, a couple facing another weaves round the two of them, the lark chasing the robin round the other robin. Then the robin chases the lark round the other lark.',
        editor: { family: 7, say: '{who} chase the rabbit', recognize: /chase/, square: 'Square', setup: m => `(4) ${m.who === 'sides' ? 'Sides' : 'Heads'} lead to the right` },
        picture: { words: 'one chases one, round the two',
          draw(g) { g.at('l', 75, 50, 180, 0.6, { faint: true }).at('r', 25, 50, 0, 0.6, { faint: true }).go('l', '40,34 26,24 6,34 4,60 22,76 38,68', { free: true }).go('r', '60,34 74,24 94,34 96,60 78,76 62,68', { free: true }).at('r', 50, 44, 0, 0.6).at('l', 50, 72, -90, 0.6); } },
        lesson: {
          by: 'active',
          steps: [
            [1, 'Robin first and lark chasing: go between the other couple and round the robin.', 'Leave a gap to run through.'],
            [8, 'Back in the middle, the lark goes first now.', 'Keep still!'],
            [10, 'Lark first and robin chasing: go between again, and round the lark.', 'And again, round the other one.'],
            [15, 'Finish side by side.', 'Close up again.'],
          ],
          end: 'Back facing the other couple.',
          tip: 'A chase, not a race. Leave the others standing.',
        },
      },
    },
  });
