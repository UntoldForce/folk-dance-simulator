  // Star through: facing each other, lark's right in robin's left; robin goes under the arch.
  // The lark turns a quarter to the right, the robin a quarter to the left; they end side by side.
  figure('starThrough', {
    name: 'Star through',
    about: 'Facing each other, the lark\'s right hand in the robin\'s left. The robin goes under the arch; the lark turns a quarter right and the robin a quarter left, ending side by side.',

    group: 'pair',
    path([lark, robin], move, around) {
      const c = mid(lark, robin), toward = angleTo(lark, robin), F = toward - Math.PI / 2, h = around.p.neighborGap / 2;
      const left = { x: Math.cos(F + Math.PI / 2), y: Math.sin(F + Math.PI / 2) };
      // They change sides as they turn: the robin turns under the arch, the lark passes behind her (CALLERLAB).
      const bow = around.p.bodyGap * 0.65, fx = Math.cos(F), fy = Math.sin(F);
      return [[lark, { x: c.x + left.x * h, y: c.y + left.y * h }, toward, -1, -bow], [robin, { x: c.x - left.x * h, y: c.y - left.y * h }, toward + Math.PI, 1, bow]]
        .map(([d, e, face, turn, off]) => u => {
          const s = mj(u), b = off * Math.sin(Math.PI * s);
          return { x: lerp(d.x, e.x, s) + fx * b, y: lerp(d.y, e.y, s) + fy * b, a: settle(d.a, face, u, 0.15) + turn * (Math.PI / 2) * mj((u - 0.15) / 0.85) };
        });
    },
    hands: (dancers, move, around) => { const [l, r] = larkFirst(around); return [hold(l, 'R', r, 'L', 0, 0.8)]; },
    handsUp: 'overhead',
    handsCross: true,
    leadIn: 'facing',
    how: 'Facing, the lark’s right hand to the robin’s left, raised: the robin turns under to the left while the lark turns right; they end side by side.',

    beats: 4,
    difficulty: 0.45,

    choices: { who: 'anyPair' },
    usual: { who: 'neighbors' },
    editor: { family: 2, say: '{who} star through', recognize: /star (through|thru)/ },
    picture: { words: 'swap under an arch',
      draw: (g, { pairOf, swapPic }, m) => swapPic(g, pairOf(m), { arch: true }) },
    lesson: {
      steps: [
        [1, 'Facing {them}, give your right hand to their left and raise both.', 'Facing {them}, give your left hand to their right and raise both.'],
        [2, 'Walk past, turning a quarter to your right.', 'Walk under the arch, turning a quarter to your left.'],
        [4, 'Bring the hands down, side by side.'],
      ],
      end: 'Side by side with them, both facing the same new way.',
      tip: 'Both of you walk forward. The arch is only just high enough to go under.',
    },
    pet: 'californiaTwirl',
  });
