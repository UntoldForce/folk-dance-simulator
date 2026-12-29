  // Turn to face someone, where you stand.
  figure('face', {
    name: 'Face',
    about: 'Turn to face someone, without going anywhere.',

    group: 'pair',
    path: ([p, q]) => [[p, q], [q, p]].map(([d, o]) => u => ({ ...d, a: settle(d.a, angleTo(d, o), u, 1) })),
    hands: 'none',

    beats: 2,
    difficulty: 0.05,
  });
