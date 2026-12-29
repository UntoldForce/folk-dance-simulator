  // Cross trails: everyone passes the one across the set by the right shoulder, then the one along the set by
  // the left, ending diagonally across the hands-four from where they started, facing in.
  figure('crossTrails', {
    name: 'Cross trails',
    about: 'Everyone passes the one across the set by the right shoulder, then the one along the set by the left, ending diagonally across the hands-four from where they started.',

    group: 'four',
    path(dancers, move, around) {
      const c = centroid(dancers);
      return dancers.map(d => {
        const p1 = { x: 2 * around.cx - d.x, y: d.y }, e = { x: 2 * around.cx - d.x, y: 2 * c.y - d.y }, faceIn = e.x > around.cx ? Math.PI : 0;
        const path = s => ({ x: (1 - s) ** 2 * d.x + 2 * s * (1 - s) * p1.x + s * s * e.x, y: (1 - s) ** 2 * d.y + 2 * s * (1 - s) * p1.y + s * s * e.y });
        return u => { const s = mj(u), p = path(s), h = heading(path, s); return { ...p, a: u < 0.8 ? settle(d.a, h, u, 0.1) : lerpAngle(h, faceIn, mj((u - 0.8) / 0.2)) }; };
      });
    },
    hands: 'none',

    beats: 4,
    difficulty: 0.75,

    editor: { family: 2, say: 'Cross trails', recognize: /cross trails?/ },
    picture: { words: 'pass across, then cross again',
      draw(g, { PIC }) { g.at('l', 87, 20, 180, PIC.few).at('r', 13, 20, 0, PIC.few).go('l', '70,10 50,10 34,34 24,58 20,88').go('r', '36,31 58,37 74,58 80,88', { cut: [[39, 26]] }); } },
    lesson: {
      steps: [
        [1, 'Walk forward past the one across from you, passing right shoulders.'],
        [3, 'Then cross with the one beside you, going behind them.', 'Then cross with the one beside you, going in front of them.'],
        [4, 'Finish in their place.'],
      ],
      end: 'Across the set, and traded with the one beside you.',
      tip: 'Two crossings, one straight after the other: look up as you finish the first.',
    },
  });
