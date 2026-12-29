  // Hey for three: the three dancers on each side of the set weave a figure eight along it, passing alternate
  // shoulders; the top dancer starts down toward the middle. A half hey swaps the ends.
  figure('heyThree', {
    name: 'Hey for three',
    about: 'Three dancers on a side weave a figure-eight path, passing alternate shoulders. Shown in a three-couple set, with both sides heying at once; it needs three dancers on a side.',

    group: 'four',
    anyNumber: true,
    path(dancers, move, around) {
      const out = dancers.map(d => () => d);
      for (const sideSign of [-1, 1]) {
        const idx = dancers.map((d, i) => i).filter(i => Math.sign(dancers[i].x - around.cx) === sideSign);
        if (idx.length === 3) Object.assign(out, heyThreeOnSide(dancers, idx, sideSign, move.parallel && sideSign > 0 ? { ...move, side: move.side === 'L' ? 'R' : 'L' } : move));
      }
      return out;
    },
    hands: 'none',

    beats: { onceRound: 8 },
    difficulty: 0.55,

    choices: { side: 'pass', amount: 'half' },
    usual: { side: 'R', amount: 1 },
    editor: { family: 7, say: m => `${m.amount === 0.5 ? 'Half hey for three' : 'Hey for three'} on the sides, ${m.side === 'L' ? 'left' : 'right'} shoulders to start`,
      recognize: /hey for (three|3)/, setup: 'triplet' },
    picture: { words: 'three weave a figure eight', side: 'R', mirror: 'y',
      draw(g) { const P = Array.from({ length: 81 }, (_, i) => { const t = 0.35 + i / 80 * 5.35; return [50 + 43 * Math.cos(t), 50 - 25 * Math.sin(2 * t)]; }); g.at('o', 23, 50, null, 0.6).at('o', 77, 50, null, 0.6).go('n', P.slice(0, 45), { plain: true }).go('n', P.slice(44), { cut: [[50, 50]], free: true }); } },
    lesson: {
      steps: [
        [1, 'The one in the middle passes one of the others by the {S} shoulder.'],
        [3, 'Weave on along the line: every pass is by the other shoulder from the last.'],
        [5, 'At each end, loop wide and come back in.'],
        [7, 'Follow the eight back to your own place.'],
      ],
      end: 'A full hey brings you home.',
      tip: 'Everyone walks the same figure eight, starting from three different places.',
    },
    pet: 'hey',
  });
