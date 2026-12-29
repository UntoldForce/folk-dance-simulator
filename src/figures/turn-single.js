  // Turn single: walk forward round a small circle (about 0.4 m across) off to one side, turning all the way
  // round: right turns clockwise, left counter-clockwise (the tutorial's animation). "Up" or "down" starts the
  // turn toward that end of the hall; cloverleaf has everyone turn away from the middle of the set (the top
  // couple up, the bottom couple down), tracing a four-leaf clover.
  figure('turnSingle', {
    name: 'Turn single',
    about: 'Walk forward round a small circle (about the size of a pizza) off to one side, turning all the way round: right turns clockwise, left counter-clockwise. You end where you started.',

    group: 'four',
    anyNumber: true,
    path(dancers, move, around) {
      const c = centroid(dancers);
      return dancers.map(d => {
        const toward = move.cloverleaf ? Math.sign(d.y - c.y) || 1 : move.toward === 'up' ? 1 : move.toward === 'down' ? -1 : 0;
        // Turning up or down the set, the circle is kept small: the next couple may be turning toward them.
        const f = d.a == null ? (d.x > around.cx ? Math.PI : 0) : d.a, r = toward ? 0.13 : 0.2;
        // The circle lies on the side the dancer turns toward (left for counter-clockwise).
        const spin = toward ? (Math.sin(f + Math.PI / 2) * toward > 0 ? 1 : -1) : move.side === 'L' ? 1 : -1;
        const cx = d.x + r * Math.cos(f + spin * Math.PI / 2), cy = d.y + r * Math.sin(f + spin * Math.PI / 2), a0 = f - spin * Math.PI / 2;
        // ("Turn single back to place", after setting forward: out to their own side of the set as they turn.)
        const back = move.back && !around.sq ? around.cx + (Math.sign(d.x - around.cx) || 1) * around.p.partnerGap / 2 - d.x : 0;
        return u => { const th = spin * TAU * mj(u), ang = a0 + th;
          return { x: cx + r * Math.cos(ang) + back * mj(u), y: cy + r * Math.sin(ang), a: f + th }; };
      });
    },
    hands: 'none',
    how: 'Turn around alone, in place, in four small steps.',

    difficulty: 0.1,

    choices: { side: 'way' },
    usual: { side: 'R' },
    editor: { family: 3, say: 'Turn single {side}', recognize: /turn single/, beats: 4 },
    picture: { words: 'turn round on your own', side: 'R', mirror: 'x',
      draw(g, { ring }) { g.at('o', 50, 52, -90).go('n', ring(50, 52, 26, -55, 215), { free: true }); } },
    lesson: {
      steps: [
        [1, 'Walk a small circle of your own, turning to the {S}, in four steps.'],
        [4, 'Finish facing the way you started.'],
      ],
      end: 'Just where you began.',
      tip: 'It’s a tiny walk, not a spin on the spot.',
    },
    pet: ['A tiny circle, just for you.', 'Round yourself, and home. You didn’t go far.'],

    versions: {
      'Turn single cloverleaf': {
        about: 'English: everyone turns single at once, each turning away from the middle of the set (the top couple up, the bottom couple down), so from above the four little circles make a four-leaf clover.',
        choices: null,
        usual: null,
        editor: { family: 3, say: 'Turn single cloverleaf', recognize: /turn single clover/, english: true, beats: 4 },
        picture: { words: 'each turns out in a small loop',
          draw(g, { ring }) { g.at('l', 25, 50, 180, 0.6).at('r', 75, 50, 0, 0.6).go('l', ring(25, 50, 20.5, -40, -300), { free: true }).go('r', ring(75, 50, 20.5, 220, 480), { free: true }); } },
        lesson: {
          steps: [
            [1, 'Turn away from the one beside you,', 'Turn away from the one beside you,'],
            [2, 'and walk a small circle of your own, outward and around,'],
            [4, 'back to your place.'],
          ],
          end: 'Just where you began.',
          tip: 'From above, the four little circles make the leaf.',
        },
      },
    },
  });
