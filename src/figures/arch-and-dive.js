  // Arch and dive: two couples facing each other trade places; one couple (the twos unless said) raise joined
  // inside hands and pass over, spreading a little, while the other ducks under, drawing in. They end facing on.
  figure('archDive', {
    name: 'Arch and dive',
    about: 'Two couples facing each other trade places: one couple (the twos unless said) raise their joined inside hands into an arch and pass over, while the other couple ducks under it. They end facing on, away from each other.',

    group: 'four',
    path(dancers, move, around) {
      const keys = around.keys, archers = move.archers || '2', out = [];
      const couple = n => [0, 1, 2, 3].filter(i => keys[i][1] === n);
      const [c1, c2] = [couple('1'), couple('2')];
      if (c1.length !== 2 || c2.length !== 2) return dancers.map(d => () => ({ ...d }));
      const m1 = mid(dancers[c1[0]], dancers[c1[1]]), m2 = mid(dancers[c2[0]], dancers[c2[1]]);
      for (const [cp, from, to, n] of [[c1, m1, m2, '1'], [c2, m2, m1, '2']]) {
        const dir = angleTo(from, to), arch = n === archers;
        for (const i of cp) {
          const d = dancers[i], off = { x: d.x - from.x, y: d.y - from.y };
          out[i] = u => { const s = mj(u), k = arch ? 1 + 0.35 * Math.sin(Math.PI * s) : 1 - 0.6 * Math.sin(Math.PI * s);
            return { x: lerp(from.x, to.x, s) + off.x * k, y: lerp(from.y, to.y, s) + off.y * k, a: settle(d.a, dir, u, 0.15) }; };
        }
      }
      return out;
    },
    // Arch and dive: each couple holds inside hands (the arch is the archers' joined hands).
    hands: (dancers, move, around) => [['1'], ['2']].flatMap(([n]) => { const cp = [0, 1, 2, 3].filter(i => (around.keys[i] || '')[1] === n); return cp.length === 2 ? [hold(cp[0], 'near', cp[1], 'near')] : []; }),
    handsUp: 'overhead',
    how: 'One couple makes an arch with joined near hands; the other couple ducks under; they change places.',

    beats: 4,
    difficulty: 0.35,

    choices: { who: ['twos', 'ones'] },
    usual: { who: 'twos' },
    editor: { family: 2, say: m => m.who === 'ones' ? 'Ones arch, twos dive' : 'Twos arch, ones dive', recognize: /\barch\b|\bdive\b/ },
    picture: { words: 'one couple under the other',
      draw(g, { PIC }) { g.hands(12, 84, 88, 84).at('l', 66, 14, 90, PIC.few).at('r', 34, 14, 90, PIC.few).at('l', 12, 84, -90, PIC.few).at('r', 88, 84, -90, PIC.few).go('r', '34,34 34,72').go('l', '66,34 66,72').go('l', '12,64 12,22').go('r', '88,64 88,22'); } },
    lesson: {
      by: 'active',
      steps: [
        [1, 'Join near hands with your partner and lift them into an arch.', 'Join near hands with your partner and duck your heads.'],
        [2, 'Walk forward over the top of the other couple.', 'Walk forward under the arch.'],
        [4, 'Bring the arch down.', 'Stand up straight again. Well done.'],
      ],
      end: 'The two couples have traded places.',
      tip: 'If you’re making the arch and the others are tall: tiptoes, and let go if you must.',
    },
    pet: ['Dive! I’m short, so I just walk under.', 'Up goes the bridge! Under goes the traffic.'],
  });
