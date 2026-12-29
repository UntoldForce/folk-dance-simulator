  // Grand square: everyone walks the edges of a small square in their own corner of the set, three steps and a quarter turn
  // to each side: the heads go forward into the middle while the sides, facing their partners, back away. After 16 beats all
  // are home, and the second 16 (unless it's half) is the same track the other way.
  figure('grandSquare', {
    name: 'Grand square',
    about: 'In a square, everyone walks the edges of a small square, four beats to a side, turning a quarter at each corner. The heads start forward while the sides back away from their partners. After 16 beats everyone is home, and then you do it all in reverse. Half stops after the first 16.',

    group: 'four',
    square: true,
    everyone: true,
    path(dancers, move, around) {
      const R = around.sq.R, h = around.p.neighborGap / 2, legs = (move.turns || 1) >= 1 ? 8 : 4;
      return dancers.map((d, i) => {
        const home = slotPlaces({ cx: 0, cy: 0, n: 4, R }, +around.keys[i].slice(1), around.p)[around.keys[i][0] === 'L' ? 'lark' : 'robin'];
        const sx = Math.sign(home.x), sy = Math.sign(home.y), side = +around.keys[i].slice(1) % 2 === 0, first = (move.first === 'sides') === side ? 0 : 2;
        const pts = [[h, R], [h, h], [R, h], [R, R]].map(([x, y]) => ({ x: x * sx, y: y * sy })), inY = -sy * Math.PI / 2, inX = sx > 0 ? Math.PI : 0;
        // (A head begins at the top of the square and a side at the bottom of theirs; whichever go first walk forward.)
        const s0 = side ? 2 : 0, way = first === 0 ? 1 : -1;
        const spot = k => pts[(((s0 + way * (side ? -1 : 1) * k) % 4) + 4) % 4];
        // Each stretch is walked facing across the set or along it, so that you always see your partner or your opposite.
        const stops = Array.from({ length: legs + 1 }, (_, k) => spot(k <= 4 ? k : 8 - k)), face = k => (Math.abs(stops[k].x - stops[k + 1].x) > 0.1 ? inX : inY);
        return u => {
          const v = Math.min(legs - 1e-9, u * legs), k = Math.floor(v), f = v - k, s = trap(clamp01(f / 0.86), 0.2), a = stops[k], b = stops[k + 1];
          const now = face(k), next = k + 1 < legs ? face(k + 1) : d.a == null ? now : Math.atan2(-home.y, -home.x) && (side ? inX : inY), w = 1 - mj(u * legs / 0.8);
          return { x: lerp(a.x, b.x, s) + (d.x - home.x) * w, y: lerp(a.y, b.y, s) + (d.y - home.y) * w, a: settle(d.a, lerpAngle(now, next, mj((f - 0.72) / 0.28)), u, 0.06) };
        };
      });
    },
    hands: 'none',
    how: 'No hands, or a light near hand as you walk beside someone. Three walking steps and a quarter turn on the fourth, keeping the lines of the square straight.',

    beats: move => (move.turns === 0.5 ? 16 : 32),
    difficulty: 0.6,

    choices: { amount: 'half' },
    usual: { amount: 1 },
    editor: { family: 3, say: m => m.amount === 0.5 ? 'Half grand square' : 'Grand square', recognize: /grand square/, square: 'Square' },
    picture: { words: 'in, across, back and home',
      draw(g, { PIC }) { g.at('r', 38, 12, 90, PIC.four).at('l', 62, 12, 90, PIC.four).go('l', '62,32 62,54 88,54 88,16 80,14', { free: true }).go('r', '38,32 38,54 12,54 12,16 20,14', { free: true }); } },
    lesson: {
      by: 'active',
      who: 'heads',
      steps: [
        [1, 'Walk forward into the middle with your partner: three steps, and turn on the fourth to face them.', 'Face your partner and back away: three steps, and turn on the fourth to face across.'],
        [5, 'Back away from your partner to the side. Turn to face across.', 'Walk forward toward the one opposite you. Turn to face them.'],
        [9, 'Back away to the corner of the square. Turn to face your partner.', 'Back away with the one beside you. Turn to face in.'],
        [13, 'Walk forward to your partner, home. Don’t turn!', 'Walk forward home. Don’t turn!'],
        [17, 'Reverse: back away from your partner, and dance it all the other way.', 'Reverse: walk forward into the middle, and dance it all the other way.'],
      ],
      end: 'At home, facing in.',
      tip: 'Walk, walk, walk, turn. You’re always facing your partner or the one opposite you.',
    },
    pet: ['Walk, walk, walk, turn. I practiced on a bathroom tile.', 'Nobody turn at the end! …Somebody always turns at the end.'],
  });
