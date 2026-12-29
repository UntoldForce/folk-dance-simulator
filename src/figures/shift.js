  // (Shift: "Larks shift left" is the larks alone, the others staying where they are.)
  figure('shift', {
    name: 'Shift',
    about: 'As couples, sidestep along the line one place.',

    group: 'four',
    path(dancers, move, around) {
      const fs = sidestepPlan(dancers, move, around, 0), only = { larks: k => k[0] === 'L', robins: k => k[0] === 'R', ones: k => k[1] === '1', twos: k => k[1] === '2' }[move.who];
      return only ? fs.map((f, i) => (only(around.keys[i] || '') ? f : () => ({ ...dancers[i] }))) : fs;
    },
    how: 'Step sideways along the set to a new place.',

    difficulty: 0.2,

    choices: { who: ['all', 'larks', 'robins'], side: 'way' },
    usual: { who: 'all', side: 'L' },
    editor: { family: 8, say: (m, { WHO_LABEL }) => `${m.who && m.who !== 'all' ? `${WHO_LABEL[m.who]} shift` : 'Shift'} ${m.side === 'R' ? 'right' : 'left'}`,
      recognize: /^((larks|robins|men|women|gents|ladies) )?shift\b/,
      setup: m => m.who === 'larks' ? '(2) Robins walk forward; form long wave in center' : m.who === 'robins' ? '(2) Larks walk forward; form long wave in center' : '',
      beats: 4 },
    picture: { words: 'slide along to someone new',
      draw(g, { both2, couples }, m) { const who = m.who === 'larks' ? 'l' : m.who === 'robins' ? 'r' : 'n', P = m.side === 'R' ? '14,32 14,68' : '14,68 14,32'; both2(g, [who, who], P); couples(g, 31, 15, 0.72); } },
    lesson: {
      steps: [
        [1, 'Slide sideways to the {S}, one place.'],
        [3, 'Settle, facing in.'],
      ],
      end: 'One place along your line.',
      tip: 'It’s often the progression: look for a new person across from you.',
    },
    pet: ['Scooch! Scoochy scooch.', 'Everybody budge up one.'],
  });
