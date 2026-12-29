  // Cast across (English, from the tutorial's animation): the leaders (robins by default), holding inside hands,
  // lead across between the two dancers opposite, part, and cast back round the outside of those dancers to home.
  figure('castAcross', {
    name: 'Cast across',
    about: 'English: the leaders (usually the robins), holding inside hands, lead across between the two dancers opposite, part, and cast back round the outside of them to their own places.',

    group: 'four',
    path(dancers, move, around) {
      const keys = around.keys, lead = move.who === 'larks' ? 'L' : 'R', out = dancers.map(d => () => d);
      const leaders = [0, 1, 2, 3].filter(i => keys[i][0] === lead);
      // The two leaders start side by side on one side of the set (an English proper set); otherwise nobody moves.
      if (leaders.length !== 2 || Math.sign(dancers[leaders[0]].x - around.cx) !== Math.sign(dancers[leaders[1]].x - around.cx)) return out;
      const ym = (dancers[leaders[0]].y + dancers[leaders[1]].y) / 2, sL = Math.sign(dancers[leaders[0]].x + dancers[leaders[1]].x - 2 * around.cx) || 1;
      for (const i of leaders) {
        const d = dancers[i], w = Math.max(0.4, Math.abs(d.x - around.cx)), hy = Math.max(0.3, Math.abs(d.y - ym)), sy = Math.sign(d.y - ym) || 1;
        const at = (t, v) => ({ x: around.cx + sL * t * w, y: ym + sy * v * hy });   // t: 1 own side, -1 far side; v: 1 own end
        // Hands joined, a shoulder-width apart, between the two opposite; the loop back stays inside their own hands-four.
        const path = spline([at(1, 1), at(0.5, 0.45), at(-1, 0.4), at(-1.7, 0.55), at(-1.6, 1.4), at(-0.5, 1.5), at(0.7, 1.3), at(1, 1)]);
        out[i] = u => { const s = trap(u, 0.15), p = path(s); return { ...p, a: settle(d.a, heading(path, s), u, 0.1) }; };
      }
      // The two they lead between step apart a little to let them through, then in toward each other to let them
      // cast round behind.
      for (const j of [0, 1, 2, 3].filter(j => keys[j][0] !== lead && Math.sign(dancers[j].x - around.cx) !== sL)) {
        const d = dancers[j], sy = Math.sign(d.y - ym) || 1;
        out[j] = u => ({ ...d, y: d.y + sy * (0.12 * bump(clamp01((u - 0.1) / 0.4)) - 0.22 * bump(clamp01((u - 0.45) / 0.45))) });
      }
      return out;
    },
    hands: (dancers, move, around) => { const lead = move.who === 'larks' ? 'L' : 'R', two = dancers.map((d, i) => i).filter(i => roleAt(around, i) === lead);
      return two.length === 2 ? [hold(two[0], 'near', two[1], 'near', 0.08, 0.4)] : []; },

    beats: 8,
    difficulty: 0.5,

    choices: { who: ['robins', 'larks'] },
    usual: { who: 'robins' },
    editor: { family: 3, say: '{who} lead between and cast across', recognize: /cast across|lead (between|through) .*cast/, english: true },
    picture: { words: 'between them, round and home',
      draw(g, { PIC }) { g.at('r', 87, 34, 180, PIC.four).at('r', 87, 66, 180, PIC.four).at('l', 36, 27, 0, PIC.four).at('l', 36, 73, 0, PIC.four).go('r', '70,40 44,44 16,40 14,14 40,8 74,12').go('r', '70,60 44,56 16,60 14,86 40,92 74,88'); } },
    lesson: {
      by: 'active',
      steps: [
        [1, 'Take inside hands and lead across, between the two opposite.', 'Stand still, a little apart, so there’s room to go between you.'],
        [4, 'Let go, and each cast around the outside of one of them.', 'Feel important: someone is walking around you.'],
        [7, 'Come back across to your own place.', 'Close up again.'],
      ],
      end: 'Everyone back where they began.',
      tip: 'Go through together, part, and meet again at home.',
    },
  });
