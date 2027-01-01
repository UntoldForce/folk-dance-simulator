  // Promenade (planned around the square's center, 0, 0, with each dancer's key, L1 to R4): partners side by side, lark on the inside, walk counter-clockwise around the square. They wheel
  // a quarter turn into the promenade at the start and wheel back to face in at the end. "Home" (the default)
  // is the lark's place; an amount goes that far and ends at the nearest place. Each lark promenades with the
  // robin beside him (after a corner swing, the corner), or his partner when two robins are as close.
  figure('promenade', {
    name: 'Promenade',
    about: 'In a square, partners side by side, lark on the inside, walk counter-clockwise around the square to the lark\'s home place, then wheel to face in.',

    group: 'four',
    square: true,
    path(dancers, move, around) {
      // In a contra "promenade" means promenading across the set.
      if (!around.sq) return FIGURES.promenadeAcross.plan(dancers, move, around);
      // (`star`: a star promenade, the larks' left hands in the middle. `outside`: round behind the couples who stay.)
      const R = around.sq.R, Rt = move.star ? 0.78 : move.outside ? R + 0.7 : R, n = around.sq.n, h = around.p.neighborGap / 2, out = [], q = TAU / n, taken = new Set(), pairs = promenadePairs(dancers, around, move.who), s1 = slotAngle(1, n);
      // Couples may stand between places (after a swing, say); they all keep the same spacing, so each is snapped
      // to its place by the same amount, and no two couples end in one place.
      const phis = pairs.map(([i, j]) => { const m = mid(dancers[i], dancers[j]); return Math.atan2(m.y, m.x); });
      const c = Math.atan2(...['sin', 'cos'].map(fn => phis.reduce((t, p) => t + Math[fn]((p - s1) * n), 0))) / n;
      for (const [pi, [i, j]] of pairs.entries()) {
        const key = around.keys[i];
        const L0 = dancers[i], R0 = dancers[j], m0 = mid(L0, R0), phi0 = phis[pi], r0 = Math.hypot(m0.x, m0.y), psi0 = angleTo(L0, R0);
        let travel;
        if (move.turns) travel = s1 + Math.round((phi0 - c - s1) / q) * q + Math.round((c + move.turns * TAU) / q) * q - phi0;
        else { travel = ((slotAngle(+key.slice(1), n) - phi0) % TAU + TAU) % TAU; if (travel < q / 2) travel += TAU; }
        const place = u => {
          const phi = phi0 + travel * trap(u, 0.25), r = lerp(lerp(r0, Rt, mj(u / 0.25)), R, mj((u - 0.78) / 0.22));
          const psi = phi + wrap(psi0 - phi0) * (1 - mj(u / 0.2)) + (Math.PI / 2) * mj((u - 0.8) / 0.2);
          // Side by side in the skating hold, close together, opening out to their places at the end.
          const hh = lerp(h, around.p.coupleTuck, mj(Math.min(u / 0.25, (1 - u) / 0.2, 1)));
          const m = { x: r * Math.cos(phi), y: r * Math.sin(phi) }, o = { x: hh * Math.cos(psi), y: hh * Math.sin(psi) };
          // (Square to the line between them: they face the way they walk, whatever size the ring is.)
          return { L: { x: m.x - o.x, y: m.y - o.y, a: psi + Math.PI / 2 }, R: { x: m.x + o.x, y: m.y + o.y, a: psi + Math.PI / 2 } };
        };
        const p0 = place(0);
        for (const [k, role, d] of [[i, 'L', L0], [j, 'R', R0]]) {
          const fix = { x: d.x - p0[role].x, y: d.y - p0[role].y };
          out[k] = u => { const p = place(u)[role], f = 1 - mj(u / 0.2);
            return { x: p.x + fix.x * f, y: p.y + fix.y * f, a: settle(d.a, p.a, u, 0.15) }; };
        }
      }
      return out;
    },
    // Promenade: the skating hold, right hands and left hands joined.
    hands: (dancers, move, around) => !around.sq ? HOLDS.promenadeAcross(dancers, move, around) : move.star ? promenadePairs(dancers, around, move.who).flatMap(([l, r]) => [{ a: l, ah: 'L', center: true, u0: 0.2, u1: 0.8 }, hold(l, 'R', r, 'back', 0.2, 0.8), hold(r, 'L', l, 'back', 0.2, 0.8)]) : promenadePairs(dancers, around, move.who).flatMap(([l, r]) => [hold(l, 'R', r, 'R', 0.15, 0.85), hold(l, 'L', r, 'L', 0.15, 0.85)]),
    handsCross: true,
    onDiagonal: true,
    how: 'Skaters’ hold: right hands joined, left hands joined, side by side; walk together in the direction called.',

    difficulty: 0.25,
    gathers: 0.55,

    editor: { family: 8, say: 'Promenade home', recognize: /promenade/, square: 'Square', setup: '(8) Grand right and left', beats: 8 },
    picture: { words: 'couples walk round together',
      draw(g, { both2, ring, PIC }) { g.hands(50, 13, 50, 37).hands(50, 63, 50, 87).at('r', 50, 13, 180, PIC.four).at('l', 50, 37, 180, PIC.four).at('l', 50, 63, 0, PIC.four).at('r', 50, 87, 0, PIC.four); both2(g, ['n', 'n'], ring(50, 50, 40, -125, -228)); } },
    lesson: {
      steps: [
        [1, 'Side by side with your partner on your right, take both hands: right in right, left in left, in front of you.', 'Side by side on the lark’s right, take both hands: right in right, left in left, in front of you.'],
        [2, 'Walk around the square together, counter-clockwise. You’re on the inside: small steps.', 'Walk around the square together, counter-clockwise. You’re on the outside: bigger steps.'],
        [7, 'Turn in at your home place.'],
      ],
      end: 'At home, facing in.',
      tip: 'Keep up with the couple in front, and not too close.',
    },
    pet: ['Such an elegant stroll. I’d wear a tiny cape.', 'Off they go, like two very fancy ducks.', 'Two by two! Is there an ark?', 'I could watch you stroll all day. I might.'],

    versions: {
      'Promenade the outside': {
        about: 'In a square, the named couples promenade counter-clockwise round behind the others, half way to the opposite place. It can go three quarters, or all the way home.',
        choices: { who: ['heads', 'sides'] },
        usual: { who: 'heads' },
        editor: { family: 8, say: '{who} promenade halfway around the outside', recognize: /outside|halfway/, square: 'Square', beats: 8 },
        picture: { words: 'couples walk round behind the rest',
          draw(g, { both2, ring }) { g.at('l', 38, 50, 0, 0.6, { faint: true }).at('r', 62, 50, 180, 0.6, { faint: true }).hands(50, 9, 50, 29).hands(50, 71, 50, 91).at('r', 50, 8, 180, 0.6).at('l', 50, 27, 180, 0.6).at('l', 50, 73, 0, 0.6).at('r', 50, 92, 0, 0.6); both2(g, ['n', 'n'], ring(50, 50, 42, -122, -230), { free: true }); } },
        lesson: {
          by: 'active',
          steps: [
            [1, 'Turn to the right with your partner and take hands: right in right, left in left.', 'Take a step in, to let them by behind you.'],
            [2, 'Walk round behind the side couple.', 'Stay in until they’ve passed.'],
            [7, 'Turn in at the place opposite your own.', 'Step back out.'],
          ],
          end: 'The couples walking are in each other’s places.',
          tip: 'It’s further than it looks. Stay close behind the others’ backs.',
        },
      },
      'Half promenade': {
        about: 'English: partners meet in the middle, take hands, and walk round counter-clockwise with the other couple to change places with them.',
        editor: { family: 4, say: 'Partners half promenade', recognize: /half promenade/, english: true, beats: 8 },
        picture: { words: 'couples walk round to change places', like: 'Promenade' },
        lesson: {
          steps: [
            [1, 'Meet your partner in the middle, and take hands: right in right, left in left.'],
            [2, 'Walk forward round to the other couple’s place, lark on the inside.'],
            [7, 'Open out to your own side of the set.'],
          ],
          end: 'The two couples have traded places.',
          tip: 'The robin has the longer way to go: larks, take small steps.',
        },
      },
    },
  });
