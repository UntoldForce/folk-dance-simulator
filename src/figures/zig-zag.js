  // Zig zag (zig left, zag right; "weave the line"; a veer left then right): a progression. The two couples of the
  // four trade places along the set, each dancer passing the one on their own side of the set: turning to face the
  // way they go, they veer left (right shoulders pass; "zig right" passes left), then right back into their lane,
  // and face in again. Each couple drifts to its left together, so the inner pair across the set pass clear too.
  figure('zigzag', {
    name: 'Zig zag',
    about: 'Two couples trade places along the set: turn to face the way you are going, veer left past the one coming toward you on your side, then right, back into your own line, and face in again. Zig right goes the other way. It takes you on to new neighbors.',

    group: 'four',
    path(dancers, move, around) {
      const side = move.side === 'R' ? -1 : 1, gap = around.p.bodyGap + 0.06;
      return dancers.map((d, i) => {
        const mine = Math.sign(d.x - around.cx) || 1;
        const j = dancers.findIndex((q, k) => k !== i && (Math.sign(q.x - around.cx) || 1) === mine);
        const F = mine > 0 ? Math.PI : 0;
        if (j < 0) return u => ({ ...d, a: settle(d.a, F, u) });
        const e = dancers[j], dy = e.y - d.y, go = dy > 0 ? Math.PI / 2 : -Math.PI / 2;
        // Veering left toward the wall or toward the middle: room to pass the one on your side (gap) and the one
        // across the set veering the other way.
        const lx = Math.cos(go + side * Math.PI / 2), outward = Math.sign(lx) === mine;
        const W = Math.abs(d.x - around.cx) * 2, inner = Math.max(0.05, Math.min(gap / 2, (W - gap) / 2)), amt = outward ? Math.max(gap / 2, gap - inner) : inner;
        return u => { const s = mj(u), b = amt * bump(u);
          const a = u < 0.25 ? settle(d.a, go, u, 0.2) : u < 0.8 ? go : lerpAngle(go, F, mj((u - 0.8) / 0.2));
          return { x: lerp(d.x, e.x, s) + lx * b, y: lerp(d.y, e.y, s), a }; };
      });
    },
    how: 'Step on the diagonal one way, then the other, as called, to a new place.',

    beats: 8,   // (a zig is 4 and a zag is 4)
    beatsFrom: 'the simulator',
    difficulty: 0.45,

    choices: { side: 'way' },
    usual: { side: 'L' },
    editor: { family: 8, say: m => m.side === 'R' ? 'Zig right, zag left' : 'Zig left, zag right', recognize: /\bzig|weave the line/ },
    picture: { words: 'slant past the others, then back into line', side: 'L', mirror: 'x',
      draw(g, { both2, PIC }) { g.at('r', 36, 13, 90, PIC.four).at('l', 60, 13, 90, PIC.four).at('l', 40, 87, -90, PIC.four).at('r', 64, 87, -90, PIC.four); both2(g, ['n', 'n'], '62,30 80,46 80,56 66,70'); } },
    lesson: {
      steps: [
        [1, 'Turn to face the way you’re going along the set, and slant to the {S}, past the one coming toward you on your side: {O} shoulders.'],
        [5, 'Slant back to the {O}, into your own line.'],
        [7, 'Turn to face in again.'],
      ],
      end: 'One place along the set, on your own side, with new neighbors.',
      tip: 'Four beats out and four back. You and your partner weave the same way at the same time, side by side.',
    },
    pet: ['Zig! Zag! Like a very polite slalom.'],
  });
