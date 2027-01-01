  // Petronella turn: from a ring, everyone moves one place to their right (counter-clockwise around the ring)
  // while spinning clockwise three-quarters, so they face in again.
  figure('petronella', {
    name: 'Petronella',
    about: 'From a ring, drop hands and move one place to your right, spinning clockwise, ending facing in again. Often finished with a clap.',

    group: 'four',
    path(dancers, move, around) {
      const c = centroid(dancers);
      return dancers.map(d => {
        const a0 = angleTo(c, d), r = dist(c, d), f0 = a0 + Math.PI;
        // ("And halfway more": on past the next place, to halfway to the one after. The spin is that much less, to face in again.)
        const dir = move.left ? -1 : 1, far = (Math.PI / 2) * (1 + (move.more || 0));
        return u => { const s = mj(u), ang = a0 + dir * far * s;
          return { x: c.x + r * Math.cos(ang), y: c.y + r * Math.sin(ang), a: settle(d.a, f0, u, 0.15) - dir * (TAU - far) * mj((u - 0.1) / 0.9) }; };
      });
    },
    hands: 'none',
    handsUp: 'overhead',
    leadIn: '(4) Balance the ring',
    how: 'From a ring, let go and each spin clockwise (to your right) 1¼ times as you move one place counterclockwise around the ring; clap twice as you finish.',

    beats: 4,
    difficulty: 0.25,

    editor: { family: 4, say: 'Petronella turn', recognize: /petronella/ },
    picture: { words: 'one place right, spinning',
      draw(g, { ring }) { [['l', 50, 13, 90], ['r', 87, 50, 180], ['l', 50, 87, -90], ['r', 13, 50, 0]].forEach(([k, x, y, a], i) => g.go(k, ring(50, 50, 38, -114 + 90 * i, -147 + 90 * i)).at(k, x, y, a, 0.8)); } },
    lesson: {
      steps: [
        [1, 'From a ring, let go, and spin to your right (clockwise) as you move one place to your right.'],
        [3, 'Arrive in the place that was on your right, facing in.'],
        [4, 'Clap twice, quickly, if you feel like it.'],
      ],
      end: 'One place around the ring (counter-clockwise), facing in.',
      tip: 'Go where your right-hand neighbor was, and look into the ring on the way out and on the way in.',
    },
    pet: ['Balance, spin, CLAP CLAP! You’re all clapping, right?', 'I turned to my right and now I live over here.', 'It’s named after a dance. I’m named after a snack.', 'CLAP CLAP! Sorry. It’s a reflex.', 'Everybody moves up one. Like at the doctor’s, but fun.'],
  });
