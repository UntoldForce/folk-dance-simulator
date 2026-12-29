  // Dolphin hey (English, from the tutorial's animation): a hey for three across the set in which the active
  // couple (the ones by default) travel together as one unit, robin leading toward the robins' side and lark
  // leading back: at each end they turn around, so the lead changes. The other couple's robin and lark weave
  // at the ends. Full (16 beats) brings the ends home; half trades them. The pair end in the middle of the line.
  figure('dolphinHey', {
    name: 'Dolphin hey',
    about: 'English: a hey for three across the set in which the active couple travel together as one unit, robin leading toward the robins\' side and lark leading back; at each end they turn around, so the lead changes. The other couple weave at the ends. Starts with the active couple in the middle of a line across.',

    group: 'four',
    path(dancers, move, around) {
      const keys = around.keys, act = move.who === 'twos' ? '2' : '1', idx = [0, 1, 2, 3];
      const W = idx.find(i => keys[i][0] === 'R' && keys[i][1] !== act), M = idx.find(i => keys[i][0] === 'L' && keys[i][1] !== act);
      const tw = idx.find(i => keys[i][0] === 'R' && keys[i][1] === act), tm = idx.find(i => keys[i][0] === 'L' && keys[i][1] === act);
      const out = dancers.map(d => () => d);
      if ([W, M, tw, tm].some(i => i == null)) return out;
      // The track: a figure eight along the line from the other robin's end (-) to the other lark's end (+).
      const c = mid(dancers[W], dancers[M]), L = Math.max(0.6, dist(dancers[W], dancers[M]) / 2), e = { x: (dancers[M].x - dancers[W].x) / (2 * L), y: (dancers[M].y - dancers[W].y) / (2 * L) };
      const A = L / Math.cos(Math.PI / 6), B = 0.42 * (move.side === 'L' ? -1 : 1), f = { x: -e.y, y: e.x };
      const track = t => ({ x: c.x + e.x * A * Math.cos(t) + f.x * B * Math.sin(2 * t), y: c.y + e.y * A * Math.cos(t) + f.y * B * Math.sin(2 * t) });
      const span = (move.turns || 1) * TAU;
      // Who leads the pair: +1 the robin (heading toward the robins' end), -1 the lark; side by side as they turn.
      const lead = t => Math.tanh(3 * Math.sin(t));
      // Which side of the pair each takes: whoever starts nearer that side (so they don't cross to get there).
      const h0 = Math.atan2(track(Math.PI / 2 + 0.01).y - track(Math.PI / 2 - 0.01).y, track(Math.PI / 2 + 0.01).x - track(Math.PI / 2 - 0.01).x);
      const robinRight = (dancers[tw].x - dancers[tm].x) * Math.sin(h0) - (dancers[tw].y - dancers[tm].y) * Math.cos(h0) >= 0 ? 1 : -1;
      const place = (t0, i, k) => s => {
        const t = t0 + span * s;
        if (k == null) return track(t);
        // Side by side a shoulder-width apart, the leader a little ahead; the lead changes as the pair turns at each end.
        const p = track(t), h = Math.atan2(track(t + 0.01).y - track(t - 0.01).y, track(t + 0.01).x - track(t - 0.01).x);
        const side = 0.22 * k * robinRight, ahead = 0.16 * lead(t) * k;
        return { x: p.x + Math.sin(h) * side + Math.cos(h) * ahead, y: p.y - Math.cos(h) * side + Math.sin(h) * ahead };
      };
      const units = [[W, 7 * Math.PI / 6, null], [M, -Math.PI / 6, null], [tw, Math.PI / 2, 1], [tm, Math.PI / 2, -1]];
      for (const [i, t0, k] of units) {
        // The pair face the way the pair is travelling, which turns smoothly round each end.
        // Everyone ends where the track does: the ends back at (or, after half, across from) their places, the pair
        // in the middle of the line, as they started in the tutorial's animation.
        const d = dancers[i], path = place(t0, i, k), unit = place(t0, i, null), end = path(1);
        out[i] = u => {
          const s = trap(u, 0.1);
          let p = path(s);
          if (u < 0.12) { const q = mj(u / 0.12); p = { x: lerp(d.x, p.x, q), y: lerp(d.y, p.y, q) }; }
          if (u > 0.88) { const q = mj((u - 0.88) / 0.12); p = { x: lerp(p.x, end.x, q), y: lerp(p.y, end.y, q) }; }
          return { x: p.x, y: p.y, a: settle(d.a, heading(unit, s), u, 0.1) };
        };
      }
      return out;
    },

    beats: { onceRound: 16 },
    difficulty: 0.9,

    choices: { who: ['ones', 'twos'] },
    usual: { who: 'ones' },
    editor: { family: 7, say: '{who} dolphin hey across the set', recognize: /dolphin hey/, english: true, beats: 16 },
    picture: { words: 'a couple weaves as one',
      draw(g, { PIC }) { g.at('o', 44, 38, null, 0.6).at('o', 73, 60, null, 0.6).hands(8, 30, 24, 16).at('l', 8, 32, 55, PIC.four).at('r', 26, 16, 55, PIC.four).go('n', '22,42 28,64 42,72 58,50 70,28 90,34 94,62 78,84', { free: true }); } },
    lesson: {
      by: 'active',
      steps: [
        [1, 'Go as a pair, one right behind the other, weaving past the first of the others.', 'Weave as if they were one person.'],
        [5, 'At the end of the line, both turn around: the one who was behind now leads.', 'Keep weaving on around the eight.'],
        [9, 'Weave back across, and change the lead again at the other end.', 'Pass them again in the middle.'],
        [15, 'Finish in place.', 'Finish in place.'],
      ],
      end: 'Everyone back where they began.',
      tip: 'It’s a hey for three, where one of the three is two people.',
    },
    pet: 'hey',
  });
