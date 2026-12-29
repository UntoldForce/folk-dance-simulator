  // Poussette: couples hold two hands and orbit each other, never turning; one walks forward, one backs up.
  figure('poussette', {
    name: 'Poussette',
    about: 'Partners take two hands and orbit the other couple without turning; one walks forward, the other backs up.',

    group: 'four',
    path(dancers, move, around) {
      const c = centroid(dancers), pairs = whoSets(move.who === 'neighbors' ? 'neighbors' : 'partners', { L1: 0, R1: 1, L2: 2, R2: 3 });
      let dir = move.side === 'L' ? 1 : -1;
      // Who pulls whom back, and then which way: each couple first moves the way the puller walks backward, then to
      // the puller's left (or right); that says which way round they go (unless the card says clockwise or not).
      if (move.pull && !move.sideSaid) {
        let s = 0;
        for (const [i, j] of pairs) {
          const [a, b] = (around.keys[i] || '')[0] === move.pull ? [i, j] : [j, i], m = mid(dancers[i], dancers[j]), r = { x: m.x - c.x, y: m.y - c.y };
          const back = { x: dancers[a].x - dancers[b].x, y: dancers[a].y - dancers[b].y }, side = move.pullTo === 'R' ? -1 : 1;
          const lft = { x: back.y * side, y: -back.x * side };   // (the puller faces the one pulled, -back; their left is that turned a quarter counter-clockwise)
          const cross = v => r.x * v.y - r.y * v.x;
          s += Math.sign(cross(back)) * 2 + Math.sign(cross(lft));
        }
        if (s) dir = Math.sign(s);
      }
      const sweep = dir * move.turns * TAU, out = [];
      for (const [i, j] of pairs) {
        const m = mid(dancers[i], dancers[j]), a0 = angleTo(c, m), r0 = dist(c, m), h0 = dist(dancers[i], dancers[j]) / 2, h1 = Math.min(h0, around.p.handHold / 2);
        // Partners close to arm's length, and the couples go round each other wide enough to pass clear.
        const r1 = Math.max(r0, h1 + around.p.bodyGap / 2 + 0.05);
        for (const k of [i, j]) {
          const d = dancers[k], off = { x: d.x - m.x, y: d.y - m.y }, face = angleTo(d, dancers[k === i ? j : i]);
          // A draw poussette also turns each couple half round as they go, so they end on the other side.
          out[k] = u => { const ang = a0 + sweep * trap(u, 0.25), spin = move.draw ? Math.sign(sweep) * Math.PI * mj(u) : 0, w = Math.sin(Math.PI * clamp01(u)) ** 0.5;
            const q = h0 ? lerp(h0, h1, w) / h0 : 1, r = lerp(r0, r1, w);
            const ox = q * (off.x * Math.cos(spin) - off.y * Math.sin(spin)), oy = q * (off.x * Math.sin(spin) + off.y * Math.cos(spin));
            return { x: c.x + r * Math.cos(ang) + ox, y: c.y + r * Math.sin(ang) + oy, a: settle(d.a, face, u) + spin }; };
        }
      }
      return out;
    },
    hands: (dancers, move) => whoSets(move.who === 'neighbors' ? 'neighbors' : 'partners', { L1: 0, R1: 1, L2: 2, R2: 3 })
      .flatMap(([i, j]) => [hold(i, 'R', j, 'L'), hold(i, 'L', j, 'R')]),
    handsCross: true,
    how: 'Both hands joined with the other dancer: one pushes forward while the other backs up, then across, the two couples going around each other.',

    beats: { onceRound: 12 },
    difficulty: 0.5,

    choices: { who: ['partners', 'neighbors'], side: 'rot', amount: 'half' },
    usual: { who: 'partners', side: 'R', amount: 0.5 },
    editor: { family: 4, say: '{who} poussette {side} {amount}', recognize: /poussette/ },
    picture: { words: 'couples push and pull round', side: 'R', mirror: 'x',
      draw(g, { both2, ring, PIC }) { [28, 72].forEach((y, i) => { g.hands(28, y - 10, 72, y - 10).hands(28, y + 10, 72, y + 10).at(i ? 'l' : 'r', 28, y, 0, PIC.few).at(i ? 'r' : 'l', 72, y, 180, PIC.few); }); both2(g, ['n', 'n'], ring(50, 50, 44, -28, 32)); } },
    lesson: {
      steps: [
        [1, 'Take both hands with {them}. One of you pushes, walking forward; the other backs up.'],
        [3, 'Move sideways, past the other couple.'],
        [5, 'Now the one who backed up walks forward, and the pusher backs.'],
        [7, 'Settle into the other couple’s place.'],
      ],
      end: 'A half poussette trades places with the other couple; a full one brings you home.',
      tip: 'Imagine you’re moving a small table around another couple with a small table.',
    },
    pet: ['Push, pull, drift. Like a very slow washing machine.'],

    versions: {
      'Half draw poussette': {
        about: 'Like a half poussette, but each couple also turns half round as they go, so whoever pushes keeps pushing and partners end on each other\'s side.',
        choices: { who: ['partners', 'neighbors'], side: 'rot' },
        editor: { family: 4, say: '{who} half draw poussette {side}', recognize: /draw poussette/, english: true },
        picture: { words: 'couples curve round to swap', side: 'R', mirror: 'x',
          draw(g, { both2, ring, PIC }) { [30, 70].forEach((y, i) => { g.hands(32, y, 68, y).at(i ? 'l' : 'r', 32, y, 0, PIC.four).at(i ? 'r' : 'l', 68, y, 180, PIC.four); }); both2(g, ['n', 'n'], ring(50, 50, 42, -38, 50)); } },
        lesson: {
          steps: [
            [1, 'Take both hands with {them}. One of you pushes, walking forward.'],
            [3, 'Turn half around as a pair as you pass the other couple.'],
            [6, 'The pusher pushes on into the other couple’s place.'],
          ],
          end: 'In the other couple’s place, on each other’s side.',
          tip: 'Because you turn, the one who pushes never has to back up.',
        },
      },
    },
  });
