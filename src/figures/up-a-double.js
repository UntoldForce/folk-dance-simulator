  // Up a double and back: face up the hall (or down), four steps forward and four back.
  figure('upDouble', {
    name: 'Up a double',
    about: 'Holding hands with your partner, face up the hall, take four steps up (or three and a close), then four back to place.',

    group: 'four',
    anyNumber: true,
    path(dancers, move, around) {
      const F = move.dir === 'down' ? -Math.PI / 2 : Math.PI / 2;
      // Back in place, they turn to acknowledge their partner across the set.
      return dancers.map(d => { const across = d.x > around.cx ? Math.PI : 0;
        return u => { const s = 0.8 * bump(u); return { x: d.x + s * Math.cos(F), y: d.y + s * Math.sin(F), a: lerpAngle(settle(d.a, F, u, 0.15), across, mj((u - 0.85) / 0.15)) }; }; });
    },
    hands: (dancers, move, around) => partnerPairs(around).map(([l, r]) => hold(l, 'near', r, 'near')),

    beats: 8,
    difficulty: 0,

    editor: { family: 3, say: 'Up a double and back', recognize: /(up|down) a double/, english: true },
    picture: { words: 'up together, then back',
      draw(g) { g.hands(32, 84, 68, 84).go('l', '32,60 32,14', { both: true }).go('r', '68,60 68,14', { both: true }).at('l', 32, 86, -90).at('r', 68, 86, -90); } },
    lesson: {
      steps: [
        [1, 'Take your partner’s near hand, face the band, and walk up three steps.'],
        [4, 'Close your feet.'],
        [5, 'Walk backward three steps,'],
        [8, 'and close.'],
      ],
      end: 'Back where you began.',
      tip: 'It’s how English dances say hello to the band.',
    },
  });
