  // Square through: pull by right across, turn to face along and pull by left, and so on, for the number of hands.
  figure('squareThrough', {
    name: 'Square through',
    about: 'Pull by right across, turn a quarter to face along and pull by left, and so on for the number of hands.',

    group: 'four',
    path(dancers, move, around) {
      // (From across a square they walk in to the middle first, and end there facing the couples at the sides.)
      if (around.sq && !around.walked && dancers.every(d => Math.abs(d.x) > 1)) {
        const at = dancers.map(d => ({ ...d, x: Math.sign(d.x) * 0.6, y: Math.sign(d.y) * around.p.neighborGap / 2 })), k = 0.25, rest = FIGURES.squareThrough.plan(at.map(d => ({ ...d, a: d.x > 0 ? Math.PI : 0 })), move, { ...around, walked: true });
        return dancers.map((d, i) => u => { if (u >= k) return rest[i]((u - k) / (1 - k)); const s = mj(u / k); return { x: lerp(d.x, at[i].x, s), y: lerp(d.y, at[i].y, s), a: settle(d.a, d.x > 0 ? Math.PI : 0, u, 0.1) }; });
      }
      const n = Math.max(1, Math.round(move.turns || 2)), c = centroid(dancers);
      return dancers.map(d => {
        const pts = [{ x: d.x, y: d.y }];
        for (let k = 0; k < n; k++) { const q = pts[k]; pts.push(k % 2 ? { x: q.x, y: 2 * c.y - q.y } : { x: 2 * around.cx - q.x, y: q.y }); }
        return u => {
          const v = Math.min(n - 1e-9, u * n), k = Math.floor(v), s = mj(v - k), a = pts[k], b = pts[k + 1];
          const head = angleTo(a, b), side = k % 2 ? -1 : 1, off = side * around.p.passOffset * Math.sin(Math.PI * s);
          const prev = k ? angleTo(pts[k - 1], a) : null, f = v - k;   // turn a quarter into each new hand
          const face = prev == null ? settle(d.a, head, u, 0.1 / n) : f < 0.3 ? prev + wrap(head - prev) * mj(f / 0.3) : head;
          return { x: lerp(a.x, b.x, s) - Math.sin(head) * off, y: lerp(a.y, b.y, s) + Math.cos(head) * off, a: face };
        };
      });
    },
    // Square through (and rights and lefts): a hand with each one met, right then left..., as in a pull by.
    hands: (dancers, move, around) => {
      const n = Math.max(1, Math.round(move.turns || 2)), fns = FIGURES.squareThrough.plan(dancers, move, around), out = [];
      const w = around.sq && dancers.every(d => Math.abs(d.x) > 1) ? 0.25 : 0, U = u => w + (1 - w) * u;
      for (let k = 0; k < n; k++) {
        const u = U((k + 0.5) / n), h = k % 2 ? 'L' : 'R', seen = new Set();
        dancers.forEach((d, i) => { const j = nearestAt(fns, i, u, () => true), key = [i, j].sort().join();
          if (j != null && !seen.has(key)) { seen.add(key); out.push(hold(i, h, j, h, U((k + (k ? 0.2 : 0)) / n), U((k + 0.6) / n))); } });   // after turning to face them
      }
      return out;
    },
    how: 'A right hand to the one facing you, pull by; turn to face your partner; a left hand, pull by; and so on, for as many hands as called.',

    beats: { onceRound: 2 },
    difficulty: 0.55,

    choices: { amount: 'hands' },
    usual: { amount: 2 },
    editor: { family: 6, say: 'Square through {amount}', recognize: /square (through|thru)/, beats: 8 },
    picture: { words: 'pull across, then along',
      draw(g, tools, m) { const n = Math.max(2, Math.min(4, m.amount || 2)), P = ['70,15 24,15', '15,24 15,76', '24,85 76,85', '85,76 85,34']; for (let i = 0; i < n; i++) g.go('l', P[i], i === n - 1 ? { free: true } : { plain: true }); g.at('l', 86, 15, 180); } },
    lesson: {
      steps: [
        [1, 'Take right hands with the one facing you, and pull by.'],
        [2, 'Turn a quarter to face the next one.'],
        [3, 'Take left hands with them, and pull by.'],
        [4, 'Turn a quarter, and carry on: right, left, for as many hands as called.'],
      ],
      end: 'Facing out after an even number of hands, unless there’s more.',
      tip: 'Right, turn, left, turn. After the last hand, don’t turn: just walk on.',
    },
    pet: ['Right, left, right, left. It’s maths, but with hands!'],

    versions: {
      'Rights and lefts': {
        about: 'A circular hey for four with hands: pull by your partner right, turn in, pull by your neighbor left, and so on. Four changes bring you home; two take you to your corner\'s place.',
        usual: { amount: 4 },
        editor: { family: 6, say: 'Rights and lefts, {amount} changes', recognize: /rights and lefts|circular hey/, english: true, beats: 16 },
        picture: { words: 'pull past, all round the square',
          draw(g, tools, m) { const n = Math.max(2, Math.min(4, m.amount || 4)), P = ['30,15 76,15', '85,24 85,76', '76,85 24,85', '15,76 15,34']; for (let i = 0; i < n; i++) g.go('l', P[i], i === n - 1 ? { free: true } : { plain: true }); g.at('l', 14, 15, 0); } },
        lesson: {
          steps: [
            [1, 'Take right hands with your partner and change places.'],
            [4, 'Turn in, to face your neighbor.'],
            [5, 'Take left hands with them and change places.'],
            [9, 'Right hands with your partner again,'],
            [13, 'and left with your neighbor.'],
          ],
          end: 'Four changes bring you home.',
          tip: 'Four steps to each change. In English dancing the hands barely touch.',
        },
      },
      'Circular hey for three couples': {
        about: 'English: like rights and lefts, but in a set of three couples and usually without hands. The top couple face each other, the others face up and down, and everyone keeps going round the set, passing right shoulders, then left. Six changes bring you home.',
        choices: null,
        usual: null,
        editor: { family: 6, say: 'Six changes of a circular hey', recognize: /\bsix changes\b|for (?:six|three couples)/, english: true, setup: 'triplet', beats: 12 },
        picture: { words: 'pass right, pass left, all the way round',
          draw(g, { PIC }) { g.at('l', 14, 12, 0, PIC.four).at('r', 86, 12, 180, PIC.four).go('l', '32,14 50,24 72,32 84,54 82,88', { free: true }).go('r', '68,14 50,24 28,32 16,54 18,88', { free: true, cut: [[50, 24]] }).at('o', 50, 58, null, 0.6, { faint: true }).at('o', 50, 86, null, 0.6, { faint: true }); } },
        lesson: {
          steps: [
            [1, 'Pass the one you’re facing by the right shoulder.'],
            [3, 'Pass the next one by the left.'],
            [5, 'Right with the next: you’re half way.'],
            [7, 'Left.'],
            [9, 'Right.'],
            [11, 'And left, home.'],
          ],
          end: 'Home again, after six changes.',
          tip: 'Keep going the way you’re going. At the ends of the set, you pass across.',
        },
      },
    },
  });
