  // Slide right (left): from a wave, let go and sidestep to your right (left), passing in front of the dancer there,
  // into their place, still facing the same way.
  figure('slideWave', {
    name: 'Slide',
    about: 'From a wave, let go and sidestep to your right (or left), passing in front of the dancer there, into their place, still facing the same way. Often with a spin.',

    group: 'four',
    keepsFacing: true,
    path(dancers, move, around) {
      const dir = move.side === 'L' ? -1 : 1;
      return dancers.map((d, i) => {
        const F = d.a || 0, r = { x: Math.sin(F) * dir, y: -Math.cos(F) * dir };
        const j = dancers.map((q, k) => k).filter(k => k !== i && ((dancers[k].x - d.x) * r.x + (dancers[k].y - d.y) * r.y) > 0.3).sort((a, b) => dist(dancers[a], d) - dist(dancers[b], d))[0];
        // (At the end of the group in a long wave, the next place along is in the next hands-four: a neighbor's
        // distance on, where that hands-four's dancer is sliding from.)
        const e = j != null ? dancers[j] : { x: d.x + r.x * around.p.neighborGap, y: d.y + r.y * around.p.neighborGap };
        if (j == null && Math.abs(r.y) < 0.7) return () => d;
        return u => { const s = mj(u), b = 0.2 * Math.sin(Math.PI * s);
          return { x: lerp(d.x, e.x, s) + Math.cos(F) * b, y: lerp(d.y, e.y, s) + Math.sin(F) * b, a: settle(d.a, F, u, 0.15) }; };
      });
    },
    hands: waveHolds('slideWave', 0.85),

    difficulty: 0.4,

    choices: { side: 'way' },
    usual: { side: 'R' },
    editor: { family: 9, say: 'Slide {side}', recognize: /^slide (right|left)/, setup: '(4) Form a wave of four (NR, WL)', beats: 4 },
    picture: { words: 'slide past the next person', side: 'R', mirror: 'x',
      draw(g, { wave4 }) { wave4(g, 50, 'lrrl', 0.6).go('l', '91,70 79,77 66,71').go('r', '37,70 25,77 11,71').go('l', '9,30 21,23 34,29').go('r', '63,30 75,23 89,29'); } },
    lesson: {
      steps: [
        [1, 'Let go, and slide sideways to the {S} past the one beside you.'],
        [3, 'Take hands again in the wave.'],
      ],
      end: 'One place along the wave.',
      tip: 'Balance first, and use the push from it.',
    },
  });
