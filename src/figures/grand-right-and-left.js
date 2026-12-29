  // Grand right and left: larks travel counter-clockwise and robins clockwise around the ring, starting
  // with partners by the right and weaving (inside, outside) past each one they meet. Half (the default)
  // meets partners on the far side; all the way brings them home.
  figure('grandRL', {
    name: 'Grand right and left',
    about: 'In a square, face your partner and pull by right, then the next by left, and so on, larks going counter-clockwise and robins clockwise. Half way you meet your partner on the far side; all the way brings you home.',

    group: 'four',
    square: true,
    path(dancers, move, around) {
      // In a hands-four (a contra) it's rights and lefts round the four: half is two changes, all the way four.
      if (!around.sq) return FIGURES.squareThrough.plan(dancers, { ...move, turns: Math.max(1, Math.round((move.turns || 0.5) * 4)) }, around);
      // Larks and robins alternate around the ring, `step` apart; each meets the next one every `step` of travel.
      const R = around.sq.R, n = around.sq.n, w = 0.3, step = Math.PI / n, base = slotAngle(1, n) + step / 2, span = (move.turns || 0.5) * TAU;
      return dancers.map((d, i) => {
        const dir = around.keys[i][0] === 'L' ? 1 : -1, a0 = Math.atan2(d.y, d.x), spot = base + Math.round((a0 - base) / step) * step;
        // Larks pass the first person on the inside, robins on the outside.
        const path = s => { const trav = span * s, ang = spot + dir * trav, r = R - dir * w * Math.sin(n * trav); return { x: r * Math.cos(ang), y: r * Math.sin(ang) }; };
        return u => {
          const s = trap(u, 0.12), p = path(s), k = mj(u / 0.12);
          return { x: lerp(d.x, p.x, k), y: lerp(d.y, p.y, k), a: settle(d.a, heading(path, s), u, 0.12) };
        };
      });
    },
    // Grand right and left: a hand with each person met, right then left, as they pass.
    hands: (dancers, move, around) => {
      if (!around.sq) return HOLDS.squareThrough(dancers, { ...move, turns: Math.max(1, Math.round((move.turns || 0.5) * 4)) }, around);
      const n = around.sq.n, step = Math.PI / n, span = (move.turns || 0.5) * TAU, out = [];
      around.keys.forEach((key, i) => {
        if (key[0] !== 'L') return;
        for (let m = 0; step / 2 + m * step <= span + 1e-9; m++) {
          const s = 0.12 + 0.76 * ((step / 2 + m * step) / span), j = around.keys.indexOf('R' + (((+key.slice(1) - 1 + m) % n) + 1)), h = m % 2 ? 'L' : 'R';
          if (j >= 0) out.push(hold(i, h, j, h, s - 0.05, s + 0.05));
        }
      });
      return out;
    },
    how: 'Face your partner; a right hand to them, pull by; a left hand to the next, pull by; and so on around the ring.',

    beats: { onceRound: 16 },
    difficulty: 0.4,

    choices: { amount: 'half' },
    usual: { amount: 0.5 },
    editor: { family: 8, say: m => m.amount === 1 ? 'Grand right and left all the way' : 'Grand right and left', recognize: /grand right/, square: 'Square' },
    picture: { words: 'pass hand to hand, both ways',
      draw(g, { ring, PIC }) { g.at('r', 50, 9, 0, PIC.four).at('l', 50, 34, 180, PIC.four).go('r', ring(50, 50, 41, -62, 190)).go('l', ring(50, 52, 18, -130, -350)); } },
    lesson: {
      steps: [
        [1, 'Face your partner, take right hands, and pull by.'],
        [3, 'Left hand to the next, and pull by.'],
        [5, 'Right to the next.'],
        [7, 'Left to the next.'],
        [8, 'And there’s your partner again.'],
      ],
      end: 'Half way around the square, meeting your partner.',
      tip: 'Larks go counter-clockwise, robins clockwise, all the way. Never turn back; there’s always another hand.',
    },
    pet: 'squareThrough',

    versions: {
      'Weave the ring': {
        about: 'A grand right and left without hands: larks go counter-clockwise and robins clockwise, passing right shoulders, then left, and so on until you meet your partner on the far side.',
        choices: null,
        usual: null,
        editor: { family: 8, say: 'Weave the ring', recognize: /weave/, square: 'Square', beats: 8 },
        picture: { words: 'in and out, passing by',
          draw(g, { PIC }) { [[50, 12], [12, 50], [50, 88]].forEach(([x, y]) => g.at('r', x, y, null, 0.6, { faint: true })); g.at('l', 88, 42, -90, PIC.four).go('l', '84,24 64,28 50,30 34,24 20,8 4,24 14,30 30,42 30,58 14,72 6,84 22,94 34,76 50,70 66,76', { free: true }); } },
        lesson: {
          steps: [
            [1, 'Face your partner, and pass right shoulders.'],
            [3, 'Pass the next one by the left shoulder.'],
            [5, 'Right shoulder with the next.'],
            [7, 'Left with the next, and look for your partner.'],
          ],
          end: 'Half way around the square, meeting your partner.',
          tip: 'It’s a grand right and left with your hands in your pockets. Say hello to everyone.',
        },
      },
    },
  });
