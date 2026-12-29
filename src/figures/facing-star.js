  // Facing star (Ryan): a star where the dancers face each other in pairs, neighbors (or partners). One role walks
  // forward round the star, the other backs up facing them, so the two roles use different hands in the middle
  // (turning clockwise, the forward role's right, the backing role's left), and each holds their free hand with
  // the dancer they face. It goes round like any star; `side` is the way it turns (R clockwise, L counter-clockwise)
  // and `who` the role walking forward.
  figure('facingStar', {
    name: 'Facing star',
    about: 'A star with the dancers facing each other in pairs (neighbors or partners): one role walks forward round the star while the other backs up, facing them. So larks and robins put different hands in the middle (turning clockwise, those walking forward use their right, those backing up their left), and each joins their free hand with the dancer they face. The amount counts places.',

    group: 'four',
    path(dancers, move, around) {
      const { spin, pairs } = facingStarSetup(dancers, move, around), c = centroid(dancers);
      // Round the star like any star, everyone the same distance from the middle; each facing pair draws closer
      // together round the ring (60 degrees apart instead of 90) and they look straight at each other. They spread
      // back out evenly as the star ends.
      const base = ringPlan(dancers, spin * move.turns * TAU, around.p.starRadius, ang => ang + spin * Math.PI / 2, false, true), out = base.slice();
      const close = (Math.PI / 2 - Math.PI / 3) / 2, turn = (q, th) => { const dx = q.x - c.x, dy = q.y - c.y; return { x: c.x + dx * Math.cos(th) - dy * Math.sin(th), y: c.y + dx * Math.sin(th) + dy * Math.cos(th) }; };
      for (const [i, j] of pairs) {
        const at = u => { const w = mj(u / 0.2) - mj((u - 0.8) / 0.2), P = turn(base[i](u), spin * close * w), Q = turn(base[j](u), -spin * close * w); return [P, Q]; };
        out[i] = u => { const [P, Q] = at(u); return { ...P, a: settle(dancers[i].a, angleTo(P, Q), u) }; };
        out[j] = u => { const [P, Q] = at(u); return { ...Q, a: settle(dancers[j].a, angleTo(Q, P), u) }; };
      }
      return out;
    },
    hands: (dancers, move, around) => { const st = facingStarSetup(dancers, move, around);
      return [...dancers.map((d, i) => ({ a: i, ah: st.center(i), center: true, u0: 0.1, u1: 0.9 })), ...st.pairs.map(([i, j]) => hold(i, st.free(i), j, st.free(j), 0.15, 0.85))]; },
    handsUp: 1.18,
    how: 'One hand into the middle, the other joined with the one beside you; walk the star around.',

    beats: { onceRound: 8 },
    difficulty: 0.6,

    choices: { who: ['larks', 'robins'], whoLabel: 'Walks forward', side: 'rot', amount: 'places' },
    usual: { who: 'larks', side: 'R', amount: 0.75 },
    editor: { family: 4,
      say: m => `Facing star ${m.side === 'L' ? 'counterclockwise' : 'clockwise'} ${Math.round(m.amount * 4)} place${Math.round(m.amount * 4) === 1 ? '' : 's'}, ${m.who === 'robins' ? 'robins' : 'larks'} walk forward`,
      recognize: /facing star/, setup: '(8) Neighbor swing', beats: 8 },
    picture: { words: 'a star, some going backward', side: 'R', mirror: 'x',
      draw(g, { roundRing, cross4, PIC }) { cross4(g, 18); [['r', 32, 32, 135], ['l', 68, 32, 45], ['r', 68, 68, -45], ['l', 32, 68, 225]].forEach(q => g.at(...q, PIC.four)); roundRing(g); } },
    lesson: {
      by: 'active',
      steps: [
        [1, 'Put your {S} hand in the middle, and give the other to the one beside you, so that the two of you face each other.', 'Put your {O} hand in the middle, and give the other to the one beside you, so that the two of you face each other.'],
        [2, 'Turn the star {T}: you walk forward.', 'Turn the star {T}: you walk backward.'],
        [7, 'Let go, and turn to face in.'],
      ],
      end: 'Around the four, as far as called.',
      tip: 'Whoever backs up trusts whoever doesn’t.',
    },
    pet: 'star',
  });
