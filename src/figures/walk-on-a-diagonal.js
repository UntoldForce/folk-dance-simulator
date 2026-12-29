  // Walk forward on the right (left) diagonal (Gaye's Groove): from a wave of four across the set, let go and walk
  // forward and a little to that side, passing the dancer beside you: half a hands-four along the set and one place
  // across, into a new wave with the dancers coming the other way. Everyone still faces the same way.
  figure('walkDiagonal', {
    name: 'Walk forward on a diagonal',
    about: 'From a wave, let go and walk forward on the named diagonal into a new wave with the next neighbors.',

    group: 'four',
    keepsFacing: true,
    path(dancers, move, around) {
      const dir = move.side === 'L' ? -1 : 1, go = around.p.neighborGap, over = 0.7;
      return dancers.map(d => {
        const F = d.a == null ? 0 : d.a, e = { x: d.x + Math.cos(F) * go + Math.sin(F) * dir * over, y: d.y + Math.sin(F) * go - Math.cos(F) * dir * over };
        return u => { const s = mj(u); return { x: lerp(d.x, e.x, s), y: lerp(d.y, e.y, s), a: settle(d.a, F, u, 0.15) }; };
      });
    },

    difficulty: 0.4,

    choices: { side: 'way' },
    usual: { side: 'R' },
    editor: { family: 9, say: 'Walk forward on {side} diagonal; form wave of four with N2', recognize: /walk forward on (the )?(right|left) diagonal/,
      setup: '(4) Form a wave of four (NR, WL)', beats: 4 },
    picture: { words: 'slant forward to a new wave', side: 'R', mirror: 'x',
      draw(g, { wave4 }) { wave4(g, 50, 'lrrl', 0.6).go('l', '16,31 28,15').go('r', '71,31 83,15').go('l', '84,69 72,85').go('r', '29,69 17,85'); } },
    lesson: {
      steps: [
        [1, 'Let go, and walk forward and a little to the {S}, out of this wave.'],
        [3, 'Join a new wave with the next neighbors.'],
      ],
      end: 'In a wave of four with new neighbors.',
      tip: 'Everyone moves at once, so go straight for the gap.',
    },
  });
