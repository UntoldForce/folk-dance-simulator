  // Down (or up) the outside (The Caller's Box, "down outside"; Chorus Jig): the active couple turn out, away from
  // each other, and walk individually down the outside of their own line, behind the others, two places unless said;
  // "up the outside" comes back up the same lane, the same distance, and in to place. In a contra the others
  // take a step in to make room, so the lane is closer to the set; in an English dance they stand.
  figure('outside', {
    name: 'Down the outside',
    about: 'The active couple turn out, away from each other, and walk down the outside of their own line, behind the others, two places; up the outside comes back the same way to place.',

    group: 'four',
    path(dancers, move, around) {
      const keys = around.keys, act = move.who === 'twos' ? '2' : '1', dir = move.dir === 'up' ? 1 : -1, gap = around.p.neighborGap, half = around.p.partnerGap / 2, wide = half + (around.english ? 0.5 : 0.35);
      // (Into a line of four across the set, facing down or up, the actives in the middle: they come up the outside past
      // the others and in above them, then step down into the middle as the others step out to the ends.)
      if (move.intoLine) {
        // (The line stands across the middle of the hands-four, halfway between the two couples' places: the ones' places
        // are a place above the twos', the twos' a place below.)
        const oy = dancers.filter((d, i) => keys[i][1] !== act).map(d => d.y), yL = oy.reduce((a, b) => a + b, 0) / (oy.length || 1) + (act === '1' ? 1 : -1) * gap / 2, FL = move.intoLine === 'up' ? Math.PI / 2 : -Math.PI / 2;
        return dancers.map((d, i) => {
          const side = Math.sign(d.x - around.cx) || (keys[i][0] === 'L' ? -1 : 1);
          if (keys[i][1] !== act) { const e = { x: around.cx + side * 1.05, y: yL };
            return u => { const s = mj(clamp01((u - 0.55) / 0.45)); return { x: lerp(d.x, e.x, s), y: lerp(d.y, e.y, s), a: settle(d.a, FL, clamp01((u - 0.5) / 0.5), 0.4) }; }; }
          const lane = around.cx + side * wide, inLane = Math.abs(d.x - lane) < 0.25, pts = [{ x: d.x, y: d.y }];
          if (!inLane) pts.push({ x: lane, y: d.y + 0.45 });
          pts.push({ x: lane, y: yL + 0.3 }, { x: around.cx + side * 0.75, y: yL + 0.6 }, { x: around.cx + side * 0.35, y: yL });
          const path = evenly(spline(pts));
          return u => { const s = trap(u, 0.2), p = path(s), h = heading(path, Math.min(s, 0.98));
            return { x: p.x, y: p.y, a: u > 0.8 ? lerpAngle(h, FL, mj((u - 0.8) / 0.2)) : settle(d.a, h, u, 0.15) }; };
        });
      }
      return dancers.map((d, i) => {
        const across = d.x > around.cx ? Math.PI : 0;
        if (keys[i][1] !== act) return around.english ? u => ({ ...d, a: settle(d.a, across, u, 0.2) }) : aside(d, move, around, -ASIDE);
        const out = Math.sign(d.x - around.cx) || (keys[i][0] === 'L' ? -1 : 1), lane = around.cx + out * wide, F = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        const yT = d.y + dir * 2 * gap;
        const inLane = Math.abs(d.x - lane) < 0.25, pts = [{ x: d.x, y: d.y }];
        if (!inLane) pts.push({ x: lane, y: d.y + dir * 0.45 });
        if (dir > 0) pts.push({ x: lane, y: yT - 0.45 }, { x: around.cx + out * half, y: yT }); else pts.push({ x: lane, y: yT });
        const path = evenly(spline(pts));
        return u => { const s = trap(u, 0.2), p = path(s), h = heading(path, Math.min(Math.max(s, 0.02), 0.98));
          const a = dir > 0 && u > 0.8 ? lerpAngle(h, across, mj((u - 0.8) / 0.2)) : settle(d.a, h, u, 0.15);
          return { x: p.x, y: p.y, a }; };
      });
    },
    hands: 'none',
    how: 'Turn out, away from the center, and walk down (or up) behind your own line, outside the set. The others step in a little to make room.',

    beats: 6,
    difficulty: 0.2,

    choices: { who: ['ones', 'twos'] },
    usual: { who: 'ones' },
    editor: { family: 8, say: '{who} go down the outside', recognize: /(down|up) (?:the )?outsides?/, beats: 8 },
    picture: { words: 'round and down the outside',
      draw(g, { PIC }) { g.at('l', 34, 66, 0, 0.6, { faint: true }).at('r', 66, 66, 180, 0.6, { faint: true }).at('l', 66, 16, 0, PIC.few).at('r', 34, 16, 180, PIC.few).go('l', '84,18 92,34 90,90').go('r', '16,18 8,34 10,90'); } },
    lesson: {
      by: 'active',
      steps: [
        [1, 'Turn away from your partner and walk down behind your own line.', 'Take a step in to make room, and stay there till they’re back.'],
        [7, 'Slow down, and get ready to turn.', 'They’ll be back.'],
      ],
      end: 'Below where you began, outside the set.',
      tip: 'Your partner is doing the same on the other side: try to keep level.',
    },
    pet: ['The scenic route! Bring me back a leaf.'],
  });
