  // Circulate (long waves): those facing in walk straight across the set and stay facing out; those facing out loop
  // into the place of the dancer beside them (round the outside, so right in a right-handed wave) and face in.
  figure('circulate', {
    name: 'Circulate',
    about: 'In long waves: those facing in walk straight across the set and stay facing out; those facing out loop into the place of the dancer beside them and face in.',

    group: 'four',
    keepsFacing: true,
    path(dancers, move, around) {
      return dancers.map((d, i) => {
        const F = d.a == null ? 0 : d.a, inward = Math.cos(F) * (around.cx - d.x) > 0;
        if (inward) { const e = { x: 2 * around.cx - d.x, y: d.y };
          return u => { const s = mj(u); return { x: lerp(d.x, e.x, s), y: lerp(d.y, e.y, s), a: settle(d.a, F, u, 0.15) }; }; }
        const j = dancers.map((q, k) => k).filter(k => k !== i && Math.sign(dancers[k].x - around.cx) === Math.sign(d.x - around.cx)).sort((a, b) => dist(dancers[a], d) - dist(dancers[b], d))[0];
        if (j == null) return () => d;
        // A loop forward (out of the set) and round into the place beside them; "loop left" goes the other way round.
        // (The turn is the way round that starts them walking forward, out of the set.)
        const e = dancers[j], m = mid(d, e), r = dist(d, e) / 2, a0 = angleTo(m, d), turn = Math.sin(F - a0) >= 0 ? 1 : -1;
        return u => { const s = mj(u), ang = a0 + turn * Math.PI * s, rr = r * (1 + 0.5 * Math.sin(Math.PI * s));
          return { x: m.x + rr * Math.cos(ang), y: m.y + rr * Math.sin(ang), a: settle(d.a, F + turn * Math.PI * s, u, 0.05) }; };
      });
    },
    hands: waveHolds('circulate', 0.85),
    how: 'Each walks forward one place around the box or wave, keeping the hand hold where there is one.',

    beats: 4,
    difficulty: 0.75,

    editor: { family: 9, say: 'Circulate', recognize: /\bcirculate\b/, setup: '(4) Form long waves (NR, robins face in)' },
    picture: { words: 'everyone moves on one place',
      draw(g, { both2, PIC }) { g.at('r', 15, 15, 0, PIC.few).at('l', 85, 15, 90, PIC.few).at('r', 85, 85, 180, PIC.few).at('l', 15, 85, -90, PIC.few); both2(g, ['r', 'r'], '36,15 72,15'); both2(g, ['l', 'l'], '85,36 85,72'); } },
    lesson: {
      steps: [
        [1, 'Let go. If you face in, walk straight to the other side. If you face out, loop around to your right into the place beside you.'],
        [4, 'Take hands again in the long waves.'],
      ],
      end: 'One place on around your four.',
      tip: 'Follow the one in front of you as if you were a train on a track.',
    },
    pet: ['Move along to the next spot, please. Ding!'],
  });
