  // Round that couple and through that couple: the visitors separate, go round outside the others, meet behind them, take
  // near hands and come back between them. `through` first is the same track the other way (and so is the mountaineer loop,
  // hands joined all the way, the others turning under their arms at the end).
  figure('roundCouple', {
    name: 'Around that couple',
    about: 'In a square, a couple facing another separates, goes round outside them, meets behind, and comes back between them. “Through that couple” goes between first, then back round the outside.',

    group: 'four',
    visit: true,
    path(dancers, move, around) {
      const v = visitSpots(dancers, around), out = v.still(0.7), far = [[0.17, 0.05, 1.12], [0.36, -1.05, 0.85], [0.47, -1.15, 0.25], [0.6, -v.g, 0.21], [0.78, 0.1, 0.22]];
      for (const [i, s] of v.act) {
        const pts = move.through ? far.slice().reverse().map(([u, x, y]) => [0.97 - u, x, y * s]) : far.map(([u, x, y]) => [u, x, y * s]);
        out[i] = route(dancers[i], [...pts, [0.97, v.g, v.h * s]], { end: Math.PI });
      }
      if (move.loop) for (const [i, s] of v.oth) { const f = out[i]; out[i] = u => { const p = f(u); return { ...p, a: p.a - s * TAU * mj((u - 0.5) / 0.35) }; }; }
      return out;
    },
    hands: (dancers, move, around) => { const v = visitSpots(dancers, around), a = v.act.map(q => q[0]), o = v.oth.map(q => q[0]); if (a.length < 2 || o.length < 2) return [];
      return move.loop ? [hold(a[0], 'near', o[0], 'near', 0, 0.94), hold(a[1], 'near', o[1], 'near', 0, 0.94), hold(o[0], 'near', o[1], 'near', 0, 0.94), hold(a[0], 'near', a[1], 'near', 0, 0.42)]
        : move.through ? [hold(a[0], 'near', a[1], 'near', 0.05, 0.5)] : [hold(a[0], 'near', a[1], 'near', 0.45, 0.9)]; },
    how: 'Near hands as you go between; no hands round the outside.',

    beats: 8,
    difficulty: 0.45,

    choices: { who: ['heads', 'sides'] },
    usual: { who: 'heads' },
    editor: { family: 7, say: '{who} around that couple', recognize: /couple/, square: 'Square', setup: m => `(4) ${m.who === 'sides' ? 'Sides' : 'Heads'} lead to the right` },
    picture: { words: 'round them, and back between',
      draw(g, { PIC }) { g.at('l', 72, 40, 90, 0.6, { faint: true }).at('r', 28, 40, 90, 0.6, { faint: true }).at('l', 32, 88, -90, PIC.four).at('r', 68, 88, -90, PIC.four).go('l', '20,76 8,50 12,24 30,12', { free: true }).go('r', '80,76 92,50 88,24 70,12', { free: true }).go('n', '50,18 50,72', { free: true }); } },
    lesson: {
      by: 'active',
      steps: [
        [1, 'Part from your partner and walk round the outside of the couple in front of you, one each side.', 'Stand with a gap between you.'],
        [4, 'Meet behind them and take near hands.', 'Leave room for two.'],
        [5, 'Come forward between them, back to the middle.', 'Close up again when they’ve gone through.'],
      ],
      end: 'Back facing the other couple.',
      tip: 'The next call is often “through that couple and take a little peek”, so listen.',
    },
    pet: 'peek',
  });
