  // Give and take: everyone takes two steps in; the named dancers (robins unless said) take two hands with
  // the person across and draw them back to their own side, usually into a swing.
  figure('giveAndTake', {
    name: 'Give and take',
    about: 'Everyone takes two steps in; the named dancers take two hands with the person across and draw them back to their own side, usually into a swing.',

    group: 'four',
    path(dancers, move, around) {
      const keys = around.keys, taker = move.who === 'larks' ? 'L' : 'R', out = [];
      // ("Larks take partners", "robins take neighbors home": no step in first, and the one named comes, from across the
      // set or from beside them in the line.)
      const named = k => (move.whom === 'partners' ? keys[k][1] === keys[i0][1] : keys[k][1] !== keys[i0][1]);
      let i0 = 0;
      const pulled = {};
      for (let i = 0; i < 4; i++) if (keys[i][0] === taker) {
        i0 = i;
        const j = [0, 1, 2, 3].filter(k => keys[k][0] !== taker && (move.whom ? named(k) : Math.sign(dancers[k].x - around.cx) !== Math.sign(dancers[i].x - around.cx)))
          .sort((a, b) => Math.abs(dancers[a].y - dancers[i].y) - Math.abs(dancers[b].y - dancers[i].y))[0];
        if (j !== undefined) pulled[j] = i;
      }
      return dancers.map((d, i) => {
        const inward = d.x > around.cx ? -1 : 1, face = inward > 0 ? 0 : Math.PI, step = move.whom ? { x: d.x, y: d.y } : { x: d.x + inward * 0.3, y: d.y };
        const by = pulled[i], home = by !== undefined ? { x: dancers[by].x + (dancers[by].x > around.cx ? -0.45 : 0.45), y: dancers[by].y } : { x: d.x, y: d.y };
        if (move.whom) return u => { const s = mj(u), p = { x: lerp(d.x, home.x, s), y: lerp(d.y, home.y, s) };
          return { ...p, a: by !== undefined ? settle(d.a, angleTo(p, dancers[by]), u) : settle(d.a, face, u) }; };
        return u => { const s1 = mj(u / 0.5), s2 = mj((u - 0.5) / 0.5);
          const x = u < 0.5 ? lerp(d.x, step.x, s1) : lerp(step.x, home.x, s2), y = u < 0.5 ? d.y : lerp(step.y, home.y, s2);
          return { x, y, a: settle(d.a, face, u) }; };
      });
    },
    // Give and take: the takers take two hands with the one opposite and pull them back across.
    hands: (dancers, move, around) => {
      const taker = move.who === 'larks' ? 'L' : 'R', fns = FIGURES.giveAndTake.plan(dancers, move, around);
      return dancers.flatMap((d, i) => { if (roleAt(around, i) !== taker) return [];
        const j = nearestAt(fns, i, 0.5, j => roleAt(around, j) !== taker);
        return j == null ? [] : [hold(i, 'R', j, 'L', 0.4, 0.95), hold(i, 'L', j, 'R', 0.4, 0.95)]; });
    },
    leadIn: '(8) Neighbor swing',
    how: 'The takers walk across, take the one opposite with both hands, and draw them back across to the takers’ side.',

    // (Give and take, 8: the lines go in and come back with it. Where the lines went forward in a move of their own before it, or the call is only "larks take partners", with no steps in, it's 4. So it is after balancing the ring: balance, then take them to your side, 8 for the two.)
    beats: move => (move.linesCome || move.afterRing || move.whom ? 4 : 8),
    beatsFrom: 'the simulator',
    difficulty: 0.4,

    choices: { who: ['robins', 'larks'] },
    usual: { who: 'robins' },
    editor: { family: 6, say: '{who} give and take', recognize: /give.and.take/ },
    picture: { words: 'bring someone to your side',
      draw(g, { pairOf, both2, PIC }, m) { const [k] = pairOf(m), o = k === 'l' ? 'r' : 'l'; g.at(o, 12, 34, 0, PIC.four).at(k, 88, 34, 180, PIC.four).at(k, 12, 66, 0, PIC.four).at(o, 88, 66, 180, PIC.four); both2(g, [o, o], '30,34 70,34'); } },
    lesson: {
      by: 'active',
      steps: [
        [1, 'Walk forward toward the one across, hands out.', 'Walk forward to meet them, and give them your hands.'],
        [5, 'Draw them back with you to your side.', 'Go with them, to their side.'],
        [7, 'Come close, ready to swing.'],
      ],
      end: 'Both of you on the side of the one who takes.',
      tip: 'A swing follows, so let the draw become its first turn.',
    },
    pet: ['Give… and TAKE! Straight into my heart.', 'You take them home, but gently.'],
  });
