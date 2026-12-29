  // Rip and snort: hands joined all round, the leading couple (couple 1 unless named) go down the middle and under an
  // arch made by the couple opposite, let go of each other, and go round the outside to home, the lark to the left and the
  // robin to the right, each drawing the line behind them through the arch. The couple who made the arch turn under it.
  figure('ripSnort', {
    name: 'Rip and snort',
    about: 'In a square, everyone joins hands. One couple leads down the middle and under an arch made by the couple opposite, pulling the line after them. Then they let go of each other: the lark goes left, the robin right, and each draws half the line round the outside until everyone is home. The arching couple turn under their own arms to finish. Name another couple to have them lead: “Couple 3 rip and snort”.',

    group: 'four',
    square: true,
    everyone: true,
    path(dancers, move, around) {
      if (!around.sq) return snortOfFour(dancers, move, around);
      const R = around.sq.R, th = slotAngle(move.couple || 1) - Math.PI / 2, T = 16, out = dancers.map(d => () => ({ ...d }));
      // Places as if the leading couple were couple 1, at the top facing down; `s` is 1 on the lark's side (their left).
      const at = (t, x, y) => [t / T, ...turned({ x, y }, th)], who = (role, k) => around.keys.indexOf(role + ((((move.couple || 1) - 1 + k) % 4) + 1));
      const chain = [[['L', 0], ['R', 3], ['L', 3]], [['R', 0], ['L', 1], ['R', 1]]];
      const track = [
        s => [at(1.6, 0.21 * s, R - 0.6), at(4.4, 0.21 * s, 0.5 - R), at(5.6, 0.24 * s, -R - 0.25), at(7.1, 0.95 * s, -R - 0.5), at(9, 1.8 * s, 0.1 - R), at(11.2, 2.2 * s, 0), at(13.4, 1.5 * s, R - 0.15), at(15.2, 0.5 * s, R)],
        s => [at(2.6, 0.95 * s, 0.75), at(4.2, 0.26 * s, 0.1), at(5.7, 0.21 * s, 0.5 - R), at(6.9, 0.24 * s, -R - 0.25), at(8.4, 0.95 * s, -R - 0.5), at(10.2, 1.85 * s, 0.15 - R), at(12, 2.0 * s, -0.35), at(14, R * s, 0.5)],
        s => [at(3.2, 1.3 * s, -0.05), at(5.2, 0.5 * s, -0.25), at(7, 0.21 * s, 0.5 - R), at(8.2, 0.24 * s, -R - 0.25), at(9.7, 0.95 * s, -R - 0.5), at(11.5, 1.75 * s, 0.25 - R), at(13.2, R * s, -0.5)],
      ];
      chain.forEach((line, n) => line.forEach(([role, k], j) => { const i = who(role, k); if (i >= 0) out[i] = route(dancers[i], track[j](n ? -1 : 1), { end: faceMiddle }); }));
      for (const [role, s] of [['R', 1], ['L', -1]]) {
        const i = who(role, 2), d = dancers[i]; if (i < 0) continue;
        const go = route(d, [at(2.5, 0.68 * s, -R), at(10, 0.68 * s, -R), at(13, 0.5 * s, -R)], { end: faceMiddle });
        out[i] = u => ({ ...go(u), a: th + Math.PI / 2 + s * TAU * mj((u * T - 9.6) / 3.8) });
        const f = out[i]; out[i] = u => { const p = f(u); return { ...p, a: settle(d.a, p.a, u, 0.1) }; };
      }
      return out;
    },
    hands: (dancers, move, around) => { if (!around.sq) { const [d, a] = snorters(dancers, move, around), n = (i, j, u0 = 0, u1 = 1) => hold(i, 'near', j, 'near', u0, u1); return d.length < 2 || a.length < 2 ? [] : [n(d[0], d[1], 0, 0.3), n(d[0], a[0]), n(d[1], a[1]), n(a[0], a[1])]; }
      const i = (role, k) => around.keys.indexOf(role + ((((move.couple || 1) - 1 + k) % 4) + 1)), near = (a, b, u0 = 0, u1 = 1) => hold(a, 'near', b, 'near', u0, u1);
      const [L0, R0, L1, R1, L2, R2, L3, R3] = [0, 1, 2, 3].flatMap(k => [i('L', k), i('R', k)]);
      return [near(L0, R0, 0, 0.37), near(R0, L1, 0, 0.94), near(L1, R1, 0, 0.94), near(R1, L2, 0, 0.94), near(L2, R2, 0, 0.94), near(R2, L3, 0, 0.94), near(L3, R3, 0, 0.94), near(R3, L0, 0, 0.94)]; },
    handsUp: 'overhead',
    how: 'Hands joined all round and held low; the couple opposite hold theirs up in an arch. Only the leading couple let go, and only of each other. A walking step.',

    beats: move => (move.four ? 8 : 16),
    difficulty: 0.6,

    editor: { family: 8, say: 'Rip and snort', recognize: /snort/, square: 'Square' },
    picture: { words: 'under the arch, and round the outside',
      draw(g, { PIC }) { g.arch(26, 72, 74, 72, 14).at('l', 26, 72, -90, 0.6).at('r', 74, 72, -90, 0.6).at('r', 38, 12, 90, PIC.four).at('l', 62, 12, 90, PIC.four).go('l', '61,28 56,52 57,76 70,92 86,84 89,58 88,30', { free: true }).go('r', '39,28 44,52 43,76 30,92 14,84 11,58 12,30', { free: true }); } },
    lesson: {
      by: 'active',
      who: 'ones',
      steps: [
        [1, 'Hands joined all round. Lead your partner, and the whole ring, down the middle.', 'Hands joined all round. If you’re opposite, lift your joined hands into an arch; if you’re at the side, let yourself be led.'],
        [5, 'Go under the arch, then let go of each other: only each other.', 'Come along under the arch behind the couple in front. Opposite: keep that arch up!'],
        [8, 'Lark to the left, robin to the right, round the outside, pulling your line behind you.', 'Follow round the outside, keeping hold of the hands you have. Opposite: turn under your own arms once everyone’s through.'],
        [13, 'Lead your line home and join hands with your partner again.', 'Spread out into the ring at home.'],
      ],
      end: 'Everyone at home in a ring, hands joined.',
      tip: 'Loose hands and small steps. If your arm is stretching, the one in front is going too fast.',
    },
    pet: ['RIP! And SNORT! Best name. Best move. I will not be taking questions.', 'Under the arch, quick, before they put it down!', 'Hang on, everybody! It’s a train made of friends.'],
  });
