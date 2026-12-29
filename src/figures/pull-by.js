  figure('pullBy', {
    name: 'Pull by',
    about: 'Take the named hand with the person you face, pull past each other by that shoulder, and let go.',

    group: 'pair',
    path([p, q], move, around) {
      const side = move.hand === 'L' ? -1 : 1;          // to pass right shoulders, each dancer veers left
      // Each passes through to the far side of the pair, ending at least a full place away
      // (dancers who start at arm's length, e.g. after box the gnat, travel on to their spots).
      const c = mid(p, q), rEnd = Math.max(dist(p, q) / 2, around.p.neighborGap / 2);
      return [[p, q], [q, p]].map(([d, o]) => {
        const head = angleTo(d, o), nx = -Math.sin(head), ny = Math.cos(head);
        const end = { x: c.x + rEnd * Math.cos(head), y: c.y + rEnd * Math.sin(head) };
        return u => {
          const s = mj(u), off = side * around.p.passOffset * Math.sin(Math.PI * s);
          return { x: lerp(d.x, end.x, s) + nx * off, y: lerp(d.y, end.y, s) + ny * off, a: settle(d.a, head, u, 0.3) };
        };
      });
    },
    hands: (dancers, move) => sameHand(move.hand, 0, 0.6)(dancers),
    handsNamed: move => bothGive(move.hand),
    onDiagonal: true,
    how: 'Take the named hand with the one facing you, pull past each other passing that shoulder, and let go.',

    beats: 4,
    beatsFrom: 'Contrafusion',
    difficulty: 0.2,

    choices: { who: 'anyPair', side: 'pass' },
    usual: { who: 'partners', side: 'R' },
    editor: { family: 2, say: '{who} pull by {side}' },
    picture: { words: 'one hand, pull past', side: 'R', mirror: 'y',
      draw: (g, { pairOf, swapPic }, m) => swapPic(g, pairOf(m)) },
    lesson: {
      steps: [
        [1, 'Face {them} and take {S} hands.'],
        [2, 'Pull gently and walk forward past each other, {S} shoulder to {S} shoulder.'],
        [3, 'Let go as you pass, and keep walking into the other’s place.'],
      ],
      end: 'In each other’s places, backs to each other.',
      tip: 'Let go early. The pull is only a hello.',
    },
    pet: 'squareThrough',
  });
