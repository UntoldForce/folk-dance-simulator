  // Down the hall in a line of four: form a line across the set and walk down.
  // "...and thread the needle": at the bottom, the center two raise their joined hands in an arch and turn toward
  // each other to face up the hall, while the ends walk forward, curl in and come back up under the arch (the
  // right-hand end first, the other just behind) and out to their places, facing up.
  figure('downHall', {
    name: 'Down the hall',
    about: 'Form a line of four across the set and walk down the hall.',

    group: 'four',
    path(dancers, move, around) {
      // (Left to right as they stand. Partners side by side on a side of the set (Cascades, after a partner swing) stand
      // level across it: as a couple wheels to face down, the one nearer the foot goes to the outside of the line.)
      const c = centroid(dancers), slot = {}, walk = move.thread ? 0.5 : move.turn ? 0.65 : 1;
      const order = hallOrder(dancers, around);
      order.forEach((i, k) => (slot[i] = around.cx + (1.5 - k) * 0.7));
      // (The line forms over about a beat and a half, a fifth of an 8-beat move: a short "(4) down the hall" isn't a scramble.)
      const form = Math.min(0.4, Math.max(0.2, 1.5 / (move.beats || 8)));
      const down = (d, i) => u => { const s = mj(u / form), t = trap(clamp01((u - form / 2) / (walk - form / 2)), 0.2);
        return { x: lerp(d.x, slot[i], s), y: lerp(d.y, c.y, s) - around.p.hallWalk * t, a: settle(d.a, -Math.PI / 2, u, 0.15) }; };
      // "...and turn as a couple": at the bottom each couple in the line wheels round together, so the two of them
      // trade places and face up; "...and turn alone": each turns round where they are (toward the middle of the line).
      if (move.turn) {
        const yb = c.y - around.p.hallWalk;
        return dancers.map((d, i) => {
          const first = down(d, i), k = order.indexOf(i), pair = k < 2 ? [order[0], order[1]] : [order[2], order[3]];
          const mx = (slot[pair[0]] + slot[pair[1]]) / 2, off = slot[i] - mx, toward = Math.sign(around.cx - slot[i]) || 1;
          return u => { if (u <= walk) return first(u); const v = mj((u - walk) / (1 - walk));
            if (move.turn === 'alone') return { x: slot[i], y: yb, a: -Math.PI / 2 + toward * Math.PI * v };
            const th = Math.PI * v;   // the couple wheels counter-clockwise, like a courtesy turn
            return { x: mx + off * Math.cos(th), y: yb + off * Math.sin(th), a: -Math.PI / 2 + th }; };
        });
      }
      // (Forward then backward: halfway down each turns about, toward the middle of the line, and backs on down.)
      if (move.backward) return dancers.map((d, i) => { const f = down(d, i), toward = Math.sign(around.cx - slot[i]) || 1;
        return u => { const p = f(u); return u < 0.4 ? p : { ...p, a: -Math.PI / 2 + toward * Math.PI * mj((u - 0.4) / 0.25) }; }; });
      // "...and bend into a ring": at the bottom the line bends round, the ends coming forward and the centers backing
      // up, until the four stand in a ring facing in, ready to balance it or circle (Jonjak's Journey).
      if (!move.thread && /\bbend\b[^.;]*\b(ring|circle)\b/i.test(move.text || '')) {
        const yb = c.y - around.p.hallWalk, q = around.p.ringGap / 2, bendAt = 0.7;
        const go = (d, i) => { const first = down(d, i), k = order.indexOf(i), sx = k < 2 ? 1 : -1, sy = k === 0 || k === 3 ? -1 : 1;
          const to = { x: around.cx + sx * q, y: yb + sy * q }, face = angleTo(to, { x: around.cx, y: yb });
          return u => { const p = first(Math.min(u, bendAt) / bendAt * walk); if (u <= bendAt) return p;
            const v = mj((u - bendAt) / (1 - bendAt)); return { x: lerp(p.x, to.x, v), y: lerp(p.y, to.y, v), a: lerpAngle(p.a, face, v) }; }; };
        return dancers.map(go);
      }
      if (!move.thread) return dancers.map(down);
      const yb = c.y - around.p.hallWalk, wide = around.p.bodyGap + 0.05;
      return dancers.map((d, i) => {
        const first = down(d, i), k = order.indexOf(i), side = Math.sign(slot[i] - around.cx), end = k === 0 || k === 3;
        if (!end) {
          // A center: step a little wider to make the arch, turn toward the other center, and close in again.
          const x0 = slot[i], xw = around.cx + side * wide;
          return u => { if (u <= walk) return first(u); const v = (u - walk) / (1 - walk);
            return { x: lerp(x0, xw, bump(v)), y: yb, a: -Math.PI / 2 + side * Math.PI * mj(v) }; };
        }
        // An end: forward a step, curl in to the middle, up under the arch, and round back out to place.
        const x0 = slot[i], late = side < 0 ? 0 : 0.2;   // one end goes under a moment after the other
        const path = evenly(spline([{ x: x0, y: yb }, { x: x0 - side * 0.15, y: yb - 0.3 }, { x: around.cx + side * 0.45, y: yb - 0.45 }, { x: around.cx + side * 0.05, y: yb - 0.2 },
          { x: around.cx, y: yb + 0.2 }, { x: around.cx + side * 0.35, y: yb + 0.45 }, { x: around.cx + side * 0.8, y: yb + 0.35 }, { x: x0, y: yb }]));
        return u => { if (u <= walk) return first(u); const v = clamp01(((u - walk) / (1 - walk) - late) / 0.8), s = trap(v, 0.25), p = path(s);
          return { x: p.x, y: p.y, a: v >= 1 ? Math.PI / 2 : settle(-Math.PI / 2, lerpAngle(heading(path, s), Math.PI / 2, mj(clamp01((s - 0.6) / 0.4))), v, 0.15) }; };
      });
    },
    // Threading the needle, the ends let go as they go under; the centers keep their arch.
    // (Hands with whoever is beside you in the line as it forms: the same order as the line itself.)
    hands: (dancers, move, around) => { const o = hallOrder(dancers, around), u1 = move.thread ? 0.62 : 1;
      return o.slice(1).map((j, k) => hold(o[k], 'R', j, 'L', 0.15, move.thread && k === 1 ? 1 : u1)); },
    handsCross: true,
    how: 'Hands joined in a line of four facing down the hall; walk down, then turn as called and come back up.',

    difficulty: 0.1,
    gathers: 0.5,

    editor: { family: 8, say: 'Down the hall in a line of four', recognize: /down the (hall|center)/, beats: 8 },
    picture: { words: 'a line of four walks down',
      draw(g, { line4 }) { line4(g, 17, 90); [21, 50, 79].forEach(x => g.go('n', `${x},38 ${x},88`)); } },
    lesson: {
      steps: [
        [1, 'Take hands in a line of four, all facing away from the band.'],
        [2, 'Walk down the hall together.'],
        [7, 'Slow down: a turn is coming.'],
      ],
      end: 'Further down the hall, in line.',
      tip: 'Seven steps of travel, one to think. Look along the line to keep it straight.',
    },
    pet: ['Four in line! It’s a parade and we’re all invited.', 'Don’t forget to turn around. There’s a wall down there.', 'Down the hall! Send me a postcard.', 'Four across and not one of them bumped a wall. I’m so proud.'],
  });
