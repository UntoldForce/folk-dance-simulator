  // "Return": planned where the dance is put together, from the move before (each dancer's own path, backward).
  figure('retrace', {
    name: 'Return',
    about: 'Everyone turns around and goes back the way they came in the move before, to where it began, then turns to face as they did then.',

    group: 'four',
    anyNumber: true,
    keepsFacing: true,
    path: dancers => dancers.map(d => () => ({ ...d })),
    how: 'Go back the way you came.',

    difficulty: 0.4,

    editor: { family: 3, say: 'Return', recognize: /^return\b|\bretrace\b/, beats: 8 },
    picture: { words: 'come back to place',
      draw(g) { g.go('l', '80,36 36,36', { free: true }).go('r', '20,64 64,64', { free: true }).at('l', 13, 36, 0).at('r', 87, 64, 180); } },
    lesson: {
      steps: [
        [1, 'Go back by the way you came, to the place you left.'],
      ],
      end: 'Where you were before the last move.',
      tip: 'It undoes whatever came before it, so here, alone, there’s nothing to undo.',
    },
    pet: ['Wait, wait, go back. I liked that bit.'],
  });
