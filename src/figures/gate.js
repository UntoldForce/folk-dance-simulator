  // Gate. In an English (proper) set, as in the tutorial's animation, neighbours on a side turn a full circle by
  // default, the two sides mirror images: the dancers being gated (the ones, unless "1s gate the 2s") walk
  // forward into the middle while the gaters back up. Elsewhere, half a turn counter-clockwise by default.
  figure('gate', {
    name: 'Gate',
    about: 'Side by side, holding near hands, pivot around the middle: one walks forward, the other backs up. In English dances ("the 2s gate the 1s") neighbours on each side turn a full circle, mirror images, the ones walking forward into the middle and the twos backing up.',

    group: 'pair',
    path(dancers, move, around) {
      // Contra (Ryan): a hinge. The pair turn round the middle of their joined hands, the one being gated walking
      // forward and the gater backing up, until they face the way the call says (into the set unless it says up or
      // down). Ending facing up or down, the hands-four is a line of four across the set.
      if (!around.english && around.keys && !move.side && move.turns == null) {
        const keys = around.keys, gated = keys.findIndex(k => k && (/[12]/.test(move.gaters) ? k[1] !== move.gaters : k[0] !== move.gaters));
        if (gated >= 0) {
          const c = mid(dancers[0], dancers[1]), F0 = move.from != null ? move.from : facingOf(dancers[0], dancers[1], around), right = { x: Math.sin(F0), y: -Math.cos(F0) };
          const dir = (dancers[gated].x - c.x) * right.x + (dancers[gated].y - c.y) * right.y > 0 ? 1 : -1;   // gated on the right: counter-clockwise
          const T = move.face === 'down' ? -Math.PI / 2 : move.face === 'up' ? Math.PI / 2 : (c.x > around.cx ? Math.PI : 0);
          let th = dir > 0 ? ((T - F0) % TAU + TAU) % TAU : -(((F0 - T) % TAU + TAU) % TAU);
          if (Math.abs(th) < 0.05) th = dir * TAU;
          const line = move.face === 'up' || move.face === 'down', c1 = line ? { x: around.cx + (c.x > around.cx ? 0.7 : -0.7), y: c.y } : c;
          // (Ending one above the other on a side, facing in, as from a line of four facing up, they open out to a
          // place apart, as neighbors stand, rather than staying hip to hip.)
          const along = !line && Math.abs(Math.sin(angleTo(c, dancers[0]) + th)) > 0.9, rA = around.p.neighborGap / 2;
          return dancers.map(d => { const a0 = angleTo(c, d), r0 = dist(c, d), r1 = line ? 0.35 : r0;
            return u => { const s = trap(u, 0.25), ang = a0 + th * s, rt = tuckR(lerp(r0, r1, mj(u)), th * s, around.p), r = along ? lerp(rt, rA, mj(clamp01((u - 0.7) / 0.3))) : rt, m = { x: lerp(c.x, c1.x, mj(u)), y: lerp(c.y, c1.y, mj(u)) };
              return { x: m.x + r * Math.cos(ang), y: m.y + r * Math.sin(ang), a: settle(d.a, F0, u, 0.15) + th * s }; }; });
        }
      }
      const turns = move.turns != null ? move.turns : around.english ? 1 : 0.5;
      let dir = move.side ? (move.side === 'L' ? 1 : -1) : 1;
      if (!move.side && around.english && around.keys) {
        const g = around.keys.findIndex(k => k && k[1] !== (move.gaters || '2')), m = mid(dancers[0], dancers[1]);
        if (g >= 0) { const v = { x: dancers[g].x - m.x, y: dancers[g].y - m.y }; dir = -v.y * (around.cx - m.x) >= 0 ? 1 : -1; }   // the gated one moves toward the middle
      }
      return pivotPair(dancers, around, dir * turns * TAU);
    },
    hands: () => [hold(0, 'near', 1, 'near')],
    leadIn: 'pair',
    how: 'Near hands joined: one stays as the hinge, backing round, while the other walks forward around, turning the pair like a gate.',

    beats: { onceRound: 8 },
    difficulty: 0.3,

    choices: { who: ['partners', 'neighbors'], side: 'rot', amount: 'turns' },
    usual: { who: 'neighbors', side: 'L', amount: 0.5 },
    editor: { family: 5, say: '{who} gate {side} {amount}', recognize: /\bgate\b/ },
    picture: { words: 'swing round like a gate', side: 'L', mirror: 'x',
      draw(g, { pairOf, ring }, m) { const [a, b] = pairOf(m); g.hands(56, 52, 56, 16).at(b, 56, 52, 180).at(a, 56, 15, 180).go(a, ring(56, 52, 37, -118, -250)); } },
    lesson: {
      steps: [
        [1, 'Join near hands with {them}, side by side.'],
        [2, 'One of you walks forward and the other backs up, turning {T} together.'],
        [4, 'Finish facing the way called.'],
      ],
      end: 'Turned as a pair, as far as called.',
      tip: 'The one on the hinge takes tiny steps.',
    },
    pet: ['Creeeak. That’s the sound a gate makes.'],

    versions: {
      'English gate': {
        about: 'Neighbours on each side of the set take near hands and turn a full circle, the two sides mirror images: the ones walk forward into the middle while the twos back up, and everyone ends where they started.',
        choices: null,
        usual: null,
        editor: { family: 5, say: '2s gate the 1s', recognize: /\b(1s|2s|ones|twos) gate/, english: true, setup: 'none', beats: 8 },
        picture: { words: 'one couple swings the other',
          draw(g, { both2, ring, PIC }) { g.hands(50, 54, 50, 16).hands(50, 54, 50, 84).at('l', 50, 50, 180, PIC.few).at('r', 50, 16, 180, PIC.few).at('r', 50, 84, 0, PIC.few); both2(g, ['r', 'r'], ring(50, 50, 37, -118, -225), { free: true }); } },
        lesson: {
          by: 'active',
          who: 'twos',
          steps: [
            [1, 'Take the near hand of the one beside you. You’re the hinge: begin to back up.', 'Take the near hand of the one beside you. You’re the gate: walk forward, in toward the middle.'],
            [3, 'Keep backing around, turning them with you.', 'Walk on around, down the middle and back up the outside.'],
            [7, 'Turn to face in.', 'Come back to your place, and face in.'],
          ],
          end: 'Back where you began.',
          tip: 'The hinge gives; the gate swings.',
        },
      },
    },
  });
