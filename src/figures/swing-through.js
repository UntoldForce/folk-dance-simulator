  // Swing through (CALLERLAB): from a wave, the ends and the centers beside them turn half by the right (by the
  // left in a left-handed wave), then the new centers turn half by the other hand. Ends in a wave again.
  figure('swingThrough', {
    name: 'Swing through',
    about: 'From a wave of four: each end and the center beside them turn half by the hand they hold (right in a right-handed wave), then the new centers turn half by the other hand. Everyone ends in a wave again.',

    group: 'four',
    keepsFacing: true,
    path(dancers, move, around) {
      const c = centroid(dancers), along = d => d.x - c.x, order = [0, 1, 2, 3].sort((a, b) => along(dancers[a]) - along(dancers[b]));
      const rightHanded = Math.abs(wrap((dancers[order[0]].a || 0) - Math.PI / 2)) < 1.0;
      const h1 = rightHanded ? 'R' : 'L', h2 = rightHanded ? 'L' : 'R', cur = dancers.slice(), segs = [];
      const run = (u0, u1, fns) => { for (const k in fns) cur[k] = fns[k](1); segs.push({ u0, u1, fns }); };
      const half = {};
      for (const [a, b] of [[order[0], order[1]], [order[2], order[3]]]) { const fs = FIGURES.allemande.plan([cur[a], cur[b]], { hand: h1, turns: 0.5 }, around); half[a] = fs[0]; half[b] = fs[1]; }
      run(0, 0.5, half);
      const byX = [0, 1, 2, 3].sort((a, b) => along(cur[a]) - along(cur[b])), second = {};
      const fs = FIGURES.allemande.plan([cur[byX[1]], cur[byX[2]]], { hand: h2, turns: 0.5 }, around); second[byX[1]] = fs[0]; second[byX[2]] = fs[1];
      run(0.5, 1, second);
      return dancers.map((d, i) => u => { let st = d; for (const sg of segs) { if (!sg.fns[i]) continue; if (u < sg.u0) return st; if (u <= sg.u1) return sg.fns[i]((u - sg.u0) / (sg.u1 - sg.u0)); st = sg.fns[i](1); } return st; });
    },
    hands: waveTurnHolds('swingThrough', 0.5, 0.88),
    handsUp: 1.24,

    beats: 8,
    difficulty: 0.7,

    editor: { family: 9, say: 'Swing through', recognize: /swing th(r)?(ough|u)/, setup: '(4) Form a wave of four (NR, WL)' },
    picture: { words: 'turn by the right, then the left',
      draw(g, { wave4 }) { wave4(g, 50, 'lrrl', 0.6).go('l', '93,72 79,88 63,74', { free: true }).go('l', '7,28 21,12 37,26', { free: true }); } },
    lesson: {
      steps: [
        [1, 'With the one in your right hand, allemande right half way around.'],
        [5, 'Those now in the middle allemande left half way around; the ends wait.'],
        [8, 'Take hands in the wave again.'],
      ],
      end: 'In a wave again, in a new place along it.',
      tip: 'Right hands first, always; then left in the middle.',
    },
  });
