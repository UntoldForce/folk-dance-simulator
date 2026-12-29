  // Lead out: each two side by side on their side of the set take near hands, turn their backs on it, walk out, turn toward
  // each other and lead back in.
  figure('leadAway', {
    name: 'Lead out and back',
    about: 'English: the two on each side take near hands, turn their backs on the set, walk out toward the wall, turn in toward each other, and lead back.',

    group: 'four',
    anyNumber: true,
    whole: true,
    path(dancers, move, around) {
      const far = Math.min(0.75, (around.p.lineSpacing - around.p.partnerGap) / 2 - around.p.bodyGap / 2 - 0.05);
      return dancers.map((d, i) => {
        const sx = Math.sign(d.x - around.cx) || 1, mate = dancers.filter((q, j) => j !== i && Math.sign(q.x - around.cx) === sx).sort((a, b) => dist(a, d) - dist(b, d))[0], o = mate && Math.abs(mate.y - d.y) > 0.05 ? Math.sign(mate.y - d.y) : 1;
        const outw = sx > 0 ? 0 : Math.PI, by = move.oneWay ? 1 : 0.5;
        // (Out and in again: they turn in toward the one beside them each time.)
        return u => { const s = far * (move.oneWay ? mj(u) : trap(clamp01((u - 0.06) / 0.4), 0.25) - trap(clamp01((u - 0.56) / 0.42), 0.25)), t1 = mj((u) / (0.16 * by * 2)), t2 = move.oneWay ? 0 : mj((u - 0.44) / 0.16);
          const start = d.a == null ? outw + Math.PI : d.a, inward = outw + Math.PI, turnOut = o * sx * Math.PI;
          // ("Lead back in" after leading out: turn in toward the one beside you, and lead to place.)
          if (move.inward) return { x: d.x + (around.cx + sx * around.p.partnerGap / 2 - d.x) * trap(clamp01((u - 0.15) / 0.85), 0.25), y: d.y, a: outw + wrap(start - outw) * (1 - mj(u / 0.1)) - turnOut * t1 };
          return { x: d.x + sx * s, y: d.y + o * 0.08 * bump(u), a: start + wrap(inward - start) * mj(u / 0.05) + turnOut * t1 - turnOut * t2 }; };
      });
    },
    hands: (dancers, move, around) => [-1, 1].flatMap(s => { const on = dancers.map((d, i) => i).filter(i => (Math.sign(dancers[i].x - around.cx) || 1) === s).sort((i, j) => dancers[i].y - dancers[j].y); return on.length < 2 ? [] : move.oneWay ? [hold(on[0], 'near', on[1], 'near', 0.2, 1)] : [hold(on[0], 'near', on[1], 'near', 0.12, 0.46), hold(on[0], 'near', on[1], 'near', 0.6, 0.97)]; }),
    how: 'Near hands with the one beside you, held at waist height; turn in toward each other to come back.',

    beats: move => (move.oneWay ? 4 : 8),
    difficulty: 0.25,

    editor: { family: 3, say: 'Neighbors lead out and back', recognize: /lead (out|away)/, english: true },
    picture: { words: 'turn away, walk out, come back',
      draw(g) { g.hands(40, 14, 40, 50).hands(60, 14, 60, 50).at('r', 40, 14, 180, 0.6).at('l', 40, 50, 180, 0.6).at('l', 60, 14, 0, 0.6).at('r', 60, 50, 0, 0.6).go('n', '45,78 10,78', { both: true }).go('n', '55,78 90,78', { both: true }); } },
    lesson: {
      steps: [
        [1, 'Take near hands with the one beside you and turn your backs on the set.'],
        [2, 'Walk out toward the wall.'],
        [4, 'Let go, turn in toward each other, and take near hands again.'],
        [6, 'Lead back in to your places.'],
      ],
      end: 'Back in line, facing in.',
      tip: 'Three steps and turn, three steps and close.',
    },
    pet: ['Off for a little walk. Back in four beats.'],
  });
