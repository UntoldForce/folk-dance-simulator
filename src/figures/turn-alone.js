  // Turn alone: each dancer turns to face the other way in place, turning toward the middle of the group.
  figure('turnAlone', {
    name: 'Turn alone',
    about: 'Let go of hands if needed and face the other way, each on your own. Shown turning toward the middle of the group.',

    group: 'four',
    anyNumber: true,
    keepsFacing: true,
    path(dancers, move, around) {
      const c = centroid(dancers), only = whoKey(move.who);
      return dancers.map((d, i) => {
        // ("Ones turn alone": only the ones; the others stand.)
        if (only && !only((around.keys || [])[i] || '')) return () => d;
        // ("Loop back over your right shoulder": clockwise; otherwise the way that turns toward the middle first.)
        const f = d.a == null ? (d.x > around.cx ? Math.PI : 0) : d.a, dir = move.side ? (move.side === 'R' ? -1 : 1) : Math.sin(angleTo(d, c) - f) >= 0 ? 1 : -1;
        return u => ({ x: d.x, y: d.y, a: f + dir * Math.PI * mj(u) });
      });
    },
    hands: 'none',
    how: 'Turn around alone, in place, to face the other way.',

    beats: 2,
    difficulty: 0.1,

    editor: { family: 5, say: 'Turn alone', recognize: /turn alone/ },
    picture: { words: 'turn to face the other way',
      draw(g, { ring }) { g.at('o', 50, 58, -90).go('n', ring(50, 58, 27, 170, 372), { free: true }); } },
    lesson: {
      steps: [
        [1, 'Turn around on the spot, toward the one beside you.'],
        [2, 'Face back the way you came.'],
      ],
      end: 'In the same place, facing the other way.',
      tip: 'Turning toward your partner is friendlier than turning away.',
    },
    pet: ['Turn alone. But not lonely! I’m right here.'],
  });
