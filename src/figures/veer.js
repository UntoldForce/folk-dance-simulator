  // Veer: as couples, two steps forward and to the named side.
  figure('veer', {
    name: 'Veer',
    about: 'As couples, two steps forward and to the named side.',

    group: 'four',
    path(dancers, move, around) {
      return dancers.map(d => { const f = d.a == null ? (d.x > around.cx ? Math.PI : 0) : d.a, side = move.side === 'L' ? 1 : -1;
        const e = { x: d.x + 0.3 * Math.cos(f) + side * 0.5 * Math.cos(f + Math.PI / 2), y: d.y + 0.3 * Math.sin(f) + side * 0.5 * Math.sin(f + Math.PI / 2) };
        return u => ({ x: lerp(d.x, e.x, mj(u)), y: lerp(d.y, e.y, mj(u)), a: f }); });
    },
    how: 'Step on the diagonal, forward and to the side named.',

    difficulty: 0.4,

    choices: { side: 'way' },
    usual: { side: 'L' },
    editor: { family: 8, say: 'Veer {side}', recognize: /^veer\b/, beats: 2 },
    picture: { words: 'slant past to someone new', side: 'L', mirror: 'y',
      draw(g, { both2, PIC }) { g.at('l', 13, 50, 0, PIC.four).at('r', 13, 72, 0, PIC.four).at('l', 87, 50, 180, PIC.four).at('r', 87, 28, 180, PIC.four); both2(g, ['n', 'n'], '32,53 56,33'); } },
    lesson: {
      steps: [
        [1, 'Walk forward and to the {S}, on a diagonal.'],
      ],
      end: 'A step forward and one to the side.',
      tip: 'Often a pair of them: one way, then the other, weaving past the next couple.',
    },
    pet: ['A little to the left… there. Perfect.'],
  });
