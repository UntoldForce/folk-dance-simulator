  // Short lines (Ryan: "the set, typically four people, join in a line"): the hands-four takes hands in a line
  // across the set, facing up or down the hall (as the call says, else the way they mostly face, else down), and
  // with "forward and back" goes a few steps that way and back.
  figure('shortLines', {
    name: 'Short lines',
    about: 'Each hands-four takes hands in a line of four across the set, facing up or down the hall, and goes forward a few steps and back.',

    group: 'four',
    path(dancers, move, around) {
      const c = centroid(dancers), F = shortLineFacing(dancers, move), order = dancers.map((d, i) => i).sort((i, j) => dancers[j].x - dancers[i].x), slot = {}, form = move.fb ? 0.3 : 1;
      order.forEach((i, k) => (slot[i] = around.cx + (1.5 - k) * 0.7));
      return dancers.map((d, i) => u => { const s = mj(clamp01(u / form)), f = move.fb ? bump(clamp01((u - form) / (1 - form))) : 0;
        return { x: lerp(d.x, slot[i], s), y: lerp(d.y, c.y, s) + Math.sin(F) * around.p.linesStep * f, a: settle(d.a, F, u, 0.2) }; });
    },
    hands: (dancers, move) => lineHolds(dancers, shortLineFacing(dancers, move), move.fb ? 0.25 : 0.6, 1),

    beats: move => (move.fb ? 8 : 4),
    difficulty: 0.1,

    editor: { family: 3, say: 'In short lines, go forward and back', recognize: /short lines|lines? of four/, beats: 8 },
    picture: { words: 'walk in, then back out',
      draw(g, { line4 }) { line4(g, 12, 90); line4(g, 88, -90); g.go('n', '50,32 50,68', { both: true }); } },
    lesson: {
      steps: [
        [1, 'Take hands in a line of four and walk forward.'],
        [5, 'Walk backward to where you began.'],
      ],
      end: 'Back where the line began.',
      tip: 'The two in the middle set the pace; the ends keep up.',
    },
    pet: 'longLines',
  });
