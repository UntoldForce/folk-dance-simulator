  // Clap: everyone stays where they are.
  figure('clap', {
    name: 'Clap',
    about: 'Clap in time to the music. Dancers stay where they are.',

    group: 'four',
    anyNumber: true,
    path: dancers => dancers.map(d => () => d),
    how: 'Clap.',

    difficulty: 0,

    editor: { family: 3, say: 'Clap', recognize: /\bclap/, english: true, beats: 2 },
    picture: { words: 'clap hands',
      draw(g) { g.at('o', 50, 50, null); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.hands(50 + 22 * Math.cos(a), 50 + 18 * Math.sin(a), 50 + 42 * Math.cos(a), 50 + 30 * Math.sin(a)); } } },
    lesson: {
      steps: [
        [1, 'Clap with the music, as called.'],
      ],
      end: 'Just where you began.',
      tip: 'Listen to the band: they’re usually leaving you a gap to clap in.',
    },
    pet: ['Clap clap! I helped.', 'That’s applause that got into the dance.'],
  });
