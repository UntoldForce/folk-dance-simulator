  // Box circulate (as ContraDB's dances use it): in the hands-four, the named dancers (robins unless said) cross
  // straight over the set, passing by the right, and turn to face in; the others loop to their right, out round
  // the place beside them, into the place the crosser on their side has just left, ending facing in.
  figure('boxCirculate', {
    name: 'Box circulate',
    about: 'In the hands-four, the named dancers (robins unless said) cross straight over the set, passing right shoulders, and turn to face in; the others loop to their right round the outside into the place the crosser on their side has just left. Usually after a balance ("balance & box circulate").',

    group: 'four',
    path(dancers, move, around) {
      const crosser = move.who === 'larks' ? 'L' : 'R', keys = around.keys;
      // (From long waves, the others facing out (Rory S'More): the crossers walk on and stay facing out on the far side,
      // the others loop in to face in, and it is long waves again. From lines facing across, the crossers turn to face in.)
      const out = (d, side) => d.a != null && Math.cos(d.a) * side > 0.5;
      const fromWaves = dancers.some((d, i) => keys[i][0] !== crosser && out(d, Math.sign(d.x - around.cx) || 1));
      return dancers.map((d, i) => {
        const side = Math.sign(d.x - around.cx) || 1, faceIn = side > 0 ? Math.PI : 0;
        if (keys[i][0] === crosser) {
          const e = { x: 2 * around.cx - d.x, y: d.y };
          return u => { const s = mj(u), off = -side * around.p.passOffset * Math.sin(Math.PI * s);
            return { x: lerp(d.x, e.x, s), y: d.y + off, a: settle(d.a, faceIn, u, 0.1) + (fromWaves ? 0 : Math.PI * mj((u - 0.7) / 0.3)) }; };
        }
        const j = dancers.findIndex((q, k) => k !== i && Math.sign(q.x - around.cx) === side);
        if (j < 0) return () => ({ ...d });
        const e = dancers[j], m = mid(d, e), r = dist(d, e) / 2, a0 = angleTo(m, d), out = side > 0 ? 0 : Math.PI;
        // Round the outside: the half circle whose middle is away from the set.
        const sweep = Math.cos(a0 + Math.PI / 2 - out) > 0 ? Math.PI : -Math.PI;
        return u => { const s = mj(u), ang = a0 + sweep * s, p = { x: m.x + r * Math.cos(ang), y: m.y + r * Math.sin(ang) };
          const walk = ang + Math.sign(sweep) * Math.PI / 2;
          return { ...p, a: u < 0.75 ? settle(d.a, walk, u, 0.15) : lerpAngle(walk, faceIn + (sweep > 0 ? 0 : 0), mj((u - 0.75) / 0.25)) }; };
      });
    },
    leadIn: '(8) Neighbor swing',

    beats: 4,
    difficulty: 0.75,

    choices: { who: ['robins', 'larks'] },
    usual: { who: 'robins' },
    editor: { family: 4, say: m => `Box circulate, ${(m.who === 'larks' ? 'larks' : 'robins')} cross`, recognize: /box circulate/ },
    picture: { words: 'everyone moves on one place',
      draw(g, { both2, PIC }) { g.at('l', 15, 15, 90, PIC.few).at('r', 85, 15, 180, PIC.few).at('l', 85, 85, -90, PIC.few).at('r', 15, 85, 0, PIC.few); both2(g, ['r', 'r'], '64,15 28,15'); both2(g, ['l', 'l'], '15,36 15,72'); } },
    lesson: {
      by: 'active',
      steps: [
        [1, 'Walk straight across the set to the other side.', 'Walk around into the place beside you, that the other one is leaving.'],
        [4, 'Face the way the next one needs.', 'Face the way the next one needs.'],
      ],
      end: 'One place on around the box.',
      tip: 'One role crosses while the other loops. In the next one, you trade jobs.',
    },
  });
