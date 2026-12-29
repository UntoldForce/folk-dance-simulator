  // Dive (duck) for the oyster: hands joined in a ring of four, the visitors duck a little way under the others' arch and
  // back out, and then the others duck under theirs.
  figure('oyster', {
    name: 'Dive for the oyster',
    about: 'In a square, two couples join hands in a ring. The visiting couple ducks a little way under the others\' arch and backs out; then the others duck under theirs. No letting go.',

    group: 'four',
    visit: true,
    path(dancers, move, around) {
      const v = visitSpots(dancers, around), out = [];
      for (const [i, s, a] of [...v.act.map(q => [...q, 1]), ...v.oth.map(q => [...q, -1])]) {
        const d = dancers[i], f = a > 0 ? Math.PI : 0;
        out[i] = u => { const go = bump(clamp01(a > 0 ? u * 2 : u * 2 - 1)), arch = bump(clamp01(a > 0 ? u * 2 - 1 : u * 2)), k = mj(u / 0.12);
          return { x: lerp(d.x, a * v.g, k) - a * go * (v.g + 0.18) , y: lerp(d.y, s * v.h, k) + s * (0.12 * arch - 0.28 * go), a: settle(d.a, f, u, 0.12) }; };
      }
      return out;
    },
    hands: dancers => ringHolds(dancers, 0, 1),
    how: 'A ring of four, hands joined all the time. The two making the arch lift their joined hands high; the two diving bend their knees and duck.',

    beats: 8,
    difficulty: 0.3,

    choices: { who: ['heads', 'sides'] },
    usual: { who: 'heads' },
    editor: { family: 3, say: '{who} dive for the oyster', recognize: /oyster/, square: 'Square', setup: m => `(4) ${m.who === 'sides' ? 'Sides' : 'Heads'} lead to the right` },
    picture: { words: 'duck under the arch, and back out',
      draw(g, { PIC }) { g.arch(16, 32, 84, 32, 14).hands(34, 84, 66, 84).at('r', 16, 32, 90, PIC.four).at('l', 84, 32, 90, PIC.four).at('l', 32, 84, -90, PIC.four).at('r', 68, 84, -90, PIC.four).go('n', '50,74 50,34', { both: true }); } },
    lesson: {
      by: 'active',
      steps: [
        [1, 'Join hands in a ring of four. Duck your heads and step in under the other couple’s arch.', 'Join hands in a ring of four. Lift your joined hands into an arch.'],
        [3, 'Back out again, still holding on.', 'Bring your arch down as they go.'],
        [5, 'Lift your own hands into an arch.', 'Duck your heads and step in under their arch.'],
        [7, 'Bring it down.', 'Back out again.'],
      ],
      end: 'A ring of four, hands joined.',
      tip: 'You only dip in and out. Nobody goes all the way through, yet.',
    },
    pet: ['Did you find an oyster? I found a sock.', 'Duck! No, the other kind of duck.'],
  });
