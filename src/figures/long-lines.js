  figure('longLines', {
    name: 'Long lines',
    about: 'Everyone on each side of the set holds hands with the people beside them, all the way along the line (across hands-fours too), takes four small steps toward the other line and four back. Partners meet close enough to clap.',

    group: 'four',
    anyNumber: true,
    path(dancers, move, around) {
      // (Never past the middle of the set: lines that start close in, say just out of a swing, step only as far as
      // leaves the two lines a body's width apart, rather than walking through each other.)
      // In a Sicilian circle the long lines are the two rings (Nicole): the inner ring faces out and the outer ring
      // faces in, hands joined all the way round, and they go forward toward each other and back. (In the hands-four's
      // own frame the rings run along x, so the two lines are apart in y.) "As couples forward and back" is
      // different: each couple goes toward the couple they face, along the ring.
      if (around.sicilian && !/\bas couples\b/i.test(move.text || '')) {
        const cy = centroid(dancers).y;
        return dancers.map(d => {
          const dir = Math.sign(cy - d.y) || 1, face = dir * Math.PI / 2, step = Math.max(0, Math.min(around.p.linesStep, Math.abs(d.y - cy) - around.p.bodyGap / 2));
          return u => ({ x: d.x, y: d.y + dir * step * march(u), a: settle(d.a, face, u) });
        });
      }
      return dancers.map(d => {
        const dir = Math.sign(around.cx - d.x) || 1, face = dir > 0 ? 0 : Math.PI, step = Math.max(0, Math.min(around.p.linesStep, Math.abs(d.x - around.cx) - around.p.bodyGap / 2));
        return u => ({ x: d.x + dir * step * march(u), y: d.y, a: settle(d.a, face, u) });
      });
    },
    // Long lines: hands along each side, with whoever is beside you (across hands-fours too: see linesAcross).
    // (In a circle, a circle mixer's ring or a Sicilian circle's inner and outer rings, each ring holds hands all round:
    // Nicole's step-by-step checks found a circle mixer's ring split in two between partners.)
    hands: (dancers, move, around) => around.sq && dancers.length > 4 ? ringsHolds(dancers) : [-1, 1].flatMap(side => { const on = dancers.map((d, i) => i).filter(i => Math.sign(dancers[i].x - around.cx) === side).sort((i, j) => dancers[i].y - dancers[j].y);
      return on.slice(1).filter((j, k) => Math.abs(dancers[j].y - dancers[on[k]].y) < 1.6 * around.p.neighborGap).map((j, k) => hold(on[k], 'near', j, 'near')); }),
    how: 'Join hands with those beside you along your side (in a Sicilian circle, all the way round your ring); four steps forward toward the other line, four steps back. At the end of a line, your outside hand is free: high five the dancer you meet there.',

    beats: move => (oneWay(move) ? 4 : 8),
    difficulty: 0,
    gathers: 0.8,

    editor: { family: 3, say: 'In long lines, go forward and back' },
    picture: { words: 'walk in, then back out',
      draw(g) { g.hands(15, 25, 15, 75).hands(85, 25, 85, 75).go('n', '37,47 63,47', { both: true }).at('r', 15, 25, 0).at('l', 85, 25, 180).at('r', 85, 75, 180).at('l', 15, 75, 0); } },
    lesson: {
      steps: [
        [1, 'Take hands along your side of the set and walk forward four steps.'],
        [4, 'Meet the other line: look across, smile, maybe a high five at the ends.'],
        [5, 'Walk backward four steps, still holding hands.'],
      ],
      end: 'Back in your own line.',
      tip: 'Small steps: you should meet the other line, not run into it. Arms down at waist height with elbows bent.',
    },
    pet: ['Forward… aaaand HIGH FIVE! Did you see the ends?', 'Everybody say hi to the other side!', 'The ends get the high fives. I’m always rooting for the ends.', 'Like the tide, but with better shoes.', 'I can’t reach the high five. Somebody low-five me. Please. Down here.'],
  });
