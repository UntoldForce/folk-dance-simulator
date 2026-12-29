  // Balance the wave: each steps forward and back the way they face (direction of a wave balance varies).
  figure('balanceWave', {
    name: 'Balance the wave',
    about: 'In a wave (a wave of four across the set, or long waves on the sides), hands joined with the dancers beside you, balance forward and back.',

    group: 'four',
    anyNumber: true,
    keepsFacing: true,
    path(dancers, move, around) {
      // (Anyone not in the wave, like dancers on the sides of a long wave down the middle, waits where they are.)
      const inWave = new Set(waveNeighbours(dancers.map(d => ({ ...d, a: d.a == null ? 0 : d.a }))).flat()), middle = middleLine(dancers, around.cx, around.p).length > 0;
      return dancers.map((d, i) => { const f = d.a == null ? 0 : d.a;
        if (middle && !inWave.has(i)) return () => ({ ...d });
        return u => { const s = around.p.balanceStep * bump(u); return { x: d.x + s * Math.cos(f), y: d.y + s * Math.sin(f), a: f }; }; });
    },
    hands: dancers => waveNeighbours(dancers).map(([i, j]) => hold(i, 'near', j, 'near')),
    handsUp: 1.24,
    onDiagonal: true,
    how: 'Hands joined palm to palm, fingers up, with the dancers beside you in the wave: step forward on the right foot, then back on the left.',

    beats: 4,
    beatsFrom: 'the simulator',
    difficulty: 0.35,

    editor: { family: 9, say: 'Balance the wave', recognize: /balance (the )?(long |short )?wave|wavy line/, setup: '(4) Form a wave of four (NR, WL)' },
    picture: { words: 'step forward, step back',
      draw(g, { LINE, wave4 }) { wave4(g, 50, 'lrrl', 0.6); LINE.forEach((x, i) => { const d = i % 2 ? 1 : -1; g.go('lrrl'[i], `${x},${50 + d * 20} ${x},${50 + d * 37}`, { free: true }); }); } },
    lesson: {
      steps: [
        [1, 'Holding hands both sides, step forward on the right foot and touch the left beside it.'],
        [3, 'Step back on the left and touch the right beside it.'],
      ],
      end: 'Just where you began.',
      tip: 'Push gently against both hands as you go. Some dances balance right and left instead.',
    },
    pet: 'formWave',
  });
