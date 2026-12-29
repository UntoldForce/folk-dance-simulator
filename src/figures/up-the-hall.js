  // Up the hall: turn to face up, walk back up, and bend the line into two couples facing across
  // (the ends come forward, the centers back up).
  // (From anywhere but a line across the set, as after a partner swing, they first form the line, as down the hall
  // does: left to right as they stand; partners one above the other on a side wheel to face up, the one nearer the
  // head going to the outside. Otherwise two of them could finish the bend on the very same spot.)
  figure('upHall', {
    name: 'Up the hall',
    about: 'Turn to face up, walk back up the hall, and bend the line into two couples facing across: the ends come forward, the centers back up.',

    group: 'four',
    path(dancers, move, around) {
      const c = centroid(dancers), y1 = c.y + around.p.hallWalk, h = around.p.neighborGap / 2, half = around.p.partnerGap / 2;
      const inLine = dancers.every(q => Math.abs(q.y - c.y) < 0.3), slot = {};
      const order = [0, 1, 2, 3].sort((i, j) => Math.abs(dancers[j].x - dancers[i].x) > 0.3 ? dancers[j].x - dancers[i].x : Math.sign((dancers[i].x + dancers[j].x) / 2 - around.cx) * (dancers[j].y - dancers[i].y));
      order.forEach((i, k) => (slot[i] = inLine ? dancers[i].x : around.cx + (1.5 - k) * 0.7));
      const form = inLine ? 0 : Math.min(0.4, Math.max(0.2, 1.5 / (move.beats || 8)));
      return dancers.map((d, i) => {
        const x0 = slot[i], side = x0 > around.cx ? 1 : -1, isEnd = dancers.every((q, j) => Math.sign(slot[j] - around.cx) !== side || Math.abs(slot[j] - around.cx) <= Math.abs(x0 - around.cx) + 1e-6);
        const fin = { x: around.cx + side * half, y: y1 + (isEnd ? h : -h) };
        const toward = Math.sign(around.cx - x0) || 1;
        return u => { const f = form ? mj(clamp01(u / form)) : 1, t = trap(clamp01((u - form / 2) / (0.75 - form / 2)), 0.2), s = mj((u - 0.75) / 0.25);
          const x = u < 0.75 ? lerp(d.x, x0, f) : lerp(x0, fin.x, s), y = u < 0.75 ? (form ? lerp(d.y, c.y, f) + (y1 - c.y) * t : lerp(d.y, y1, t)) : lerp(y1, fin.y, s);
          // (Forward then backward: halfway up each turns about and backs on up, ending facing down.)
          const a = move.backward && u > 0.3 ? Math.PI / 2 - toward * Math.PI * mj((u - 0.3) / 0.25) : settle(d.a, Math.PI / 2, u, 0.15);
          return { x, y, a }; };
      });
    },
    // Up the hall: hands again once everyone has turned to face up.
    hands: dancers => lineHolds(dancers, Math.PI / 2, 0.12, 0.75),
    leadIn: '(8) Down the hall in a line of four',
    how: 'Hands joined in a line of four; walk up the hall.',

    difficulty: 0.05,
    gathers: 0.5,

    editor: { family: 8, say: 'Up the hall in a line of four', recognize: /up the (hall|center)|come back/, beats: 8 },
    picture: { words: 'the line walks back up',
      draw(g, { line4 }) { line4(g, 83, -90); [21, 50, 79].forEach(x => g.go('n', `${x},62 ${x},12`)); } },
    lesson: {
      steps: [
        [1, 'In your line of four, walk back up toward the band.'],
        [6, 'Begin to bend the line: the ends come forward.'],
        [8, 'Close into a ring, if a circle is next.'],
      ],
      end: 'Back where the line first set off.',
      tip: 'The ends walk a little more at the finish, to close the ring.',
    },
    pet: 'downHall',
  });
