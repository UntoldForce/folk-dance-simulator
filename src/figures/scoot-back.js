  // Scoot back (long waves): those facing out loop right into the place beside them; those facing in walk
  // forward to meet in the middle, allemande right 1/2, and walk on out to the far side, ending facing out.
  figure('scootBack', {
    name: 'Scoot back',
    about: 'In long waves: those facing out loop into the place beside them; those facing in walk to the middle, allemande right half, and walk on out to the far side.',

    group: 'four',
    keepsFacing: true,
    path(dancers, move, around) {
      const isIn = i => Math.cos(dancers[i].a || 0) * (around.cx - dancers[i].x) > 0, ins = [0, 1, 2, 3].filter(isIn), outs = [0, 1, 2, 3].filter(i => !isIn(i));
      const loops = FIGURES.circulate.plan(dancers, move, around), out = dancers.slice().map(d => () => d);
      for (const i of outs) out[i] = loops[i];
      if (ins.length !== 2) return out;
      const ym = (dancers[ins[0]].y + dancers[ins[1]].y) / 2, M = { x: around.cx, y: ym };
      for (const i of ins) {
        const d = dancers[i], sg = Math.sign(d.x - around.cx), meet = { x: around.cx + sg * 0.3, y: ym };
        const dest = dancers[outs.find(k => Math.sign(dancers[k].x - around.cx) === -sg)] || { x: 2 * around.cx - d.x, y: d.y };
        out[i] = u => {
          const a0 = angleTo(M, meet);
          if (u < 0.3) { const s = mj(u / 0.3), walk = settle(d.a, angleTo(d, meet), u / 0.3, 0.2);   // arriving, they turn to face each other
            return { x: lerp(d.x, meet.x, s), y: lerp(d.y, meet.y, s), a: u < 0.22 ? walk : lerpAngle(walk, a0 + Math.PI, mj((u - 0.22) / 0.08)) }; }
          if (u < 0.65) { const th = -Math.PI * mj((u - 0.3) / 0.35), ang = a0 + th;   // allemande right: clockwise
            return { x: M.x + 0.3 * Math.cos(ang), y: M.y + 0.3 * Math.sin(ang), a: ang + Math.PI + 1.0 * mj((u - 0.3) / 0.08) }; }
          const from = { x: M.x + 0.3 * Math.cos(a0 - Math.PI), y: M.y + 0.3 * Math.sin(a0 - Math.PI) }, s = mj((u - 0.65) / 0.35), head = angleTo(from, dest);
          return { x: lerp(from.x, dest.x, s), y: lerp(from.y, dest.y, s), a: lerpAngle(a0 + 1.0, head, mj((u - 0.65) / 0.1)) };
        };
      }
      return out;
    },
    // (The two in the middle turn by the right, as in any allemande; then everyone's hands for the new waves.)
    hands: (dancers, move, around) => { const ins = [0, 1, 2, 3].filter(i => Math.cos(dancers[i].a || 0) * (around.cx - dancers[i].x) > 0), wave = waveHolds('scootBack', 0.9)(dancers, move, around);
      return ins.length === 2 ? [{ ...hold(ins[0], 'R', ins[1], 'R', 0.26, 0.68), high: true }, ...wave] : wave; },
    handsUp: 1.2,

    beats: 6,
    difficulty: 0.8,

    editor: { family: 9, say: 'Scoot back', recognize: /scoot back/, setup: '(4) Form long waves (NR, robins face in)', beats: 8 },
    picture: { words: 'half turn in the middle and back',
      draw(g, { both2, ring }) { g.hands(38, 50, 62, 50).at('r', 36, 50, -90, 0.6).at('r', 64, 50, 90, 0.6).at('l', 89, 14, 90, 0.6).at('l', 11, 86, -90, 0.6); both2(g, ['r', 'r'], ring(50, 50, 28, 215, 322)); both2(g, ['l', 'l'], '89,34 89,76'); } },
    lesson: {
      steps: [
        [1, 'If you face in, walk to the middle and turn by the right with the one coming toward you. If you face out, turn back into the place beside you.'],
        [5, 'Come back out to the side.'],
        [7, 'Take hands in the long wave again.'],
      ],
      end: 'Back at the side, traded with the one beside you.',
      tip: 'The ones who go in do most of the walking: be quick to the middle.',
    },
  });
