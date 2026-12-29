  // Set: facing each other, step right then left in place.
  figure('set', {
    name: 'Set',
    about: 'Step right, then left, in place, facing someone.',

    group: 'pair',
    path([p, q], move, around) {
      return [[p, q], [q, p]].map(([d, o]) => {
        const face = angleTo(d, o), rx = Math.sin(face), ry = -Math.cos(face);
        // ("Set forward", or advancing: a little nearer with each step, to be followed by turning single back to place.)
        const go = move.advance ? Math.min(0.35, Math.max(0, dist(d, o) / 2 - 0.25)) : 0;
        return u => { const s = around.p.balanceStep * (u < 0.5 ? bump(u * 2) : -bump(u * 2 - 1)), f = go * (mj(u * 2) + mj(u * 2 - 1)) / 2;
          return { x: d.x + rx * s + f * Math.cos(face), y: d.y + ry * s + f * Math.sin(face), a: settle(d.a, face, u, 0.25) }; };
      });
    },
    how: 'Set: a small step to the right and close, then a step to the left and close (a pas de basque in English dance).',

    difficulty: 0.05,

    choices: { who: 'anyPair' },
    usual: { who: 'partners' },
    editor: { family: 3, say: 'Set to {who_l}', recognize: /^set\b|\bset to\b/, beats: 4 },
    picture: { words: 'step right, step left',
      draw(g, { pairOf, PIC }, m) { const [a, b] = pairOf(m); g.go(b, '40,24 40,76', { both: true }).go(a, '60,24 60,76', { both: true }).at(b, 13, 50, 0, PIC.few).at(a, 87, 50, 180, PIC.few); } },
    lesson: {
      steps: [
        [1, 'Facing {them}, spring gently to the right, and step on the left and the right in place.'],
        [3, 'The same to the left.'],
      ],
      end: 'Just where you began.',
      tip: 'Right-left-right, left-right-left: small and light, up as much as sideways.',
    },
    pet: ['Right, left, right. Left, right, left. Twinkle toes!', 'It’s how feet say hello.'],
  });
