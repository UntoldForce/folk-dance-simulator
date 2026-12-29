  // Lead through and cast back: the named couple lead up (or down) through the middle between the other two, part, and cast
  // round them on the outside back to place.
  figure('leadThrough', {
    name: 'Lead through and cast back',
    about: 'English: the active couple takes hands and leads between the other two, then parts and casts back round them on the outside to place.',

    group: 'four',
    path(dancers, move, around) {
      const act = move.who === 'twos' ? '2' : '1', mine = [0, 1, 2, 3].filter(i => around.keys[i][1] === act), theirs = [0, 1, 2, 3].filter(i => !mine.includes(i));
      const y0 = (dancers[mine[0]].y + dancers[mine[1]].y) / 2, y1 = (dancers[theirs[0]].y + dancers[theirs[1]].y) / 2, dir = Math.sign(y1 - y0) || 1, half = around.p.partnerGap / 2;
      return dancers.map((d, i) => {
        const s = Math.sign(d.x - around.cx) || (around.keys[i][0] === 'L' ? -1 : 1), across = s > 0 ? Math.PI : 0, X = x => around.cx + s * x;
        if (!mine.includes(i)) return u => ({ x: d.x + s * (0.1 * bump(clamp01(u / 0.45)) - 0.12 * bump(clamp01((u - 0.4) / 0.5))), y: d.y, a: settle(d.a, across, u) });
        return route(d, [[0.17, X(0.23), y0 + dir * 0.25], [0.36, X(0.21), y1], [0.47, X(0.45), y1 + dir * 0.4], [0.58, X(half + 0.32), y1 + dir * 0.28], [0.7, X(half + 0.42), y1 - dir * 0.2], [0.95, X(half), y0]], { end: across });
      });
    },
    hands: (dancers, move, around) => { const a = [0, 1, 2, 3].filter(i => around.keys[i][1] === (move.who === 'twos' ? '2' : '1')); return [hold(a[0], 'near', a[1], 'near', 0.12, 0.4)]; },
    how: 'Near hands with your partner through the middle; let go to cast.',

    beats: 8,
    difficulty: 0.35,

    choices: { who: ['ones', 'twos'] },
    usual: { who: 'ones' },
    editor: { family: 3, say: '{who} lead through and cast back', recognize: /lead .*cast/, english: true },
    picture: { words: 'between them, round and home',
      draw(g, { PIC }) { g.at('l', 24, 58, 0, 0.6, { faint: true }).at('r', 76, 58, 180, 0.6, { faint: true }).at('r', 33, 14, 90, PIC.four).at('l', 67, 14, 90, PIC.four).go('l', '62,30 55,56 60,84 84,86 94,60 90,28', { free: true }).go('r', '38,30 45,56 40,84 16,86 6,60 10,28', { free: true }); } },
    lesson: {
      by: 'active',
      steps: [
        [1, 'Take your partner’s near hand and walk between the other two.', 'Step apart a little to make a gap.'],
        [4, 'Let go and turn away from your partner, round behind the one on your side.', 'Step in a little, out of their way.'],
        [6, 'Walk back up the outside to your place.', 'Stay facing in.'],
      ],
      end: 'Everyone where they began.',
      tip: 'Leave a moment for the turn at the far end, and don’t cut the corner.',
    },
    pet: 'leadAway',
  });
