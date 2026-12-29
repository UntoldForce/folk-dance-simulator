  // Pass through to the next square (grid squares): the named couples walk forward through the middle,
  // passing right shoulders, into the same place in the next square. A couple with no square beyond them
  // stops in the opposite place of their own square and courtesy turns to face back in.
  figure('nextSquare', {
    name: 'Next square',
    about: 'In a grid square, the named couples pass through the middle of their square and carry on into the same place in the next square. A couple with no square beyond them turns as a couple to face back in.',

    group: 'four',
    square: true,
    path(dancers, move, around) {
      const out = [], off = around.p.passOffset, R = around.sq.R;
      around.keys.forEach((key, i) => {
        const j = around.keys.indexOf('R' + key.slice(1));
        if (key[0] !== 'L' || j < 0) return;
        // Walk from the couple's place (wherever they actually start) toward and past the center.
        const home = slotPlaces({ cx: 0, cy: 0, n: around.sq.n, R }, +key.slice(1), around.p), m0 = home.mid;
        const dir = { x: -m0.x / R, y: -m0.y / R }, F = Math.atan2(dir.y, dir.x);
        const far = { x: m0.x + dir.x * around.sq.spacing, y: m0.y + dir.y * around.sq.spacing }, through = around.sq.hasSlot(far);
        const len = through ? around.sq.spacing : 2 * R, walk = through ? 1 : 0.7, M = { x: m0.x + dir.x * len, y: m0.y + dir.y * len };
        for (const [k, spot] of [[i, home.lark], [j, home.robin]]) {
          const d = dancers[k], e = { x: spot.x + dir.x * len, y: spot.y + dir.y * len };
          out[k] = u => {
            // Keep right all the way, passing the couple across the square and then the one coming from the next square.
            const s = mj(u / walk), side = Math.max(off, around.p.bodyGap / 2 + 0.02) * mj(Math.min(1, s / 0.15, (1 - s) / 0.15));
            const p = { x: lerp(d.x, e.x, s) + dir.y * side, y: lerp(d.y, e.y, s) - dir.x * side };
            if (u <= walk) return { ...p, a: settle(d.a, F, u, 0.1) };
            const th = Math.PI * mj((u - walk) / (1 - walk)), vx = p.x - M.x, vy = p.y - M.y;
            return { x: M.x + vx * Math.cos(th) - vy * Math.sin(th), y: M.y + vx * Math.sin(th) + vy * Math.cos(th), a: F + th };
          };
        }
      });
      return out;
    },

    beats: 8,
    difficulty: 0.4,

    choices: { who: ['heads', 'sides'] },
    usual: { who: 'heads' },
    editor: { family: 8, say: '{who} pass through to the next square', recognize: /next square/, square: 'Grid Square' },
    picture: { words: 'through to the next square',
      draw(g) { g.box(20, 4, 60, 40).box(20, 56, 60, 40).at('l', 36, 16, 90, 0.6).at('r', 64, 84, -90, 0.6).go('n', '36,36 36,90').go('n', '64,64 64,10'); } },
    lesson: {
      by: 'active',
      steps: [
        [1, 'Walk forward with your partner, passing through the couple across.', 'Stand still.'],
        [4, 'Carry on out of the square, and into the next one.', 'New people are on their way.'],
        [8, 'Stop at the first empty place, and face in.', 'Say hello.'],
      ],
      end: 'In a new square.',
      tip: 'Go straight: the place you want is right in front of you.',
    },
  });
