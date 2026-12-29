  // Split the ring: the couple go down the middle and between the couple opposite, part, and go round the outside to home, the
  // lark to the left and the robin to the right. Both head couples at once pass right shoulders on the way, in the middle and again
  // outside.
  figure('splitRing', {
    name: 'Split the ring',
    about: 'In a square, one couple goes down the middle and between the couple opposite. They part, lark to the left and robin to the right, and walk round the outside to home.',

    group: 'four',
    square: true,
    everyone: true,
    path(dancers, move, around) {
      const R = around.sq.R, act = around.crew || [1], two = act.length > 1, out = dancers.map(d => () => ({ ...d }));
      around.keys.forEach((key, i) => {
        const k = +key.slice(1), d = dancers[i];
        if (act.includes(k)) {
          const th = slotAngle(k) - Math.PI / 2, s = key[0] === 'L' ? 1 : -1, wide = two && s > 0 ? 0.42 : 0, pass = two ? 0.3 : 0;
          const pts = two ? [[0.2, s * 0.5 - 0.2, 0], [0.4, s * 0.45, 0.35 - R], [0.5, s * (1.1 + wide), -R - 0.05]] : [[0.18, s * 0.24, 0.2], [0.36, s * 0.21, -R], [0.44, s * 0.6, -R - 0.5]];
          out[i] = route(d, [...pts, [0.6, s * (R + 0.35 + wide), -R * 0.6], [0.74, s * (R + 0.7 + wide), 0.1], [0.88, s * (R + 0.1 + wide * 0.6), R * 0.85], [0.98, s * 0.5, R]].map(([u, x, y]) => [u, ...turned({ x, y }, th)]), { end: faceMiddle });
        } else if (!two && k === (act[0] + 1) % 4 + 1) {
          const t = { x: -Math.sin(slotAngle(k)), y: Math.cos(slotAngle(k)) }, o = (d.x * t.x + d.y * t.y) >= 0 ? 1 : -1;
          out[i] = u => { const g = 0.18 * (mj(u / 0.22) - mj((u - 0.45) / 0.25)) * o; return { ...d, x: d.x + t.x * g, y: d.y + t.y * g }; };
        }
      });
      return out;
    },
    hands: 'none',
    how: 'Near hands with your partner until you part; then on your own round the outside.',

    beats: 12,
    difficulty: 0.4,

    editor: { family: 8, say: 'Couple one split the ring', recognize: /split|separate/, square: 'Square' },
    picture: { words: 'between them, and round the outside',
      draw(g, { PIC }) { g.at('l', 24, 72, -90, 0.6, { faint: true }).at('r', 76, 72, -90, 0.6, { faint: true }).at('r', 38, 12, 90, PIC.four).at('l', 62, 12, 90, PIC.four).go('l', '61,28 56,52 57,76 70,92 86,84 89,58 88,30', { free: true }).go('r', '39,28 44,52 43,76 30,92 14,84 11,58 12,30', { free: true }); } },
    lesson: {
      by: 'active',
      who: 'ones',
      steps: [
        [1, 'Take your partner’s near hand and walk across the square.', 'Stand still, unless you’re opposite: then step apart a little to let them through.'],
        [5, 'Go between the couple opposite, and part: lark to the left, robin to the right.', 'Close the gap again behind them.'],
        [7, 'Walk round the outside of the square to home.', 'Watch them go by behind you.'],
      ],
      end: 'The couple is home again.',
      tip: 'It’s a long way round. Keep moving, and you’ll meet your partner just in time.',
    },
    pet: ['Excuse me, coming through! Thank you! Bye!'],
  });
