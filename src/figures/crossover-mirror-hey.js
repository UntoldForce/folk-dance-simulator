  // Crossover mirror hey (English, from the tutorial's animation): in a three-couple set the first couple cross
  // over at the start, then each side heys for three, the two heys mirror images. The first couple end crossed.
  figure('crossoverMirrorHey', {
    name: 'Crossover mirror hey',
    about: 'English, in a three-couple set: the first couple cross over at the very start, then each side heys for three, the two heys mirror images of each other. The first couple end crossed over.',

    group: 'four',
    anyNumber: true,
    path(dancers, move, around) {
      const keys = around.keys, act = move.who === 'twos' ? '2' : move.who === 'threes' ? '3' : '1', out = dancers.map(d => () => d);
      const crossed = dancers.map((d, i) => (keys[i] && keys[i][1] === act ? { ...d, x: 2 * around.cx - d.x } : d));
      for (const sideSign of [-1, 1]) {
        const idx = dancers.map((d, i) => i).filter(i => Math.sign(crossed[i].x - around.cx) === sideSign);
        if (idx.length !== 3) continue;
        const three = heyThreeOnSide(crossed, idx, sideSign, move);
        for (const i of idx) {
          if (keys[i][1] !== act) { out[i] = three[i]; continue; }
          // Crossing over, passing partner by the right in the middle, straight into the hey.
          const d = dancers[i], f = three[i], head = angleTo(d, crossed[i]);
          out[i] = u => {
            if (u >= 0.15) return f(u);
            const p = f(0.15), k = mj(u / 0.15), b = 0.2 * Math.sin(Math.PI * k);
            return { x: lerp(d.x, p.x, k) + Math.sin(head) * b, y: lerp(d.y, p.y, k) - Math.cos(head) * b, a: settle(d.a, angleTo(d, p), u / 0.15, 0.4) };
          };
        }
      }
      return out;
    },

    beats: 16,
    difficulty: 0.85,

    editor: { family: 7, say: 'Ones crossover mirror hey', recognize: /crossover mirror hey/, english: true, setup: 'triplet' },
    picture: { words: 'cross, then weave down the sides',
      draw(g, { PIC }) { g.at('l', 9, 12, 20, PIC.four).at('r', 91, 12, 160, PIC.four).at('o', 26, 62, null, 0.6).at('o', 74, 62, null, 0.6).go('l', '28,19 62,32 92,52 88,76 70,88', { free: true }).go('r', '72,19 38,32 8,52 12,76 30,88', { cut: [[50, 26.5]], free: true }); } },
    lesson: {
      by: 'active',
      who: 'ones',
      steps: [
        [1, 'Cross over with your partner, and pass the second couple on the outside.', 'Weave along the side, going the mirror way to your partner across the set.'],
        [5, 'Weave down the far side.', 'Keep the hey going past whoever comes.'],
        [11, 'Come back up through the middle.', 'Finish the eight.'],
        [15, 'Settle on the side you crossed to.', 'Settle in your place.'],
      ],
      end: 'The first couple are on each other’s side.',
      tip: 'Watch your partner across the set: you’re each other’s reflection.',
    },
  });
