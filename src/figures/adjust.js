  // Adjust (Ryan): the named dancers (everyone, larks, robins, ones, or twos) take a little step forward, back, to
  // their left, or to their right, from where they face, and keep facing that way. Everyone else stays put.
  // A step is 0.4 m; "a little" is half that.
  figure('adjust', {
    name: 'Adjust',
    about: 'A small step or two forward, back or to the side, to be in the right place for the next move.',

    group: 'four',
    anyNumber: true,
    keepsFacing: true,
    path(dancers, move, around) {
      const role = move.who === 'larks' ? 'L' : move.who === 'robins' ? 'R' : null, num = move.who === 'ones' ? '1' : move.who === 'twos' ? '2' : null;
      const len = move.onward ? around.p.neighborGap : 0.4 * (move.steps || 0.5), turn = { F: 0, L: Math.PI / 2, B: Math.PI, R: -Math.PI / 2 }[move.go] || 0;
      return dancers.map((d, i) => {
        const key = around.keys[i] || '';
        if ((role && key[0] !== role) || (num && key[1] !== num)) return () => ({ ...d });
        const f = d.a != null ? d.a : d.x > around.cx ? Math.PI : 0, h = f + turn;
        // Back to their side ("larks go back"): straight across to the side of the set they are on, keeping their facing.
        // (In a circle or a square, back out to the ring, along the line from its center.)
        if (move.go === 'H' && around.sq) { const r = Math.hypot(d.x, d.y) || 1, k = around.sq.R / r; return u => ({ x: lerp(d.x, d.x * k, mj(u)), y: lerp(d.y, d.y * k, mj(u)), a: f }); }
        if (move.go === 'H') { const ex = around.cx + (Math.sign(d.x - around.cx) || 1) * around.p.partnerGap / 2; return u => ({ x: lerp(d.x, ex, mj(u)), y: d.y, a: f }); }
        return u => { const s = len * mj(u); return { x: d.x + s * Math.cos(h), y: d.y + s * Math.sin(h), a: f }; };
      });
    },
    how: 'Small steps to your place for the next move.',

    beats: 2,
    difficulty: 0.05,

    choices: { who: ['all', 'larks', 'robins', 'ones', 'twos'], whoButtons: true, direction: true, amount: 'steps' },
    usual: { who: 'robins', direction: 'F', amount: 0.5 },
    editor: { family: 3,
      say: (m, { WHO_LABEL, AMOUNTS }) => `${WHO_LABEL[m.who]} adjust ${AMOUNTS.steps.find(([v]) => v === m.amount)[1].toLowerCase()} ${{ F: 'forward', B: 'back', L: 'to the left', R: 'to the right' }[m.direction]}`,
      recognize: /\badjust\b/ },
    picture: { words: 'a small step into place',
      draw(g, { pairOf }, m) { const [a] = pairOf(m), d = { F: [0, -1], B: [0, 1], L: [-1, 0], R: [1, 0] }[m.direction || 'F'], s = d[1] < 0 ? 2 : -2; g.at(a, 50 - d[0] * 20, 50 - d[1] * 21, -90).go(a, `${50 + d[0] * s},${50 + d[1] * s} ${50 + d[0] * 34},${50 + d[1] * 32}`, { free: true }); } },
    lesson: {
      by: 'active',
      steps: [
        [1, 'Take a small step or two to where the next move needs you.', 'Stand still.'],
      ],
      end: 'Nearly where you were.',
      tip: 'This is a note from the choreographer more than a move.',
    },
  });
