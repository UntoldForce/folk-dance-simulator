  // Robins chain: robins pull by right through the middle to the other side, then courtesy turn
  // counter-clockwise with the lark there, ending facing in. A larks chain is the mirror image.
  figure('chain', {
    name: 'Robins chain',
    about: 'Robins pull by right across the set, then courtesy turn with the lark on the other side, ending facing in.',

    group: 'four',
    path(dancers, move, around) {
      const keys = around.keys, mover = move.who === 'larks' ? 'L' : 'R', sgn = mover === 'R' ? 1 : -1;
      const P = around.p, c = centroid(dancers), out = [];
      const movers = keys.map((k, i) => (k[0] === mover ? i : -1)).filter(i => i >= 0), yOn = sideY(dancers, around, move, c);
      const takers = keys.map((k, i) => (k[0] !== mover ? i : -1)).filter(i => i >= 0);
      for (const i of movers) {
        const sx = dancers[i].x > around.cx ? -1 : 1;
        const j = takers.find(t => Math.sign(dancers[t].x - around.cx) === sx) ?? takers.find(t => !out[t]);
        const couple = { [mover]: i, [mover === 'R' ? 'L' : 'R']: j };
        Object.assign(out, courtesyFinish(dancers, couple, { x: around.cx + sx * P.partnerGap / 2, y: yOn(sx) }, sx > 0 ? Math.PI : 0, sgn, P, i));
      }
      return out;
    },
    // Chain: the travellers take hands passing in the middle, then courtesy turn with the one across.
    hands: (dancers, move, around) => {
      const mover = move.who === 'larks' ? 'L' : 'R', hand = mover === 'R' ? 'R' : 'L', movers = dancers.map((d, i) => i).filter(i => roleAt(around, i) === mover);
      const out = movers.length === 2 ? [hold(movers[0], hand, movers[1], hand, 0.15, 0.35)] : [];
      for (const m of movers) {
        const t = dancers.map((d, i) => i).find(i => roleAt(around, i) !== mover && Math.sign(dancers[i].x - around.cx) !== Math.sign(dancers[m].x - around.cx));
        if (t != null) {
          // (A larks chain mirrors it: right hands joined, the robin's left hand at the lark's back.)
          out.push(hold(t, mover === 'R' ? 'L' : 'R', m, mover === 'R' ? 'L' : 'R', 0.5, 1), hold(t, mover === 'R' ? 'R' : 'L', m, 'back', 0.5, 1)); }
      }
      return out;
    },
    handsCross: true,
    onDiagonal: true,
    leadIn: '(8) Neighbor swing',
    how: 'The chainers pull by with right hands across the middle. The one across turns to face the chainer coming toward them, takes their left hand, and keeps turning with them until they are side by side; then they put their right hand at the small of the chainer’s back and courtesy turn them around to face in. (A larks chain is the mirror image: left hands in the middle, then right hands joined and the robin’s left hand at the lark’s back.)',

    beats: 8,
    difficulty: 0.3,
    gathers: 0.3,

    editor: { family: 6, say: 'Robins chain', recognize: /(robins|ladies|women)'? chain/ },
    picture: { words: 'robins cross, then a courtesy turn',
      draw: (g, { chainPic }) => chainPic(g, 'r', 'l') },
    lesson: {
      by: 'active',
      who: 'robins',
      steps: [
        [1, 'Walk to the middle and take right hands with the other robin.', 'Let your robin go, and turn toward the one coming to you.'],
        [2, 'Pull past them, and give your left hand to the lark across.', 'Offer your left hand to the robin coming toward you.'],
        [3, 'Curve to your right, toward the lark.', 'Two quick steps to your right, into the space your robin left: right foot, left foot.'],
        [5, 'Your left hand in theirs, walk forward as you’re turned around counter-clockwise.', 'Your right hand on the small of their back, back up and turn together, counter-clockwise.'],
        [8, 'Finish beside them, facing in.', 'Finish with them on your right, facing in.'],
      ],
      end: 'The robins have changed sides; the larks are where they began.',
      tip: 'Robins: look for the lark’s left hand as soon as you’ve passed. Larks: turn toward them early, so there’s a hand to find.',
    },
    pet: ['Courtesy turns are very courteous.', 'Special delivery: one dancer, coming across!', 'Twirl if you like. Twirl if you don’t. I’m not in charge.', 'It’s the friendliest chain there is. No locks.', 'Across, and round, and good evening to you.'],

    versions: {
      'Larks chain': {
        about: 'The mirror image: larks pull by left across, then courtesy turn clockwise with the robin there.',
        editor: { family: 6, say: 'Larks chain', recognize: /(larks|gents|men)'? chain/ },
        picture: { words: 'larks cross, then a courtesy turn',
          draw: (g, { chainPic }) => chainPic(g.flip('y'), 'l', 'r') },
        lesson: {
          by: 'active',
          who: 'larks',
          steps: [
            [1, 'Walk to the middle and take left hands with the other lark.', 'Let your lark go, and turn toward the one coming to you.'],
            [2, 'Pull past them, and give your right hand to the robin across.', 'Offer your right hand to the lark coming toward you.'],
            [3, 'Curve to your left, toward the robin.', 'Two quick steps to your left, into the space your lark left: left foot, right foot.'],
            [5, 'Your right hand in theirs, walk forward as you’re turned around clockwise.', 'Your left hand on the small of their back, back up and turn together, clockwise.'],
            [8, 'Finish beside them, facing in.', 'Finish with them on your left, facing in.'],
          ],
          end: 'The larks have changed sides; the robins are where they began.',
          tip: 'It’s the robins chain in a mirror: left hands in the middle.',
        },
      },
    },
  });
